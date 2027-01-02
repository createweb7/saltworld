// Salt World BOS — Admin API router.
// Mounted from /app/app/api/[[...path]]/route.js under /api/admin/*.
// Auth is enforced by /app/middleware.js (except /login /forgot /reset).

import { NextResponse, after as afterResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getSupabase } from '@/lib/supabase';
import { toCustomer, toTherapy, toBooking, toBookingFull, toSubscription, toGiftcard, toPage } from '@/lib/db-mappers';
import {
  signSession, setSessionCookie, clearSessionCookie, getCurrentUser,
} from '@/lib/auth';
import { ensureSeed, verifyPassword, hashPassword } from '@/lib/seed';
import { hasPermission, PERMISSIONS, ROLES } from '@/lib/permissions';
import { ENQUIRY_STATUSES } from '@/lib/enquiry';

// Work that runs after the response is sent (messages, loyalty). On Vercel
// the function is frozen once it responds, so plain fire-and-forget promises
// could be cut off; after() keeps it alive until they finish.
function background(fn) {
  const run = () => Promise.resolve().then(fn).catch((e) => console.error('background task failed', e));
  try { afterResponse(run); } catch { run(); }
}

const ok  = (data, init = {}) => NextResponse.json(data, init);
const err = (message, status = 400, extra = {}) => NextResponse.json({ error: message, ...extra }, { status });

async function logActivity(supabase, { actorId, action, entityType, entityId, before, after }) {
  await supabase.from('activity_log').insert({
    id: randomUUID(), actor_id: actorId, action, created_at: new Date().toISOString(),
    data: { entityType, entityId, before: before ?? null, after: after ?? null },
  });
}

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) return { user: null, res: err('unauthenticated', 401) };
  return { user, res: null };
}

function requirePermission(user, perm) {
  if (!hasPermission(user, perm)) return err('forbidden', 403);
  return null;
}

// Generic per-row mapper for the many "id + a couple of columns + data jsonb"
// admin-content tables (leads-alike, marketing kinds, CMS, notifications
// templates/logs, etc.) — flattens `data` onto the top level and overlays
// the explicit columns actually queried.
function flat(row, cols = {}) {
  if (!row) return null;
  const { data, ...rest } = row;
  const mapped = { ...data };
  for (const [outKey, rowKey] of Object.entries(cols)) mapped[outKey] = rest[rowKey];
  return mapped;
}

const ilikeOr = (fields, q) => fields.map((f) => `${f}.ilike.%${q}%`).join(',');

/* ========================================================== */
/* Router                                                     */
/* ========================================================== */

