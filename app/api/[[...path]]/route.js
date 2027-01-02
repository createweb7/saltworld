import { NextResponse, after as afterResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { toBooking, toBookingFull, toPage, toTherapy } from '@/lib/db-mappers';
import { TEMPLATES, getTemplate, emptyPage } from '@/lib/templates';
import { randomUUID } from 'crypto';
import { adminHandle } from '@/lib/api/admin';
import {
  createOrder as rpCreateOrder,
  verifySignature as rpVerifySignature,
  verifyWebhookSignature as rpVerifyWebhook,
  razorpayIsConfigured,
  getPublicKeyId,
} from '@/lib/razorpay';
import { sendWhatsappTemplate, whatsappIsConfigured } from '@/lib/whatsapp';

// Work that runs after the response is sent (messages, loyalty). On Vercel
// the function is frozen once it responds, so plain fire-and-forget promises
// could be cut off; after() keeps it alive until they finish.
function background(fn) {
  const run = () => Promise.resolve().then(fn).catch((e) => console.error('background task failed', e));
  try { afterResponse(run); } catch { run(); }
}

// Booking-confirmed WhatsApp + email (after the response — never blocks it).
// Also puts the booking on the centre's Google Calendar.
function sendBookingConfirmation(doc) {
  // Friend referral: both get their reward once this booking is confirmed
  // (paid). applyReferralOnBooking checks it's the referee's first booking.
  if (doc?.referralCode && doc?.customerId) {
    background(() => import('@/lib/loyalty').then(({ applyReferralOnBooking }) =>
      applyReferralOnBooking({ code: doc.referralCode, bookingRef: doc.ref, bookingCustomerId: doc.customerId, totalInr: doc.total })
        .then((r) => { if (!r?.applied) console.log('referral not applied', doc.ref, r?.reason); })));
  }
  import('@/lib/google-calendar').then(({ syncBookingSoon }) => syncBookingSoon(doc?.id, background)).catch(() => {});
  // Staff booked it from the admin with "Send confirmation" unticked.
  if (doc?.notifySkipped) return;
  background(() => import('@/lib/notifications')
    .then(({ emit, NOTIFY_EVENTS }) =>
      emit(NOTIFY_EVENTS.BOOKING_CONFIRMATION, {
        to: { phone: doc.contact?.phone, email: doc.contact?.email },
        customerId: doc.customerId,
        bookingId: doc.id,
        branchId: doc.branchId,
        context: {
          name:     doc.contact?.name || 'there',
          ref:      doc.ref,
          outcome:  doc.outcomeLabel || doc.outcome || '',
          therapy:  doc.therapyLabel || doc.therapy || '',
          date:     doc.slotDate || '',
          time:     doc.slotTime || '',
        },
      }))
    );
}


const slugify = (s) => (s || 'page').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'page';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Site-wide cap on login codes (each is a paid SMS); real use is far lower.
const OTP_MAX_PER_HOUR = 60;

// The `next dev --hostname 0.0.0.0` bind address can leak into
// `req.url`'s origin instead of the Host header the browser actually
// sent, which breaks anything (like Google OAuth redirect_uri) that
// must match what's in front of the user. Trust the Host header first.
function requestOrigin(req) {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (host) {
    const proto = req.headers.get('x-forwarded-proto') || (host.startsWith('localhost') || host.startsWith('0.0.0.0') ? 'http' : 'https');
    return `${proto}://${host}`;
  }
  return new URL(req.url).origin;
}

async function uniqueSlug(supabase, base) {
  let slug = base, i = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { data } = await supabase.from('pages').select('id').eq('slug', slug).maybeSingle();
    if (!data) return slug;
    slug = `${base}-${++i}`;
  }
}