export async function adminHandle(req, method, segs) {
  await ensureSeed();
  const supabase = getSupabase();

  // ---------- Auth (public sub-routes) ----------
  if (segs[0] === 'auth') {
    if (segs[1] === 'login' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const email = String(body.email || '').toLowerCase().trim();
      const password = String(body.password || '');
      if (!email || !password) return err('email_password_required', 400);
      const { data: row } = await supabase.from('users').select('*').eq('email', email).eq('status', 'active').maybeSingle();
      if (!row) return err('invalid_credentials', 401);
      const okPass = await verifyPassword(password, row.password_hash);
      if (!okPass) return err('invalid_credentials', 401);
      const token = await signSession({ userId: row.id, role: row.role });
      await setSessionCookie(token);
      await supabase.from('users').update({ last_login_at: new Date().toISOString() }).eq('id', row.id);
      const safe = { ...row.data, id: row.id, email: row.email, name: row.name, role: row.role, permissions: row.permissions, status: row.status, createdAt: row.created_at };
      return ok({ user: safe });
    }
    if (segs[1] === 'logout' && method === 'POST') {
      await clearSessionCookie();
      return ok({ ok: true });
    }
    if (segs[1] === 'me' && method === 'GET') {
      const user = await getCurrentUser();
      if (!user) return err('unauthenticated', 401);
      return ok({ user });
    }
    if (segs[1] === 'forgot' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const email = String(body.email || '').toLowerCase().trim();
      if (!email) return err('email_required', 400);
      const { data: row } = await supabase.from('users').select('id').eq('email', email).maybeSingle();
      // At most one reset email every two minutes per account.
      const { data: recent } = row
        ? await supabase.from('password_resets').select('id').eq('user_id', row.id).eq('used', false)
          .gte('created_at', new Date(Date.now() - 2 * 60 * 1000).toISOString()).limit(1)
        : { data: null };
      // Do not leak whether email exists. Always return ok.
      if (row && !recent?.length) {
        const token = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 min
        await supabase.from('password_resets').insert({
          id: randomUUID(), token, user_id: row.id, expires_at: expiresAt, used: false, created_at: new Date().toISOString(),
        });
        // The link goes only to the account's own inbox, never into this
        // response: whoever holds it can take over the account.
        const { sendEmail } = await import('@/lib/resend');
        const { adminPasswordResetEmail } = await import('@/lib/email-templates');
        const sent = await sendEmail({ to: email, ...adminPasswordResetEmail({ token }) });
        if (!sent.ok) console.error('admin reset email failed', sent.error);
      }
      return ok({ ok: true });
    }
    if (segs[1] === 'reset' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const token = String(body.token || '');
      const password = String(body.password || '');
      if (!token || password.length < 8) return err('invalid_input', 400);
      const { data: rec } = await supabase.from('password_resets').select('*').eq('token', token).eq('used', false).maybeSingle();
      if (!rec) return err('invalid_or_used_token', 400);
      if (new Date(rec.expires_at).getTime() < Date.now()) return err('token_expired', 400);
      const passwordHash = await hashPassword(password);
      await supabase.from('users').update({ password_hash: passwordHash, updated_at: new Date().toISOString() }).eq('id', rec.user_id);
      await supabase.from('password_resets').update({ used: true, used_at: new Date().toISOString() }).eq('id', rec.id);
      return ok({ ok: true });
    }
  }

  // From here, an authenticated user is required.
  const { user, res: authErr } = await requireUser();
  if (authErr) return authErr;

  /* ---------- Dashboard ---------- */
  if (segs[0] === 'dashboard' && method === 'GET') {
    const permErr = requirePermission(user, PERMISSIONS.DASHBOARD_VIEW);
    if (permErr) return permErr;

    // Days are counted in India time (the server runs in UTC).
    const IST_MS = 330 * 60 * 1000; const DAY_MS = 24 * 60 * 60 * 1000;
    const now = new Date();
    const istMidnight = (offsetDays = 0) => new Date(Math.floor((now.getTime() + IST_MS) / DAY_MS) * DAY_MS - IST_MS + offsetDays * DAY_MS);
    const dayStart = istMidnight(0);
    const weekAgo = istMidnight(-6);
    // Revenue and booking counts leave out bookings that never went ahead or were never paid.
    const NOT_COUNTED = ['cancelled', 'payment_pending', 'payment_failed', 'expired'];

    const [
      { data: bookingsTodayRows }, { data: bookingsWeekRows }, { count: customersCount },
      { count: leadsCount }, { count: giftcardsIssued }, { count: subsActive },
    ] = await Promise.all([
      supabase.from('bookings').select('*').gte('created_at', dayStart.toISOString()),
      supabase.from('bookings').select('*').gte('created_at', weekAgo.toISOString()),
      supabase.from('customers').select('id', { count: 'exact', head: true }),
      supabase.from('leads').select('id', { count: 'exact', head: true }).gte('created_at', dayStart.toISOString()),
      supabase.from('giftcards').select('id', { count: 'exact', head: true }).gte('created_at', dayStart.toISOString()),
      supabase.from('member_subscriptions').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    ]);
    const counted = (b) => !NOT_COUNTED.includes(b.status);
    const bookingsToday = (bookingsTodayRows || []).map(toBooking).filter(counted);
    const bookingsWeek = (bookingsWeekRows || []).map(toBooking).filter(counted);

    const todayRevenue = bookingsToday.reduce((s, b) => s + (b.total || 0), 0);

    // 7-day trend (revenue per day)
    const daily = [];
    for (let i = 6; i >= 0; i--) {
      const d = istMidnight(-i); const next = istMidnight(-i + 1);
      const inRange = bookingsWeek.filter((b) => new Date(b.createdAt) >= d && new Date(b.createdAt) < next);
      daily.push({ date: new Date(d.getTime() + IST_MS).toISOString().slice(0, 10), revenue: inRange.reduce((s, b) => s + (b.total || 0), 0), bookings: inRange.length });
    }

    // Upcoming
    const { data: upcomingRows } = await supabase.from('bookings').select('*')
      .in('status', ['booked', 'confirmed', 'checked_in']).gte('start_at', dayStart.toISOString()).order('start_at', { ascending: true }).limit(8);

    return ok({
      kpis: {
        todayRevenue,
        bookingsToday: bookingsToday.length,
        walkIns: bookingsToday.filter((b) => b.source === 'walkin').length,
        pendingPayments: bookingsToday.filter((b) => (b.payment === 'at-visit' && b.paymentStatus !== 'paid') || b.payment?.status === 'pending').length,
        giftcardsToday: giftcardsIssued || 0,
        membersActive: subsActive || 0,
        leadsToday: leadsCount || 0,
        customersTotal: customersCount || 0,
      },
      trend7d: daily,
      upcoming: (upcomingRows || []).map(toBooking),
    });
  }

  /* ---------- Customers ---------- */
  if (segs[0] === 'customers') {
    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_VIEW);
      if (permErr) return permErr;
      const url = new URL(req.url);
      const q = url.searchParams.get('q');
      let query = supabase.from('customers').select('*').order('created_at', { ascending: false }).limit(200);
      if (q) query = query.or(ilikeOr(['name', 'email', 'phone'], q));
      const { data: rows } = await query;
      return ok((rows || []).map(toCustomer));
    }

    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.name) return err('name_required', 400);
      const now = new Date().toISOString();
      const id = randomUUID();
      const row = {
        id, name: body.name || '', email: (body.email || '').toLowerCase() || null, phone: body.phone || null,
        dob: body.dob || null, tags: body.tags || [], wallet_balance: 0,
        emergency_contact: body.emergencyContact || null, medical_notes: body.medicalNotes || '',
        preferred_therapist_id: body.preferredTherapistId || null, source: body.source || 'admin',
        status: 'active', lifetime_value: 0, last_visit_at: null, created_at: now, updated_at: now,
      };
      const { error } = await supabase.from('customers').insert(row);
      if (error) return err('insert_failed', 500);
      const doc = toCustomer(row);
      await logActivity(supabase, { actorId: user.id, action: 'customer:create', entityType: 'customer', entityId: id, after: doc });
      return ok(doc);
    }

    if (segs[1] === 'search' && method === 'GET') {
      const url = new URL(req.url);
      const q = (url.searchParams.get('q') || '').trim();
      if (!q) return ok([]);
      const { data: rows } = await supabase.from('customers').select('*').or(ilikeOr(['name', 'email', 'phone'], q)).limit(8);
      return ok((rows || []).map(toCustomer));
    }

    const id = segs[1];
    if (id && segs[2] === 'wallet-adjust' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const amountInr = Number(body.amountInr) || 0;
      const direction = body.direction === 'debit' ? 'debit' : 'credit';
      const note = body.note || '';
      if (amountInr <= 0) return err('amount_required', 400);
      if (!note.trim())   return err('reason_required', 400);
      const { postTransaction, LOYALTY_TYPES, getLoyaltyConfig } = await import('@/lib/loyalty');
      // Points are worth `redeemRate` INR each at redemption (e.g. 0.1 = 10
      // points per ₹1). The form is labelled "Amount (₹)" and staff expect
      // a ₹500 credit to actually be worth ₹500 — so convert the entered
      // rupee amount into however many points that's worth, rather than
      // storing the ₹ figure as a 1:1 points count (which would silently
      // under-credit the customer by 1/redeemRate).
      const cfg = await getLoyaltyConfig(supabase);
      const pts = Math.round(amountInr / (cfg.redeemRate || 0.1));
      const points = direction === 'debit' ? -pts : pts;
      try {
        const tx = await postTransaction({ customerId: id, type: LOYALTY_TYPES.MANUAL_ADJUSTMENT, points, amountInr, note: `[${direction}] ${note}`, ref: null, actorId: user.id });
        await logActivity(supabase, { actorId: user.id, action: `wallet:${direction}`, entityType: 'customer', entityId: id, after: tx });
        return ok(tx);
      } catch (e) { return err(e.message || 'wallet_adjust_failed', 400); }
    }
    if (id && segs[2] === 'wallet-history' && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_VIEW);
      if (permErr) return permErr;
      const { customerHistory, customerBalance, getLoyaltyConfig } = await import('@/lib/loyalty');
      const [balance, history, cfg] = await Promise.all([customerBalance(id), customerHistory(id, 200), getLoyaltyConfig(supabase)]);
      const redeemRate = cfg.redeemRate || 1;
      return ok({
        balance, balanceInr: Math.floor(balance * redeemRate), redeemRate, history,
        thresholdInr: cfg.bookingEarnThresholdInr, earnInr: cfg.bookingEarnAmountInr, expiryDays: cfg.bookingEarnExpiryDays,
      });
    }

    if (id) {
      const permErrView = requirePermission(user, PERMISSIONS.CUSTOMERS_VIEW);
      if (permErrView) return permErrView;

      if (method === 'GET' && segs.length === 2) {
        const { data: row } = await supabase.from('customers').select('*').eq('id', id).maybeSingle();
        if (!row) return err('not_found', 404);
        const doc = toCustomer(row);
        const { getLoyaltyConfig } = await import('@/lib/loyalty');
        const loyaltyCfg = await getLoyaltyConfig(supabase);
        doc.walletBalanceInr = Math.floor((doc.walletBalance || 0) * (loyaltyCfg.redeemRate || 0.1));
        // Bookings aren't owned exclusively by customer_id — a guest who
        // booked before creating an account (or a booking made for someone
        // else) can still carry this customer's phone as contact_phone. Match
        // either, same as the customer's own account page does.
        let bookingsQuery = supabase.from('bookings').select('*').order('start_at', { ascending: false }).limit(100);
        bookingsQuery = doc.phone
          ? bookingsQuery.or(`customer_id.eq.${id},contact_phone.eq.${doc.phone}`)
          : bookingsQuery.eq('customer_id', id);
        const [{ data: invoiceRows }, { data: giftcardRows }, { data: subRows }, { data: commRows }, { data: noteRows }, { data: bookingRows }] = await Promise.all([
          supabase.from('invoices').select('*').eq('customer_id', id).order('created_at', { ascending: false }).limit(50),
          doc.email ? supabase.from('giftcards').select('*').contains('data', { to: { email: doc.email } }).order('created_at', { ascending: false }).limit(20) : Promise.resolve({ data: [] }),
          supabase.from('member_subscriptions').select('*').eq('customer_id', id).order('starts_at', { ascending: false }),
          supabase.from('communications').select('*').eq('customer_id', id).order('created_at', { ascending: false }).limit(50),
          supabase.from('notes').select('*').eq('parent_type', 'customer').eq('parent_id', id).order('created_at', { ascending: false }),
          bookingsQuery,
        ]);
        return ok({
          customer: doc,
          visits: (bookingRows || []).map(toBooking),
          invoices: (invoiceRows || []).map((r) => ({ ...r.data, id: r.id, number: r.number, customerId: r.customer_id, customerName: r.customer_name, amount: r.amount, status: r.status, createdAt: r.created_at })),
          giftcards: (giftcardRows || []).map(toGiftcard),
          subscriptions: (subRows || []).map(toSubscription),
          communications: (commRows || []).map((r) => ({ ...r.data, id: r.id, customerId: r.customer_id, channel: r.channel, status: r.status, createdAt: r.created_at })),
          notes: (noteRows || []).map((r) => ({ ...r.data, id: r.id, parentType: r.parent_type, parentId: r.parent_id, authorId: r.author_id, body: r.body, createdAt: r.created_at })),
        });
      }

      if (method === 'PATCH' && segs.length === 2) {
        const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_EDIT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        const { data: beforeRow } = await supabase.from('customers').select('*').eq('id', id).maybeSingle();
        if (!beforeRow) return err('not_found', 404);
        const before = toCustomer(beforeRow);
        const patch = { updated_at: new Date().toISOString() };
        const colMap = { name: 'name', email: 'email', phone: 'phone', dob: 'dob', tags: 'tags', emergencyContact: 'emergency_contact', preferredTherapistId: 'preferred_therapist_id' };
        for (const [k, col] of Object.entries(colMap)) if (k in body) patch[col] = body[k];
        if ('medicalNotes' in body) {
          const permMed = requirePermission(user, PERMISSIONS.CUSTOMERS_MEDICAL);
          if (permMed) return permMed;
          patch.medical_notes = body.medicalNotes;
        }
        await supabase.from('customers').update(patch).eq('id', id);
        const { data: afterRow } = await supabase.from('customers').select('*').eq('id', id).single();
        const after = toCustomer(afterRow);
        await logActivity(supabase, { actorId: user.id, action: 'customer:update', entityType: 'customer', entityId: id, before, after });
        return ok(after);
      }

      if (method === 'DELETE' && segs.length === 2) {
        const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_EDIT);
        if (permErr) return permErr;
        const { data: beforeRow } = await supabase.from('customers').select('*').eq('id', id).maybeSingle();
        if (!beforeRow) return err('not_found', 404);
        await supabase.from('customers').delete().eq('id', id);
        await logActivity(supabase, { actorId: user.id, action: 'customer:delete', entityType: 'customer', entityId: id, before: toCustomer(beforeRow) });
        return ok({ ok: true });
      }

      if (segs[2] === 'notes' && method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_EDIT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        if (!body.body) return err('body_required', 400);
        const noteId = randomUUID();
        const createdAt = new Date().toISOString();
        await supabase.from('notes').insert({
          id: noteId, parent_type: 'customer', parent_id: id, author_id: user.id, body: body.body, created_at: createdAt,
          data: { authorName: user.name },
        });
        return ok({ id: noteId, parentType: 'customer', parentId: id, authorId: user.id, authorName: user.name, body: body.body, createdAt });
      }

      // Disable / enable customer access — blocks OTP verification when disabled.
      if ((segs[2] === 'disable' || segs[2] === 'enable') && method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_EDIT);
        if (permErr) return permErr;
        const { data: beforeRow } = await supabase.from('customers').select('*').eq('id', id).maybeSingle();
        if (!beforeRow) return err('not_found', 404);
        const disabled = segs[2] === 'disable';
        const now = new Date().toISOString();
        await supabase.from('customers').update({
          updated_at: now, data: { ...beforeRow.data, disabled, disabledAt: disabled ? now : null },
        }).eq('id', id);
        const { data: afterRow } = await supabase.from('customers').select('*').eq('id', id).single();
        const after = toCustomer(afterRow);
        await logActivity(supabase, { actorId: user.id, action: disabled ? 'customer:disable' : 'customer:enable', entityType: 'customer', entityId: id, before: toCustomer(beforeRow), after });
        return ok(after);
      }
    }
  }

  /* ---------- Bookings ---------- */
  if (segs[0] === 'bookings') {
    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_VIEW);
      if (permErr) return permErr;
      const { expireStalePendingBookings } = await import('@/lib/booking-rules');
      await expireStalePendingBookings().catch(() => {});
      const url = new URL(req.url);
      const status = url.searchParams.get('status');
      const q      = url.searchParams.get('q');
      const from   = url.searchParams.get('from');
      const to     = url.searchParams.get('to');
      let query = supabase.from('bookings').select('*').order('created_at', { ascending: false }).limit(500);
      // "Payment failed" isn't a status: unpaid online bookings that lapsed
      // (cancelled + data.paymentFailed). Plain "Cancelled" leaves them out.
      if (status === 'payment_failed') query = query.eq('status', 'cancelled').eq('data->>paymentFailed', 'true');
      else if (status === 'cancelled') query = query.eq('status', 'cancelled').or('data->>paymentFailed.is.null,data->>paymentFailed.neq.true');
      else if (status) query = query.eq('status', status);
      if (q) query = query.or(ilikeOr(['ref', 'contact_name', 'contact_phone'], q));
      if (from) query = query.gte('start_at', from);
      if (to) query = query.lte('start_at', to);
      if (url.searchParams.get('held') === '1') query = query.contains('data', { heldSessions: [{ status: 'held' }] });
      const { data: rows } = await query;
      return ok((rows || []).map(toBooking));
    }

    if (segs[1] === 'calendar' && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_CALENDAR);
      if (permErr) return permErr;
      const url = new URL(req.url);
      const from = url.searchParams.get('from');
      const to   = url.searchParams.get('to');
      let query = supabase.from('bookings').select('*, booking_schedule_items(*)').limit(400);
      if (from) query = query.gte('start_at', from);
      if (to) query = query.lte('start_at', to);
      const { data: rows } = await query;
      // Each room's own post/cleaning buffer still occupies it after the
      // session ends (see lib/scheduling.js's bufferMin, used for real
      // conflict checks) — the calendar previously rendered only the raw
      // starts_at/ends_at window, so a room looked free during a buffer it
      // was actually still blocked for (reported: "float tank needs to be
      // blocked till 11:30, but the block is ending at 11:15"). Attach each
      // step's buffer so the UI can extend the rendered bar to match what's
      // really held.
      const slugs = [...new Set((rows || []).flatMap((r) => (r.booking_schedule_items || []).map((s) => s.therapy_slug)).filter(Boolean))];
      const bufferBySlug = {};
      if (slugs.length) {
        const { data: bufRows } = await supabase.from('therapies').select('slug, post_buffer_min, cleaning_buffer_min').in('slug', slugs);
        for (const t of bufRows || []) bufferBySlug[t.slug] = (Number(t.post_buffer_min) || 0) + (Number(t.cleaning_buffer_min) || 0);
      }
      // Only real bookings and real cancellations: online checkouts whose
      // payment never went through (auto-cancelled after the 15-min hold) and
      // bookings staff marked "created in error" stay off the calendar — they
      // are still in Bookings and the customer's Visits.
      const shown = (rows || []).filter((r) => !(r.data?.paymentFailed && ['cancelled', 'expired'].includes(r.status))
        && !['expired', 'payment_failed'].includes(r.status) && !r.data?.createdInError);
      return ok(shown.map((r) => {
        const b = toBooking(r);
        b.schedule = (r.booking_schedule_items || []).sort((a, b2) => (a.position || 0) - (b2.position || 0))
          .map((s) => {
            const bufferMin = bufferBySlug[s.therapy_slug] || 0;
            const blockedTo = bufferMin > 0 ? new Date(new Date(s.ends_at).getTime() + bufferMin * 60000).toISOString() : s.ends_at;
            return { therapySlug: s.therapy_slug, resourceId: s.resource_id, resourceName: s.resource_id, from: s.starts_at, to: s.ends_at, blockedTo, bufferMin };
          });
        return b;
      }));
    }

    const id = segs[1];
    if (id && method === 'GET' && segs.length === 2) {
      let { data: row } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle();
      if (!row) ({ data: row } = await supabase.from('bookings').select('*').eq('ref', id).maybeSingle());
      if (!row) return err('not_found', 404);
      return ok(await toBookingFull(supabase, row));
    }

    // POST /api/admin/bookings/:id/mark-paid { method: 'cash'|'card'|'upi' }
    // Records that the guest paid a pay-at-visit booking at the counter: the
    // booking keeps payment 'at-visit' and gains paymentStatus 'paid' +
    // paidAtCounter, and a row goes into Payments. A later cancellation then
    // refunds it to the wallet (refundCancelledBookingToWallet).
    if (id && segs[2] === 'mark-paid' && method === 'POST' && segs.length === 3) {
      const permErr = requirePermission(user, PERMISSIONS.PAYMENTS_COLLECT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const payMethod = ['cash', 'card', 'upi'].includes(body.method) ? body.method : null;
      if (!payMethod) return err('method_required', 400);
      const { data: beforeRow } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      if (beforeRow.payment !== 'at-visit') return err('not_pay_at_visit', 400);
      if (['paid', 'captured'].includes(beforeRow.data?.paymentStatus)) return err('already_paid', 409);
      if (['cancelled', 'expired', 'payment_failed'].includes(beforeRow.status)) return err('booking_cancelled', 409);
      const amount = Number(beforeRow.total) || 0;
      if (amount <= 0) return err('nothing_to_collect', 400);
      const now = new Date().toISOString();
      const paymentId = randomUUID();
      const { error: payErr } = await supabase.from('payments').insert({
        id: paymentId, booking_id: id, customer_id: beforeRow.customer_id || null, amount,
        method: payMethod, status: 'succeeded', created_at: now,
        data: { kind: 'booking_at_counter', ref: beforeRow.ref, collectedBy: user.id },
      });
      if (payErr) return err('payment_record_failed', 500);
      const patch = {
        updated_at: now,
        data: { ...beforeRow.data, paymentStatus: 'paid', paidAtCounter: { method: payMethod, amountInr: amount, at: now, by: user.id, paymentId } },
      };
      await supabase.from('bookings').update(patch).eq('id', id);
      const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
      const before = await toBookingFull(supabase, beforeRow);
      const after = await toBookingFull(supabase, afterRow);
      await logActivity(supabase, { actorId: user.id, action: 'booking:mark-paid', entityType: 'booking', entityId: id, before, after });
      return ok(after);
    }

    // POST /api/admin/bookings/:id/created-in-error { reason }
    // Staff booked it by mistake (e.g. the wrong customer). The booking is
    // cancelled so its slot frees up, but quietly: no wallet refund, no held
    // sessions returned, no message to the customer. Coupons it earned are
    // taken back and membership sessions it used go back on the plan.
    if (id && segs[2] === 'created-in-error' && method === 'POST' && segs.length === 3) {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const reason = String(body.reason || '').trim().slice(0, 300);
      const { data: beforeRow } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      if (['cancelled', 'expired'].includes(beforeRow.status)) return err(`booking_${beforeRow.status}`, 409);
      const now = new Date().toISOString();
      const data = { ...(beforeRow.data || {}), createdInError: { at: now, by: user.id, byName: user.name || user.email || '', reason } };
      if (Array.isArray(data.heldSessions)) data.heldSessions = data.heldSessions.map((h) => (h.status === 'held' ? { ...h, status: 'cancelled' } : h));
      await supabase.from('bookings').update({ status: 'cancelled', updated_at: now, data }).eq('id', id);
      // Membership sessions used by the mistaken booking go back on the plan.
      await import('@/lib/memberships').then(({ returnSessionsForBooking }) => returnSessionsForBooking(id, { actorId: user.id })).catch((e) => console.error('return membership sessions failed', e));
      // Coupons this booking earned are removed (capped at the wallet balance).
      const { voidBookingCoupons } = await import('@/lib/loyalty');
      const coupons = await voidBookingCoupons({ customerId: beforeRow.customer_id, bookingRef: beforeRow.ref, actorId: user.id }).catch((e) => { console.error('void coupons failed', e); return null; });
      const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
      const before = await toBookingFull(supabase, beforeRow);
      const after = await toBookingFull(supabase, afterRow);
      await logActivity(supabase, { actorId: user.id, action: 'booking:created-in-error', entityType: 'booking', entityId: id, before, after });
      import('@/lib/google-calendar').then(({ syncBookingSoon }) => syncBookingSoon(id, background)).catch(() => {});
      const { bookingPaidInr } = await import('@/lib/loyalty');
      return ok({ ...after, couponsRemovedInr: coupons?.removedInr || 0, paidNotRefundedInr: bookingPaidInr(before) });
    }

    // GET  /api/admin/bookings/:id/membership-upgrade — plans this visit can become
    // POST /api/admin/bookings/:id/membership-upgrade { planId, method } — collect
    // the plan price less what was paid for this booking, create the membership
    // and use this booking as its first session (lib/booking-to-membership.js).
    if (id && segs[2] === 'membership-upgrade' && segs.length === 3 && (method === 'GET' || method === 'POST')) {
      const permErr = requirePermission(user, PERMISSIONS.MEMBERSHIPS_EDIT);
      if (permErr) return permErr;
      const { membershipUpgradeOptions, upgradeBookingToMembership } = await import('@/lib/booking-to-membership');
      if (method === 'GET') {
        const q = await membershipUpgradeOptions(id);
        return ok(q);
      }
      const body = await req.json().catch(() => ({}));
      let r;
      try {
        r = await upgradeBookingToMembership({ bookingId: id, planId: body.planId, method: body.method, actorId: user.id });
      } catch (e) {
        console.error('membership upgrade failed', e);
        return err(e.message || 'upgrade_failed', 500);
      }
      if (!r.ok) return err(r.error, r.error === 'not_found' ? 404 : 400);
      await logActivity(supabase, { actorId: user.id, action: 'booking:membership-upgrade', entityType: 'booking', entityId: id, before: r.before, after: r.after });
      return ok({ booking: r.after, subscription: r.subscription, upgrade: r.upgrade });
    }

    // Status transitions
    const TRANSITIONS = {
      'check-in':  'checked_in',
      'start':     'in_session',
      'complete':  'completed',
      'no-show':   'no_show',
      'cancel':    'cancelled',
    };
    if (id && segs[2] && TRANSITIONS[segs[2]] && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_EDIT);
      if (permErr) return permErr;
      const nextStatus = TRANSITIONS[segs[2]];
      const { data: beforeRow } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const now = new Date().toISOString();
      const patch = { status: nextStatus, updated_at: now, data: { ...beforeRow.data } };
      if (segs[2] === 'check-in')  patch.data.checkedInAt  = now;
      if (segs[2] === 'start')     patch.data.startedAt    = now;
      if (segs[2] === 'complete')  patch.data.completedAt  = now;
      if (segs[2] === 'cancel' && Array.isArray(patch.data.heldSessions)) {
        patch.data.heldSessions = patch.data.heldSessions.map((h) => (h.status === 'held' ? { ...h, status: 'cancelled' } : h));
      }
      await supabase.from('bookings').update(patch).eq('id', id);
      const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
      const before = await toBookingFull(supabase, beforeRow);
      const after = await toBookingFull(supabase, afterRow);
      if (segs[2] === 'cancel') {
        const { refundCancelledBookingToWallet } = await import('@/lib/loyalty');
        const refund = await refundCancelledBookingToWallet({ booking: after, actorId: user.id }).catch((e) => { console.error('wallet refund on cancel failed', e); return null; });
        // Sessions booked from held ones go back to the original booking.
        const { returnHeldSessions } = await import('@/lib/held-rebook');
        const held = await returnHeldSessions(supabase, afterRow).catch((e) => { console.error('return held sessions failed', e); return null; });
        // Membership sessions used for it go back on the plan.
        await import('@/lib/memberships').then(({ returnSessionsForBooking }) => returnSessionsForBooking(id, { actorId: user.id })).catch((e) => console.error('return membership sessions failed', e));
        if (beforeRow.status !== 'payment_pending') {
          background(() => import('@/lib/booking-notices').then(({ notifyCancelled }) => notifyCancelled(after, { refundInr: refund?.amountInr || refund?.points || 0, held, cancelledBy: 'staff' })));
        }
      }
      await logActivity(supabase, { actorId: user.id, action: `booking:${segs[2]}`, entityType: 'booking', entityId: id, before, after });
      import('@/lib/google-calendar').then(({ syncBookingSoon }) => syncBookingSoon(id, background)).catch(() => {});
      return ok(after);
    }

    // Post-session combo upgrade at the counter (lib/combo-upgrade.js): the
    // guest moves up to a combo containing what they booked and pays the
    // difference by cash / card / UPI; the added therapies become held
    // sessions, booked now or later with Rebook.
    //   GET  /api/admin/bookings/:id/combo-upgrade   -> { eligible, reason?, options, window, link }
    //   POST /api/admin/bookings/:id/combo-upgrade   { key, method: 'cash'|'card'|'upi' }
    if (id && segs[2] === 'combo-upgrade' && segs.length === 3) {
      const cu = await import('@/lib/combo-upgrade');
      if (method === 'GET') {
        const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_VIEW);
        if (permErr) return permErr;
        const q = await cu.quoteComboUpgrade(supabase, id);
        if (!q.ok) return err(q.error, 404);
        return ok({ eligible: !q.blocker, reason: q.blocker, options: q.options, window: q.window, link: cu.upgradeLink(id),
          upgrade: q.booking.comboUpgrade || null, offerSentAt: q.booking.comboOffer?.sentAt || null });
      }
      if (method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_EDIT) || requirePermission(user, PERMISSIONS.PAYMENTS_COLLECT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        const payMethod = ['cash', 'card', 'upi'].includes(body.method) ? body.method : null;
        if (!payMethod) return err('method_required', 400);
        const r = await cu.applyComboUpgrade(supabase, { bookingId: id, key: body.key, method: payMethod, provider: 'counter', by: 'staff', actorId: user.id });
        if (!r.ok) return err(r.error, 400);
        const { data: bRow } = await supabase.from('bookings').select('customer_id').eq('id', id).single();
        await supabase.from('payments').insert({
          id: randomUUID(), booking_id: id, customer_id: bRow?.customer_id || null, amount: r.option.payInr,
          method: payMethod, status: 'succeeded', created_at: new Date().toISOString(),
          data: { kind: 'combo_upgrade', ref: r.booking.ref, collectedBy: user.id,
            note: `Combo upgrade: ${r.option.slugs.map(cu.shortName).join(' + ')}` },
        });
        await logActivity(supabase, { actorId: user.id, action: 'booking:combo-upgrade', entityType: 'booking', entityId: id, before: r.before, after: r.booking });
        return ok(r.booking);
      }
    }

    // Held sessions (lib/held-sessions.js) — the guest leaves part of a
    // package for another day. Hold frees the unused sessions' rooms; Rebook
    // books held sessions on a new date at no charge (any subset, any date
    // within 1 year of purchase); Refund puts their value in the wallet.
    //   POST /api/admin/bookings/:id/hold          { slugs: [...] }
    //   POST /api/admin/bookings/:id/held/rebook   { sessionIds, startAt, slotDate, slotTime, plan? }
    //   POST /api/admin/bookings/:id/held/refund   { sessionIds, amountInr, note? }
    if (id && (segs[2] === 'hold' || segs[2] === 'held') && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_EDIT);
      if (permErr) return permErr;
      const held = await import('@/lib/held-sessions');
      const { data: row } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle();
      if (!row) return err('not_found', 404);
      const before = await toBookingFull(supabase, row);
      const body = await req.json().catch(() => ({}));
      const now = new Date().toISOString();
      const sessions = Array.isArray(row.data?.heldSessions) ? row.data.heldSessions : [];

      if (segs[2] === 'hold') {
        if (['cancelled', 'no_show'].includes(row.status)) return err(`already_${row.status}`, 400);
        const slugs = [...new Set(Array.isArray(body.slugs) ? body.slugs : [])];
        const booked = (before.therapies || []).map((t) => t.slug);
        if (!slugs.length || slugs.some((sl) => !booked.includes(sl))) return err('invalid_sessions', 400);
        if (slugs.length >= booked.length) {
          return err('nothing_left', 400, { message: 'Keep at least one session on this booking — to move the whole booking, use Reschedule.' });
        }
        const values = held.sessionValues(before, slugs);
        const expiresAt = held.heldExpiry(row.created_at);
        const { data: nameRows } = await supabase.from('therapies').select('slug, name').in('slug', slugs);
        const names = new Map((nameRows || []).map((t) => [t.slug, t.name]));
        const added = slugs.map((sl) => {
          const t = before.therapies.find((x) => x.slug === sl);
          return { id: randomUUID(), slug: sl, label: t?.label || names.get(sl) || sl, durationMin: t?.durationMin || null,
            valueInr: values[sl] || 0, heldAt: now, heldBy: user.id, expiresAt, status: 'held' };
        });
        await supabase.from('booking_schedule_items').delete().eq('booking_id', id).in('therapy_slug', slugs);
        await supabase.from('booking_therapies').delete().eq('booking_id', id).in('therapy_slug', slugs);
        // The visit window shrinks to the sessions still on the booking.
        const { data: left } = await supabase.from('booking_schedule_items').select('therapy_slug, starts_at, ends_at').eq('booking_id', id);
        const patch = { updated_at: now, data: { ...row.data, heldSessions: [...sessions, ...added] } };
        if (left?.length) {
          const { data: tRows } = await supabase.from('therapies').select('slug, pre_buffer_min, cleaning_buffer_min').in('slug', [...new Set(left.map((x) => x.therapy_slug))]);
          const tb = new Map((tRows || []).map((t) => [t.slug, t]));
          const first = left.reduce((a, b2) => (a.starts_at <= b2.starts_at ? a : b2));
          const last = left.reduce((a, b2) => (a.ends_at >= b2.ends_at ? a : b2));
          patch.blocked_from = new Date(new Date(first.starts_at).getTime() - (Number(tb.get(first.therapy_slug)?.pre_buffer_min) || 0) * 60000).toISOString();
          patch.blocked_to = new Date(new Date(last.ends_at).getTime() + (Number(tb.get(last.therapy_slug)?.cleaning_buffer_min) || 0) * 60000).toISOString();
        }
        await supabase.from('bookings').update(patch).eq('id', id);
        const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
        const after = await toBookingFull(supabase, afterRow);
        await logActivity(supabase, { actorId: user.id, action: 'booking:hold-sessions', entityType: 'booking', entityId: id, before, after });
        return ok(after);
      }

      // Rebook / refund work on held sessions that are still valid.
      const ids = [...new Set(Array.isArray(body.sessionIds) ? body.sessionIds : [])];
      const picked = sessions.filter((h) => ids.includes(h.id));
      if (!ids.length || picked.length !== ids.length) return err('invalid_sessions', 400);
      const notHeld = picked.find((h) => held.heldStatus(h) !== 'held');
      if (notHeld) return err(`session_${held.heldStatus(notHeld)}`, 400);

      if (segs[3] === 'rebook') {
        const { rebookHeldSessions } = await import('@/lib/held-rebook');
        const r = await rebookHeldSessions({ supabase, row, sessionIds: ids, body, createdBy: 'staff', actorId: user.id, background });
        if (!r.ok) return err(r.code, r.status, r.extra || {});
        await logActivity(supabase, { actorId: user.id, action: 'booking:rebook-held', entityType: 'booking', entityId: id, before, after: r.booking });
        await logActivity(supabase, { actorId: user.id, action: 'booking:create-carried-over', entityType: 'booking', entityId: r.rebooked.id, before: null, after: r.rebooked });
        return ok({ booking: r.booking, rebooked: r.rebooked });
      }

      if (segs[3] === 'refund') {
        const amount = Math.round(Number(body.amountInr));
        const cap = held.refundableInr(before);
        if (!(amount > 0)) return err('amount_required', 400);
        if (amount > cap) return err('amount_too_high', 400, { message: `At most ₹${cap.toLocaleString('en-IN')} can be refunded on this booking.`, meta: { maxInr: cap } });
        let customerId = row.customer_id;
        if (!customerId && row.contact_phone) {
          const digits = String(row.contact_phone).replace(/\D/g, '').slice(-10);
          const { data: cust } = await supabase.from('customers').select('id, phone').ilike('phone', `%${digits}`).limit(1);
          customerId = cust?.[0]?.id || null;
        }
        if (!customerId) return err('no_customer_account', 400, { message: 'This guest has no customer account to hold a wallet balance.' });
        const { postTransaction, LOYALTY_TYPES } = await import('@/lib/loyalty');
        const n = sessions.filter((h) => h.status === 'refunded').length + 1;
        await postTransaction({
          customerId, type: LOYALTY_TYPES.REFUND, points: amount, amountInr: amount,
          note: `Unused sessions refunded to wallet — booking ${row.ref} (${picked.map((h) => h.label).join(', ')})${body.note ? ` — ${String(body.note).slice(0, 200)}` : ''}`,
          ref: `${row.ref}-U${n}`, actorId: user.id,
        });
        // Split the refund across the sessions (by their value) so the cap
        // above stays exact however many times this runs.
        const totalValue = picked.reduce((s2, h) => s2 + (Number(h.valueInr) || 0), 0);
        let given = 0;
        const shares = new Map(picked.map((h, i) => {
          const share = i === picked.length - 1 ? amount - given
            : Math.round(totalValue > 0 ? (amount * (Number(h.valueInr) || 0)) / totalValue : amount / picked.length);
          given += share;
          return [h.id, share];
        }));
        const updatedSessions = sessions.map((h) => (shares.has(h.id) ? { ...h, status: 'refunded', refundInr: shares.get(h.id), refundedAt: now, refundedBy: user.id } : h));
        await supabase.from('bookings').update({ updated_at: now, data: { ...row.data, heldSessions: updatedSessions } }).eq('id', id);
        const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
        const after = await toBookingFull(supabase, afterRow);
        await logActivity(supabase, { actorId: user.id, action: 'booking:refund-held', entityType: 'booking', entityId: id, before, after });
        return ok(after);
      }
      return err('not_found', 404);
    }

    // Manager override — "Move to now" for a guest who arrived early. Skips
    // the website rules (fixed start times, lead time, same-day cutoff) but
    // still requires every room to be really free; see lib/staff-override.js.
    //   POST /api/admin/bookings/:id/move-now/check  { startAt, roomReady }        → preview, no changes
    //   POST /api/admin/bookings/:id/move-now        { startAt, roomReady, notify, reason }
    if (id && segs[2] === 'move-now' && method === 'POST' && (segs.length === 3 || (segs.length === 4 && segs[3] === 'check'))) {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_OVERRIDE);
      if (permErr) return permErr;
      const { data: row } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle();
      if (!row) return err('not_found', 404);
      const doc = await toBookingFull(supabase, row);
      const body = await req.json().catch(() => ({}));
      const startAt = typeof body.startAt === 'string' ? body.startAt : '';
      const roomReady = body.roomReady === true;
      const { checkMoveNow, istDate, istTime } = await import('@/lib/staff-override');
      const c = await checkMoveNow({ row, doc, startIso: startAt, roomReady });
      if (segs[3] === 'check') return ok(c.ok ? { ok: true, legs: c.legs, warnings: c.warnings } : c);
      if (!c.ok) return err(c.reason, 409, { message: c.message });
      const reason = String(body.reason || '').trim().slice(0, 300);
      if (!reason) return err('reason_required', 400, { message: 'Add a reason.' });

      const nowIso = new Date().toISOString();
      const firstFromMs = new Date(c.journey.plan[0].from).getTime();
      const fromStart = row.start_at;
      const override = {
        at: nowIso, by: user.id, byName: user.name || user.email || '', reason, roomReady,
        from: fromStart, to: c.journey.plan[0].from, notified: body.notify === true,
      };
      await supabase.from('bookings').update({
        start_at: c.journey.visitFrom,
        primary_resource_id: c.assignments[0]?.resourceId || null, primary_resource_name: c.assignments[0]?.resourceName || null,
        blocked_from: c.journey.visitFrom, blocked_to: c.journey.visitTo, updated_at: nowIso,
        data: {
          ...row.data, slotDate: istDate(firstFromMs), slotTime: istTime(firstFromMs),
          rescheduledAt: nowIso, rescheduledBy: 'staff', rescheduledByUserId: user.id,
          staffOverride: override,
          staffOverrides: [...(Array.isArray(row.data?.staffOverrides) ? row.data.staffOverrides : []), override].slice(-20),
        },
      }).eq('id', id);
      await supabase.from('booking_schedule_items').delete().eq('booking_id', id);
      let spos = 0;
      for (const a of c.assignments) {
        await supabase.from('booking_schedule_items').insert({
          id: randomUUID(), booking_id: id, therapy_slug: a.therapySlug || null, resource_id: a.resourceId,
          starts_at: a.from, ends_at: a.to, position: spos++,
        });
      }
      const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
      const after = await toBookingFull(supabase, afterRow);
      await logActivity(supabase, { actorId: user.id, action: 'booking:move_now', entityType: 'booking', entityId: id, before: doc, after: { ...after, override } });
      if (body.notify === true) background(() => import('@/lib/booking-notices').then(({ notifyRescheduled }) => notifyRescheduled(after)));
      import('@/lib/google-calendar').then(({ syncBookingSoon }) => syncBookingSoon(id, background)).catch(() => {});
      return ok(after);
    }

    // Staff-side reschedule — same engine as the customer self-service
    // version (POST /api/bookings/:id/reschedule), but staff are NOT held to
    // the customer-facing cancel/reschedule cutoff (that window exists to
    // stop customers self-serving last-minute changes, not to stop staff
    // acting on a phone call); operational rules — lead time, closing-time
    // buffer, actual resource availability — still apply.
    //   POST /api/admin/bookings/:id/reschedule   body: { startAt, slotDate, slotTime, sessionMode?, plan? }
    if (id && segs[2] === 'reschedule' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_EDIT);
      if (permErr) return permErr;
      const { data: row } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle();
      if (!row) return err('not_found', 404);
      if (['cancelled', 'completed', 'no_show', 'in_session'].includes(row.status)) {
        return err(`already_${row.status}`, 400);
      }
      const doc = await toBookingFull(supabase, row);
      const body = await req.json().catch(() => ({}));
      let newStart = body.startAt || null;
      if (!newStart && body.slotDate && body.slotTime) newStart = `${body.slotDate}T${body.slotTime}:00+05:30`;
      if (!newStart) return err('startAt_required', 400);
      const therapySlugs = (doc.therapies || []).map((t) => t.slug).filter(Boolean);
      const sessionMode = body.sessionMode || doc.sessionMode || null;
      const suppliedPlan = Array.isArray(body.plan) && body.plan.length > 0 ? body.plan : null;
      const durationOverrides = {};
      for (const t of (doc.therapies || [])) {
        if (t?.slug && Number(t.durationMin) > 0) durationOverrides[t.slug] = Number(t.durationMin);
      }
      {
        const { assertCanBook } = await import('@/lib/booking-rules');
        const planSteps = suppliedPlan || [{ therapySlug: therapySlugs[0], from: newStart }];
        for (const step of planSteps) {
          const stepSlug = step.therapySlug || step.slug;
          if (!stepSlug || !step.from) continue;
          const rc = await assertCanBook({ therapies: [stepSlug], startIso: step.from, branchId: doc.branchId });
          if (!rc.ok) return err(rc.code || 'booking_rule_violation', 400, { message: rc.message, meta: rc.meta || null });
        }
      }
      const { allocateJourney, suggestNextAvailableSlots } = await import('@/lib/scheduling');
      const rescheduleGuests = Math.max(1, Number(doc.guests) || 1);
      const rescheduleChildren = Math.max(0, Number(doc.children) || 0);
      const r = await allocateJourney({ therapySlugs, branchId: doc.branchId, startIso: newStart, excludeBookingId: id, sessionMode, durationOverrides, guests: rescheduleGuests, children: rescheduleChildren, plan: suppliedPlan });
      if (!r.ok) {
        const suggestions = await suggestNextAvailableSlots({ therapySlugs, branchId: doc.branchId, startIso: newStart, sessionMode, durationOverrides, guests: rescheduleGuests, children: rescheduleChildren, limit: 5 }).catch(() => []);
        return err('slot_unavailable', 409, { reason: r.reason, suggestions });
      }
      const before = doc;
      await supabase.from('bookings').update({
        start_at: r.blockedFrom || newStart, session_mode: sessionMode,
        primary_resource_id: r.resourceId, primary_resource_name: r.resourceName,
        blocked_from: r.blockedFrom, blocked_to: r.blockedTo, updated_at: new Date().toISOString(),
        data: { ...row.data, slotDate: body.slotDate || newStart.slice(0, 10), slotTime: body.slotTime || newStart.slice(11, 16), rescheduledAt: new Date().toISOString(), rescheduledBy: 'staff', rescheduledByUserId: user.id },
      }).eq('id', id);
      await supabase.from('booking_schedule_items').delete().eq('booking_id', id);
      let spos = 0;
      for (const s of r.schedule || []) {
        await supabase.from('booking_schedule_items').insert({
          id: randomUUID(), booking_id: id, therapy_slug: s.therapySlug || null, resource_id: s.resourceId,
          starts_at: s.from, ends_at: s.to, position: spos++,
        });
      }
      const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
      const after = await toBookingFull(supabase, afterRow);
      await logActivity(supabase, { actorId: user.id, action: 'booking:reschedule', entityType: 'booking', entityId: id, before, after });
      background(() => import('@/lib/booking-notices').then(({ notifyRescheduled }) => notifyRescheduled(after)));
      import('@/lib/google-calendar').then(({ syncBookingSoon }) => syncBookingSoon(id, background)).catch(() => {});
      return ok(after);
    }

    // Staff-side Solo -> Couple conversion (same date/time, price difference
    // collected online via Razorpay). Same shared logic + eligibility rules
    // as the customer self-service version — see lib/session-mode-upgrade.js.
    //   GET  /api/admin/bookings/:id/session-mode-quote
    //   POST /api/admin/bookings/:id/session-mode/order
    //   POST /api/admin/bookings/:id/session-mode/verify
    if (id && segs[2] === 'session-mode-quote' && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_EDIT);
      if (permErr) return permErr;
      const { quoteSessionModeUpgrade } = await import('@/lib/session-mode-upgrade');
      const q = await quoteSessionModeUpgrade(id);
      if (!q.ok) return ok({ eligible: false, reason: q.error });
      return ok({ eligible: true, diffInr: q.diffInr, newTotalInr: q.newTotalInr });
    }
    if (id && segs[2] === 'session-mode' && segs[3] === 'order' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_EDIT);
      if (permErr) return permErr;
      const { createSessionModeUpgradeOrder } = await import('@/lib/session-mode-upgrade');
      const r = await createSessionModeUpgradeOrder(id);
      if (!r.ok) return err(r.error, r.error === 'razorpay_not_configured' ? 503 : 400, { details: r.details });
      return ok({ order: r.order, keyId: r.keyId, diffInr: r.diffInr });
    }
    if (id && segs[2] === 'session-mode' && segs[3] === 'verify' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return err('missing_fields', 400);
      const { data: beforeRow } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const before = await toBookingFull(supabase, beforeRow);
      const { verifySessionModeUpgrade } = await import('@/lib/session-mode-upgrade');
      const r = await verifySessionModeUpgrade({ bookingId: id, razorpay_order_id, razorpay_payment_id, razorpay_signature, actorId: user.id });
      if (!r.ok) return err(r.error, r.error === 'conversion_failed_after_payment' ? 409 : 400, { reason: r.reason });
      const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
      const after = await toBookingFull(supabase, afterRow);
      await logActivity(supabase, { actorId: user.id, action: 'booking:session-mode-upgrade', entityType: 'booking', entityId: id, before, after });
      return ok(after);
    }
  }

  /* ---------- Universal search ---------- */
  if (segs[0] === 'search' && method === 'GET') {
    const url = new URL(req.url);
    const q = (url.searchParams.get('q') || '').trim();
    if (!q) return ok({ customers: [], bookings: [], pages: [] });
    const [{ data: customers }, { data: bookings }, { data: pages }] = await Promise.all([
      supabase.from('customers').select('*').or(ilikeOr(['name', 'email', 'phone'], q)).limit(6),
      supabase.from('bookings').select('*').or(ilikeOr(['ref', 'contact_name', 'contact_phone'], q)).limit(6),
      supabase.from('pages').select('*').or(`slug.ilike.%${q}%`).limit(6),
    ]);
    return ok({
      customers: (customers || []).map(toCustomer),
      bookings:  (bookings || []).map(toBooking),
      pages:     (pages || []).map(toPage),
    });
  }

  /* ---------- Abandoned checkouts (booking left at the Confirm step) ---------- */
  if (segs[0] === 'abandoned-checkouts') {
    const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_VIEW);
    if (permErr) return permErr;
    const ac = await import('@/lib/abandoned-checkouts');
    if (segs.length === 1 && method === 'GET') return ok(await ac.listCheckoutDrafts({ status: new URL(req.url).searchParams.get('status') || undefined }));
    if (segs.length === 2 && method === 'PATCH') {
      const b = await req.json().catch(() => ({}));
      return (await ac.setCheckoutDraftStatus(segs[1], b.status)) ? ok({ ok: true }) : err('invalid_status', 400);
    }
    return err('not_found', 404);
  }

  /* ---------- Website enquiries ---------- */
  if (segs[0] === 'enquiries') {
    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_VIEW);
      if (permErr) return permErr;
      const { data: rows, error } = await supabase.from('leads').select('*').neq('source', 'abandoned_checkout').order('created_at', { ascending: false }).limit(2000);
      if (error) return err('load_failed', 500);
      return ok((rows || []).map((r) => ({
        id: r.id, name: r.name, email: r.email, phone: r.data?.phone || '', topic: r.data?.topic || '', company: r.company || '',
        teamSize: r.team_size || '', message: r.notes || '', source: r.source, status: r.status, createdAt: r.created_at,
      })));
    }
    if (segs.length === 2 && method === 'PATCH') {
      const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_EDIT);
      if (permErr) return permErr;
      const { status } = await req.json().catch(() => ({}));
      if (!ENQUIRY_STATUSES.includes(status)) return err('invalid_status', 400);
      const { data: row, error } = await supabase.from('leads').update({ status }).eq('id', segs[1]).select('id').maybeSingle();
      if (error) return err('update_failed', 500);
      if (!row) return err('not_found', 404);
      return ok({ ok: true, status });
    }
  }

  /* ---------- Activity log ---------- */
  if (segs[0] === 'activity' && method === 'GET') {
    const permErr = requirePermission(user, PERMISSIONS.ACTIVITY_VIEW);
    if (permErr) return permErr;
    const { data: rows } = await supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(100);
    return ok((rows || []).map((r) => ({ ...r.data, id: r.id, actorId: r.actor_id, action: r.action, createdAt: r.created_at })));
  }

  /* ---------- Referrals + Loyalty ---------- */
  if (segs[0] === 'referrals') {
    const { referralStats, topReferrers } = await import('@/lib/loyalty');
    if (segs[1] === 'stats' && method === 'GET') {
      const [{ count: total }, { count: totalCust }, { data: refRows }] = await Promise.all([
        supabase.from('referrals').select('id', { count: 'exact', head: true }),
        supabase.from('customers').select('id', { count: 'exact', head: true }),
        supabase.from('referrals').select('total_inr, referrer_reward'),
      ]);
      const revenue = (refRows || []).reduce((s, r) => s + Number(r.total_inr || 0), 0);
      const rewards = (refRows || []).reduce((s, r) => s + Number(r.referrer_reward || 0), 0);
      const top = await topReferrers({ limit: 15 });
      return ok({
        totalReferrals: total || 0, totalRevenue: revenue, totalRewards: rewards,
        conversionRate: totalCust > 0 ? (total || 0) / totalCust : 0,
        topReferrers: top,
      });
    }
    if (segs[1] === 'customer' && segs[2] && method === 'GET') {
      return ok(await referralStats(segs[2]));
    }
  }

  if (segs[0] === 'wallet') {
    const { customerBalance, customerHistory, postTransaction, LOYALTY_TYPES } = await import('@/lib/loyalty');
    if (segs[1] && segs[2] === 'balance' && method === 'GET') {
      const bal = await customerBalance(segs[1]);
      return ok({ balance: bal });
    }
    if (segs[1] && segs[2] === 'history' && method === 'GET') {
      return ok(await customerHistory(segs[1], 100));
    }
    if (segs[1] && segs[2] === 'adjust' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.CUSTOMERS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const points = Number(body.points);
      if (!Number.isFinite(points) || points === 0) return err('invalid_points', 400);
      const tx = await postTransaction({ customerId: segs[1], type: LOYALTY_TYPES.MANUAL_ADJUSTMENT, points, note: body.note || 'Manual adjustment', actorId: user.id });
      await logActivity(supabase, { actorId: user.id, action: 'wallet:adjust', entityType: 'wallet', entityId: segs[1], after: tx });
      return ok(tx);
    }
  }

  /* ---------- Outcome → Therapy mapping (admin-editable) ---------- */
  if (segs[0] === 'outcome-mapping') {
    if (segs.length === 1 && method === 'GET') {
      const { data: rows } = await supabase.from('outcome_therapy_map').select('*').order('outcome_slug', { ascending: true });
      return ok((rows || []).map((r) => ({ ...r.data, outcomeSlug: r.outcome_slug, active: r.active, createdAt: r.created_at, updatedAt: r.updated_at })));
    }
    if (segs.length === 2 && method === 'GET') {
      const { data: row } = await supabase.from('outcome_therapy_map').select('*').eq('outcome_slug', segs[1]).maybeSingle();
      if (!row) return err('not_found', 404);
      return ok({ ...row.data, outcomeSlug: row.outcome_slug, active: row.active, createdAt: row.created_at, updatedAt: row.updated_at });
    }
    if (segs.length === 2 && method === 'PUT') {
      const permErr = requirePermission(user, PERMISSIONS.SERVICES_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const outcomeSlug = segs[1];
      const now = new Date().toISOString();
      const therapies = Array.isArray(body.therapies) ? body.therapies : [];
      const cleanedTherapies = therapies.map((t, i) => ({
        slug: t.slug, label: t.label || t.slug, role: t.role || 'Adjunct', description: t.description || '',
        durationMin: t.durationMin ? Number(t.durationMin) : null,
        displayOrder: t.displayOrder != null ? Number(t.displayOrder) : i,
      })).sort((a, b) => a.displayOrder - b.displayOrder);
      const active = body.active !== false;
      const doc = {
        outcomeSlug, therapies: cleanedTherapies,
        defaultSelected: Array.isArray(body.defaultSelected) ? body.defaultSelected : [],
        branchIds: Array.isArray(body.branchIds) ? body.branchIds : [],
        active, updatedAt: now, updatedBy: user.id,
      };
      const { data: existing } = await supabase.from('outcome_therapy_map').select('id, created_at').eq('outcome_slug', outcomeSlug).maybeSingle();
      await supabase.from('outcome_therapy_map').upsert({
        id: existing?.id || randomUUID(), outcome_slug: outcomeSlug, active, created_at: existing?.created_at || now, updated_at: now,
        data: { therapies: cleanedTherapies, defaultSelected: doc.defaultSelected, branchIds: doc.branchIds, updatedBy: user.id },
      }, { onConflict: 'outcome_slug' });
      await logActivity(supabase, { actorId: user.id, action: 'outcome_map:update', entityType: 'outcome_map', entityId: outcomeSlug, after: doc });
      return ok(doc);
    }
    if (segs.length === 2 && method === 'DELETE') {
      const permErr = requirePermission(user, PERMISSIONS.SERVICES_EDIT);
      if (permErr) return permErr;
      await supabase.from('outcome_therapy_map').delete().eq('outcome_slug', segs[1]);
      return ok({ ok: true });
    }
  }

  /* ---------- Branches (multi-branch foundation) ---------- */
  if (segs[0] === 'branches') {
    const toBranchDoc = (row) => ({ ...row.data, id: row.id, code: row.code, name: row.name, isDefault: row.is_default, hours: row.hours, createdAt: row.created_at, updatedAt: row.updated_at });

    if (segs.length === 1 && method === 'GET') {
      const { data: rows } = await supabase.from('branches').select('*').order('is_default', { ascending: false }).order('created_at', { ascending: true });
      return ok((rows || []).map(toBranchDoc));
    }
    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.BRANCHES_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.name || !body.code) return err('name_code_required', 400);
      const code = String(body.code).toUpperCase().trim();
      const { data: dup } = await supabase.from('branches').select('id').eq('code', code).maybeSingle();
      if (dup) return err('code_taken', 409);
      const { count } = await supabase.from('branches').select('id', { count: 'exact', head: true });
      const isFirst = !count;
      const now = new Date().toISOString();
      const id = randomUUID();
      const row = {
        id, code, name: body.name, is_default: isFirst, hours: body.hours || {}, created_at: now, updated_at: now,
        data: { address: body.address || '', phone: body.phone || '', whatsapp: body.whatsapp || '', email: body.email || '', timezone: body.timezone || 'Asia/Kolkata', currency: body.currency || 'INR', status: body.status || 'active', holidays: body.holidays || [] },
      };
      await supabase.from('branches').insert(row);
      const doc = toBranchDoc(row);
      await logActivity(supabase, { actorId: user.id, action: 'branch:create', entityType: 'branch', entityId: id, after: doc });
      return ok(doc);
    }

    const bid = segs[1];
    if (bid && segs.length === 2 && method === 'GET') {
      const { data: row } = await supabase.from('branches').select('*').eq('id', bid).maybeSingle();
      if (!row) return err('not_found', 404);
      return ok(toBranchDoc(row));
    }
    if (bid && segs.length === 2 && method === 'PATCH') {
      const permErr = requirePermission(user, PERMISSIONS.BRANCHES_EDIT);
      if (permErr) return permErr;
      const { data: beforeRow } = await supabase.from('branches').select('*').eq('id', bid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const body = await req.json().catch(() => ({}));
      const { id: _id, isDefault: _def, code: newCode, name, hours, ...restExtra } = body;
      const patch = { updated_at: new Date().toISOString() };
      if (name) patch.name = name;
      if (hours) patch.hours = hours;
      if (newCode) {
        const c = String(newCode).toUpperCase().trim();
        if (c !== beforeRow.code) {
          const { data: dup } = await supabase.from('branches').select('id').eq('code', c).neq('id', bid).maybeSingle();
          if (dup) return err('code_taken', 409);
          patch.code = c;
        }
      }
      if (Object.keys(restExtra).length) patch.data = { ...beforeRow.data, ...restExtra };
      await supabase.from('branches').update(patch).eq('id', bid);
      const { data: afterRow } = await supabase.from('branches').select('*').eq('id', bid).single();
      await logActivity(supabase, { actorId: user.id, action: 'branch:update', entityType: 'branch', entityId: bid, before: toBranchDoc(beforeRow), after: toBranchDoc(afterRow) });
      return ok(toBranchDoc(afterRow));
    }
    if (bid && segs.length === 2 && method === 'DELETE') {
      const permErr = requirePermission(user, PERMISSIONS.BRANCHES_EDIT);
      if (permErr) return permErr;
      const { data: row } = await supabase.from('branches').select('*').eq('id', bid).maybeSingle();
      if (!row) return err('not_found', 404);
      if (row.is_default) return err('cannot_delete_default', 400);
      await supabase.from('branches').delete().eq('id', bid);
      await logActivity(supabase, { actorId: user.id, action: 'branch:delete', entityType: 'branch', entityId: bid, before: toBranchDoc(row) });
      return ok({ ok: true });
    }
    // POST /branches/:id/default → promote to default
    if (bid && segs[2] === 'default' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.BRANCHES_EDIT);
      if (permErr) return permErr;
      const { data: row } = await supabase.from('branches').select('id').eq('id', bid).maybeSingle();
      if (!row) return err('not_found', 404);
      await supabase.from('branches').update({ is_default: false }).neq('id', bid);
      await supabase.from('branches').update({ is_default: true, updated_at: new Date().toISOString() }).eq('id', bid);
      await logActivity(supabase, { actorId: user.id, action: 'branch:set_default', entityType: 'branch', entityId: bid });
      return ok({ ok: true });
    }
  }

  /* ---------- SSE stream (dashboard tick) ---------- */
  if (segs[0] === 'stream' && method === 'GET') {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (data) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        send({ type: 'hello', at: new Date().toISOString() });
        const interval = setInterval(async () => {
          try {
            const sb2 = getSupabase();
            const now = new Date(); now.setHours(0,0,0,0);
            const { count: bookingsToday } = await sb2.from('bookings').select('id', { count: 'exact', head: true }).gte('created_at', now.toISOString());
            send({ type: 'tick', at: new Date().toISOString(), bookingsToday: bookingsToday || 0 });
          } catch (e) {
            send({ type: 'error', message: e.message });
          }
        }, 15_000);
        req.signal?.addEventListener?.('abort', () => {
          clearInterval(interval);
          try { controller.close(); } catch { /* noop */ }
        });
      },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  }

  /* ---------- Users (Super Admin only) ---------- */
  if (segs[0] === 'users') {
    if (user.role !== 'super_admin') return err('forbidden', 403);
    if (segs.length === 1 && method === 'GET') {
      const { data: rows } = await supabase.from('users').select('*').order('created_at', { ascending: false });
      return ok((rows || []).map((r) => ({ ...r.data, id: r.id, email: r.email, name: r.name, role: r.role, permissions: r.permissions, status: r.status, branchId: r.branch_id, lastLoginAt: r.last_login_at, createdAt: r.created_at })));
    }
    if (segs.length === 1 && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      if (!body.email || !body.name || !body.password) return err('missing_fields', 400);
      const { data: exists } = await supabase.from('users').select('id').eq('email', body.email.toLowerCase()).maybeSingle();
      if (exists) return err('email_exists', 400);
      const id = randomUUID();
      const row = {
        id, email: body.email.toLowerCase(), name: body.name, role: body.role || 'reception',
        permissions: body.permissions || [], password_hash: await hashPassword(body.password),
        status: 'active', created_at: new Date().toISOString(),
      };
      await supabase.from('users').insert(row);
      return ok({ id, email: row.email, name: row.name, role: row.role, permissions: row.permissions, status: row.status, createdAt: row.created_at });
    }
  }

  /* ---------- Roles catalog (read only) ---------- */
  if (segs[0] === 'roles' && method === 'GET') {
    return ok(Object.values(ROLES).map((r) => ({
      key: r.key, label: r.label, description: r.description,
      permissions: r.permissions === '*' ? '*' : r.permissions,
    })));
  }

  /* ---------- Services (therapies / journeys / packages) ---------- */
  if (segs[0] === 'services') {
    const sub = segs[1];
    const kinds = ['therapies', 'journeys', 'packages'];
    if (!kinds.includes(sub)) return err('unknown_service_kind', 404);

    if (segs.length === 2 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.SERVICES_VIEW);
      if (permErr) return permErr;
      if (sub === 'therapies') {
        const { data: rows } = await supabase.from('therapies').select('*, therapy_resources(resource_id)').order('created_at', { ascending: false });
        return ok((rows || []).map((r) => ({ ...toTherapy(r), resourceIds: (r.therapy_resources || []).map((tr) => tr.resource_id) })));
      }
      const { data: rows } = await supabase.from(sub).select('*').order('created_at', { ascending: false });
      return ok((rows || []).map((r) => ({ ...r.data, id: r.id, slug: r.slug, name: r.name, active: r.active, defaultPrice: r.default_price, createdAt: r.created_at, updatedAt: r.updated_at })));
    }
    if (segs.length === 2 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.SERVICES_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.name) return err('name_required', 400);
      const now = new Date().toISOString();
      const id = randomUUID();
      const slug = body.slug || slugify(body.name);
      if (sub === 'therapies') {
        const row = {
          id, slug, name: body.name, is_system: false, active: body.active !== false,
          online_booking_enabled: body.onlineBookingEnabled !== false,
          duration_min: Number(body.durationMin) || 60, pre_buffer_min: Number(body.preBufferMin) || 0,
          post_buffer_min: Number(body.postBufferMin) || 0, cleaning_buffer_min: Number(body.cleaningBufferMin) || 15,
          max_capacity: Number(body.maxCapacity) || 1, default_price: Number(body.defaultPrice) || 0,
          tax_hsn: body.taxHsn || '999722', description: body.description || '', hero_image: body.heroImage || '',
          images: Array.isArray(body.images) ? body.images : [], branch_ids: Array.isArray(body.branchIds) ? body.branchIds : [],
          seo: body.seo || null, created_at: now, updated_at: now,
        };
        const { error } = await supabase.from('therapies').insert(row);
        if (error) return err(error.message, 400);
        const resourceIds = Array.isArray(body.resourceIds) ? body.resourceIds : [];
        for (const rid of resourceIds) await supabase.from('therapy_resources').insert({ therapy_id: id, resource_id: rid });
        const doc = { ...toTherapy(row), resourceIds };
        await logActivity(supabase, { actorId: user.id, action: `${sub}:create`, entityType: sub, entityId: id, after: doc });
        return ok(doc);
      }
      const { name, ...restBody } = body;
      const row = { id, slug, name: body.name, active: body.active !== false, default_price: Number(body.defaultPrice) || 0, created_at: now, updated_at: now, data: restBody };
      await supabase.from(sub).insert(row);
      const doc = { ...restBody, id, slug, name: body.name, active: row.active, defaultPrice: row.default_price, createdAt: now, updatedAt: now };
      await logActivity(supabase, { actorId: user.id, action: `${sub}:create`, entityType: sub, entityId: id, after: doc });
      return ok(doc);
    }
    const sid = segs[2];
    if (sid && method === 'GET' && segs.length === 3) {
      if (sub === 'therapies') {
        const { data: row } = await supabase.from('therapies').select('*, therapy_resources(resource_id)').eq('id', sid).maybeSingle();
        if (!row) return err('not_found', 404);
        return ok({ ...toTherapy(row), resourceIds: (row.therapy_resources || []).map((tr) => tr.resource_id) });
      }
      const { data: row } = await supabase.from(sub).select('*').eq('id', sid).maybeSingle();
      if (!row) return err('not_found', 404);
      return ok({ ...row.data, id: row.id, slug: row.slug, name: row.name, active: row.active, defaultPrice: row.default_price, createdAt: row.created_at, updatedAt: row.updated_at });
    }
    if (sid && method === 'PATCH' && segs.length === 3) {
      const permErr = requirePermission(user, PERMISSIONS.SERVICES_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const { id: _id, resourceIds, ...rest } = body;
      const now = new Date().toISOString();
      if (sub === 'therapies') {
        const { data: beforeRow } = await supabase.from('therapies').select('*, therapy_resources(resource_id)').eq('id', sid).maybeSingle();
        if (!beforeRow) return err('not_found', 404);
        const before = { ...toTherapy(beforeRow), resourceIds: (beforeRow.therapy_resources || []).map((tr) => tr.resource_id) };
        const colMap = {
          name: 'name', slug: 'slug', active: 'active', onlineBookingEnabled: 'online_booking_enabled', durationMin: 'duration_min',
          preBufferMin: 'pre_buffer_min', postBufferMin: 'post_buffer_min', cleaningBufferMin: 'cleaning_buffer_min',
          maxCapacity: 'max_capacity', defaultPrice: 'default_price', taxHsn: 'tax_hsn', description: 'description',
          heroImage: 'hero_image', images: 'images', branchIds: 'branch_ids', seo: 'seo', concurrentResources: 'concurrent_resources',
          durationOptions: 'duration_options',
        };
        const patch = { updated_at: now };
        const extra = {};
        for (const [k, v] of Object.entries(rest)) { if (colMap[k]) patch[colMap[k]] = v; else extra[k] = v; }
        if (Object.keys(extra).length) patch.data = { ...beforeRow.data, ...extra };
        await supabase.from('therapies').update(patch).eq('id', sid);
        if (Array.isArray(resourceIds)) {
          await supabase.from('therapy_resources').delete().eq('therapy_id', sid);
          for (const rid of resourceIds) await supabase.from('therapy_resources').insert({ therapy_id: sid, resource_id: rid });
        }
        const { data: afterRow } = await supabase.from('therapies').select('*, therapy_resources(resource_id)').eq('id', sid).single();
        const after = { ...toTherapy(afterRow), resourceIds: (afterRow.therapy_resources || []).map((tr) => tr.resource_id) };
        await logActivity(supabase, { actorId: user.id, action: `${sub}:update`, entityType: sub, entityId: sid, before, after });
        return ok(after);
      }
      const { data: beforeRow } = await supabase.from(sub).select('*').eq('id', sid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const { name, slug, active, defaultPrice, ...extra } = rest;
      const patch = { updated_at: now, data: { ...beforeRow.data, ...extra } };
      if (name !== undefined) patch.name = name;
      if (slug !== undefined) patch.slug = slug;
      if (active !== undefined) patch.active = active;
      if (defaultPrice !== undefined) patch.default_price = Number(defaultPrice) || 0;
      await supabase.from(sub).update(patch).eq('id', sid);
      const { data: afterRow } = await supabase.from(sub).select('*').eq('id', sid).single();
      const after = { ...afterRow.data, id: afterRow.id, slug: afterRow.slug, name: afterRow.name, active: afterRow.active, defaultPrice: afterRow.default_price, createdAt: afterRow.created_at, updatedAt: afterRow.updated_at };
      await logActivity(supabase, { actorId: user.id, action: `${sub}:update`, entityType: sub, entityId: sid, before: { ...beforeRow.data, id: beforeRow.id }, after });
      return ok(after);
    }
    if (sid && method === 'DELETE' && segs.length === 3) {
      const permErr = requirePermission(user, PERMISSIONS.SERVICES_EDIT);
      if (permErr) return permErr;
      const { data: before } = await supabase.from(sub).select('*').eq('id', sid).maybeSingle();
      if (!before) return err('not_found', 404);
      if (sub === 'therapies' && before.is_system) return err('system_therapy_cannot_be_deleted', 400);
      await supabase.from(sub).delete().eq('id', sid);
      await logActivity(supabase, { actorId: user.id, action: `${sub}:delete`, entityType: sub, entityId: sid, before });
      return ok({ ok: true });
    }
  }

  /* ---------- Memberships (plans + subscriptions) ---------- */
  if (segs[0] === 'memberships') {
    if (segs[1] === 'subs') {
      if (segs.length === 2 && method === 'GET') {
        const permErr = requirePermission(user, PERMISSIONS.MEMBERSHIPS_VIEW);
        if (permErr) return permErr;
        const { data: rows } = await supabase.from('member_subscriptions').select('*').order('starts_at', { ascending: false }).limit(400);
        const customerIds = [...new Set((rows || []).map((r) => r.customer_id).filter(Boolean))];
        const { data: customerRows } = customerIds.length
          ? await supabase.from('customers').select('id,name,email').in('id', customerIds)
          : { data: [] };
        const customerById = new Map((customerRows || []).map((c) => [c.id, c]));
        return ok((rows || []).map((r) => {
          const sub = toSubscription(r);
          const customer = customerById.get(r.customer_id);
          return { ...sub, customerName: customer?.name || '', customerEmail: customer?.email || '' };
        }));
      }
      if (segs.length === 2 && method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.MEMBERSHIPS_EDIT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        if (!body.customerId || !body.membershipId) return err('customer_and_plan_required', 400);
        try {
          const { grantSubscription } = await import('@/lib/memberships');
          const doc = await grantSubscription({ customerId: body.customerId, planId: body.membershipId, payment: { method: body.paymentMethod || 'offline', ref: body.paymentRef || null }, actorId: user.id });
          await logActivity(supabase, { actorId: user.id, action: 'membership_sub:create', entityType: 'memberSubscription', entityId: doc.id, after: doc });
          return ok(doc);
        } catch (e) { return err(e.message || 'grant_failed', 400); }
      }
      const sid = segs[2];
      if (sid && segs[3] === 'usage' && method === 'GET') {
        const { data: rows } = await supabase.from('membership_usage').select('*').eq('subscription_id', sid).order('consumed_at', { ascending: false }).limit(200);
        return ok((rows || []).map((r) => ({ ...r.data, id: r.id, subscriptionId: r.subscription_id, bookingId: r.booking_id, therapySlug: r.therapy_slug, consumedAt: r.consumed_at })));
      }
      if (sid && segs[3] === 'ledger' && method === 'GET') {
        const { data: rows } = await supabase.from('membership_transactions').select('*').eq('subscription_id', sid).order('created_at', { ascending: false }).limit(200);
        return ok((rows || []).map((r) => ({ ...r.data, id: r.id, subscriptionId: r.subscription_id, type: r.type, note: r.note, amount: r.amount, actorId: r.actor_id, createdAt: r.created_at })));
      }
      if (sid && segs[3] && method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.MEMBERSHIPS_EDIT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        try {
          const m = await import('@/lib/memberships');
          let after;
          if (segs[3] === 'freeze')   after = await m.freezeSubscription({ subscriptionId: sid, actorId: user.id, reason: body.reason });
          else if (segs[3] === 'unfreeze') after = await m.unfreezeSubscription({ subscriptionId: sid, actorId: user.id });
          else if (segs[3] === 'extend')   after = await m.extendSubscription({ subscriptionId: sid, days: Number(body.days) || 30, actorId: user.id, note: body.note });
          else if (segs[3] === 'adjust')   after = await m.adjustSubscription({ subscriptionId: sid, sessionsDelta: Number(body.sessionsDelta) || 0, walletDelta: Number(body.walletDelta) || 0, therapySlug: body.therapySlug || null, actorId: user.id, note: body.note });
          else if (segs[3] === 'cancel')   after = await m.cancelSubscription({ subscriptionId: sid, actorId: user.id, reason: body.reason });
          else if (segs[3] === 'created-in-error') after = await m.markSubscriptionCreatedInError({ subscriptionId: sid, actorId: user.id, actorName: user.name || user.email || '', reason: String(body.reason || '').trim().slice(0, 300) });
          else if (segs[3] === 'mark-paid') after = await m.markSubscriptionPaid({ subscriptionId: sid, actorId: user.id, paymentRef: body.paymentRef, method: body.method || 'offline' });
          else return err('unknown_action', 400);
          await logActivity(supabase, { actorId: user.id, action: `membership_sub:${segs[3]}`, entityType: 'memberSubscription', entityId: sid, after });
          return ok(after);
        } catch (e) {
          if (e.code === 'cannot_cancel_paid_subscription') return err(e.code, 403, { message: e.message });
          if (e.code === 'membership_in_use' || e.code === 'already_marked') return err(e.code, 409, { message: e.message });
          if (e.code === 'end_before_today' || e.code === 'bad_days') return err(e.code, 400, { message: e.message });
          return err(e.message || 'action_failed', 400);
        }
      }
    }

    // Plans
    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.MEMBERSHIPS_VIEW);
      if (permErr) return permErr;
      const { data: rows } = await supabase.from('memberships').select('*').order('created_at', { ascending: false });
      const docs = (rows || []).map((r) => ({ ...r.plan, id: r.id, slug: r.slug, name: r.name, active: r.active, createdAt: r.created_at, updatedAt: r.updated_at }))
        .sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
      return ok(docs);
    }
    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.MEMBERSHIPS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.name || !body.price) return err('name_price_required', 400);
      const { normalizePlan } = await import('@/lib/memberships');
      const plan = normalizePlan({ ...body, id: randomUUID(), createdAt: new Date().toISOString() });
      const { name, slug, active, createdAt, updatedAt, id, ...planRest } = plan;
      await supabase.from('memberships').insert({ id, slug, name, active, plan: planRest, created_at: createdAt, updated_at: updatedAt });
      await logActivity(supabase, { actorId: user.id, action: 'membership:create', entityType: 'membership', entityId: id, after: plan });
      return ok(plan);
    }
    const mid = segs[1];
    if (mid && method === 'PATCH' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.MEMBERSHIPS_EDIT);
      if (permErr) return permErr;
      const { data: beforeRow } = await supabase.from('memberships').select('*').eq('id', mid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const before = { ...beforeRow.plan, id: beforeRow.id, slug: beforeRow.slug, name: beforeRow.name, active: beforeRow.active };
      const body = await req.json().catch(() => ({}));
      const { id: _id, ...rest } = body;
      const { normalizePlan } = await import('@/lib/memberships');
      // Changing the days in the editor replaces a validity sold by the month.
      if (rest.validityDays !== undefined && Number(rest.validityDays) !== Number(before.validityDays) && rest.validityMonths === undefined) rest.validityMonths = 0;
      const merged = normalizePlan({ ...before, ...rest, id: mid });
      const { name, slug, active, createdAt, updatedAt, id, ...planRest } = merged;
      await supabase.from('memberships').update({ name, slug, active, plan: planRest, updated_at: updatedAt }).eq('id', mid);
      await logActivity(supabase, { actorId: user.id, action: 'membership:update', entityType: 'membership', entityId: mid, before, after: merged });
      return ok(merged);
    }
    if (mid && method === 'DELETE' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.MEMBERSHIPS_EDIT);
      if (permErr) return permErr;
      const { data: before } = await supabase.from('memberships').select('*').eq('id', mid).maybeSingle();
      if (!before) return err('not_found', 404);
      await supabase.from('memberships').delete().eq('id', mid);
      await logActivity(supabase, { actorId: user.id, action: 'membership:delete', entityType: 'membership', entityId: mid, before });
      return ok({ ok: true });
    }
  }

  /* ---------- Coupons (Influencer / Marketing) ---------- */
  if (segs[0] === 'coupons') {
    const { createCoupon, updateCoupon, deleteCoupon, listCoupons, getById, reportCoupons, listRedemptions } = await import('@/lib/coupons');

    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      return ok(await listCoupons());
    }
    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.code)          return err('code_required', 400);
      if (!body.discountValue) return err('discount_value_required', 400);
      try {
        const doc = await createCoupon({ ...body, createdBy: user.id });
        await logActivity(supabase, { actorId: user.id, action: 'coupon:create', entityType: 'coupon', entityId: doc.id, after: doc });
        return ok(doc);
      } catch (e) { return err(e.message || 'create_failed', 400); }
    }
    if (segs[1] === 'report' && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      const url = new URL(req.url);
      return ok(await reportCoupons({ from: url.searchParams.get('from'), to: url.searchParams.get('to') }));
    }
    const cid = segs[1];
    if (cid && segs[2] === 'redemptions' && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      return ok(await listRedemptions({ couponId: cid }));
    }
    if (cid && method === 'GET' && segs.length === 2) {
      const doc = await getById(cid);
      if (!doc) return err('not_found', 404);
      return ok(doc);
    }
    if (cid && method === 'PATCH' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      try {
        const before = await getById(cid);
        const after  = await updateCoupon(cid, body);
        await logActivity(supabase, { actorId: user.id, action: 'coupon:update', entityType: 'coupon', entityId: cid, before, after });
        return ok(after);
      } catch (e) { return err(e.message || 'update_failed', 400); }
    }
    if (cid && method === 'DELETE' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      const before = await getById(cid);
      if (!before) return err('not_found', 404);
      await deleteCoupon(cid);
      await logActivity(supabase, { actorId: user.id, action: 'coupon:delete', entityType: 'coupon', entityId: cid, before });
      return ok({ ok: true });
    }
  }

  /* ---------- Gift Cards ---------- */
  if (segs[0] === 'giftcards') {
    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.GIFTCARDS_VIEW);
      if (permErr) return permErr;
      const url = new URL(req.url);
      const status = url.searchParams.get('status');
      let query = supabase.from('giftcards').select('*').order('created_at', { ascending: false }).limit(400);
      if (status) query = query.eq('status', status);
      const { data: rows } = await query;
      return ok((rows || []).map(toGiftcard));
    }
    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.GIFTCARDS_ISSUE);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const amount = Number(body.amount);
      if (!amount || amount < 100) return err('amount_required', 400);
      const code = generateGiftCode();
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      const id = randomUUID();
      const expiresAt = (() => { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toISOString(); })();
      const now = new Date().toISOString();
      const row = {
        id, code, pin, balance: amount, status: 'active', claimed_by_customer_id: null, claimed_at: null,
        expires_at: expiresAt, created_at: now, updated_at: now,
        data: {
          designId: body.designId || 'halite', amount, from: body.from || { name: '', email: '' }, to: body.to || { name: '', email: '', phone: '' },
          message: body.message || '', deliverAt: body.deliverAt || null, deliveryStatus: 'pending', issuedBy: user.id,
          corporateOrderId: body.corporateOrderId || null, applicableTherapies: Array.isArray(body.applicableTherapies) ? body.applicableTherapies : [],
          applicableBranches: Array.isArray(body.applicableBranches) ? body.applicableBranches : [],
        },
      };
      await supabase.from('giftcards').insert(row);
      const doc = toGiftcard(row);
      await logActivity(supabase, { actorId: user.id, action: 'giftcard:issue', entityType: 'giftcard', entityId: id, after: doc });
      return ok(doc);
    }

    if (segs[1] === 'by-code' && segs[2] && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.GIFTCARDS_VIEW);
      if (permErr) return permErr;
      const { data: row } = await supabase.from('giftcards').select('*').eq('code', String(segs[2]).toUpperCase()).maybeSingle();
      if (!row) return err('not_found', 404);
      return ok(toGiftcard(row));
    }

    const gid = segs[1];
    if (gid && method === 'GET' && segs.length === 2) {
      const { data: row } = await supabase.from('giftcards').select('*').eq('id', gid).maybeSingle();
      if (!row) return err('not_found', 404);
      return ok(toGiftcard(row));
    }
    if (gid && segs[2] === 'redeem' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.GIFTCARDS_REDEEM);
      if (permErr) return permErr;
      const { data: beforeRow } = await supabase.from('giftcards').select('*').eq('id', gid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const before = toGiftcard(beforeRow);
      const body = await req.json().catch(() => ({}));
      const amt = Math.min(Number(body.amount) || before.balance, before.balance);
      if (amt <= 0) return err('nothing_to_redeem', 400);
      const newBalance = before.balance - amt;
      await supabase.from('giftcards').update({
        balance: newBalance, status: newBalance === 0 ? 'redeemed' : 'active', updated_at: new Date().toISOString(),
      }).eq('id', gid);
      const { data: afterRow } = await supabase.from('giftcards').select('*').eq('id', gid).single();
      const after = toGiftcard(afterRow);
      await logActivity(supabase, { actorId: user.id, action: 'giftcard:redeem', entityType: 'giftcard', entityId: gid, before, after });
      return ok(after);
    }
  }

  /* ---------- Products & Inventory ---------- */
  if (segs[0] === 'product-categories') {
    if (segs.length === 1 && method === 'GET') {
      const { data: rows } = await supabase.from('product_categories').select('*').order('created_at', { ascending: true });
      return ok((rows || []).map((r) => ({ ...r.data, id: r.id, name: r.name, active: r.active, createdAt: r.created_at })));
    }
    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.PRODUCTS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.name) return err('name_required', 400);
      const id = randomUUID();
      const row = { id, name: body.name, active: true, created_at: new Date().toISOString(), data: { sort: Number(body.sort) || 0 } };
      await supabase.from('product_categories').insert(row);
      return ok({ id, name: body.name, sort: row.data.sort, createdAt: row.created_at });
    }
    const cid = segs[1];
    if (cid && method === 'DELETE') {
      const permErr = requirePermission(user, PERMISSIONS.PRODUCTS_EDIT);
      if (permErr) return permErr;
      await supabase.from('product_categories').delete().eq('id', cid);
      return ok({ ok: true });
    }
  }

  if (segs[0] === 'products') {
    const toProduct = (r) => ({ ...r.data, id: r.id, categoryId: r.category_id, name: r.name, price: Number(r.price), stock: r.stock, active: r.active, createdAt: r.created_at, updatedAt: r.updated_at });
    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.PRODUCTS_VIEW);
      if (permErr) return permErr;
      const { data: rows } = await supabase.from('products').select('*').order('created_at', { ascending: false }).limit(400);
      return ok((rows || []).map(toProduct));
    }
    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.PRODUCTS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.name || !body.price) return err('name_price_required', 400);
      const id = randomUUID();
      const now = new Date().toISOString();
      const row = {
        id, category_id: body.categoryId || null, name: body.name, price: Number(body.price), stock: Number(body.stock) || 0,
        active: body.active !== false, created_at: now, updated_at: now,
        data: { sku: body.sku || `SW-${Date.now().toString(36).toUpperCase()}`, tax: Number(body.tax) || 18, lowStockAt: Number(body.lowStockAt) || 3, images: body.images || [] },
      };
      await supabase.from('products').insert(row);
      const doc = toProduct(row);
      await logActivity(supabase, { actorId: user.id, action: 'product:create', entityType: 'product', entityId: id, after: doc });
      return ok(doc);
    }
    const pid = segs[1];
    if (pid && method === 'PATCH' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.PRODUCTS_EDIT);
      if (permErr) return permErr;
      const { data: beforeRow } = await supabase.from('products').select('*').eq('id', pid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const body = await req.json().catch(() => ({}));
      const { id: _id, name, price, stock, active, categoryId, ...extra } = body;
      const patch = { updated_at: new Date().toISOString(), data: { ...beforeRow.data, ...extra } };
      if (name !== undefined) patch.name = name;
      if (price !== undefined) patch.price = Number(price);
      if (stock !== undefined) patch.stock = Number(stock);
      if (active !== undefined) patch.active = active;
      if (categoryId !== undefined) patch.category_id = categoryId;
      await supabase.from('products').update(patch).eq('id', pid);
      const { data: afterRow } = await supabase.from('products').select('*').eq('id', pid).single();
      await logActivity(supabase, { actorId: user.id, action: 'product:update', entityType: 'product', entityId: pid, before: toProduct(beforeRow), after: toProduct(afterRow) });
      return ok(toProduct(afterRow));
    }
    if (pid && segs[2] === 'stock' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.PRODUCTS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const delta = Number(body.delta);
      if (!Number.isFinite(delta)) return err('delta_required', 400);
      const { data: cur } = await supabase.from('products').select('stock').eq('id', pid).maybeSingle();
      if (!cur) return err('not_found', 404);
      await supabase.from('products').update({ stock: (cur.stock || 0) + delta, updated_at: new Date().toISOString() }).eq('id', pid);
      const { data: afterRow } = await supabase.from('products').select('*').eq('id', pid).single();
      await logActivity(supabase, { actorId: user.id, action: 'product:stock', entityType: 'product', entityId: pid, after: { delta, stock: afterRow.stock } });
      return ok(toProduct(afterRow));
    }
    if (pid && method === 'DELETE' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.PRODUCTS_EDIT);
      if (permErr) return permErr;
      const { data: before } = await supabase.from('products').select('*').eq('id', pid).maybeSingle();
      if (!before) return err('not_found', 404);
      await supabase.from('products').delete().eq('id', pid);
      await logActivity(supabase, { actorId: user.id, action: 'product:delete', entityType: 'product', entityId: pid, before: toProduct(before) });
      return ok({ ok: true });
    }
  }

  if (segs[0] === 'orders') {
    const permErr = requirePermission(user, PERMISSIONS.PRODUCTS_VIEW);
    if (permErr) return permErr;
    const { toOrder } = await import('@/lib/db-mappers');

    if (segs.length === 1 && method === 'GET') {
      const url = new URL(req.url);
      const statusQ = url.searchParams.get('status');
      let query = supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(400);
      if (statusQ) query = query.eq('status', statusQ);
      const { data: rows } = await query;
      return ok((rows || []).map(toOrder));
    }

    const oid = segs[1];
    if (oid && segs.length === 2 && method === 'GET') {
      const { data: row } = await supabase.from('orders').select('*').eq('id', oid).maybeSingle();
      if (!row) return err('not_found', 404);
      const { data: items } = await supabase.from('order_items').select('*').eq('order_id', oid).order('created_at', { ascending: true });
      const order = toOrder(row);
      order.items = (items || []).map((it) => ({ id: it.id, productId: it.product_id, name: it.name, price: Number(it.price), qty: it.qty }));
      return ok(order);
    }

    if (oid && segs.length === 2 && method === 'PATCH') {
      const editErr = requirePermission(user, PERMISSIONS.PRODUCTS_EDIT);
      if (editErr) return editErr;
      const { data: beforeRow } = await supabase.from('orders').select('*').eq('id', oid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const body = await req.json().catch(() => ({}));
      const patch = { updated_at: new Date().toISOString() };
      const data = { ...beforeRow.data };
      if (body.status || body.trackingNo !== undefined || body.trackingUrl !== undefined) {
        data.trackingEvents = [...(data.trackingEvents || []), {
          status: body.status || beforeRow.status, trackingNo: body.trackingNo || null, trackingUrl: body.trackingUrl || null,
          at: new Date().toISOString(), by: user.email || user.id,
        }];
      }
      if (body.status) patch.status = body.status;
      patch.data = data;
      await supabase.from('orders').update(patch).eq('id', oid);
      const { data: afterRow } = await supabase.from('orders').select('*').eq('id', oid).single();
      await logActivity(supabase, { actorId: user.id, action: 'order:update', entityType: 'order', entityId: oid, before: toOrder(beforeRow), after: toOrder(afterRow) });
      return ok(toOrder(afterRow));
    }
  }

  /* ---------- Payments & Invoices ---------- */
  if (segs[0] === 'payments') {
    const toPayment = (r) => ({ ...r.data, id: r.id, bookingId: r.booking_id, customerId: r.customer_id, amount: Number(r.amount), method: r.method, status: r.status, createdAt: r.created_at });

    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.PAYMENTS_VIEW);
      if (permErr) return permErr;
      const url = new URL(req.url);
      const methodQ = url.searchParams.get('method');
      let query = supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(400);
      if (methodQ) query = query.eq('method', methodQ);
      const { data: rows } = await query;
      return ok((rows || []).map(toPayment));
    }

    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.PAYMENTS_COLLECT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const total = Number(body.total);
      if (!total || total <= 0) return err('total_required', 400);
      const now = new Date();

      const { data: invNumberRow } = await supabase.rpc('next_invoice_number');
      const invNumber = invNumberRow;
      const gstRate = Number(body.gstRate ?? 18);
      const subtotal = Math.round((total * 100) / (100 + gstRate));
      const taxAmount = total - subtotal;
      const cgst = Math.round(taxAmount / 2);
      const sgst = taxAmount - cgst;

      const paymentId = randomUUID();
      const paymentRow = {
        id: paymentId, booking_id: body.bookingId || null, customer_id: body.customerId || null, amount: total,
        method: body.method || 'cash', status: 'succeeded', created_at: now.toISOString(),
        data: { splits: body.splits || [], ref: body.ref || null, collectedBy: user.id, invoiceNumber: invNumber },
      };
      await supabase.from('payments').insert(paymentRow);

      const invoiceId = randomUUID();
      const invoiceRow = {
        id: invoiceId, number: invNumber, booking_id: body.bookingId || null, customer_id: body.customerId || null,
        customer_name: body.customerName || 'Guest', amount: total, status: 'issued', created_at: now.toISOString(),
        data: {
          gstin: body.customerGstin || null,
          items: body.items || [{ description: body.description || 'Session', qty: 1, unitPrice: subtotal, tax: gstRate, total }],
          subtotal, cgst, sgst, igst: 0, paymentId, paymentMethod: paymentRow.method,
        },
      };
      await supabase.from('invoices').insert(invoiceRow);

      const payment = toPayment(paymentRow);
      const invoice = { ...invoiceRow.data, id: invoiceId, number: invNumber, customerId: invoiceRow.customer_id, customerName: invoiceRow.customer_name, total, createdAt: invoiceRow.created_at };
      await logActivity(supabase, { actorId: user.id, action: 'payment:collect', entityType: 'payment', entityId: paymentId, after: { payment, invoice } });

      return ok({ payment, invoice });
    }

    const pid = segs[1];
    if (pid && segs[2] === 'refund' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.PAYMENTS_REFUND);
      if (permErr) return permErr;
      const { data: beforeRow } = await supabase.from('payments').select('*').eq('id', pid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const before = toPayment(beforeRow);
      const body = await req.json().catch(() => ({}));
      const amount = Math.min(Number(body.amount) || before.amount, before.amount);
      const refundId = randomUUID();
      const refund = {
        id: refundId, paymentId: pid, amount, reason: body.reason || '', approvedBy: user.id, status: 'refunded', createdAt: new Date().toISOString(),
      };
      await supabase.from('refunds').insert({ id: refundId, payment_id: pid, booking_id: beforeRow.booking_id, amount, status: 'refunded', reason: refund.reason, created_at: refund.createdAt, data: { approvedBy: user.id } });
      await supabase.from('payments').update({ status: 'refunded', data: { ...beforeRow.data, refundedAmount: amount } }).eq('id', pid);
      await logActivity(supabase, { actorId: user.id, action: 'payment:refund', entityType: 'payment', entityId: pid, before, after: refund });
      return ok(refund);
    }
  }

  if (segs[0] === 'invoices') {
    const toInvoice = (r) => ({ ...r.data, id: r.id, number: r.number, customerId: r.customer_id, customerName: r.customer_name, total: Number(r.amount), status: r.status, createdAt: r.created_at });
    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.INVOICES_VIEW);
      if (permErr) return permErr;
      const { data: rows } = await supabase.from('invoices').select('*').order('created_at', { ascending: false }).limit(400);
      return ok((rows || []).map(toInvoice));
    }
    const iid = segs[1];
    if (iid && method === 'GET' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.INVOICES_VIEW);
      if (permErr) return permErr;
      const { data: row } = await supabase.from('invoices').select('*').eq('id', iid).maybeSingle();
      if (!row) return err('not_found', 404);
      return ok(toInvoice(row));
    }
  }

  /* ---------- Reports ---------- */
  if (segs[0] === 'reports') {
    const permErr = requirePermission(user, PERMISSIONS.REPORTS_VIEW);
    if (permErr) return permErr;
    const kind = segs[1];
    const url = new URL(req.url);
    const days = Math.min(Math.max(Number(url.searchParams.get('days')) || 30, 1), 365);
    const from = new Date(); from.setDate(from.getDate() - days + 1); from.setHours(0,0,0,0);

    if (kind === 'revenue' && method === 'GET') {
      const { data: rows } = await supabase.from('payments').select('*').gte('created_at', from.toISOString()).neq('status', 'refunded');
      const payments = (rows || []).map((r) => ({ amount: Number(r.amount), method: r.method, createdAt: r.created_at }));
      const daily = bucketByDay(from, days, payments, (p) => p.amount || 0);
      const total = payments.reduce((s, p) => s + (p.amount || 0), 0);
      const byMethod = payments.reduce((acc, p) => { acc[p.method || 'unknown'] = (acc[p.method || 'unknown'] || 0) + (p.amount || 0); return acc; }, {});
      return ok({ total, daily, byMethod, count: payments.length });
    }

    if (kind === 'bookings' && method === 'GET') {
      const { data: rows } = await supabase.from('bookings').select('status, created_at').gte('created_at', from.toISOString());
      const bookings = (rows || []).map((r) => ({ status: r.status, createdAt: r.created_at }));
      const daily = bucketByDay(from, days, bookings, () => 1);
      const byStatus = bookings.reduce((acc, b) => { acc[b.status || 'unknown'] = (acc[b.status || 'unknown'] || 0) + 1; return acc; }, {});
      return ok({ total: bookings.length, daily, byStatus });
    }

    if (kind === 'occupancy' && method === 'GET') {
      const { data: rows } = await supabase.from('bookings').select('primary_resource_name, created_at').gte('created_at', from.toISOString());
      const bookings = (rows || []).map((r) => ({ resourceName: r.primary_resource_name, createdAt: r.created_at }));
      const byResource = bookings.reduce((acc, b) => { const r = b.resourceName || 'other'; acc[r] = (acc[r] || 0) + 1; return acc; }, {});
      return ok({ byResource, total: bookings.length });
    }

    return err('unknown_report', 404);
  }

  /* ---------- Marketing ---------- */
  if (segs[0] === 'marketing') {
    const sub = segs[1];
    const kinds = ['announcements', 'campaigns', 'reviews', 'testimonials'];
    if (!kinds.includes(sub)) return err('unknown_marketing_kind', 404);
    const permView = requirePermission(user, PERMISSIONS.DASHBOARD_VIEW);
    if (permView) return permView;
    const toRow = (r) => ({ ...r.data, id: r.id, active: r.active, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at });

    if (segs.length === 2 && method === 'GET') {
      const { data: rows } = await supabase.from(sub).select('*').order('created_at', { ascending: false }).limit(400);
      return ok((rows || []).map(toRow));
    }
    if (segs.length === 2 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const id = randomUUID();
      const now = new Date().toISOString();
      const { active, status, ...rest } = body;
      const row = { id, active: active !== false, ...(sub === 'campaigns' ? { status: status || 'draft' } : {}), created_at: now, data: rest };
      await supabase.from(sub).insert(row);
      const doc = toRow(row);
      await logActivity(supabase, { actorId: user.id, action: `${sub}:create`, entityType: sub, entityId: id, after: doc });
      return ok(doc);
    }
    const mid = segs[2];
    if (mid && method === 'PATCH' && segs.length === 3) {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      const { data: beforeRow } = await supabase.from(sub).select('*').eq('id', mid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const body = await req.json().catch(() => ({}));
      const { id: _id, active, status, ...rest } = body;
      const patch = { data: { ...beforeRow.data, ...rest } };
      if (active !== undefined) patch.active = active;
      if (status !== undefined) patch.status = status;
      await supabase.from(sub).update(patch).eq('id', mid);
      const { data: afterRow } = await supabase.from(sub).select('*').eq('id', mid).single();
      await logActivity(supabase, { actorId: user.id, action: `${sub}:update`, entityType: sub, entityId: mid, before: toRow(beforeRow), after: toRow(afterRow) });
      return ok(toRow(afterRow));
    }
    if (mid && method === 'DELETE' && segs.length === 3) {
      const permErr = requirePermission(user, PERMISSIONS.MARKETING_EDIT);
      if (permErr) return permErr;
      const { data: before } = await supabase.from(sub).select('*').eq('id', mid).maybeSingle();
      if (!before) return err('not_found', 404);
      await supabase.from(sub).delete().eq('id', mid);
      await logActivity(supabase, { actorId: user.id, action: `${sub}:delete`, entityType: sub, entityId: mid, before: toRow(before) });
      return ok({ ok: true });
    }
  }

  /* ---------- CMS: Media library + Blog posts ---------- */
  if (segs[0] === 'cms') {
    if (segs[1] === 'media') {
      if (segs.length === 2 && method === 'GET') {
        const { data: rows } = await supabase.from('media_assets').select('*').order('created_at', { ascending: false }).limit(400);
        return ok((rows || []).map((r) => ({ ...r.data, id: r.id, url: r.url, kind: r.kind, createdAt: r.created_at })));
      }
      if (segs.length === 2 && method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.CMS_EDIT);
        if (permErr) return permErr;
        const ct = req.headers.get('content-type') || '';
        let doc;
        if (ct.includes('multipart/form-data')) {
          const form = await req.formData();
          const file = form.get('file');
          if (!file) return err('file_required', 400);
          const arrayBuffer = await file.arrayBuffer();
          const { uploadBuffer } = await import('@/lib/s3');
          const up = await uploadBuffer({ buffer: Buffer.from(arrayBuffer), mime: file.type || 'application/octet-stream', filename: file.name || 'file' });
          doc = { id: randomUUID(), url: up.url, key: up.key, storage: up.storage, mime: file.type || 'application/octet-stream', sizeKb: Math.round((file.size || 0) / 1024), alt: String(form.get('alt') || ''), uploadedBy: user.id, createdAt: new Date().toISOString() };
        } else {
          const body = await req.json().catch(() => ({}));
          if (!body.url) return err('url_required', 400);
          doc = { id: randomUUID(), url: body.url, key: body.key || null, storage: 'external', mime: body.mime || 'image/*', sizeKb: Number(body.sizeKb) || 0, alt: body.alt || '', uploadedBy: user.id, createdAt: new Date().toISOString() };
        }
        const { id, url, createdAt, ...rest } = doc;
        await supabase.from('media_assets').insert({ id, url, created_at: createdAt, data: rest });
        await logActivity(supabase, { actorId: user.id, action: 'media:upload', entityType: 'mediaAsset', entityId: id, after: doc });
        return ok(doc);
      }
      const aid = segs[2];
      if (aid && method === 'DELETE') {
        const permErr = requirePermission(user, PERMISSIONS.CMS_EDIT);
        if (permErr) return permErr;
        await supabase.from('media_assets').delete().eq('id', aid);
        return ok({ ok: true });
      }
    }

    if (segs[1] === 'blog') {
      const toBlog = (r) => ({ ...r.data, id: r.id, slug: r.slug, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at });
      if (segs.length === 2 && method === 'GET') {
        const { data: rows } = await supabase.from('blog_posts').select('*').order('created_at', { ascending: false }).limit(200);
        return ok((rows || []).map(toBlog));
      }
      if (segs.length === 2 && method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.CMS_EDIT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        if (!body.title) return err('title_required', 400);
        const now = new Date().toISOString();
        const id = randomUUID();
        const slug = body.slug || slugify(body.title);
        const status = body.status || 'draft';
        // Posts live at /<slug>/<number> like the old site; next free number.
        const { data: nums } = await supabase.from('blog_posts').select('n:data->>legacyBlogId');
        const legacyBlogId = String(Math.max(0, ...(nums || []).map((r) => Number(r.n) || 0)) + 1);
        const row = { id, slug, status, created_at: now, updated_at: now, data: { legacyBlogId, title: body.title, excerpt: body.excerpt || '', body: body.body || '', coverUrl: body.coverUrl || '', author: body.author || user.name, category: body.category || 'Wellness', tags: body.tags || [], seo: body.seo || {} } };
        await supabase.from('blog_posts').insert(row);
        const doc = toBlog(row);
        await logActivity(supabase, { actorId: user.id, action: 'blog:create', entityType: 'blog', entityId: id, after: doc });
        return ok(doc);
      }
      const bid = segs[2];
      if (bid && method === 'GET' && segs.length === 3) {
        const { data: row } = await supabase.from('blog_posts').select('*').eq('id', bid).maybeSingle();
        if (!row) return err('not_found', 404);
        return ok(toBlog(row));
      }
      if (bid && method === 'PATCH' && segs.length === 3) {
        const permErr = requirePermission(user, PERMISSIONS.CMS_EDIT);
        if (permErr) return permErr;
        const { data: beforeRow } = await supabase.from('blog_posts').select('*').eq('id', bid).maybeSingle();
        if (!beforeRow) return err('not_found', 404);
        const body = await req.json().catch(() => ({}));
        const { id: _id, slug, status, ...rest } = body;
        const patch = { updated_at: new Date().toISOString(), data: { ...beforeRow.data, ...rest } };
        if (slug !== undefined) patch.slug = slug;
        if (status !== undefined) patch.status = status;
        await supabase.from('blog_posts').update(patch).eq('id', bid);
        const { data: afterRow } = await supabase.from('blog_posts').select('*').eq('id', bid).single();
        return ok(toBlog(afterRow));
      }
      if (bid && method === 'DELETE' && segs.length === 3) {
        const permErr = requirePermission(user, PERMISSIONS.CMS_EDIT);
        if (permErr) return permErr;
        await supabase.from('blog_posts').delete().eq('id', bid);
        return ok({ ok: true });
      }
    }

    // Mini-blogs — short-form insights / social-tile posts surfaced on the homepage strip.
    if (segs[1] === 'mini-blog' || segs[1] === 'mini-blogs') {
      const toMini = (r) => ({ ...r.data, id: r.id, order: r.order, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at });
      if (segs.length === 2 && method === 'GET') {
        const { data: rows } = await supabase.from('mini_blog_posts').select('*').order('order', { ascending: true }).order('created_at', { ascending: false }).limit(200);
        return ok((rows || []).map(toMini));
      }
      if (segs.length === 2 && method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.CMS_EDIT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        if (!body.title) return err('title_required', 400);
        const now = new Date().toISOString();
        const id = randomUUID();
        const row = { id, status: body.status || 'draft', order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0, created_at: now, updated_at: now, data: { title: body.title, body: body.body || '', imageUrl: body.imageUrl || '', linkHref: body.linkHref || '', linkLabel: body.linkLabel || '', tag: body.tag || '' } };
        await supabase.from('mini_blog_posts').insert(row);
        const doc = toMini(row);
        await logActivity(supabase, { actorId: user.id, action: 'mini_blog:create', entityType: 'mini_blog', entityId: id, after: doc });
        return ok(doc);
      }
      const mid = segs[2];
      if (mid && segs.length === 3 && method === 'GET') {
        const { data: row } = await supabase.from('mini_blog_posts').select('*').eq('id', mid).maybeSingle();
        if (!row) return err('not_found', 404);
        return ok(toMini(row));
      }
      if (mid && segs.length === 3 && method === 'PATCH') {
        const permErr = requirePermission(user, PERMISSIONS.CMS_EDIT);
        if (permErr) return permErr;
        const { data: beforeRow } = await supabase.from('mini_blog_posts').select('*').eq('id', mid).maybeSingle();
        if (!beforeRow) return err('not_found', 404);
        const body = await req.json().catch(() => ({}));
        const { id: _id, order, status, ...rest } = body;
        const patch = { updated_at: new Date().toISOString(), data: { ...beforeRow.data, ...rest } };
        if (order !== undefined) patch.order = Number(order) || 0;
        if (status !== undefined) patch.status = status;
        await supabase.from('mini_blog_posts').update(patch).eq('id', mid);
        const { data: afterRow } = await supabase.from('mini_blog_posts').select('*').eq('id', mid).single();
        await logActivity(supabase, { actorId: user.id, action: 'mini_blog:update', entityType: 'mini_blog', entityId: mid, before: toMini(beforeRow), after: toMini(afterRow) });
        return ok(toMini(afterRow));
      }
      if (mid && segs.length === 3 && method === 'DELETE') {
        const permErr = requirePermission(user, PERMISSIONS.CMS_EDIT);
        if (permErr) return permErr;
        await supabase.from('mini_blog_posts').delete().eq('id', mid);
        await logActivity(supabase, { actorId: user.id, action: 'mini_blog:delete', entityType: 'mini_blog', entityId: mid });
        return ok({ ok: true });
      }
    }
  }

  /* ---------- Notifications (templates + logs; send is stubbed) ---------- */
  if (segs[0] === 'notifications') {
    if (segs[1] === 'providers' && segs.length === 2) {
      if (method === 'GET') {
        const { data: row } = await supabase.from('app_settings').select('value').eq('key', 'notification_providers').maybeSingle();
        const v = row?.value || {};
        const { gallaboxIsConfigured } = await import('@/lib/notifications/gallabox');
        const { smsIsConfigured } = await import('@/lib/notifications/mysmsmantra');
        const { whatsappIsConfigured } = await import('@/lib/whatsapp');
        const [gb, sms, meta] = await Promise.all([gallaboxIsConfigured(), smsIsConfigured(), whatsappIsConfigured()]);
        return ok({
          whatsapp: v.whatsapp || 'gallabox', sms: 'mysmsmantra',
          available: { whatsapp: { gallabox: gb, meta_cloud: meta }, sms: { mysmsmantra: sms } },
        });
      }
      if (method === 'PUT') {
        const permErr = requirePermission(user, PERMISSIONS.NOTIFICATIONS_EDIT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        const next = {
          whatsapp: ['gallabox', 'meta_cloud'].includes(body.whatsapp) ? body.whatsapp : 'gallabox',
          sms: 'mysmsmantra',
        };
        await supabase.from('app_settings').upsert({ key: 'notification_providers', value: next, updated_by: user.id, updated_at: new Date().toISOString() }, { onConflict: 'key' });
        await logActivity(supabase, { actorId: user.id, action: 'notifications:providers:update', entityType: 'settings', entityId: 'notification_providers', after: next });
        return ok(next);
      }
    }

    if (segs[1] === 'retry' && segs[2] && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.NOTIFICATIONS_EDIT);
      if (permErr) return permErr;
      const { retry } = await import('@/lib/notifications');
      return ok(await retry(segs[2]));
    }

    if (segs[1] === 'templates') {
      const toTpl = (r) => ({ ...r.data, id: r.id, key: r.key, channel: r.channel, createdAt: r.created_at, updatedAt: r.updated_at });
      if (segs.length === 2 && method === 'GET') {
        const { data: rows } = await supabase.from('templates').select('*').order('created_at', { ascending: false });
        return ok((rows || []).map(toTpl));
      }
      if (segs.length === 2 && method === 'POST') {
        const permErr = requirePermission(user, PERMISSIONS.NOTIFICATIONS_EDIT);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        if (!body.key || !body.channel) return err('key_channel_required', 400);
        const id = randomUUID();
        const row = { id, key: body.key, channel: body.channel, created_at: new Date().toISOString(), data: { subject: body.subject || '', body: body.body || '', variables: body.variables || [], active: body.active !== false, name: body.name, language: body.language } };
        await supabase.from('templates').insert(row);
        return ok(toTpl(row));
      }
      const tid = segs[2];
      if (tid && method === 'PATCH' && segs.length === 3) {
        const permErr = requirePermission(user, PERMISSIONS.NOTIFICATIONS_EDIT);
        if (permErr) return permErr;
        const { data: beforeRow } = await supabase.from('templates').select('*').eq('id', tid).maybeSingle();
        if (!beforeRow) return err('not_found', 404);
        const body = await req.json().catch(() => ({}));
        const { id: _id, key, channel, ...rest } = body;
        const patch = { updated_at: new Date().toISOString(), data: { ...beforeRow.data, ...rest } };
        if (key !== undefined) patch.key = key;
        if (channel !== undefined) patch.channel = channel;
        await supabase.from('templates').update(patch).eq('id', tid);
        const { data: afterRow } = await supabase.from('templates').select('*').eq('id', tid).single();
        return ok(toTpl(afterRow));
      }
      if (tid && method === 'DELETE' && segs.length === 3) {
        const permErr = requirePermission(user, PERMISSIONS.NOTIFICATIONS_EDIT);
        if (permErr) return permErr;
        await supabase.from('templates').delete().eq('id', tid);
        return ok({ ok: true });
      }
    }

    if (segs[1] === 'logs' && method === 'GET') {
      const { data: rows } = await supabase.from('communications').select('*').order('created_at', { ascending: false }).limit(200);
      return ok((rows || []).map((r) => ({ ...r.data, id: r.id, customerId: r.customer_id, channel: r.channel, status: r.status, sentAt: r.created_at })));
    }

    if (segs[1] === 'send' && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.NOTIFICATIONS_EDIT);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      const channel = body.channel || 'email';
      let sendResult = null;
      let status = 'queued';
      let providerRef = null;
      let errorNote = null;
      let providerUsed = null;

      if ((channel === 'whatsapp' || channel === 'sms') && body.to) {
        try {
          if (channel === 'whatsapp') {
            const { data: provRow } = await supabase.from('app_settings').select('value').eq('key', 'notification_providers').maybeSingle();
            providerUsed = provRow?.value?.whatsapp || 'gallabox';
            if (providerUsed === 'gallabox') {
              const { sendGallaboxTemplate } = await import('@/lib/notifications/gallabox');
              sendResult = await sendGallaboxTemplate({ to: body.to, name: body.name || 'Customer', templateKey: body.templateKey || body.templateId, templateName: body.templateName, context: body.variables || body.payload || {}, bodyValues: (body.templateKey || body.templateId) ? undefined : (body.variables || body.payload || {}) });
            } else {
              const { sendWhatsappTemplate } = await import('@/lib/whatsapp');
              sendResult = await sendWhatsappTemplate({ to: body.to, templateKey: body.templateKey || body.templateId, templateName: body.templateName, languageCode: body.languageCode || 'en', variables: body.variables || body.payload || {}, orderedVariables: body.orderedVariables });
            }
          } else if (channel === 'sms') {
            providerUsed = 'mysmsmantra';
            const { sendSms } = await import('@/lib/notifications/mysmsmantra');
            sendResult = await sendSms({ to: body.to, templateKey: body.templateKey || body.templateId, context: body.variables || body.payload || {} });
          }
          if (sendResult?.queued) { status = 'sent'; providerRef = sendResult.messageId || null; }
          else { status = 'failed'; errorNote = sendResult?.error || 'send_failed'; }
        } catch (e) { status = 'failed'; errorNote = String(e?.message || e); }
      }

      const id = randomUUID();
      const now = new Date().toISOString();
      const doc = {
        id, customerId: body.customerId || null, to: body.to || null, channel, provider: providerUsed,
        templateId: body.templateId || body.templateKey || null, payload: body.payload || body.variables || {},
        status, providerRef, sentBy: user.id, sentAt: now,
        note: errorNote || (channel === 'email' ? 'Email provider not wired yet. Queued in local log.' : null),
      };
      await supabase.from('communications').insert({ id, customer_id: doc.customerId, channel, status, created_at: now, data: { to: doc.to, provider: providerUsed, templateId: doc.templateId, payload: doc.payload, providerRef, sentBy: user.id, note: doc.note } });
      return ok(doc);
    }
  }

  /* ---------- Settings ---------- */
  if (segs[0] === 'settings') {
    if (segs[1] === 'booking-rules' && segs.length === 2) {
      if (method === 'GET') {
        const { loadBookingRules } = await import('@/lib/booking-rules');
        return ok(await loadBookingRules());
      }
      if (method === 'PUT') {
        const permErr = requirePermission(user, PERMISSIONS.SETTINGS_EDIT_BRAND);
        if (permErr) return permErr;
        const body = await req.json().catch(() => ({}));
        const { saveBookingRules } = await import('@/lib/booking-rules');
        const next = await saveBookingRules(body, user.id);
        await logActivity(supabase, { actorId: user.id, action: 'settings:bookingRules:update', entityType: 'settings', entityId: 'bookingRules', after: next });
        return ok(next);
      }
    }
    if (segs.length === 1 && method === 'GET') {
      const { data: rows } = await supabase.from('app_settings').select('*');
      const out = {};
      for (const d of rows || []) out[d.key] = d.value;
      return ok(out);
    }
    const key = segs[1];
    if (key && method === 'GET' && segs.length === 2) {
      const { data: row } = await supabase.from('app_settings').select('value').eq('key', key).maybeSingle();
      return ok(row ? row.value : null);
    }
    if (key && method === 'PUT' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.SETTINGS_EDIT_BRAND);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      await supabase.from('app_settings').upsert({ key, value: body, updated_by: user.id, updated_at: new Date().toISOString() }, { onConflict: 'key' });
      await logActivity(supabase, { actorId: user.id, action: `settings:${key}:update`, entityType: 'settings', entityId: key, after: body });
      return ok({ ok: true, key, value: body });
    }
  }

  /* ---------- Calendar Blocks (day/half-day/range × branch/therapy/resource) ---------- */
  if (segs[0] === 'calendar-blocks') {
    const { createBlock, listBlocks, deleteBlock, BLOCK_SCOPES, BLOCK_REASONS } = await import('@/lib/calendar-blocks');

    if (segs.length === 1 && method === 'GET') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_CALENDAR);
      if (permErr) return permErr;
      const url = new URL(req.url);
      const blocks = await listBlocks({ from: url.searchParams.get('from'), to: url.searchParams.get('to'), branchId: url.searchParams.get('branchId') || null });
      return ok(blocks);
    }
    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_CALENDAR);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.reason)   return err('reason_required', 400);
      if (!body.startAt)  return err('startAt_required', 400);
      if (!body.endAt)    return err('endAt_required', 400);
      if (!BLOCK_SCOPES.includes(body.scope)) return err('scope_required', 400);
      if (!BLOCK_REASONS.includes(body.reason)) return err('invalid_reason', 400);
      let branchId = body.branchId ?? null;
      if (branchId === null && body.scope !== 'branch') {
        try {
          const { getCurrentBranchFromCookies } = await import('@/lib/branches');
          const b = await getCurrentBranchFromCookies();
          branchId = b?.id || null;
        } catch { /* noop */ }
      }
      try {
        const doc = await createBlock({ ...body, branchId, createdBy: user.id });
        await logActivity(supabase, { actorId: user.id, action: 'calendar_block:create', entityType: 'calendar_block', entityId: doc.id, after: doc });
        return ok(doc);
      } catch (e) { return err(e.message || 'create_failed', 400); }
    }
    const bid = segs[1];
    if (bid && method === 'DELETE') {
      const permErr = requirePermission(user, PERMISSIONS.BOOKINGS_CALENDAR);
      if (permErr) return permErr;
      const { data: before } = await supabase.from('calendar_blocks').select('id').eq('id', bid).maybeSingle();
      if (!before) return err('not_found', 404);
      await deleteBlock(bid);
      await logActivity(supabase, { actorId: user.id, action: 'calendar_block:delete', entityType: 'calendar_block', entityId: bid, before });
      return ok({ ok: true });
    }
  }

  /* ---------- Resources (rooms / equipment) ---------- */
  if (segs[0] === 'resources') {
    const toResourceDoc = (r) => ({ ...r.data, id: r.id, name: r.name, type: r.type, capacity: r.capacity, supportedModes: r.supported_modes || [], branchId: r.branch_id, active: r.active, createdAt: r.created_at });
    if (segs.length === 1 && method === 'GET') {
      const branchIdQ = new URL(req.url).searchParams.get('branchId');
      let query = supabase.from('resources').select('*').order('created_at', { ascending: true });
      if (branchIdQ) query = query.eq('branch_id', branchIdQ);
      const { data: rows } = await query;
      return ok((rows || []).map(toResourceDoc));
    }
    if (segs.length === 1 && method === 'POST') {
      const permErr = requirePermission(user, PERMISSIONS.SETTINGS_EDIT_BRAND);
      if (permErr) return permErr;
      const body = await req.json().catch(() => ({}));
      if (!body.name || !body.type) return err('name_type_required', 400);
      let branchId = body.branchId || null;
      if (!branchId) {
        try {
          const { getCurrentBranchFromCookies } = await import('@/lib/branches');
          const b = await getCurrentBranchFromCookies();
          branchId = b?.id || null;
        } catch { /* fall through */ }
      }
      const id = randomUUID();
      const row = {
        id, name: body.name, type: body.type, capacity: Number(body.capacity) || 1,
        supported_modes: Array.isArray(body.supportedModes) && body.supportedModes.length > 0 ? body.supportedModes.filter((m) => ['single', 'couple'].includes(m)) : ['single', 'couple'],
        branch_id: branchId, active: body.active !== false, created_at: new Date().toISOString(),
      };
      await supabase.from('resources').insert(row);
      if (body.therapySlug) {
        const { data: t } = await supabase.from('therapies').select('id').eq('slug', body.therapySlug).maybeSingle();
        if (t) await supabase.from('therapy_resources').insert({ therapy_id: t.id, resource_id: id });
      }
      return ok(toResourceDoc(row));
    }
    const rid = segs[1];
    if (rid && method === 'PATCH' && segs.length === 2) {
      const permErr = requirePermission(user, PERMISSIONS.SETTINGS_EDIT_BRAND);
      if (permErr) return permErr;
      const { data: beforeRow } = await supabase.from('resources').select('*').eq('id', rid).maybeSingle();
      if (!beforeRow) return err('not_found', 404);
      const body = await req.json().catch(() => ({}));
      const { id: _id, name, type, capacity, supportedModes, branchId, active, ...extra } = body;
      const patch = { data: { ...beforeRow.data, ...extra } };
      if (name !== undefined) patch.name = name;
      if (type !== undefined) patch.type = type;
      if (capacity !== undefined) patch.capacity = Number(capacity);
      if (supportedModes !== undefined) patch.supported_modes = supportedModes;
      if (branchId !== undefined) patch.branch_id = branchId;
      if (active !== undefined) patch.active = active;
      await supabase.from('resources').update(patch).eq('id', rid);
      const { data: afterRow } = await supabase.from('resources').select('*').eq('id', rid).single();
      return ok(toResourceDoc(afterRow));
    }
    if (rid && method === 'DELETE') {
      const permErr = requirePermission(user, PERMISSIONS.SETTINGS_EDIT_BRAND);
      if (permErr) return permErr;
      await supabase.from('resources').delete().eq('id', rid);
      return ok({ ok: true });
    }
  }

  /* ---------- Integrations (API keys — masked read, super-admin write) ---------- */
  if (segs[0] === 'integrations') {
    if (segs.length === 1 && method === 'GET') {
      const { data: rows } = await supabase.from('integrations').select('*');
      const masked = (rows || []).map((d) => {
        const value = { ...(d.value?.config || {}) };
        for (const k of Object.keys(value)) {
          if (/secret|key|token|password/i.test(k) && typeof value[k] === 'string' && value[k]) {
            value[k] = '•'.repeat(Math.max(6, value[k].length - 4)) + value[k].slice(-4);
          }
        }
        return { key: d.key, config: value, status: d.value?.status, updatedAt: d.updated_at, configured: Object.values(d.value?.config || {}).some(Boolean) };
      });
      return ok(masked);
    }
    if (segs.length === 2 && method === 'PUT') {
      if (user.role !== 'super_admin') return err('forbidden', 403);
      const key = segs[1];
      const body = await req.json().catch(() => ({}));
      const now = new Date().toISOString();
      await supabase.from('integrations').upsert({ key, value: { config: body, status: 'configured', updatedBy: user.id }, updated_at: now }, { onConflict: 'key' });
      await logActivity(supabase, { actorId: user.id, action: 'integration:update', entityType: 'integration', entityId: key });
      try {
        if (key === 'razorpay') { const m = await import('@/lib/razorpay'); m._resetRazorpayCache?.(); }
        if (key === 'mysmsmantra') { const m = await import('@/lib/notifications/mysmsmantra'); m._resetSmsCache?.(); }
        if (key === 'whatsapp') { const m = await import('@/lib/whatsapp'); m._resetWhatsappCache?.(); }
      } catch { /* noop */ }
      return ok({ ok: true, key });
    }
  }

  return err('not_found', 404);
}

function generateGiftCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (n) => Array.from({ length: n }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  return `SW-${pick(4)}-${pick(4)}`;
}

function bucketByDay(from, days, docs, valueFn) {
  const buckets = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from); d.setDate(d.getDate() + i); d.setHours(0,0,0,0);
    const next = new Date(d); next.setDate(next.getDate() + 1);
    const value = docs
      .filter((x) => x.createdAt >= d.toISOString() && x.createdAt < next.toISOString())
      .reduce((s, x) => s + (valueFn(x) || 0), 0);
    buckets.push({ date: d.toISOString().slice(0, 10), value });
  }
  return buckets;
}

function slugify(s) {
  return (s || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item';
}