async function handle(req, method, segs) {
  // Delegate admin sub-router
  if (segs[0] === 'admin') {
    return adminHandle(req, method, segs.slice(1));
  }

  const supabase = getSupabase();

  // ------- Leads (Corporate / General) -------
  if (segs[0] === 'leads') {
    if (segs.length === 1 && method === 'POST') {
      const { createEnquiry } = await import('@/lib/api/enquiries');
      return createEnquiry(req, background);
    }
    // No public list: enquiries hold names and emails. Staff use /admin/enquiries.
  }

  // ------- Public mini-blogs (homepage strip) -------
  if (segs[0] === 'mini-blogs' && segs.length === 1 && method === 'GET') {
    const { data: rows } = await supabase.from('mini_blog_posts').select('*')
      .eq('status', 'published').order('order', { ascending: true }).order('created_at', { ascending: false }).limit(24);
    return NextResponse.json((rows || []).map((r) => ({
      ...r.data, id: r.id, status: r.status, order: r.order, createdAt: r.created_at, updatedAt: r.updated_at,
    })));
  }

  // ------- Public outcome→therapy mapping (used by /book step 2) -------
  if (segs[0] === 'outcome-mapping' && segs.length === 2 && method === 'GET') {
    const { data: row } = await supabase.from('outcome_therapy_map').select('*')
      .eq('outcome_slug', segs[1]).neq('active', false).maybeSingle();
    if (!row) return NextResponse.json({ error: 'not_configured' }, { status: 404 });
    return NextResponse.json({
      ...row.data, id: row.id, outcomeSlug: row.outcome_slug, active: row.active,
      createdAt: row.created_at, updatedAt: row.updated_at,
    });
  }

  // ------- Public memberships (plans, customer subs, purchase) -------
  // GET /api/customer/me — used by the header widget to render sign-in state.
  if (segs[0] === 'customer' && segs[1] === 'me' && method === 'GET') {
    const { getCurrentCustomer } = await import('@/lib/customer-auth');
    const customer = await getCurrentCustomer();
    if (!customer) return NextResponse.json({ customer: null }, { status: 200 });
    return NextResponse.json({ customer: {
      id: customer.id, name: customer.name || '', email: customer.email || '',
      phone: customer.phone || '', picture: customer.picture || '',
      walletBalance: customer.walletBalance || 0,
    } });
  }

  // PATCH /api/customer/me — self-service profile update (name/email), used
  // by the membership purchase flow to collect invoice details inline
  // instead of bouncing the customer to a separate account page.
  if (segs[0] === 'customer' && segs[1] === 'me' && method === 'PATCH') {
    const { getCurrentCustomer } = await import('@/lib/customer-auth');
    const customer = await getCurrentCustomer();
    if (!customer) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const name = typeof body.name === 'string' ? body.name.trim() : undefined;
    const email = typeof body.email === 'string' ? body.email.trim() : undefined;
    if (email !== undefined && email && !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: 'invalid_email' }, { status: 400 });
    }
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (email !== undefined) patch.email = email;
    if (Object.keys(patch).length > 0) {
      await supabase.from('customers').update(patch).eq('id', customer.id);
    }
    const { data: after } = await supabase.from('customers').select('*').eq('id', customer.id).maybeSingle();
    return NextResponse.json({ ok: true, customer: {
      id: after.id, name: after.name || '', email: after.email || '',
      phone: after.phone || '', picture: after.picture || '',
      walletBalance: Number(after.wallet_balance) || 0,
    } });
  }

  // ------- Customer Gift Cards (claim / list) -------
  if (segs[0] === 'customer' && segs[1] === 'giftcards') {
    const { getCurrentCustomer } = await import('@/lib/customer-auth');
    const customer = await getCurrentCustomer();

    // POST /api/customer/giftcards/claim  body { code, pin }
    if (segs[2] === 'claim' && method === 'POST') {
      if (!customer) return NextResponse.json({ error: 'auth_required' }, { status: 401 });
      const body = await req.json().catch(() => ({}));
      const code = String(body.code || '').trim().toUpperCase();
      const pin  = String(body.pin  || '').trim();
      if (!code || !pin) return NextResponse.json({ error: 'code_and_pin_required' }, { status: 400 });
      const { data: gc } = await supabase.from('giftcards').select('*').eq('code', code).maybeSingle();
      if (!gc)             return NextResponse.json({ error: 'not_found' }, { status: 404 });
      if (gc.pin && gc.pin !== pin) return NextResponse.json({ error: 'invalid_pin' }, { status: 403 });
      if (gc.status !== 'active')   return NextResponse.json({ error: `card_${gc.status}` }, { status: 400 });
      if (gc.expires_at && new Date(gc.expires_at).getTime() < Date.now()) return NextResponse.json({ error: 'expired' }, { status: 400 });
      if (gc.claimed_by_customer_id && gc.claimed_by_customer_id !== customer.id) {
        return NextResponse.json({ error: 'already_claimed' }, { status: 400 });
      }
      await supabase.from('giftcards').update({
        claimed_by_customer_id: customer.id, claimed_at: new Date().toISOString(),
      }).eq('id', gc.id);
      const { data: after } = await supabase.from('giftcards').select('*').eq('id', gc.id).single();
      const { pin: _p, data, ...rest } = after;
      return NextResponse.json({ ok: true, giftcard: {
        ...data, id: rest.id, code: rest.code, balance: rest.balance, status: rest.status,
        claimedByCustomerId: rest.claimed_by_customer_id, claimedAt: rest.claimed_at, expiresAt: rest.expires_at,
        createdAt: rest.created_at, updatedAt: rest.updated_at,
      } });
    }

    // GET /api/customer/giftcards → all cards owned by this customer
    if (segs.length === 2 && method === 'GET') {
      if (!customer) return NextResponse.json({ error: 'auth_required' }, { status: 401 });
      const { data: rows } = await supabase.from('giftcards').select('*').eq('claimed_by_customer_id', customer.id).order('created_at', { ascending: false });
      return NextResponse.json((rows || []).map(({ pin, data, ...r }) => ({
        ...data, id: r.id, code: r.code, balance: r.balance, status: r.status,
        claimedByCustomerId: r.claimed_by_customer_id, claimedAt: r.claimed_at, expiresAt: r.expires_at,
        createdAt: r.created_at, updatedAt: r.updated_at,
      })));
    }
  }

  // ------- Unified Pricing Engine — POST /api/pricing/quote -------
  // Body: { therapies:[{slug}], customerId?, phone?, branchId?, atIso?,
  //         membershipSubscriptionId?, walletUseInr?, couponCode?,
  //         giftCardCode?, giftCardPin? }
  // Returns { lines, baseSubtotalInr, discounts:{membership,wallet,coupon,giftCard},
  //           payableInr, currency, errors[] }
  // Pure calculator — no DB writes. Safe to call as often as needed.
  if (segs[0] === 'pricing' && segs[1] === 'quote' && method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const { computeQuote } = await import('@/lib/pricing');
    const quote = await computeQuote({
      therapies:  Array.isArray(body.therapies) ? body.therapies : [],
      customerId: body.customerId || null,
      phone:      body.phone      || null,
      branchId:   body.branchId   || null,
      atIso:      body.atIso      || null,
      membershipSubscriptionId: body.membershipSubscriptionId || null,
      walletUseInr:             Number(body.walletUseInr) || 0,
      couponCode:               body.couponCode  || null,
      giftCardCode:             body.giftCardCode|| null,
      giftCardPin:              body.giftCardPin || null,
      guests:                   Math.max(1, Number(body.guests) || 1),
      children:                 Math.max(0, Math.min(3, Number(body.children) || 0)),
    });
    return NextResponse.json(quote);
  }

  // ------- Coupons (validate at checkout) -------
  if (segs[0] === 'coupons' && segs[1] === 'validate' && method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const { getByCode, validateCoupon } = await import('@/lib/coupons');
    const coupon = await getByCode(body.code || '');
    if (!coupon) return NextResponse.json({ ok: false, error: 'not_found', message: 'Coupon code is invalid.' }, { status: 200 });
    // Resolve every phone the caller might be identified by — direct input,
    // linked customer record, and normalise formatting (strip +91, spaces).
    const phones = new Set();
    const addPhone = (p) => {
      if (!p) return;
      const raw = String(p).trim();
      if (raw) phones.add(raw);
      const digits = raw.replace(/\D/g, '');
      if (digits) phones.add(digits);
      if (digits.length > 10) phones.add(digits.slice(-10));
    };
    addPhone(body.phone);
    if (body.customerId) {
      const { data: cust } = await supabase.from('customers').select('phone').eq('id', body.customerId).maybeSingle();
      if (cust?.phone) addPhone(cust.phone);
    }
    // Count non-cancelled prior bookings by customerId OR any known phone.
    let customerBookingsCount = 0;
    const ors = [];
    if (body.customerId) ors.push(`customer_id.eq.${body.customerId}`);
    if (phones.size > 0) ors.push(`contact_phone.in.(${[...phones].join(',')})`);
    if (ors.length > 0) {
      const { count } = await supabase.from('bookings').select('id', { count: 'exact', head: true })
        .neq('status', 'cancelled').or(ors.join(','));
      customerBookingsCount = count || 0;
    }
    const result = await validateCoupon(coupon, {
      subtotalInr: Number(body.subtotalInr) || 0,
      therapies:   Array.isArray(body.therapies) ? body.therapies : [],
      branchId:    body.branchId || null,
      customerId:  body.customerId || null,
      customerBookingsCount,
    });
    return NextResponse.json(result);
  }

  if (segs[0] === 'memberships') {
    // GET /api/memberships → all active plans (public catalog)
    if (segs.length === 1 && method === 'GET') {
      const { data: rows } = await supabase.from('memberships').select('*').neq('active', false);
      const docs = (rows || [])
        .map((r) => ({ ...r.plan, id: r.id, slug: r.slug, name: r.name, active: r.active, createdAt: r.created_at, updatedAt: r.updated_at }))
        .sort((a, b) => (Number(a.order) || 100) - (Number(b.order) || 100) || (Number(a.price) || 0) - (Number(b.price) || 0));
      return NextResponse.json(docs);
    }
    // GET /api/memberships/:slug → one plan by slug OR id
    if (segs.length === 2 && method === 'GET') {
      let query = supabase.from('memberships').select('*').neq('active', false);
      query = UUID_RE.test(segs[1]) ? query.or(`slug.eq.${segs[1]},id.eq.${segs[1]}`) : query.eq('slug', segs[1]);
      const { data: row } = await query.maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      return NextResponse.json({ ...row.plan, id: row.id, slug: row.slug, name: row.name, active: row.active, createdAt: row.created_at, updatedAt: row.updated_at });
    }
    // POST /api/memberships/purchase → { planId, paymentMethod:'online'|'offline', razorpayPaymentId? }
    // For online path, the caller has already completed a Razorpay checkout via a
    // pre-purchase order (see /api/payments/create-membership-order below).
    if (segs[1] === 'purchase' && method === 'POST') {
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
      {
        // Memberships open up only after a guest has booked at least once.
        const { hasBookedBefore } = await import('@/lib/membership-eligibility');
        if (!(await hasBookedBefore(customer))) {
          return NextResponse.json({ error: 'first_visit_required', message: 'Memberships open up after your first visit. Book any experience to unlock them.' }, { status: 403 });
        }
      }
      // Memberships tie to an invoice-worthy customer record — require name +
      // email on file before we activate anything. The customer detail page
      // shows a "Complete your profile" CTA when this check would fail.
      const hasProfile = Boolean(customer?.name?.trim()) && Boolean(customer?.email?.trim());
      if (!hasProfile) {
        return NextResponse.json({
          error: 'profile_incomplete',
          message: 'Please add your name and email to your profile before purchasing a membership.',
        }, { status: 422 });
      }
      const body = await req.json().catch(() => ({}));
      if (!body.planId) return NextResponse.json({ error: 'plan_required' }, { status: 400 });
      // Online purchases MUST prove a real, signature-verified Razorpay
      // payment — never trust a bare "online" claim from the client, or
      // anyone could grant themselves an active (unpaid) membership.
      let paymentRef = null;
      if (body.paymentMethod === 'online') {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
          return NextResponse.json({ error: 'payment_proof_required' }, { status: 400 });
        }
        const valid = await rpVerifySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature });
        if (!valid) return NextResponse.json({ error: 'signature_mismatch' }, { status: 400 });
        paymentRef = razorpay_payment_id;
      }
      try {
        const { grantSubscription } = await import('@/lib/memberships');
        const sub = await grantSubscription({
          customerId: customer.id,
          planId: body.planId,
          payment: { method: body.paymentMethod || 'offline', ref: paymentRef },
        });
        return NextResponse.json({ ok: true, subscription: sub });
      } catch (e) {
        return NextResponse.json({ error: e.message || 'purchase_failed' }, { status: 400 });
      }
    }
  }

  // POST /api/payments/create-membership-order → { planId }
  // Mints a Razorpay order for a membership plan's price, for the client to
  // open Checkout against. On success, /api/memberships/purchase is called
  // with the resulting razorpay_order_id/payment_id/signature, which are
  // verified server-side before the subscription is actually activated.
  if (segs[0] === 'payments' && segs[1] === 'create-membership-order' && method === 'POST') {
    const { getCurrentCustomer } = await import('@/lib/customer-auth');
    const customer = await getCurrentCustomer();
    if (!customer) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
    {
      // Memberships open up only after a guest has booked at least once.
      const { hasBookedBefore } = await import('@/lib/membership-eligibility');
      if (!(await hasBookedBefore(customer))) {
        return NextResponse.json({ error: 'first_visit_required', message: 'Memberships open up after your first visit. Book any experience to unlock them.' }, { status: 403 });
      }
    }
    const body = await req.json().catch(() => ({}));
    if (!body.planId) return NextResponse.json({ error: 'plan_required' }, { status: 400 });
    if (!(await razorpayIsConfigured())) {
      return NextResponse.json({ error: 'razorpay_not_configured' }, { status: 503 });
    }
    const { data: planRow } = await supabase.from('memberships').select('*').eq('id', body.planId).maybeSingle();
    if (!planRow) return NextResponse.json({ error: 'plan_not_found' }, { status: 404 });
    const price = Number(planRow.plan?.price) || 0;
    if (price <= 0) return NextResponse.json({ error: 'invalid_plan_price' }, { status: 400 });
    try {
      const order = await rpCreateOrder({
        amountPaise: Math.round(price * 100),
        currency: 'INR',
        receipt: `MEM-${String(body.planId).slice(0, 24)}`,
        notes: { planId: body.planId, planName: planRow.name, customerId: customer.id },
      });
      const keyId = await getPublicKeyId();
      return NextResponse.json({ order: { id: order.id, amount: order.amount, currency: order.currency }, keyId });
    } catch (e) {
      console.error('razorpay membership order create failed', e);
      return NextResponse.json({ error: 'razorpay_error', details: String(e?.message || e) }, { status: 502 });
    }
  }

  // ------- Customer subscriptions (signed-in) -------
  if (segs[0] === 'customer' && segs[1] === 'subscriptions') {
    const { getCurrentCustomer } = await import('@/lib/customer-auth');
    const { toSubscription } = await import('@/lib/db-mappers');
    let customer = await getCurrentCustomer();
    // Staff booking from /admin/bookings/new: a signed-in admin checks a
    // customer's eligible memberships with ?customerId= (eligibility only).
    const asCustomerId = segs[2] === 'eligible' ? new URL(req.url).searchParams.get('customerId') : null;
    if (asCustomerId && UUID_RE.test(asCustomerId)) {
      const { getCurrentUser } = await import('@/lib/auth');
      if (await getCurrentUser().catch(() => null)) customer = { id: asCustomerId };
    }
    if (!customer) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
    if (segs.length === 2 && method === 'GET') {
      const { data: rows } = await supabase.from('member_subscriptions').select('*').eq('customer_id', customer.id).order('starts_at', { ascending: false });
      return NextResponse.json((rows || []).filter((r) => !r.data?.createdInError).map(toSubscription));
    }
    // Membership-aware booking: return subscriptions that cover the requested
    // therapies + branch, still active, with remaining sessions. Used by the
    // booking flow to render the "Use my membership" toggle.
    if (segs.length === 3 && segs[2] === 'eligible' && method === 'GET') {
      const u = new URL(req.url);
      const therapies = (u.searchParams.get('therapies') || '')
        .split(',').map((s) => s.trim()).filter(Boolean);
      const branchId  = u.searchParams.get('branchId') || null;
      const atIso     = u.searchParams.get('atIso') || null;
      const sessionMode = u.searchParams.get('sessionMode') || null;
      const floatMin  = Number(u.searchParams.get('floatDurationMin')) || null;
      const guests    = Number(u.searchParams.get('guests')) || 1;
      const children  = Number(u.searchParams.get('children')) || 0;
      const lines = therapies.map((slug) => ({ slug, sessionMode, durationMin: slug === 'float-therapy' ? floatMin : null }));

      const { checkPlanVisit, sessionsForBooking, visitShortfall, visitBalances } = await import('@/lib/plan-visit');
      const { validateForBooking } = await import('@/lib/memberships');
      const { data: activeRows } = await supabase.from('member_subscriptions').select('*')
        .eq('customer_id', customer.id).eq('status', 'active').order('expires_at', { ascending: true });
      const active = (activeRows || []).map(toSubscription);

      const results = [];
      for (const sub of active) {
        // A sub is "eligible" only if it covers EVERY selected therapy AND
        // has enough sessions (or is unlimited/wallet).
        const perTherapy = [];
        // Package plans cover one exact visit (therapies, Solo/Couple, float length).
        const visit = checkPlanVisit(sub.planSnapshot, { lines, guests, children });
        if (visit && !visit.ok) continue;
        let allOk = true;
        for (const t of therapies) {
          const r = await validateForBooking({
            subscription: sub, therapySlug: t, branchId, atIso,
          });
          perTherapy.push({ therapySlug: t, ...r });
          if (!r.ok) allOk = false;
        }
        // For 'sessions' plans, ensure enough sessions are left for this booking
        // (package plans: one left of each booked therapy).
        const plan = sub.planSnapshot || {};
        const willConsume = sessionsForBooking(plan, visit ? visit.keys.length : therapies.length);
        if (visit) {
          for (const t of visitShortfall(sub, visit.keys)) {
            allOk = false;
            perTherapy.push({ therapySlug: t, ok: false, reason: 'no_sessions_remaining' });
          }
        } else if (plan.type === 'sessions' && (sub.sessionsRemaining || 0) < willConsume) {
          allOk = false;
          perTherapy.push({ therapySlug: '*', ok: false, reason: 'insufficient_sessions_for_journey' });
        }
        if (allOk) {
          results.push({ subscription: { ...sub, therapyBalances: visitBalances(sub) }, perTherapy, willConsume });
        }
      }
      // Frozen plans aren't usable, but say so instead of hiding them silently.
      const { data: frozenRows } = await supabase.from('member_subscriptions').select('*')
        .eq('customer_id', customer.id).eq('status', 'frozen');
      const frozen = (frozenRows || []).map(toSubscription)
        .filter((sub) => {
          const plan = sub.planSnapshot || {};
          const visit = checkPlanVisit(plan, { lines, guests, children });
          if (visit) return visit.ok;
          const covers = Array.isArray(plan.applicableTherapies) && plan.applicableTherapies.length
            ? therapies.every((t) => plan.applicableTherapies.includes(t)) : true;
          return covers;
        })
        .map((sub) => ({ id: sub.id, name: sub.planSnapshot?.name || sub.planName || 'Your membership' }));
      return NextResponse.json({ therapies, eligible: results, frozen });
    }
    const sid = segs[2];
    if (sid && segs[3] === 'usage' && method === 'GET') {
      // Verify ownership via the subscription row (membership_usage has no
      // customer_id column of its own), then list its usage.
      const { data: subRow } = await supabase.from('member_subscriptions').select('id').eq('id', sid).eq('customer_id', customer.id).maybeSingle();
      if (!subRow) return NextResponse.json([]);
      const { data: rows } = await supabase.from('membership_usage').select('*').eq('subscription_id', sid).order('consumed_at', { ascending: false }).limit(50);
      return NextResponse.json((rows || []).map((r) => ({
        ...r.data, id: r.id, subscriptionId: r.subscription_id, bookingId: r.booking_id,
        therapySlug: r.therapy_slug, consumedAt: r.consumed_at,
      })));
    }
    if (sid && segs[3] === 'freeze' && method === 'POST') {
      try {
        const { freezeSubscription } = await import('@/lib/memberships');
        const { data: sub } = await supabase.from('member_subscriptions').select('id').eq('id', sid).eq('customer_id', customer.id).maybeSingle();
        if (!sub) return NextResponse.json({ error: 'not_found' }, { status: 404 });
        // actor_id only accepts staff users; the customer is recorded in the reason.
        const after = await freezeSubscription({ subscriptionId: sid, actorId: null, reason: 'customer_freeze' });
        return NextResponse.json({ ok: true, subscription: after });
      } catch (e) { return NextResponse.json({ error: e.message || 'freeze_failed' }, { status: 400 }); }
    }
    if (sid && segs[3] === 'unfreeze' && method === 'POST') {
      try {
        const { unfreezeSubscription } = await import('@/lib/memberships');
        const { data: sub } = await supabase.from('member_subscriptions').select('id').eq('id', sid).eq('customer_id', customer.id).maybeSingle();
        if (!sub) return NextResponse.json({ error: 'not_found' }, { status: 404 });
        const after = await unfreezeSubscription({ subscriptionId: sid, actorId: null });
        return NextResponse.json({ ok: true, subscription: after });
      } catch (e) { return NextResponse.json({ error: e.message || 'unfreeze_failed' }, { status: 400 }); }
    }
  }

  // ------- Public scheduling engine (single source of truth) -------
  // Logged-in guest (if any), so the slot finders leave out times that clash
  // with their own other bookings that day — the same check booking create
  // runs (assertCrossServiceBuffer), which otherwise only fails at payment.
  const schedulingCustomer = async () => {
    try {
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      return await getCurrentCustomer();
    } catch { return null; }
  };
  if (segs[0] === 'scheduling' && segs[1] === 'slots' && method === 'GET') {
    const u = new URL(req.url);
    const therapies = (u.searchParams.get('therapies') || '').split(',').map((s) => s.trim()).filter(Boolean);
    const branchId = u.searchParams.get('branchId') || null;
    const date = u.searchParams.get('date');
    const sessionMode = u.searchParams.get('sessionMode') || null;
    const floatDurationMin = Number(u.searchParams.get('floatDurationMin')) || null;
    const guests = Math.max(1, Number(u.searchParams.get('guests')) || 1);
    const children = Math.max(0, Math.min(3, Number(u.searchParams.get('children')) || 0));
    if (therapies.length === 0) return NextResponse.json({ error: 'therapies_required' }, { status: 400 });
    if (!date) return NextResponse.json({ error: 'date_required' }, { status: 400 });
    const durationOverrides = floatDurationMin && therapies.includes('float-therapy')
      ? { 'float-therapy': floatDurationMin } : null;
    const { availableJourneySlots } = await import('@/lib/scheduling');
    const r = await availableJourneySlots({ therapySlugs: therapies, branchId, dateIso: date, sessionMode, durationOverrides, guests, children, customer: await schedulingCustomer() });
    return NextResponse.json(r || { groups: { morning: [], afternoon: [], evening: [] }, totalDurationMin: 0, totalVisitMin: 0 });
  }

  // Concierge-style recommender — returns Top N intelligently-ranked
  // complete wellness journeys based on the customer's preferred start time.
  //   ?therapies=slug1,slug2 &date=YYYY-MM-DD &preferred=HH:MM
  //   &branchId=... &sessionMode=single|couple &limit=3 &offset=0 &window=60
  if (segs[0] === 'scheduling' && segs[1] === 'recommendations' && method === 'GET') {
    const u = new URL(req.url);
    const therapiesQ = u.searchParams.get('therapies');
    const branchId   = u.searchParams.get('branchId') || null;
    const date       = u.searchParams.get('date');
    const preferred  = u.searchParams.get('preferred');
    const sessionMode= u.searchParams.get('sessionMode') || null;
    const limit      = Math.max(1, Math.min(12, Number(u.searchParams.get('limit')) || 3));
    const offset     = Math.max(0, Number(u.searchParams.get('offset')) || 0);
    const windowMin  = Math.max(15, Math.min(240, Number(u.searchParams.get('window')) || 60));
    if (!therapiesQ) return NextResponse.json({ error: 'therapies_required' }, { status: 400 });
    if (!date) return NextResponse.json({ error: 'date_required' }, { status: 400 });
    if (!preferred || !/^\d{2}:\d{2}$/.test(preferred)) {
      return NextResponse.json({ error: 'preferred_time_required', hint: 'HH:MM (24h)' }, { status: 400 });
    }
    // Semantic validation — reject values like "25:99" that pass the format regex.
    const [_ph, _pm] = preferred.split(':').map(Number);
    if (!Number.isInteger(_ph) || !Number.isInteger(_pm) || _ph < 0 || _ph > 23 || _pm < 0 || _pm > 59) {
      return NextResponse.json({ error: 'preferred_time_required', hint: 'HH:MM (24h)' }, { status: 400 });
    }
    const therapies = therapiesQ.split(',').map((s) => s.trim()).filter(Boolean);
    const floatDurationMin = Number(u.searchParams.get('floatDurationMin')) || null;
    const guests = Math.max(1, Number(u.searchParams.get('guests')) || 1);
    const children = Math.max(0, Math.min(3, Number(u.searchParams.get('children')) || 0));
    const durationOverrides = floatDurationMin && therapies.includes('float-therapy')
      ? { 'float-therapy': floatDurationMin } : null;
    const { recommendJourneys } = await import('@/lib/scheduling');
    const r = await recommendJourneys({
      therapySlugs: therapies, branchId, dateIso: date,
      preferredTime: preferred, windowMin, sessionMode, durationOverrides, guests, children, limit, startOffset: offset,
      customer: await schedulingCustomer(),
    });
    return NextResponse.json(r);
  }

  // Single-therapy slot list with optional 'after' cutoff. Used by the
  // manual-mode Wellness Journey planner to filter downstream therapy cards.
  if (segs[0] === 'scheduling' && segs[1] === 'therapy-slots' && method === 'GET') {
    const u = new URL(req.url);
    const therapy = u.searchParams.get('therapy');
    const branchId = u.searchParams.get('branchId') || null;
    const date = u.searchParams.get('date');
    const after = u.searchParams.get('after'); // 'HH:mm' local, exclusive
    const floatDurationMin = Number(u.searchParams.get('floatDurationMin')) || null;
    if (!therapy) return NextResponse.json({ error: 'therapy_required' }, { status: 400 });
    if (!date) return NextResponse.json({ error: 'date_required' }, { status: 400 });
    const durationOverrides = floatDurationMin && therapy === 'float-therapy'
      ? { 'float-therapy': floatDurationMin } : null;
    const { availableJourneySlots } = await import('@/lib/scheduling');
    // Headcount matters for shared rooms (Salt Cave: 7, or 3 with kids) —
    // without it a Couple / Group / Kids booking was offered part-full slots.
    const guests = Math.max(1, Number(u.searchParams.get('guests')) || 1);
    const children = Math.max(0, Math.min(3, Number(u.searchParams.get('children')) || 0));
    const r = await availableJourneySlots({ therapySlugs: [therapy], branchId, dateIso: date, durationOverrides, guests, children, customer: await schedulingCustomer() });
    if (!r) return NextResponse.json({ groups: { morning: [], afternoon: [], evening: [] }, totalDurationMin: 0, totalVisitMin: 0 });
    if (after) {
      const filt = (arr) => arr.filter((s) => s.time >= after);
      r.groups = {
        morning:   filt(r.groups.morning),
        afternoon: filt(r.groups.afternoon),
        evening:   filt(r.groups.evening),
      };
    }
    return NextResponse.json(r);
  }

  // ------- Public therapies (used by /therapies pages + booking flow) -------
  if (segs[0] === 'therapies') {
    if (segs.length === 1 && method === 'GET') {
      // Only publish therapies that are active AND online-bookable by default
      const { data: rows } = await supabase.from('therapies').select('*').neq('active', false)
        .order('is_system', { ascending: false }).order('name', { ascending: true });
      return NextResponse.json((rows || []).map(toTherapy));
    }
    if (segs.length === 2 && method === 'GET') {
      const { data: row } = await supabase.from('therapies').select('*, therapy_resources(resource_id)').eq('slug', segs[1]).neq('active', false).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      const rest = toTherapy(row);
      const resourceIds = (row.therapy_resources || []).map((tr) => tr.resource_id);
      // Attach linked resources by branch (public: only names & count, no ids)
      const { data: resources } = resourceIds.length
        ? await supabase.from('resources').select('branch_id').in('id', resourceIds)
        : { data: [] };
      const byBranch = {};
      for (const r of resources || []) {
        const bid = r.branch_id || 'default';
        byBranch[bid] = (byBranch[bid] || 0) + 1;
      }
      rest.resourceCountByBranch = byBranch;
      return NextResponse.json(rest);
    }
    // Slot availability: GET /api/therapies/:slug/slots?date=YYYY-MM-DD&branchId=…
    if (segs.length === 3 && segs[2] === 'slots' && method === 'GET') {
      const u = new URL(req.url);
      const date = u.searchParams.get('date');
      const branchId = u.searchParams.get('branchId') || null;
      if (!date) return NextResponse.json({ error: 'date_required' }, { status: 400 });
      const { daySlots } = await import('@/lib/scheduling');
      const slots = await daySlots({ therapySlug: segs[1], branchId, dateIso: date });
      return NextResponse.json({ slug: segs[1], date, branchId, slots });
    }
  }

  // ------- Customer wallet + referrals (session-cookie protected) -------
  if (segs[0] === 'customer' && (segs[1] === 'wallet' || segs[1] === 'referrals')) {
    const { getCurrentCustomer } = await import('@/lib/customer-auth');
    const c = await getCurrentCustomer();
    if (!c) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
    const { customerBalance, customerHistory, referralStats, issueReferralCode, getLoyaltyConfig } = await import('@/lib/loyalty');
    if (segs[1] === 'wallet' && method === 'GET') {
      const [balance, history, cfg] = await Promise.all([customerBalance(c.id), customerHistory(c.id, 30), getLoyaltyConfig(getSupabase())]);
      const redeemRate = cfg.redeemRate || 1;
      return NextResponse.json({ balance, balanceInr: Math.floor(balance * redeemRate), redeemRate, history });
    }
    if (segs[1] === 'referrals' && method === 'GET') {
      // Ensure customer has a code — issue one lazily on first fetch.
      await issueReferralCode(c.id).catch(() => {});
      return NextResponse.json(await referralStats(c.id));
    }
  }

  // ------- Customer auth (public phone + OTP) -------
  if (segs[0] === 'customer' && segs[1] === 'auth') {
    const { issueOtp, verifyOtp, upsertCustomerByPhone, upsertCustomerByEmail, signCustomerToken, setCustomerCookie, clearCustomerCookie, getCurrentCustomer } = await import('@/lib/customer-auth');

    if (segs[2] === 'request-otp' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      try {
        // Each OTP is a paid SMS, so guard against bots sending codes to
        // many numbers: Indian mobiles only (the SMS route is India-only),
        // reCAPTCHA, and a site-wide hourly cap on top of the 3-per-number
        // limit in issueOtp.
        const { normalizePhone } = await import('@/lib/customer-auth');
        const np = normalizePhone(body.phone);
        if (!np || !/^91[6-9][0-9]{9}$/.test(np)) return NextResponse.json({ error: 'invalid_phone' }, { status: 400 });
        const { captchaPassed } = await import('@/lib/api/enquiries');
        const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '';
        if ((await captchaPassed(body.captchaToken, ip, 'login_otp')) === false) {
          return NextResponse.json({ error: 'captcha_failed' }, { status: 400 });
        }
        const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
        const { count: recent } = await supabase.from('otp_codes').select('id', { count: 'exact', head: true }).gte('created_at', hourAgo);
        if ((recent || 0) >= OTP_MAX_PER_HOUR) return NextResponse.json({ error: 'otp_throttled' }, { status: 429 });
        const { phone, otp } = await issueOtp(np);
        // Try to send via WhatsApp; fall back to returning otp in LOCAL DEV
        // ONLY when not configured. This must never happen in production —
        // handing the code back in the API response lets anyone "verify"
        // as any phone number without ever owning it.
        // SMS (once the DLT template is approved) and WhatsApp, both when set up.
        const { smsReadyFor, sendSms } = await import('@/lib/notifications/mysmsmantra');
        const [smsOn, waConfigured] = await Promise.all([smsReadyFor('login_otp'), whatsappIsConfigured()]);
        if (smsOn || waConfigured) {
          const sends = [];
          // Record how the SMS went (never the code) so a failed send shows
          // up in the communications log with the provider's reason.
          if (smsOn) sends.push(sendSms({ to: phone, templateKey: 'login_otp', context: { code: otp } })
            .catch((e) => ({ queued: false, error: String(e?.message || e) }))
            .then(async (r) => {
              try {
                await supabase.from('communications').insert({
                  id: randomUUID(), customer_id: null, channel: 'sms', status: r.queued ? 'sent' : 'failed', created_at: new Date().toISOString(),
                  data: { event: 'login_otp', to: phone, providerRef: r.messageId || null, error: r.error || null, details: r.details ?? null },
                });
              } catch { /* logging must not block sign-in */ }
              return r.queued;
            }));
          if (waConfigured) {
            sends.push(sendWhatsappTemplate({
              to: phone,
              templateKey: 'otp_login',
              templateName: 'otp_login',
              languageCode: 'en',
              variables: { code: otp, minutes: '5' },
              orderedVariables: ['code', 'minutes'],
            }).then(() => true).catch(() => false));
          }
          await Promise.all(sends);
          return NextResponse.json({ ok: true, sent: true });
        }
        if (process.env.NODE_ENV !== 'production') {
          return NextResponse.json({ ok: true, sent: false, devOtp: otp });
        }
        return NextResponse.json({ error: 'otp_delivery_not_configured' }, { status: 503 });
      } catch (e) {
        return NextResponse.json({ error: String(e?.message || e) }, { status: 400 });
      }
    }

    if (segs[2] === 'verify-otp' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const result = await verifyOtp(body.phone, body.otp);
      if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
      const customer = await upsertCustomerByPhone(result.phone);
      if (customer.disabled) {
        return NextResponse.json({ ok: false, error: 'account_disabled' }, { status: 403 });
      }
      const token = await signCustomerToken({ sub: customer.id, phone: customer.phone });
      await setCustomerCookie(token);
      return NextResponse.json({ ok: true, customer: { id: customer.id, name: customer.name, phone: customer.phone } });
    }

    if (segs[2] === 'me' && method === 'GET') {
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
      return NextResponse.json({ customer });
    }

    if (segs[2] === 'logout' && (method === 'POST' || method === 'GET')) {
      await clearCustomerCookie();
      // Support both fetch() calls (JSON) and native <form action> submissions (redirect).
      if (method === 'GET' || req.headers.get('accept')?.includes('text/html')) {
        return NextResponse.redirect(new URL('/', req.url));
      }
      return NextResponse.json({ ok: true });
    }

    // ---- Google Sign-In (standard OAuth 2.0 authorization-code flow) ----
    // google-start: mint a CSRF `state`, stash it (plus an optional return
    // path, e.g. mid-booking-flow) in short-lived cookies, redirect to
    // Google's consent screen.
    if (segs[2] === 'google-start' && method === 'GET') {
      const { googleIsConfigured, buildGoogleAuthUrl } = await import('@/lib/google-auth');
      const origin = requestOrigin(req);
      if (!googleIsConfigured()) {
        return NextResponse.redirect(new URL('/account/login?error=google_not_configured', origin));
      }
      const state = randomUUID();
      const res = NextResponse.redirect(buildGoogleAuthUrl({ origin, state }));
      res.cookies.set('sw_g_state', state, {
        httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 300,
      });
      // Optional return path (e.g. `/book?resume=1`) — only same-origin
      // relative paths are honoured, to prevent this becoming an open
      // redirect. google-callback reads this to bounce back to where the
      // customer started instead of always landing on /account.
      const returnTo = new URL(req.url).searchParams.get('return');
      if (returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//')) {
        res.cookies.set('sw_g_return', returnTo, {
          httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 300,
        });
      }
      return res;
    }

    // google-callback: Google redirects here with ?code&state. Verify state,
    // exchange the code directly with Google (server-to-server), upsert the
    // customer by verified email, and set the same sw_customer cookie the
    // OTP flow issues.
    if (segs[2] === 'google-callback' && method === 'GET') {
      const url = new URL(req.url);
      const origin = requestOrigin(req);
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const expectedState = req.cookies.get('sw_g_state')?.value;
      const returnTo = req.cookies.get('sw_g_return')?.value || '/account';
      const fail = (error) => {
        const res = NextResponse.redirect(new URL(`/account/login?error=${error}`, origin));
        res.cookies.delete('sw_g_state');
        res.cookies.delete('sw_g_return');
        return res;
      };
      if (url.searchParams.get('error')) return fail('google_denied');
      if (!code || !state || !expectedState || state !== expectedState) return fail('google_state_mismatch');
      try {
        const { exchangeGoogleCode } = await import('@/lib/google-auth');
        const profile = await exchangeGoogleCode({ code, origin });
        const customer = await upsertCustomerByEmail(profile.email, {
          name: profile.name,
          picture: profile.picture,
          source: 'google_signin',
        });
        if (customer.disabled) return fail('account_disabled');
        const token = await signCustomerToken({ sub: customer.id, email: customer.email, phone: customer.phone });
        await setCustomerCookie(token);
        const res = NextResponse.redirect(new URL(returnTo, origin));
        res.cookies.delete('sw_g_state');
        res.cookies.delete('sw_g_return');
        return res;
      } catch (e) {
        console.error('google-callback failed', e);
        return fail('google_signin_failed');
      }
    }
  }

  // ------- Public analytics config (only public IDs, no secrets) -------
  if (segs[0] === 'analytics-config' && segs.length === 1 && method === 'GET') {
    const { data: row } = await supabase.from('app_settings').select('value').eq('key', 'analytics').maybeSingle();
    const v = row?.value || {};
    return NextResponse.json({
      gtmId:        v.gtmId        || null,
      ga4Id:        v.ga4Id        || null,
      metaPixelId:  v.metaPixelId  || null,
      googleAdsId:  v.googleAdsId  || null,
      clarityId:    v.clarityId    || null,
    });
  }

  // ------- Bookings -------
  if (segs[0] === 'bookings') {
    // POST /api/bookings/checkout-draft — the guest reached the Confirm step
    // with everything filled in. Saved as an "abandoned checkout" (no slot
    // hold) until they book; see lib/abandoned-checkouts.js.
    // DELETE /api/bookings/checkout-draft/<id> — removed from their cart.
    if (segs[1] === 'checkout-draft') {
      const ac = await import('@/lib/abandoned-checkouts');
      if (method === 'DELETE' && segs[2]) { await ac.dismissCheckoutDraft(segs[2]); return NextResponse.json({ ok: true }); }
      if (method !== 'POST' || segs.length !== 2) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const customer = await getCurrentCustomer().catch(() => null);
      // Visitor kept only as a keyed hash; at most 10 new rows an hour each.
      const { createHmac } = await import('crypto');
      const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '';
      const ipHash = ip ? createHmac('sha256', process.env.SUPABASE_SECRET_KEY || '').update(ip).digest('hex').slice(0, 32) : null;
      if (ipHash && !body.id) {
        const { count } = await supabase.from('leads').select('id', { count: 'exact', head: true })
          .eq('source', ac.SOURCE).eq('data->>ipHash', ipHash).gte('created_at', new Date(Date.now() - 3600e3).toISOString());
        if ((count || 0) >= 10) return NextResponse.json({ error: 'too_many' }, { status: 429 });
      }
      const r = await ac.saveCheckoutDraft(body, { customerId: customer?.id || null, ipHash });
      if (r.error) return NextResponse.json({ error: r.error }, { status: 400 });
      return NextResponse.json({ ok: true, id: r.id });
    }

    // GET /api/bookings/pending — the signed-in customer's own unpaid
    // "cart" hold, if any. Powers the header cart badge so an abandoned
    // checkout is visible and resumable instead of silently blocking the
    // customer's next attempt with a confusing conflict error.
    if (segs[1] === 'pending' && segs.length === 2 && method === 'GET') {
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const { expireStalePendingBookings, PAYMENT_PENDING_EXPIRY_MIN } = await import('@/lib/booking-rules');
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ booking: null });
      await expireStalePendingBookings().catch(() => {});
      const { data: row } = await supabase.from('bookings').select('*')
        .eq('customer_id', customer.id).eq('status', 'payment_pending')
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (!row) return NextResponse.json({ booking: null });
      const full = await toBookingFull(supabase, row);
      return NextResponse.json({ booking: {
        id: full.id, ref: full.ref, outcomeLabel: full.outcomeLabel, therapyLabel: full.therapyLabel,
        slotDate: full.slotDate, slotTime: full.slotTime, total: full.total, contact: full.contact,
        createdAt: full.createdAt, expiresAt: new Date(new Date(full.createdAt).getTime() + PAYMENT_PENDING_EXPIRY_MIN * 60000).toISOString(),
      } });
    }
    if (segs.length === 1 && method === 'POST') {
      const body = await req.json();
      // Online payment requires a signed-in customer — receipts, refunds and
      // wallet credit all need to attach to a real account. The booking UI
      // already gates this client-side; this is the server-side backstop
      // against a direct API call bypassing it. Pay-at-visit stays guest-
      // friendly (staff-created bookings only ever use pay-at-visit anyway).
      if (body.payment === 'online' && !body.customerId) {
        return NextResponse.json({ error: 'login_required_for_online_payment' }, { status: 401 });
      }
      // Customers must accept the cancellation & reschedule policy before
      // paying (checkbox on the confirm step). Pay-at-visit is the staff
      // flow, where reception explains the policy in person.
      if (body.payment !== 'at-visit' && body.policyAccepted !== true) {
        return NextResponse.json({ error: 'policy_not_accepted', message: 'Please read and accept the cancellation & reschedule policy to continue.' }, { status: 400 });
      }
      const now = new Date();
      const yy = String(now.getFullYear()).slice(2);
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
      const ref = `SW-${yy}${mm}-${rand}`;

      // Attach a branchId. Prefer explicit body.branchId (staff picking a specific
      // branch), else fall back to the current branch cookie / default branch so
      // every booking is always scoped to somewhere.
      let branchId = body.branchId || null;
      if (!branchId) {
        try {
          const { getCurrentBranchFromCookies } = await import('@/lib/branches');
          const b = await getCurrentBranchFromCookies();
          branchId = b?.id || null;
        } catch { /* fall through */ }
      }
      // Resource allocation — build a journey plan and pick free resources
      // for EACH therapy in the sequence. If the selected slot is no longer
      // free (race with another customer's booking or a fresh calendar block),
      // return HTTP 409 with a small set of nearest suggestions so the client
      // can offer them inline without restarting the flow.
      let resourceId = null;
      let resourceName = null;
      let blockedFrom = null;
      let blockedTo = null;
      let schedule = null;
      let allocated = null; // allocateJourney result, for the post-insert slot check
      const bodyTherapies = Array.isArray(body.therapies) ? body.therapies : [];
      const therapySlugs = bodyTherapies.length > 0
        ? bodyTherapies.map((t) => t.slug).filter(Boolean)
        : (body.therapy ? [body.therapy] : []);
      // Per-therapy duration override (e.g. Float Tank's 60/90-min choice).
      // Accepted either per-line (body.therapies[].durationMin) or as a
      // top-level shorthand (body.floatDurationMin) for single-therapy bookings.
      const durationOverrides = {};
      for (const t of bodyTherapies) {
        if (t?.slug && Number(t.durationMin) > 0) durationOverrides[t.slug] = Number(t.durationMin);
      }
      if (Number(body.floatDurationMin) > 0 && therapySlugs.includes('float-therapy')) {
        durationOverrides['float-therapy'] = Number(body.floatDurationMin);
      }
      // Contact validation — email must match strict username@domain.tld
      // format (backend source of truth). Rejects bookings before we touch
      // any resource allocation.
      const contactEmail = String(body?.contact?.email || '').trim();
      if (contactEmail) {
        const { isValidEmail, EMAIL_INVALID_MESSAGE } = await import('@/lib/email-validation');
        if (!isValidEmail(contactEmail)) {
          return NextResponse.json({
            error: 'invalid_email', field: 'contact.email',
            message: EMAIL_INVALID_MESSAGE,
          }, { status: 400 });
        }
      }
      // Guest-count cap — e.g. Salt Cave max 7. Takes the STRICTEST cap
      // across only the SHARED-capacity therapies selected (max_capacity >
      // 1) — private, exclusive-lock therapies (capacity 1: Sauna, Red
      // Light, Cold Plunge, Float) don't consult guests in their own
      // availability check (see isResourceFree in lib/scheduling.js), so a
      // Salt Cave + Red Light combo should still allow up to 7 guests for
      // the Salt Cave leg rather than being capped at 1 by the private room.
      //
      // Children ride along on the same shared-capacity leg: max 3, and they
      // count toward the SAME total-heads cap as adults (e.g. 5 adults + 2
      // children = 7 heads, right at the Salt Cave's limit).
      const requestedGuests = Math.max(1, Number(body.guests) || 1);
      const requestedChildren = Math.max(0, Number(body.children) || 0);
      if (requestedChildren > 3) {
        return NextResponse.json({
          error: 'child_cap_exceeded',
          message: 'Up to 3 children can be admitted per booking.',
          meta: { maxChildren: 3 },
        }, { status: 400 });
      }
      if (therapySlugs.length > 0 && (requestedGuests > 2 || requestedChildren > 0)) {
        // Group (3+) and Kids bookings: one therapy on its own, within its
        // group / kids limits — see lib/group-booking.js.
        const { checkPartySize } = await import('@/lib/group-booking');
        const { data: partyRows } = await supabase.from('therapies').select('*').in('slug', therapySlugs);
        const bad = checkPartySize((partyRows || []).map(toTherapy), requestedGuests, requestedChildren);
        if (bad) return NextResponse.json(bad, { status: 400 });
      }
      if (therapySlugs.length > 0 && (requestedGuests > 1 || requestedChildren > 0)) {
        const { data: capDocs } = await supabase.from('therapies').select('slug, max_capacity').in('slug', therapySlugs);
        const strictestCap = (capDocs || []).reduce((min, t) => {
          const cap = Number(t.max_capacity);
          return cap > 1 ? Math.min(min, cap) : min;
        }, Infinity);
        if (Number.isFinite(strictestCap) && (requestedGuests + requestedChildren) > strictestCap) {
          return NextResponse.json({
            error: 'guest_cap_exceeded',
            message: `This selection allows up to ${strictestCap} people (adults + children) per booking.`,
            meta: { maxGuests: strictestCap },
          }, { status: 400 });
        }
      }
      // Float-tank session mode ('single' | 'couple'), optional
      const sessionMode = body.sessionMode || null;
      // Derive an ISO startAt: prefer explicit body.startAt, else compose from slotDate+slotTime.
      let startIso = body.startAt || null;
      if (!startIso && body.slotDate && body.slotTime) {
        startIso = `${body.slotDate}T${body.slotTime}:00+05:30`;
      }
      if (therapySlugs.length > 0 && startIso) {
        // Reject bookings whose slot has already passed. Prevents front-end
        // bypasses (stale state, direct API hits, etc.) from creating
        // past-date bookings.
        const startMs = new Date(startIso).getTime();
        if (!Number.isFinite(startMs) || startMs < Date.now()) {
          return NextResponse.json({ error: 'slot_in_past', reason: 'past_time' }, { status: 400 });
        }
        // Booking Rules gate — per-therapy lead time, next-day 9PM cutoff,
        // same-day 7PM cutoff. Same engine the frontend recommender uses.
        try {
          const { assertCanBook, assertCrossServiceBuffer, expireStalePendingBookings } = await import('@/lib/booking-rules');
          // Free up any resource/time slots still held by abandoned online
          // checkouts before checking this new attempt against them.
          await expireStalePendingBookings().catch(() => {});
          // A multi-therapy visit can have each leg land at its OWN
          // independent start time (manual mode lets the customer pick
          // non-contiguous slots per therapy — e.g. Infrared Sauna at 12:30,
          // Float at 16:00). Check lead-time/cutoff rules per leg against
          // that leg's own therapy and start, instead of taking the
          // strictest lead time across every selected therapy and checking
          // it only against the first leg's start (which would, e.g., hold
          // a 12:30 Infrared Sauna start to Float Therapy's 90-min lead).
          const planSteps = Array.isArray(body.plan) && body.plan.length > 0
            ? body.plan
            : [{ therapySlug: therapySlugs[0], from: startIso }];
          for (const step of planSteps) {
            const stepSlug = step.therapySlug || step.slug;
            if (!stepSlug || !step.from) continue;
            const stepCheck = await assertCanBook({ therapies: [stepSlug], startIso: step.from, branchId });
            if (!stepCheck.ok) {
              return NextResponse.json({
                error: stepCheck.code || 'booking_rule_violation',
                message: stepCheck.message,
                meta: stepCheck.meta || null,
              }, { status: 400 });
            }
          }
          // Cross-service transition buffer — enforce when this customer
          // already has another booking on the same IST day.
          const journeyEndForCross = body.visitToIso
            || body.slotEndAt
            || new Date(new Date(startIso).getTime() + 60 * 60000).toISOString();
          // Booking for someone else: customerId is the booker's account, not
          // the guest, so only the guest's own phone says who'd be double-
          // booked — matching on the booker blocked booking a friend into
          // the same time as the booker's own visit.
          const csCheck = await assertCrossServiceBuffer({
            therapies: therapySlugs,
            startIso,
            endIso: journeyEndForCross,
            customerId: body.bookedForOther ? null : body.customerId,
            phone: body?.contact?.phone,
          });
          if (!csCheck.ok) {
            return NextResponse.json({
              error: csCheck.code || 'cross_service_buffer',
              message: csCheck.message,
              meta: csCheck.meta || null,
            }, { status: 400 });
          }
        } catch (e) { console.error('assertCanBook failed', e); }
        try {
          const { allocateJourney, suggestNextAvailableSlots } = await import('@/lib/scheduling');
          const suppliedPlan = Array.isArray(body.plan) && body.plan.length > 0 ? body.plan : null;
          const r = await allocateJourney({ therapySlugs, branchId, startIso, sessionMode, durationOverrides, guests: requestedGuests, children: requestedChildren, plan: suppliedPlan });
          if (r.ok) {
            resourceId   = r.resourceId;
            resourceName = r.resourceName;
            blockedFrom  = r.blockedFrom;
            blockedTo    = r.blockedTo;
            schedule     = r.schedule;
            allocated    = r;
          } else {
            // Slot no longer available — do NOT create the booking. Suggest
            // alternatives so the customer can continue without restarting.
            const suggestions = await suggestNextAvailableSlots({
              therapySlugs, branchId, startIso, sessionMode, durationOverrides, guests: requestedGuests, children: requestedChildren, limit: 5,
            }).catch(() => []);
            return NextResponse.json({
              error: 'slot_unavailable',
              reason: r.reason || 'unavailable',
              suggestions,
            }, { status: 409 });
          }
        } catch (e) { console.error('allocateJourney failed', e); }
      }

      const bookingId = randomUUID();
      const doc = {
        id: bookingId,
        ref,
        // When and which version of the cancellation policy the guest accepted.
        policyAccepted: body.policyAccepted === true
          ? { at: new Date().toISOString(), version: String(body.policyVersion || '').slice(0, 20) || null }
          : null,
        outcome:      body.outcome      || null,
        outcomeLabel: body.outcomeLabel || null,
        therapy:      body.therapy      || null,
        therapyLabel: body.therapyLabel || null,
        sessionMode: sessionMode || null,
        slotDate:   body.slotDate   || null,
        slotTime:   body.slotTime   || null,
        // Use the ALLOCATED visit start (blockedFrom), not the raw requested
        // startIso — the scheduling engine may have shuffled/snapped the
        // actual first leg forward (e.g. Float Therapy rounding up to its
        // next fixed daily anchor), and startAt drives the customer-facing
        // date/time display plus the cancel/reschedule cutoff calculation,
        // so it must reflect what was actually booked.
        startAt:    blockedFrom     || startIso || null,
        guests:     body.guests     || 1,
        children:   requestedChildren,
        contact:    body.contact    || {},
        customerId: body.customerId || null,
        bookedForOther: !!body.bookedForOther,
        branchId,
        resourceId, resourceName, blockedFrom, blockedTo,
        payment:    body.payment    || 'at-visit',
        priceLine:  body.priceLine  || null,
        total:      body.total      || 0,
        pricingBreakdown: null,
        couponCode: null, couponId: null, couponDiscount: 0,
        // Finalized below, once the pricing engine has settled `payment`/`total`
        // (membership or wallet coverage can zero out an "online" payment).
        status:     'payment_pending',
        createdAt:  now.toISOString(),
      };
      const therapyLines = bodyTherapies.length > 0 ? bodyTherapies : (body.therapy ? [{ slug: body.therapy, label: body.therapyLabel, role: 'Primary' }] : []);

      // -----------------------------------------------------------------
      // UNIFIED PRICING ENGINE — single source of truth for booking totals
      // Order: Membership → Wallet → Coupon → GiftCard (rules confirmed 05-Aug-2026)
      // -----------------------------------------------------------------
      let quote = null;
      let membershipApplied = null;
      if (therapySlugs.length > 0) {
        try {
          const { computeQuote } = await import('@/lib/pricing');
          quote = await computeQuote({
            therapies:  therapySlugs.map((slug) => ({ slug, durationMin: durationOverrides[slug] || null, sessionMode })),
            customerId: doc.customerId,
            phone:      doc.contact?.phone || null,
            branchId,
            atIso:      startIso,
            guests:     requestedGuests,
            children:   requestedChildren,
            membershipSubscriptionId: body.membershipSubscriptionId || null,
            walletUseInr:             Number(body.walletUseInr) || 0,
            couponCode:               body.couponCode  || null,
            giftCardCode:             body.giftCardCode|| null,
            giftCardPin:              body.giftCardPin || null,
          });

          // If the client explicitly opted in to a membership and the quote
          // returned an error (not eligible / no sessions), surface it as 400.
          if (body.membershipSubscriptionId) {
            const memErr = (quote.errors || []).find((e) => e.step === 'membership');
            if (memErr && !quote.discounts?.membership) {
              return NextResponse.json({
                error: memErr.error || 'membership_not_eligible',
                ...memErr,
              }, { status: 400 });
            }
          }

          // Populate doc from the quote (server = source of truth, never trust client total).
          doc.total = quote.payableInr;
          doc.pricingBreakdown = {
            baseSubtotalInr: quote.baseSubtotalInr,
            lines:           quote.lines,
            discounts:       quote.discounts,
            payableInr:      quote.payableInr,
            currency:        quote.currency,
          };
          // Backwards-compatible coupon columns (used by admin UI + reports).
          if (quote.discounts?.coupon) {
            doc.couponCode     = quote.discounts.coupon.code;
            doc.couponId       = quote.discounts.coupon.couponId;
            doc.couponDiscount = quote.discounts.coupon.amountInr;
          }
          if (quote.discounts?.membership) {
            membershipApplied = {
              subscriptionId:  quote.discounts.membership.subscriptionId,
              planName:        quote.discounts.membership.planName,
              type:            quote.discounts.membership.type,
              sessionsConsumed:quote.discounts.membership.sessionsConsumed,
              coveredSlugs:    quote.discounts.membership.coveredSlugs,
              perVisit:        quote.discounts.membership.perVisit,
              visitKeys:       quote.discounts.membership.visitKeys || null,
            };
            doc.membershipSubscriptionId = membershipApplied.subscriptionId;
            doc.membershipApplied        = membershipApplied;
            if (doc.total === 0) {
              doc.payment   = 'membership';
              doc.priceLine = `Covered by "${membershipApplied.planName}"`;
            }
          }
          // Wallet-as-payment: when a wallet debit was applied and the payable
          // is now zero, mark the payment method 'wallet' so admins see it.
          if (quote.discounts?.wallet && doc.total === 0 && !membershipApplied) {
            doc.payment = 'wallet';
            doc.priceLine = 'Paid from wallet balance';
          }
        } catch (e) {
          console.error('pricing quote failed', e);
        }
      }

      // A booking only stays unconfirmed while it's actually waiting on a real
      // Razorpay charge. Cash/at-visit, membership-covered, and wallet-covered
      // (total zeroed out) bookings never go through checkout, so they're
      // confirmed immediately — nothing will ever "verify" them otherwise.
      // Referral code from a friend's /book?ref=CODE link — kept on the booking
      // and rewarded once the booking is confirmed (sendBookingConfirmation).
      // Booked by staff from /admin/bookings/new — recorded on the booking; only a
      // signed-in admin may switch the customer confirmation off.
      if (body.staffBooking) {
        const { getCurrentUser } = await import('@/lib/auth');
        const staff = await getCurrentUser().catch(() => null);
        if (staff) {
          doc.createdByStaff = { id: staff.id, name: staff.name || staff.email || '' };
          if (body.notify === false) doc.notifySkipped = true;
        }
      }
      const refCode = String(body.referralCode || '').trim().toUpperCase();
      if (/^[A-Z0-9-]{3,24}$/.test(refCode)) doc.referralCode = refCode;
      doc.status = (doc.payment === 'online' && doc.total > 0 && await razorpayIsConfigured())
        ? 'payment_pending'
        : 'confirmed';

      const usedKeys = ['id','ref','outcome','outcomeLabel','therapy','therapyLabel','sessionMode','slotDate','slotTime',
        'startAt','guests','contact','customerId','bookedForOther','branchId','resourceId','resourceName','blockedFrom',
        'blockedTo','payment','priceLine','total','pricingBreakdown','couponCode','couponId','couponDiscount','status','createdAt'];
      const { error: insertErr } = await supabase.from('bookings').insert({
        id: doc.id, ref: doc.ref, branch_id: doc.branchId, customer_id: doc.customerId, booked_for_other: doc.bookedForOther,
        outcome: doc.outcome, outcome_label: doc.outcomeLabel, session_mode: doc.sessionMode,
        contact_name: doc.contact?.name || '', contact_phone: doc.contact?.phone || '', contact_email: doc.contact?.email || '',
        start_at: doc.startAt, blocked_from: doc.blockedFrom, blocked_to: doc.blockedTo, guests: doc.guests,
        status: doc.status, payment: doc.payment, total: doc.total, pricing_breakdown: doc.pricingBreakdown,
        coupon_id: doc.couponId, coupon_code: doc.couponCode, coupon_discount: doc.couponDiscount,
        primary_resource_id: doc.resourceId, primary_resource_name: doc.resourceName,
        created_at: doc.createdAt, updated_at: doc.createdAt,
        data: { ...Object.fromEntries(Object.entries(doc).filter(([k]) => !usedKeys.includes(k))), slotDate: doc.slotDate, slotTime: doc.slotTime, priceLine: doc.priceLine,
          // The guest's "Anything we should know?" note (e.g. occasion add-ons) — contact columns hold only name/phone/email.
          ...(doc.contact?.notes ? { notes: String(doc.contact.notes).slice(0, 1000) } : {}) },
      });
      if (insertErr) {
        console.error('booking insert failed', insertErr);
        return NextResponse.json({ error: 'booking_insert_failed' }, { status: 500 });
      }
      // The customer's own booking: copy its phone/email onto their customer
      // record where that is still empty (e.g. staff added the customer with
      // only a name, then typed the contact details into the booking). Never
      // overwrites, and not for bookings made for someone else.
      if (doc.customerId && !doc.bookedForOther && (doc.contact?.phone || doc.contact?.email)) {
        try {
          const { data: cust } = await supabase.from('customers').select('phone, email').eq('id', doc.customerId).maybeSingle();
          // Placeholders staff type when the guest gives none (9999999999, dummy@dummy.com) stay on the booking only.
          const phone = String(doc.contact?.phone || '').trim();
          const email = String(doc.contact?.email || '').trim().toLowerCase();
          const realPhone = phone && !/^(\d)\1{9}$/.test(phone.replace(/\D/g, '').slice(-10));
          const realEmail = email && !/(dummy|example\.|^test@|noemail|no-email)/.test(email);
          const fill = {};
          if (cust && !cust.phone && realPhone) fill.phone = phone;
          if (cust && !cust.email && realEmail) fill.email = email;
          if (Object.keys(fill).length) {
            const { error: fillErr } = await supabase.from('customers').update({ ...fill, updated_at: new Date().toISOString() }).eq('id', doc.customerId);
            if (fillErr) console.error('customer contact fill failed', fillErr);
          }
        } catch (e) { console.error('customer contact fill failed', e); }
      }
      let pos = 0;
      for (const t of therapyLines) {
        if (!t?.slug) continue;
        await supabase.from('booking_therapies').insert({
          id: randomUUID(), booking_id: bookingId, therapy_slug: t.slug, label: t.label || null, role: t.role || null,
          duration_min: durationOverrides[t.slug] || t.durationMin || null, position: pos++,
        });
      }
      let spos = 0;
      for (const s of schedule || []) {
        if (!s?.resourceId || !s?.from || !s?.to) continue;
        await supabase.from('booking_schedule_items').insert({
          id: randomUUID(), booking_id: bookingId, therapy_slug: s.therapySlug || null, resource_id: s.resourceId,
          starts_at: s.from, ends_at: s.to, position: spos++,
        });
      }

      // Double-check the slot now that this booking holds it: another guest
      // may have booked the same slot in the same second (see
      // confirmSlotAfterInsert). If we lose, remove this booking before any
      // payment, wallet, coupon or membership step and offer other times.
      if (allocated?.journey && schedule?.length) {
        const { confirmSlotAfterInsert, suggestNextAvailableSlots } = await import('@/lib/scheduling');
        const held = await confirmSlotAfterInsert({
          bookingId, createdAt: doc.createdAt, journey: allocated.journey, therapies: allocated.therapies,
          schedule, branchId, sessionMode,
        }).catch((e) => { console.error('confirmSlotAfterInsert failed', e); return { ok: true }; });
        if (!held.ok) {
          const { error: delErr } = await supabase.from('bookings').delete().eq('id', bookingId);
          if (delErr) {
            console.error('slot race: delete failed, cancelling instead', delErr);
            await supabase.from('bookings').update({ status: 'cancelled', updated_at: new Date().toISOString(),
              data: { ...(doc || {}), cancelReason: 'slot_taken_same_moment' } }).eq('id', bookingId);
          }
          const suggestions = await suggestNextAvailableSlots({
            therapySlugs, branchId, startIso, sessionMode, durationOverrides, guests: requestedGuests, children: requestedChildren, limit: 5,
          }).catch(() => []);
          return NextResponse.json({ error: 'slot_unavailable', reason: held.reason || 'slot_taken', suggestions }, { status: 409 });
        }
      }

      // Phone sign-in accounts start with no name or email: fill them from
      // this booking's contact details (signed-in booker only, blanks only).
      if (!doc.bookedForOther && doc.customerId) {
        const { getCurrentCustomer: me, fillBlankProfile } = await import('@/lib/customer-auth');
        const signedIn = await me().catch(() => null);
        if (signedIn?.id === doc.customerId) {
          await fillBlankProfile(signedIn.id, doc.contact || {}).catch((e) => console.error('fillBlankProfile failed', e));
        }
      }

      // Commit wallet debit, gift card debit, and coupon redemption ledger.
      // Gift-card and coupon side effects apply even to guest bookings; only
      // the wallet debit requires a signed-in customer (gated internally).
      if (quote) {
        try {
          const { commitQuoteSideEffects } = await import('@/lib/pricing');
          await commitQuoteSideEffects({ quote, bookingId: doc.id, bookingRef: doc.ref, customerId: doc.customerId });
        } catch (e) { console.error('commitQuoteSideEffects failed', e); }
      }

      // If membership was applied, consume its sessions: one for the whole visit
      // on package plans, otherwise one per therapy in the journey.
      // We do this AFTER the booking insert so consumption is only recorded
      // once we actually own the slot (allocateJourney succeeded above).
      if (membershipApplied) {
        try {
          const { consumeForBooking, consumeVisitForBooking } = await import('@/lib/memberships');
          const { toSubscription } = await import('@/lib/db-mappers');
          const { visitBalances } = await import('@/lib/plan-visit');
          // Package plans: one of each booked therapy's own count, in one go.
          const usedFor = membershipApplied.perVisit ? (membershipApplied.visitKeys || []) : therapySlugs;
          if (membershipApplied.perVisit) {
            const { data: subRow } = await supabase.from('member_subscriptions').select('*').eq('id', membershipApplied.subscriptionId).maybeSingle();
            if (subRow) await consumeVisitForBooking({
              subscription: toSubscription(subRow), bookingId: doc.id, keys: usedFor, slugs: therapySlugs, branchId,
              atIso: startIso || new Date().toISOString(),
            });
          }
          // Re-fetch AFTER each consume so sessionsRemaining reflects prior calls.
          for (const t of membershipApplied.perVisit ? [] : usedFor) {
            const { data: subRow } = await supabase.from('member_subscriptions').select('*').eq('id', membershipApplied.subscriptionId).maybeSingle();
            if (!subRow) break;
            await consumeForBooking({
              subscription: toSubscription(subRow),
              bookingId: doc.id,
              therapySlug: t,
              branchId,
              atIso: startIso || new Date().toISOString(),
            });
          }
          // Session packs: tell the member what was used and what's left
          // (WhatsApp + email). Unlimited Salt Cave members get their update
          // every 15 days instead (lib/reminders.js runUnlimitedMembershipUpdates).
          const { data: after } = await supabase.from('member_subscriptions').select('*').eq('id', membershipApplied.subscriptionId).maybeSingle();
          const sub = after ? toSubscription(after) : null;
          if (sub && (sub.planSnapshot?.type || 'sessions') === 'sessions') {
            const n = usedFor.length;
            // Package plans: what's left of each therapy just booked, e.g. "Salt Therapy 11, Float Therapy 10".
            const bal = visitBalances(sub);
            const nameOf = (slug) => slug.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
            const remainingDetail = bal ? Object.entries(bal).map(([k, v]) => `${nameOf(k)} ${v}`).join(', ') : null;
            background(() => import('@/lib/notifications').then(({ emit, NOTIFY_EVENTS }) => emit(NOTIFY_EVENTS.MEMBERSHIP_SESSION_USED, {
              to: { phone: doc.contact?.phone, email: doc.contact?.email, name: doc.contact?.name },
              customerId: doc.customerId, bookingId: doc.id, branchId: doc.branchId,
              context: {
                name: doc.contact?.name || 'there', ref: doc.ref,
                plan: sub.planName || sub.planSnapshot?.name || 'Salt World',
                session: doc.therapyLabel || doc.outcomeLabel || '',
                usedLabel: `${n} session${n === 1 ? '' : 's'}`,
                remaining: bal ? Object.values(bal).reduce((a, v) => a + v, 0) : Math.max(0, Number(sub.sessionsRemaining) || 0),
                remainingDetail,
                expiresAt: sub.endAt,
              },
            })));
          }
        } catch (e) { console.error('consumeForBooking failed', e); }
      }

      // Loyalty: award earn points for signed-in customers.
      if (doc.customerId && Number(doc.total) > 0) {
        background(() => import('@/lib/loyalty').then(({ awardBookingEarn }) => awardBookingEarn({ customerId: doc.customerId, totalInr: doc.total, bookingRef: doc.ref })));
      }

      // Confirmation message only once the booking is actually confirmed. An
      // online booking waiting on Razorpay gets it from the payment verify /
      // webhook handler instead — never before the guest has paid.
      if (doc.status === 'confirmed') sendBookingConfirmation(doc);

      // Close any abandoned checkout this booking came from.
      background(() => import('@/lib/abandoned-checkouts').then(({ markCheckoutRecovered }) => markCheckoutRecovered({
        draftId: body.checkoutDraftId, customerId: doc.customerId, phone: doc.contact?.phone, bookingId: doc.id,
      })));

      doc.therapies = therapyLines;
      doc.schedule = schedule;
      return NextResponse.json(doc);
    }
    if (segs[1] && method === 'GET') {
      const { data: row } = await supabase.from('bookings').select('*').eq('id', segs[1]).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      return NextResponse.json(await toBookingFull(supabase, row));
    }

    // Customer books their own held sessions (sessions left on a booking to
    // use another day, lib/held-sessions.js) — same rules and room checks as
    // reception's rebook, no charge.
    //   POST /api/bookings/:id/held/rebook   body: { sessionIds, startAt, slotDate, slotTime, plan? }
    if (segs[1] && segs[2] === 'held' && segs[3] === 'rebook' && method === 'POST') {
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const { data: row } = await supabase.from('bookings').select('*').eq('id', segs[1]).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      // Same ownership as the account page: their customer id, or their phone on the booking.
      const owns = row.customer_id === customer.id || (customer.phone && row.contact_phone === customer.phone);
      if (!owns) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      if (['cancelled', 'payment_pending', 'expired'].includes(row.status)) return NextResponse.json({ error: `booking_${row.status}` }, { status: 400 });
      const body = await req.json().catch(() => ({}));
      const { rebookHeldSessions } = await import('@/lib/held-rebook');
      const r = await rebookHeldSessions({ supabase, row, sessionIds: body.sessionIds, body, createdBy: 'customer', background });
      if (!r.ok) return NextResponse.json({ error: r.code, ...(r.extra || {}) }, { status: r.status });
      return NextResponse.json({ ok: true, rebooked: { id: r.rebooked.id, ref: r.rebooked.ref, slotDate: r.rebooked.slotDate, slotTime: r.rebooked.slotTime } });
    }

    // Customer-initiated cancel / reschedule (cutoff enforced).
    //   POST /api/bookings/:id/cancel        body: { reason? }
    //   POST /api/bookings/:id/reschedule    body: { startAt, slotDate, slotTime, sessionMode? }
    if (segs[1] && segs[2] === 'cancel' && method === 'POST') {
      const bid = segs[1];
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const customer = await getCurrentCustomer();
      const { data: row } = await supabase.from('bookings').select('*').eq('id', bid).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      if (!customer || row.customer_id !== customer.id) {
        return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      }
      if (['cancelled', 'completed', 'no_show', 'in_session'].includes(row.status)) {
        return NextResponse.json({ error: `already_${row.status}` }, { status: 400 });
      }
      // An unpaid "cart" hold was never a confirmed appointment, so the
      // appointment cutoff window doesn't apply — the customer can always
      // drop it immediately to free the slot.
      if (row.status !== 'payment_pending') {
        const { assertCustomerCanMutate } = await import('@/lib/booking-rules');
        try {
          await assertCustomerCanMutate(toBooking(row), 'cancel');
        } catch (e) {
          return NextResponse.json({ error: 'cutoff_passed', cutoff: e.cutoff, rules: e.rules }, { status: 403 });
        }
      }
      const body = await req.json().catch(() => ({}));
      await supabase.from('bookings').update({
        status: 'cancelled', updated_at: new Date().toISOString(),
        data: { ...row.data, cancelledAt: new Date().toISOString(), cancelledBy: 'customer', cancelReason: body.reason || null,
          // Dropping an unpaid hold = the payment never went through.
          ...(row.status === 'payment_pending' ? { paymentFailed: true, paymentFailedAt: new Date().toISOString(), paymentFailureReason: row.data?.paymentFailureReason || 'Left before paying' } : {}) },
      }).eq('id', bid);
      const { data: after } = await supabase.from('bookings').select('*').eq('id', bid).single();
      const cancelledDoc = toBooking(after);
      import('@/lib/google-calendar').then(({ syncBookingSoon }) => syncBookingSoon(bid, background)).catch(() => {});
      const { refundCancelledBookingToWallet } = await import('@/lib/loyalty');
      const refund = await refundCancelledBookingToWallet({ booking: cancelledDoc }).catch((e) => { console.error('wallet refund on cancel failed', e); return null; });
      // Sessions booked from held ones go back to the original booking.
      const { returnHeldSessions } = await import('@/lib/held-rebook');
      const held = await returnHeldSessions(supabase, after).catch((e) => { console.error('return held sessions failed', e); return null; });
      // Membership sessions used for it go back on the plan.
      await import('@/lib/memberships').then(({ returnSessionsForBooking }) => returnSessionsForBooking(bid)).catch((e) => console.error('return membership sessions failed', e));
      // An unpaid hold being dropped was never a confirmed booking — no email.
      if (row.status !== 'payment_pending') {
        background(() => import('@/lib/booking-notices').then(({ notifyCancelled }) => notifyCancelled(cancelledDoc, { refundInr: refund?.amountInr || refund?.points || 0, held, cancelledBy: 'customer' })));
      }
      return NextResponse.json({ ok: true, booking: await toBookingFull(supabase, after) });
    }

    if (segs[1] && segs[2] === 'reschedule' && method === 'POST') {
      const bid = segs[1];
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const customer = await getCurrentCustomer();
      const { data: row } = await supabase.from('bookings').select('*').eq('id', bid).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      if (!customer || row.customer_id !== customer.id) {
        return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      }
      if (['cancelled', 'completed', 'no_show', 'in_session'].includes(row.status)) {
        return NextResponse.json({ error: `already_${row.status}` }, { status: 400 });
      }
      const doc = await toBookingFull(supabase, row);
      const { assertCustomerCanMutate } = await import('@/lib/booking-rules');
      try {
        await assertCustomerCanMutate(doc, 'reschedule');
      } catch (e) {
        return NextResponse.json({ error: 'cutoff_passed', cutoff: e.cutoff, rules: e.rules }, { status: 403 });
      }
      const body = await req.json().catch(() => ({}));
      let newStart = body.startAt || null;
      if (!newStart && body.slotDate && body.slotTime) newStart = `${body.slotDate}T${body.slotTime}:00+05:30`;
      if (!newStart) return NextResponse.json({ error: 'startAt_required' }, { status: 400 });
      const therapySlugs = (doc.therapies || []).map((t) => t.slug).filter(Boolean);
      // A plan-paid visit keeps its Solo/Couple: switching here would be free.
      const sessionMode = (doc.payment === 'membership' ? null : body.sessionMode) || doc.sessionMode || null;
      // An explicit per-leg plan (from the "auto build" recommendation picker)
      // pins the exact journey the customer saw — same as booking creation —
      // instead of re-deriving whichever order allocateJourney judges best for
      // that candidate start, which could pick a different order than the one
      // actually shown/clicked when a start time has more than one bookable
      // sequence.
      const suppliedPlan = Array.isArray(body.plan) && body.plan.length > 0 ? body.plan : null;
      // Preserve any per-therapy duration override from the original booking
      // (e.g. a 90-min Float session) — reschedule must not silently revert
      // it to the therapy's default duration.
      const durationOverrides = {};
      for (const t of (doc.therapies || [])) {
        if (t?.slug && Number(t.durationMin) > 0) durationOverrides[t.slug] = Number(t.durationMin);
      }
      // Booking-rules gate — reject reschedules that would violate lead time
      // or cutoff windows. Checked PER STEP against that step's own therapy
      // and actual time (same as booking creation) — not once against every
      // selected therapy using the worst-case lead time, which would wrongly
      // reject journeys where a stricter-lead-time therapy (e.g. Float) isn't
      // the first leg.
      {
        const { assertCanBook } = await import('@/lib/booking-rules');
        const planSteps = suppliedPlan || [{ therapySlug: therapySlugs[0], from: newStart }];
        for (const step of planSteps) {
          const stepSlug = step.therapySlug || step.slug;
          if (!stepSlug || !step.from) continue;
          const rc = await assertCanBook({ therapies: [stepSlug], startIso: step.from, branchId: doc.branchId });
          if (!rc.ok) {
            return NextResponse.json({
              error: rc.code || 'booking_rule_violation',
              message: rc.message, meta: rc.meta || null,
            }, { status: 400 });
          }
        }
      }
      const { allocateJourney, suggestNextAvailableSlots } = await import('@/lib/scheduling');
      const rescheduleGuests = Math.max(1, Number(doc.guests) || 1);
      const rescheduleChildren = Math.max(0, Number(doc.children) || 0);
      const r = await allocateJourney({ therapySlugs, branchId: doc.branchId, startIso: newStart, excludeBookingId: bid, sessionMode, durationOverrides, guests: rescheduleGuests, children: rescheduleChildren, plan: suppliedPlan });
      if (!r.ok) {
        const suggestions = await suggestNextAvailableSlots({ therapySlugs, branchId: doc.branchId, startIso: newStart, sessionMode, durationOverrides, guests: rescheduleGuests, children: rescheduleChildren, limit: 5 }).catch(() => []);
        return NextResponse.json({ error: 'slot_unavailable', reason: r.reason, suggestions }, { status: 409 });
      }
      // Store the ALLOCATED visit start (blockedFrom), not the raw requested
      // newStart — same reasoning as booking creation: the actual first leg
      // may have snapped forward (e.g. Float's fixed daily anchors), and
      // start_at drives both the customer-facing date/time display and the
      // cancel/reschedule cutoff calculation.
      await supabase.from('bookings').update({
        start_at: r.blockedFrom || newStart, session_mode: sessionMode,
        primary_resource_id: r.resourceId, primary_resource_name: r.resourceName,
        blocked_from: r.blockedFrom, blocked_to: r.blockedTo, updated_at: new Date().toISOString(),
        data: { ...row.data, slotDate: body.slotDate || newStart.slice(0, 10), slotTime: body.slotTime || newStart.slice(11, 16), rescheduledAt: new Date().toISOString(), rescheduledBy: 'customer' },
      }).eq('id', bid);
      await supabase.from('booking_schedule_items').delete().eq('booking_id', bid);
      let spos = 0;
      for (const s of r.schedule || []) {
        await supabase.from('booking_schedule_items').insert({
          id: randomUUID(), booking_id: bid, therapy_slug: s.therapySlug || null, resource_id: s.resourceId,
          starts_at: s.from, ends_at: s.to, position: spos++,
        });
      }
      const { data: after } = await supabase.from('bookings').select('*').eq('id', bid).single();
      const rescheduled = await toBookingFull(supabase, after);
      background(() => import('@/lib/booking-notices').then(({ notifyRescheduled }) => notifyRescheduled(rescheduled)));
      import('@/lib/google-calendar').then(({ syncBookingSoon }) => syncBookingSoon(rescheduled?.id, background)).catch(() => {});
      return NextResponse.json({ ok: true, booking: rescheduled });
    }

    // Customer self-service Solo -> Couple conversion (same date/time, pay
    // the price difference online). See lib/session-mode-upgrade.js.
    //   GET  /api/bookings/:id/session-mode-quote
    //   POST /api/bookings/:id/session-mode/order    -> { order, keyId, diffInr }
    //   POST /api/bookings/:id/session-mode/verify    body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
    if (segs[1] && segs[2] === 'session-mode-quote' && method === 'GET') {
      const bid = segs[1];
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const customer = await getCurrentCustomer();
      const { data: row } = await supabase.from('bookings').select('customer_id').eq('id', bid).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      if (!customer || row.customer_id !== customer.id) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      const { quoteSessionModeUpgrade } = await import('@/lib/session-mode-upgrade');
      const q = await quoteSessionModeUpgrade(bid);
      if (!q.ok) return NextResponse.json({ eligible: false, reason: q.error });
      return NextResponse.json({ eligible: true, diffInr: q.diffInr, newTotalInr: q.newTotalInr });
    }
    if (segs[1] && segs[2] === 'session-mode' && segs[3] === 'order' && method === 'POST') {
      const bid = segs[1];
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const customer = await getCurrentCustomer();
      const { data: row } = await supabase.from('bookings').select('customer_id').eq('id', bid).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      if (!customer || row.customer_id !== customer.id) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      const { createSessionModeUpgradeOrder } = await import('@/lib/session-mode-upgrade');
      const r = await createSessionModeUpgradeOrder(bid);
      if (!r.ok) return NextResponse.json({ error: r.error, details: r.details }, { status: r.error === 'razorpay_not_configured' ? 503 : 400 });
      return NextResponse.json({ order: r.order, keyId: r.keyId, diffInr: r.diffInr });
    }
    if (segs[1] && segs[2] === 'session-mode' && segs[3] === 'verify' && method === 'POST') {
      const bid = segs[1];
      const { getCurrentCustomer } = await import('@/lib/customer-auth');
      const customer = await getCurrentCustomer();
      const { data: row } = await supabase.from('bookings').select('customer_id').eq('id', bid).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      if (!customer || row.customer_id !== customer.id) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      const body = await req.json().catch(() => ({}));
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
      }
      const { verifySessionModeUpgrade } = await import('@/lib/session-mode-upgrade');
      const r = await verifySessionModeUpgrade({ bookingId: bid, razorpay_order_id, razorpay_payment_id, razorpay_signature });
      if (!r.ok) return NextResponse.json({ error: r.error, reason: r.reason }, { status: r.error === 'conversion_failed_after_payment' ? 409 : 400 });
      const { data: after2 } = await supabase.from('bookings').select('*').eq('id', bid).single();
      return NextResponse.json({ ok: true, booking: await toBookingFull(supabase, after2) });
    }
  }

  // ------- Post-session combo upgrade, guest side (lib/combo-upgrade.js) -------
  // Reached from the private link in the WhatsApp offer — the signed token
  // stands in for a login (many bookings have no customer account).
  //   GET  /api/combo-upgrade/:token          -> booking summary, options, held sessions
  //   POST /api/combo-upgrade/:token/order    { key } -> Razorpay order
  //   POST /api/combo-upgrade/:token/verify   { key, razorpay_order_id, razorpay_payment_id, razorpay_signature }
  //   POST /api/combo-upgrade/:token/rebook   { sessionIds, startAt | slotDate+slotTime, plan? }
  if (segs[0] === 'combo-upgrade' && segs[1]) {
    const cu = await import('@/lib/combo-upgrade');
    const bid = cu.bookingIdFromToken(segs[1]);
    if (!bid) return NextResponse.json({ error: 'invalid_link' }, { status: 404 });
    const supabase = getSupabase();

    if (segs.length === 2 && method === 'GET') {
      const q = await cu.quoteComboUpgrade(supabase, bid);
      if (!q.ok) return NextResponse.json({ error: 'invalid_link' }, { status: 404 });
      const b = q.booking;
      return NextResponse.json({
        firstName: String(b.contact?.name || '').trim().split(/\s+/)[0] || '',
        ref: b.ref, sessionMode: b.sessionMode === 'couple' ? 'couple' : 'single', guests: b.guests, children: b.children || 0,
        startAt: b.startAt, therapies: (b.therapies || []).map((t) => ({ slug: t.slug, label: t.label, durationMin: t.durationMin || null })),
        eligible: !q.blocker, reason: q.blocker, options: q.options, window: q.window,
        upgrade: b.comboUpgrade ? { slugs: b.comboUpgrade.slugs, payInr: b.comboUpgrade.payInr, at: b.comboUpgrade.at } : null,
        heldSessions: (b.heldSessions || []).filter((h) => h.fromComboUpgrade)
          .map((h) => ({ id: h.id, slug: h.slug, label: h.label, durationMin: h.durationMin, status: h.status, expiresAt: h.expiresAt, rebookedRef: h.rebookedRef || null })),
      });
    }

    if (segs[2] === 'order' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const q = await cu.quoteComboUpgrade(supabase, bid);
      if (!q.ok || q.blocker) return NextResponse.json({ error: q.blocker || q.error }, { status: 400 });
      const opt = q.options.find((o) => o.key === body.key);
      if (!opt) return NextResponse.json({ error: 'option_not_available' }, { status: 400 });
      const { createOrder, razorpayIsConfigured, getPublicKeyId } = await import('@/lib/razorpay');
      if (!(await razorpayIsConfigured())) return NextResponse.json({ error: 'razorpay_not_configured' }, { status: 503 });
      let order;
      try {
        order = await createOrder({ amountPaise: opt.payInr * 100, currency: 'INR', receipt: `${q.booking.ref}-combo`.slice(0, 24),
          notes: { bookingId: bid, kind: 'combo_upgrade', key: opt.key } });
      } catch (e) {
        return NextResponse.json({ error: 'razorpay_error', details: String(e?.message || e) }, { status: 502 });
      }
      await supabase.from('booking_payments').insert({
        id: randomUUID(), booking_id: bid, provider: 'razorpay', provider_order_id: order.id, amount: order.amount,
        status: 'created', created_at: new Date().toISOString(), raw: { kind: 'combo_upgrade', key: opt.key, payInr: opt.payInr, currency: order.currency },
      });
      return NextResponse.json({ order: { id: order.id, amount: order.amount, currency: order.currency }, keyId: await getPublicKeyId(), payInr: opt.payInr,
        prefill: { name: q.booking.contact?.name || '', email: q.booking.contact?.email || '', contact: q.booking.contact?.phone || '' } });
    }

    if (segs[2] === 'verify' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
      const { data: rec } = await supabase.from('booking_payments').select('*').eq('booking_id', bid).eq('provider_order_id', razorpay_order_id).maybeSingle();
      if (!rec || rec.raw?.kind !== 'combo_upgrade') return NextResponse.json({ error: 'payment_record_not_found' }, { status: 400 });
      if (rec.status === 'verified') return NextResponse.json({ ok: true, alreadyApplied: true });
      const nowIso = new Date().toISOString();
      const { verifySignature } = await import('@/lib/razorpay');
      if (!(await verifySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature }))) {
        await supabase.from('booking_payments').update({ status: 'signature_failed', provider_payment_id: razorpay_payment_id, updated_at: nowIso }).eq('id', rec.id);
        return NextResponse.json({ error: 'signature_mismatch' }, { status: 400 });
      }
      const r = await cu.applyComboUpgrade(supabase, { bookingId: bid, key: rec.raw.key, method: 'online', provider: 'razorpay', paymentId: razorpay_payment_id, by: 'customer' });
      if (!r.ok) {
        // Paid but can't apply (e.g. reception upgraded it meanwhile) — kept
        // for reception to sort out; the payment is on file.
        await supabase.from('booking_payments').update({ status: 'paid_unapplied', provider_payment_id: razorpay_payment_id, updated_at: nowIso,
          raw: { ...rec.raw, failReason: r.error } }).eq('id', rec.id);
        return NextResponse.json({ error: 'upgrade_failed_after_payment', reason: r.error }, { status: 409 });
      }
      await supabase.from('booking_payments').update({ status: 'verified', provider_payment_id: razorpay_payment_id, updated_at: nowIso }).eq('id', rec.id);
      return NextResponse.json({ ok: true });
    }

    if (segs[2] === 'rebook' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const { data: row } = await supabase.from('bookings').select('*').eq('id', bid).maybeSingle();
      if (!row) return NextResponse.json({ error: 'invalid_link' }, { status: 404 });
      // Guests can only book the sessions their combo upgrade added.
      const mine = new Set((row.data?.heldSessions || []).filter((h) => h.fromComboUpgrade).map((h) => h.id));
      const ids = Array.isArray(body.sessionIds) ? body.sessionIds : [];
      if (!ids.length || ids.some((x) => !mine.has(x))) return NextResponse.json({ error: 'invalid_sessions' }, { status: 400 });
      const { rebookHeldSessions } = await import('@/lib/held-rebook');
      const r = await rebookHeldSessions({ supabase, row, sessionIds: ids, body, createdBy: 'customer', background });
      if (!r.ok) return NextResponse.json({ error: r.code, ...(r.extra || {}) }, { status: r.status });
      return NextResponse.json({ ok: true, rebooked: { ref: r.rebooked.ref, slotDate: r.rebooked.slotDate, slotTime: r.rebooked.slotTime } });
    }
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  // ------- Public booking rules (used by customer portal to decide affordance) -------
  if (segs[0] === 'booking-rules' && method === 'GET') {
    const { loadBookingRules } = await import('@/lib/booking-rules');
    const rules = await loadBookingRules();
    return NextResponse.json(rules);
  }

  // ------- Public calendar blocks (read-only, used by client UI hints) -------
  if (segs[0] === 'calendar-blocks' && method === 'GET') {
    const u = new URL(req.url);
    const from = u.searchParams.get('from');
    const to = u.searchParams.get('to');
    const branchId = u.searchParams.get('branchId') || null;
    const { listBlocks } = await import('@/lib/calendar-blocks');
    const blocks = await listBlocks({ from, to, branchId });
    return NextResponse.json({ blocks });
  }

  // ------- Products (public storefront catalog) -------
  if (segs[0] === 'products' && method === 'GET') {
    const { toProduct } = await import('@/lib/db-mappers');
    if (segs.length === 1) {
      const u = new URL(req.url);
      const categoryId = u.searchParams.get('categoryId');
      let query = supabase.from('products').select('*').eq('active', true).order('created_at', { ascending: true });
      if (categoryId) query = query.eq('category_id', categoryId);
      const { data: rows } = await query;
      return NextResponse.json((rows || []).map(toProduct));
    }
    // Detail by slug (stored in data.slug — `products` has no slug column).
    const slugOrId = segs[1];
    let row = null;
    if (UUID_RE.test(slugOrId)) {
      ({ data: row } = await supabase.from('products').select('*').eq('id', slugOrId).eq('active', true).maybeSingle());
    } else {
      ({ data: row } = await supabase.from('products').select('*').eq('data->>slug', slugOrId).eq('active', true).maybeSingle());
    }
    if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    return NextResponse.json(toProduct(row));
  }

  if (segs[0] === 'product-categories' && method === 'GET') {
    const { toProductCategory } = await import('@/lib/db-mappers');
    const { data: rows } = await supabase.from('product_categories').select('*').eq('active', true).order('created_at', { ascending: true });
    return NextResponse.json((rows || []).map(toProductCategory));
  }

  // ------- Orders (product checkout) -------
  if (segs[0] === 'orders') {
    const { toOrder } = await import('@/lib/db-mappers');
    const { getCurrentCustomer } = await import('@/lib/customer-auth');

    // Signed-in customer's own order history — mirrors GET /api/bookings/mine.
    if (segs[1] === 'mine' && method === 'GET') {
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const { data: rows } = await supabase.from('orders').select('*').eq('customer_id', customer.id).order('created_at', { ascending: false });
      return NextResponse.json((rows || []).map(toOrder));
    }

    if (segs.length === 1 && method === 'POST') {
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'login_required' }, { status: 401 });

      const body = await req.json().catch(() => ({}));
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) return NextResponse.json({ error: 'cart_empty' }, { status: 400 });
      const shippingAddress = body.shippingAddress || {};
      if (!shippingAddress.line1 || !shippingAddress.city || !shippingAddress.pincode) {
        return NextResponse.json({ error: 'shipping_address_required' }, { status: 400 });
      }

      // Price and validate stock server-side — never trust client-sent prices.
      const productIds = items.map((it) => it.productId).filter(Boolean);
      const { data: productRows } = await supabase.from('products').select('*').in('id', productIds).eq('active', true);
      const byId = Object.fromEntries((productRows || []).map((r) => [r.id, r]));
      let subtotal = 0;
      const lineItems = [];
      for (const it of items) {
        const p = byId[it.productId];
        const qty = Math.max(1, Number(it.qty) || 1);
        if (!p) return NextResponse.json({ error: 'product_unavailable', meta: { productId: it.productId } }, { status: 400 });
        if (Number(p.stock) < qty) {
          return NextResponse.json({ error: 'out_of_stock', message: `${p.name} — only ${p.stock} left`, meta: { productId: p.id, stock: p.stock } }, { status: 409 });
        }
        const price = Number(p.price) || 0;
        subtotal += price * qty;
        lineItems.push({ productId: p.id, name: p.name, price, qty });
      }

      const now = new Date();
      const yy = String(now.getFullYear()).slice(2);
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
      const ref = `ORD-${yy}${mm}-${rand}`;
      const id = randomUUID();
      const discount = 0;
      const shippingFee = 0; // free shipping for now — see route.js "Orders" section comment
      const total = subtotal - discount + shippingFee;

      const { error: orderInsertErr } = await supabase.from('orders').insert({
        id, ref, customer_id: customer.id,
        contact_name: body.contact?.name || customer.name || '',
        contact_phone: body.contact?.phone || customer.phone || '',
        contact_email: body.contact?.email || customer.email || '',
        shipping_address: shippingAddress,
        subtotal, discount, total, status: 'payment_pending',
        data: {},
        created_at: now.toISOString(), updated_at: now.toISOString(),
      });
      if (orderInsertErr) {
        console.error('order insert failed', orderInsertErr);
        return NextResponse.json({ error: 'order_create_failed' }, { status: 500 });
      }
      await import('@/lib/customer-auth').then(({ fillBlankProfile }) => fillBlankProfile(customer.id, body.contact || {}))
        .catch((e) => console.error('fillBlankProfile failed', e));
      for (const li of lineItems) {
        const { error: itemErr } = await supabase.from('order_items').insert({
          id: randomUUID(), order_id: id, product_id: li.productId, name: li.name, price: li.price, qty: li.qty,
          data: {}, created_at: now.toISOString(),
        });
        if (itemErr) {
          console.error('order_items insert failed', itemErr);
          await supabase.from('orders').delete().eq('id', id);
          return NextResponse.json({ error: 'order_create_failed' }, { status: 500 });
        }
      }
      // Reserve stock immediately so two customers can't both buy the last unit
      // while this one is still on the payment screen. Only runs once the
      // order + its items are confirmed persisted above.
      for (const li of lineItems) {
        await supabase.from('products').update({ stock: byId[li.productId].stock - li.qty }).eq('id', li.productId);
      }

      const { data: row } = await supabase.from('orders').select('*').eq('id', id).single();
      const order = toOrder(row);
      order.items = lineItems;
      return NextResponse.json(order);
    }

    const oid = segs[1];
    if (oid && segs.length === 2 && method === 'GET') {
      const { data: row } = await supabase.from('orders').select('*').eq('id', oid).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      const customer = await getCurrentCustomer();
      if (!customer || customer.id !== row.customer_id) {
        return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      }
      const { data: itemRows } = await supabase.from('order_items').select('*').eq('order_id', oid).order('created_at', { ascending: true });
      const order = toOrder(row);
      order.items = (itemRows || []).map((it) => ({ productId: it.product_id, name: it.name, price: Number(it.price), qty: it.qty }));
      return NextResponse.json(order);
    }

    // Cancel a still-unpaid order — releases the reserved stock, same shape as
    // the booking cart's "Remove" affordance.
    if (oid && segs[2] === 'cancel' && method === 'POST') {
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const { data: row } = await supabase.from('orders').select('*').eq('id', oid).maybeSingle();
      if (!row || row.customer_id !== customer.id) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      if (row.status !== 'payment_pending') return NextResponse.json({ error: 'order_not_cancellable' }, { status: 409 });
      const { data: itemRows } = await supabase.from('order_items').select('*').eq('order_id', oid);
      for (const it of itemRows || []) {
        const { data: p } = await supabase.from('products').select('stock').eq('id', it.product_id).maybeSingle();
        if (p) await supabase.from('products').update({ stock: p.stock + it.qty }).eq('id', it.product_id);
      }
      await supabase.from('orders').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', oid);
      return NextResponse.json({ ok: true });
    }
  }

  // ------- Gifts (experience or cash-amount gift cards, self-serve purchase) -------
  if (segs[0] === 'gifts') {
    const { toGiftcard } = await import('@/lib/db-mappers');
    const { getCurrentCustomer } = await import('@/lib/customer-auth');
    const genGiftCode = () => {
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const pick = (n) => Array.from({ length: n }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
      return `SW-${pick(4)}-${pick(4)}`;
    };
    const { MIN_GIFT_AMOUNT: MIN_CASH_AMOUNT } = await import('@/lib/gift-designs');

    if (segs[1] === 'mine' && method === 'GET') {
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const { data: rows } = await supabase.from('giftcards').select('*').eq('data->>purchasedByCustomerId', customer.id).order('created_at', { ascending: false });
      return NextResponse.json((rows || []).map(toGiftcard));
    }

    if (segs.length === 1 && method === 'POST') {
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'login_required' }, { status: 401 });
      const body = await req.json().catch(() => ({}));
      const kind = body.kind === 'cash' ? 'cash' : 'experience';
      const from = { name: body.from?.name || customer.name || '', phone: body.from?.phone || customer.phone || '', email: body.from?.email || customer.email || '' };
      const to = { name: body.to?.name || '', phone: body.to?.phone || '', email: body.to?.email || '' };
      if (!from.name) return NextResponse.json({ error: 'sender_name_required' }, { status: 400 });

      let amount, extra = {};
      if (kind === 'experience') {
        const { getOutcome } = await import('@/lib/outcomes');
        const outcome = getOutcome(body.outcomeSlug);
        if (!outcome) return NextResponse.json({ error: 'invalid_experience' }, { status: 400 });
        // Same "pick one or several therapies" picker as /book — only allow
        // slugs that actually belong to this outcome's protocol, and price
        // it exactly like a real booking would be (same engine, same rules,
        // e.g. shared-capacity guest pricing for Salt Cave).
        const allowedSlugs = new Set((outcome.protocol?.therapies || []).map((t) => t.slug));
        const requestedSlugs = Array.isArray(body.therapies) ? body.therapies.filter((s) => allowedSlugs.has(s)) : [];
        if (requestedSlugs.length === 0) return NextResponse.json({ error: 'therapies_required' }, { status: 400 });
        const guests = Math.max(1, Math.min(2, Number(body.guests) || 1));
        const { computeQuote } = await import('@/lib/pricing');
        // Same line inputs the gift page quotes with (GiftPurchaseClient):
        // Couple = couple matrix price + 90-min Float. Slugs alone priced
        // every Couple gift at the Solo line rate (Couple Float ₹3,000).
        const sessionMode = guests > 1 ? 'couple' : 'single';
        // Float length picked on the gift page (90 recommended); older
        // clients sent none: Couple 90, Solo 60 as before.
        const floatDurationMin = [60, 90].includes(Number(body.floatDurationMin)) ? Number(body.floatDurationMin) : (guests > 1 ? 90 : 60);
        const quote = await computeQuote({
          therapies: requestedSlugs.map((slug) => ({
            slug, sessionMode, durationMin: slug.includes('float') ? floatDurationMin : undefined,
          })),
          guests,
        });
        amount = Math.round(quote.payableInr);
        if (!amount) return NextResponse.json({ error: 'experience_not_giftable' }, { status: 400 });
        extra = {
          outcomeSlug: outcome.slug, outcomeTitle: outcome.title || outcome.name || outcome.slug,
          therapies: quote.lines.map((l) => ({ slug: l.slug, name: l.name })),
          guests,
          ...(requestedSlugs.some((s) => s.includes('float')) ? { floatDurationMin } : {}),
        };
      } else {
        amount = Math.round(Number(body.amount));
        if (!Number.isFinite(amount) || amount < MIN_CASH_AMOUNT) {
          return NextResponse.json({ error: 'amount_too_low', message: `Minimum gift amount is ₹${MIN_CASH_AMOUNT}.`, meta: { min: MIN_CASH_AMOUNT } }, { status: 400 });
        }
      }

      const id = randomUUID();
      const code = genGiftCode();
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      const now = new Date();
      const expiresAt = new Date(now); expiresAt.setFullYear(expiresAt.getFullYear() + 1);
      const row = {
        id, code, pin, balance: amount, status: 'payment_pending',
        claimed_by_customer_id: null, claimed_at: null, expires_at: expiresAt.toISOString(),
        created_at: now.toISOString(), updated_at: now.toISOString(),
        data: {
          kind, amount, from, to, message: body.message || '', designId: body.designId || 'halite', occasion: body.occasion || '',
          purchasedByCustomerId: customer.id, ...extra,
        },
      };
      const { error } = await supabase.from('giftcards').insert(row);
      if (error) { console.error('giftcard insert failed', error); return NextResponse.json({ error: 'gift_create_failed' }, { status: 500 }); }
      return NextResponse.json(toGiftcard(row));
    }

    const gid = segs[1];
    if (gid && segs.length === 2 && method === 'GET') {
      const { data: row } = await supabase.from('giftcards').select('*').eq('id', gid).maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      const customer = await getCurrentCustomer();
      if (!customer || customer.id !== row.data?.purchasedByCustomerId) {
        return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      }
      return NextResponse.json(toGiftcard(row));
    }

    // Sender can add/update recipient details any time after purchase — "buy
    // now, surprise them later" per the product brief.
    if (gid && segs.length === 2 && method === 'PATCH') {
      const customer = await getCurrentCustomer();
      if (!customer) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const { data: row } = await supabase.from('giftcards').select('*').eq('id', gid).maybeSingle();
      if (!row || row.data?.purchasedByCustomerId !== customer.id) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      const body = await req.json().catch(() => ({}));
      const to = { ...(row.data?.to || {}), ...(body.to || {}) };
      const message = body.message !== undefined ? body.message : row.data?.message;
      await supabase.from('giftcards').update({
        data: { ...row.data, to, message }, updated_at: new Date().toISOString(),
      }).eq('id', gid);
      const { data: after } = await supabase.from('giftcards').select('*').eq('id', gid).single();
      return NextResponse.json(toGiftcard(after));
    }
  }

  // ------- Payments (Razorpay) -------
  if (segs[0] === 'payments') {
    // Public status check for the checkout button.
    if (segs[1] === 'status' && method === 'GET') {
      const configured = await razorpayIsConfigured();
      const keyId = configured ? await getPublicKeyId() : null;
      return NextResponse.json({ configured, keyId });
    }

    // Create Razorpay order. Body: { bookingId, amountPaise, notes? }
    if (segs[1] === 'create-order' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const { bookingId, orderId, giftCardId, amountPaise, notes } = body;
      if (!bookingId && !orderId && !giftCardId) return NextResponse.json({ error: 'bookingId_required' }, { status: 400 });
      const amt = Number(amountPaise);
      if (!Number.isFinite(amt) || amt <= 0) {
        return NextResponse.json({ error: 'invalid_amount' }, { status: 400 });
      }

      let receiptRef, notFoundError, notPayableError, ownerCustomerId, table, matchId;
      if (giftCardId) {
        table = 'giftcards'; matchId = giftCardId;
        const { data: g } = await supabase.from('giftcards').select('id, code, status, data').eq('id', giftCardId).maybeSingle();
        if (!g) return NextResponse.json({ error: 'gift_not_found' }, { status: 404 });
        if (g.status !== 'payment_pending') return NextResponse.json({ error: 'gift_not_payable' }, { status: 409 });
        receiptRef = g.code; ownerCustomerId = g.data?.purchasedByCustomerId;
      } else if (orderId) {
        table = 'orders'; matchId = orderId;
        const { data: o } = await supabase.from('orders').select('id, ref, customer_id, status, data').eq('id', orderId).maybeSingle();
        if (!o) return NextResponse.json({ error: 'order_not_found' }, { status: 404 });
        if (o.status !== 'payment_pending') return NextResponse.json({ error: 'order_not_payable' }, { status: 409 });
        receiptRef = o.ref; ownerCustomerId = o.customer_id;
      } else {
        table = 'bookings'; matchId = bookingId;
        const { data: booking } = await supabase.from('bookings').select('id, ref, customer_id, status').eq('id', bookingId).maybeSingle();
        if (!booking) return NextResponse.json({ error: 'booking_not_found' }, { status: 404 });
        // Only ever open checkout against a booking that's still actually
        // awaiting payment — blocks re-ordering against someone else's
        // booking, and against a booking that's already paid, cancelled, or
        // auto-expired (e.g. a stale "resume payment" tab reopened late).
        if (booking.status !== 'payment_pending') {
          return NextResponse.json({ error: 'booking_not_payable' }, { status: 409 });
        }
        receiptRef = booking.ref; ownerCustomerId = booking.customer_id;
      }
      if (ownerCustomerId) {
        const { getCurrentCustomer } = await import('@/lib/customer-auth');
        const customer = await getCurrentCustomer();
        if (!customer || customer.id !== ownerCustomerId) {
          return NextResponse.json({ error: 'forbidden' }, { status: 403 });
        }
      }

      if (!(await razorpayIsConfigured())) {
        return NextResponse.json({ error: 'razorpay_not_configured' }, { status: 503 });
      }

      let rpOrder;
      try {
        rpOrder = await rpCreateOrder({
          amountPaise: Math.round(amt),
          currency: 'INR',
          receipt: receiptRef || matchId.slice(0, 24),
          notes: { [giftCardId ? 'giftCardId' : orderId ? 'orderId' : 'bookingId']: matchId, ref: receiptRef, ...(notes || {}) },
        });
      } catch (e) {
        console.error('razorpay order create failed', e);
        return NextResponse.json({ error: 'razorpay_error', details: String(e?.message || e) }, { status: 502 });
      }

      if (giftCardId) {
        const { data: cur } = await supabase.from('giftcards').select('data').eq('id', giftCardId).single();
        await supabase.from('giftcards').update({
          data: { ...cur?.data, paymentAttempt: { razorpayOrderId: rpOrder.id, amount: rpOrder.amount, status: 'created', createdAt: new Date().toISOString() } },
        }).eq('id', giftCardId);
      } else if (orderId) {
        // No dedicated `order_payments` audit table (kept schema-light) —
        // the in-flight Razorpay order id lives on orders.data, checked
        // back against on verify-signature below.
        const { data: cur } = await supabase.from('orders').select('data').eq('id', orderId).single();
        await supabase.from('orders').update({
          data: { ...cur?.data, paymentAttempt: { razorpayOrderId: rpOrder.id, amount: rpOrder.amount, status: 'created', createdAt: new Date().toISOString() } },
        }).eq('id', orderId);
      } else {
        await supabase.from('booking_payments').insert({
          id: randomUUID(), booking_id: bookingId, provider: 'razorpay', provider_order_id: rpOrder.id,
          amount: rpOrder.amount, status: 'created', created_at: new Date().toISOString(),
          raw: { currency: rpOrder.currency },
        });
      }

      const keyId = await getPublicKeyId();
      return NextResponse.json({ order: { id: rpOrder.id, amount: rpOrder.amount, currency: rpOrder.currency }, keyId });
    }

    // Verify signature after Checkout success
    if (segs[1] === 'verify-signature' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const { bookingId, orderId, giftCardId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
      if ((!bookingId && !orderId && !giftCardId) || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json({ success: false, error: 'missing_fields' }, { status: 400 });
      }
      const nowIso = new Date().toISOString();

      if (giftCardId) {
        const { data: giftRow } = await supabase.from('giftcards').select('*').eq('id', giftCardId).maybeSingle();
        const attempt = giftRow?.data?.paymentAttempt;
        if (!giftRow || !attempt || attempt.razorpayOrderId !== razorpay_order_id) {
          return NextResponse.json({ success: false, error: 'payment_record_not_found' }, { status: 404 });
        }
        const valid = await rpVerifySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature });
        if (!valid) {
          await supabase.from('giftcards').update({
            data: { ...giftRow.data, paymentAttempt: { ...attempt, status: 'signature_failed', verifiedAt: nowIso } },
          }).eq('id', giftCardId);
          return NextResponse.json({ success: false, error: 'signature_mismatch' }, { status: 400 });
        }
        await supabase.from('giftcards').update({
          status: 'active',
          data: { ...giftRow.data, paymentAttempt: { ...attempt, status: 'verified', verifiedAt: nowIso }, payment: { method: 'razorpay', paymentId: razorpay_payment_id, verifiedAt: nowIso } },
          updated_at: nowIso,
        }).eq('id', giftCardId);

        const gd = giftRow.data || {};
        const giftTitle = gd.kind === 'experience'
          ? `${gd.outcomeTitle} — ${(gd.therapies || []).map((t) => t.name).join(' + ')}`
          : 'Gift card';
        background(() => import('@/lib/notifications').then(({ emit, NOTIFY_EVENTS }) =>
          emit(NOTIFY_EVENTS.GIFT_CARD_PURCHASED, {
            to: { email: gd.from?.email, phone: gd.from?.phone },
            customerId: gd.purchasedByCustomerId || null,
            context: {
              name: gd.from?.name || 'there', toName: gd.to?.name || '',
              giftTitle, amount: giftRow.balance, code: giftRow.code, pin: giftRow.pin, giftId: giftCardId,
              expiresAt: giftRow.expires_at ? new Date(giftRow.expires_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
            },
          })
        ));

        return NextResponse.json({ success: true });
      }

      if (orderId) {
        const { data: orderRow } = await supabase.from('orders').select('*').eq('id', orderId).maybeSingle();
        const attempt = orderRow?.data?.paymentAttempt;
        if (!orderRow || !attempt || attempt.razorpayOrderId !== razorpay_order_id) {
          return NextResponse.json({ success: false, error: 'payment_record_not_found' }, { status: 404 });
        }
        const valid = await rpVerifySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature });
        if (!valid) {
          await supabase.from('orders').update({
            data: { ...orderRow.data, paymentAttempt: { ...attempt, status: 'signature_failed', verifiedAt: nowIso } },
          }).eq('id', orderId);
          return NextResponse.json({ success: false, error: 'signature_mismatch' }, { status: 400 });
        }
        await supabase.from('orders').update({
          status: 'paid',
          payment: { method: 'razorpay', paymentId: razorpay_payment_id, verifiedAt: nowIso },
          data: { ...orderRow.data, paymentAttempt: { ...attempt, status: 'verified', verifiedAt: nowIso } },
          updated_at: nowIso,
        }).eq('id', orderId);

        const { data: orderItemRows } = await supabase.from('order_items').select('name, price, qty').eq('order_id', orderId);
        background(() => import('@/lib/notifications').then(({ emit, NOTIFY_EVENTS }) =>
          emit(NOTIFY_EVENTS.ORDER_CONFIRMATION, {
            to: { email: orderRow.contact_email, phone: orderRow.contact_phone },
            customerId: orderRow.customer_id,
            context: {
              name: orderRow.contact_name || 'there', ref: orderRow.ref, total: orderRow.total,
              items: (orderItemRows || []).map((it) => ({ name: it.name, price: Number(it.price), qty: it.qty })),
              orderId,
            },
          })
        ));

        return NextResponse.json({ success: true });
      }

      const { data: paymentRecord } = await supabase.from('booking_payments').select('*')
        .eq('booking_id', bookingId).eq('provider_order_id', razorpay_order_id).maybeSingle();
      if (!paymentRecord) {
        return NextResponse.json({ success: false, error: 'payment_record_not_found' }, { status: 404 });
      }
      const valid = await rpVerifySignature({
        orderId: paymentRecord.provider_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      });
      if (!valid) {
        await supabase.from('booking_payments').update({
          status: 'signature_failed', provider_payment_id: razorpay_payment_id,
          raw: { ...paymentRecord.raw, verifiedAt: nowIso }, updated_at: nowIso,
        }).eq('id', paymentRecord.id);
        return NextResponse.json({ success: false, error: 'signature_mismatch' }, { status: 400 });
      }
      await supabase.from('booking_payments').update({
        status: 'verified', provider_payment_id: razorpay_payment_id,
        raw: { ...paymentRecord.raw, verifiedAt: nowIso }, updated_at: nowIso,
      }).eq('id', paymentRecord.id);
      const { data: bookingRow } = await supabase.from('bookings').select('data, status').eq('id', bookingId).maybeSingle();
      // Guarded on the status we just read, so when the webhook and this
      // handler race only the one that flips payment_pending → confirmed
      // sends the confirmation.
      const { data: updated } = await supabase.from('bookings').update({
        payment: 'online',
        status: 'confirmed',
        data: { ...bookingRow?.data, paymentStatus: 'paid', paymentProvider: 'razorpay', paymentId: razorpay_payment_id, paymentVerifiedAt: nowIso },
      }).eq('id', bookingId).eq('status', bookingRow?.status ?? 'payment_pending').select('*');
      if (bookingRow?.status === 'payment_pending' && updated?.[0]) sendBookingConfirmation(toBooking(updated[0]));
      return NextResponse.json({ success: true });
    }

    // Webhook — signature verified against raw body.
    if (segs[1] === 'webhook' && method === 'POST') {
      const raw = await req.text();
      const sig = req.headers.get('x-razorpay-signature') || req.headers.get('X-Razorpay-Signature');
      if (!sig) return NextResponse.json({ ok: false, error: 'missing_signature' }, { status: 400 });
      const ok = await rpVerifyWebhook(raw, sig);
      if (!ok) return NextResponse.json({ ok: false, error: 'invalid_signature' }, { status: 400 });
      let payload = {};
      try { payload = JSON.parse(raw); } catch { /* noop */ }
      const event = payload?.event;
      const entity = payload?.payload?.payment?.entity;
      if (event === 'payment.captured' && entity) {
        const { data: rec } = await supabase.from('booking_payments').select('*').eq('provider_order_id', entity.order_id).maybeSingle();
        if (rec) {
          await supabase.from('booking_payments').update({
            status: 'captured', provider_payment_id: entity.id,
            raw: { ...rec.raw, capturedAt: new Date().toISOString() }, updated_at: new Date().toISOString(),
          }).eq('id', rec.id);
          if (rec.booking_id) {
            const { data: bookingRow } = await supabase.from('bookings').select('data, status').eq('id', rec.booking_id).maybeSingle();
            const { data: updated } = await supabase.from('bookings').update({
              status: bookingRow?.status === 'payment_pending' ? 'confirmed' : bookingRow?.status,
              data: { ...bookingRow?.data, paymentStatus: 'paid', paymentProvider: 'razorpay', paymentId: entity.id, paymentCapturedAt: new Date().toISOString() },
            }).eq('id', rec.booking_id).eq('status', bookingRow?.status ?? 'payment_pending').select('*');
            if (bookingRow?.status === 'payment_pending' && updated?.[0]) sendBookingConfirmation(toBooking(updated[0]));
          }
        }
      } else if (event === 'payment.failed' && entity) {
        const { data: rec } = await supabase.from('booking_payments').select('raw').eq('provider_order_id', entity.order_id).maybeSingle();
        await supabase.from('booking_payments').update({
          status: 'failed', provider_payment_id: entity.id,
          raw: { ...rec?.raw, failureReason: entity.error_reason || entity.error_description }, updated_at: new Date().toISOString(),
        }).eq('provider_order_id', entity.order_id);
        // Keep the reason on the booking for the admin "Payment failed" tag
        // (it stays unpaid so the guest can still retry until it lapses).
        const { data: pay } = await supabase.from('booking_payments').select('booking_id').eq('provider_order_id', entity.order_id).maybeSingle();
        if (pay?.booking_id) {
          const { data: bk } = await supabase.from('bookings').select('data, status').eq('id', pay.booking_id).maybeSingle();
          if (bk?.status === 'payment_pending') {
            await supabase.from('bookings').update({ data: { ...(bk.data || {}), paymentFailureReason: entity.error_description || entity.error_reason || 'Payment failed' } }).eq('id', pay.booking_id);
          }
        }
      }
      return NextResponse.json({ ok: true });
    }
  }

  // /api/templates
  if (segs[0] === 'templates') {
    return NextResponse.json(TEMPLATES.map(({ id, name, description, accent }) => ({ id, name, description, accent })));
  }

  // /api/pages
  if (segs[0] === 'pages') {
    // Everything except reading a published page is for staff who can edit content.
    if (!(segs[1] === 'by-slug' && method === 'GET')) {
      const { getCurrentUser } = await import('@/lib/auth');
      const { hasPermission, PERMISSIONS } = await import('@/lib/permissions');
      const user = await getCurrentUser();
      if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      if (!hasPermission(user, PERMISSIONS.CMS_EDIT)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    // list
    if (segs.length === 1 && method === 'GET') {
      const { data: rows } = await supabase.from('pages').select('*').order('updated_at', { ascending: false }).limit(200);
      return NextResponse.json((rows || []).map(toPage));
    }
    // create
    if (segs.length === 1 && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const tmpl = body.templateId ? getTemplate(body.templateId) : null;
      const base = tmpl
        ? { title: body.title || tmpl.name, description: tmpl.description, template: tmpl.id, sections: tmpl.build(), seo: { metaTitle: tmpl.seo.metaTitle, metaDescription: tmpl.seo.metaDescription, ogImage: '', canonical: '' } }
        : emptyPage(body.title || 'Untitled');
      base.sections = (base.sections || []).map(s => ({ id: randomUUID(), ...s }));
      const now = new Date().toISOString();
      const doc = {
        id: randomUUID(),
        slug: await uniqueSlug(supabase, slugify(base.title)),
        status: 'draft',
        ...base,
        createdAt: now, updatedAt: now, publishedAt: null,
      };
      const { id, slug, status, createdAt, updatedAt, ...rest } = doc;
      const { error } = await supabase.from('pages').insert({ id, slug, status, created_at: createdAt, updated_at: updatedAt, data: rest });
      if (error) return NextResponse.json({ error: 'insert_failed' }, { status: 500 });
      return NextResponse.json(doc);
    }

    // /api/pages/by-slug/:slug  (public)
    if (segs[1] === 'by-slug' && segs[2] && method === 'GET') {
      const { data: row } = await supabase.from('pages').select('*').eq('slug', segs[2]).eq('status', 'published').maybeSingle();
      if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
      return NextResponse.json(toPage(row));
    }

    const id = segs[1];
    if (id) {
      if (segs[2] === 'duplicate' && method === 'POST') {
        const { data: srcRow } = await supabase.from('pages').select('*').eq('id', id).maybeSingle();
        if (!srcRow) return NextResponse.json({ error: 'not_found' }, { status: 404 });
        const src = toPage(srcRow);
        const now = new Date().toISOString();
        const newTitle = `${src.title} (copy)`;
        const newId = randomUUID();
        const newSlug = await uniqueSlug(supabase, slugify(newTitle));
        const { title, id: _oldId, slug: _oldSlug, status: _oldStatus, createdAt: _c, updatedAt: _u, ...rest } = src;
        const copy = { ...rest, id: newId, slug: newSlug, title: newTitle, status: 'draft', createdAt: now, updatedAt: now, publishedAt: null };
        await supabase.from('pages').insert({ id: newId, slug: newSlug, status: 'draft', created_at: now, updated_at: now, data: { ...rest, title: newTitle, publishedAt: null } });
        return NextResponse.json(copy);
      }
      if (segs[2] === 'publish' && method === 'POST') {
        const now = new Date().toISOString();
        const { data: row } = await supabase.from('pages').select('data').eq('id', id).maybeSingle();
        await supabase.from('pages').update({ status: 'published', updated_at: now, data: { ...row?.data, publishedAt: now } }).eq('id', id);
        const { data: after } = await supabase.from('pages').select('*').eq('id', id).single();
        return NextResponse.json(toPage(after));
      }
      if (segs[2] === 'unpublish' && method === 'POST') {
        const now = new Date().toISOString();
        await supabase.from('pages').update({ status: 'draft', updated_at: now }).eq('id', id);
        const { data: after } = await supabase.from('pages').select('*').eq('id', id).single();
        return NextResponse.json(toPage(after));
      }
      if (method === 'GET') {
        const { data: row } = await supabase.from('pages').select('*').eq('id', id).maybeSingle();
        if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });
        return NextResponse.json(toPage(row));
      }
      if (method === 'PATCH') {
        const body = await req.json();
        const now = new Date().toISOString();
        const { data: cur } = await supabase.from('pages').select('*').eq('id', id).maybeSingle();
        if (!cur) return NextResponse.json({ error: 'not_found' }, { status: 404 });
        const dataPatch = { ...cur.data };
        for (const k of ['title', 'description', 'sections', 'seo']) if (k in body) dataPatch[k] = body[k];
        let newSlug = cur.slug;
        if (body.title && slugify(cur.data?.title) === cur.slug) newSlug = await uniqueSlug(supabase, slugify(body.title));
        if (body.slug) newSlug = await uniqueSlug(supabase, slugify(body.slug));
        await supabase.from('pages').update({ slug: newSlug, updated_at: now, data: dataPatch }).eq('id', id);
        const { data: after } = await supabase.from('pages').select('*').eq('id', id).single();
        return NextResponse.json(toPage(after));
      }
      if (method === 'DELETE') {
        await supabase.from('pages').delete().eq('id', id);
        return NextResponse.json({ ok: true });
      }
    }
  }

  if (segs[0] === 'health' || segs.length === 0) {
    return NextResponse.json({ ok: true, service: 'salt-world-builder' });
  }
  return NextResponse.json({ error: 'not_found' }, { status: 404 });
}

const route = (m) => async (req, ctx) => {
  try {
    const { path = [] } = await ctx.params;
    return await handle(req, m, path);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
};

export const GET = route('GET');
export const POST = route('POST');
export const PUT = route('PUT');
export const PATCH = route('PATCH');
export const DELETE = route('DELETE');
