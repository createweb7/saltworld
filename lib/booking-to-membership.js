// Upgrade a single booking to a session-pack membership at the counter.
//
// Reception picks a plan that covers this visit (same therapies, Solo/Couple,
// float length — lib/plan-visit.js checkPlanVisit). The customer pays the plan
// price less what they already paid for this booking (cash / card / UPI), the
// membership is created on their account, and this booking is its first
// session: one session is deducted and the booking becomes membership-paid
// (so a later cancel returns the session, not money to the wallet).

import { randomUUID } from 'crypto';
import { getSupabase } from '@/lib/supabase';
import { toBookingFull } from '@/lib/db-mappers';
import { checkPlanVisit } from '@/lib/plan-visit';
import { bookingPaidInr } from '@/lib/loyalty';

const BLOCKED = ['cancelled', 'no_show', 'payment_pending', 'payment_failed', 'expired'];
export const UPGRADE_METHODS = ['cash', 'card', 'upi'];

function planFromRow(row) {
  const { plan = {}, ...m } = row || {};
  return { ...plan, id: m.id, slug: m.slug, name: m.name, active: m.active };
}

/**
 * Plans this booking can be upgraded to, each with what to collect. Pure, for tests.
 * booking: { status, payment, customerId, therapies:[{slug,durationMin}], sessionMode, guests, children, data? }
 */
export function upgradeOptionsFor(booking, plans = [], paidInr = 0) {
  if (!booking) return { ok: false, error: 'not_found' };
  if (!booking.customerId) return { ok: false, error: 'no_customer' };
  if (BLOCKED.includes(booking.status)) return { ok: false, error: `booking_${booking.status}` };
  if (booking.membershipUpgrade) return { ok: false, error: 'already_upgraded' };
  if (['membership', 'wallet', 'carried-over'].includes(booking.payment)) return { ok: false, error: `paid_by_${booking.payment}` };
  const lines = (booking.therapies || []).map((t) => ({ slug: t.slug, durationMin: t.durationMin, sessionMode: booking.sessionMode }));
  if (!lines.length) return { ok: false, error: 'no_therapies' };
  const options = [];
  for (const p of plans) {
    if (!p?.active || p.type !== 'sessions' || !p.visit?.therapies?.length) continue;
    const fit = checkPlanVisit(p, { lines, guests: booking.guests, children: booking.children });
    if (!fit?.ok) continue;
    // Exactly this visit's therapies — not every combo plan that includes one of them.
    if (new Set(fit.keys).size !== new Set(p.visit.therapies).size) continue;
    const priceInr = Number(p.price) || 0;
    if (priceInr <= 0) continue;
    options.push({
      planId: p.id, name: p.name, sessions: Number(p.sessionsIncluded) || 0, priceInr,
      paidInr, collectInr: Math.max(0, priceInr - paidInr), keys: fit.keys,
    });
  }
  options.sort((a, b) => a.sessions - b.sessions || a.priceInr - b.priceInr);
  return { ok: true, paidInr, options };
}

async function load(bookingId) {
  const supabase = getSupabase();
  const { data: row } = await supabase.from('bookings').select('*').eq('id', bookingId).maybeSingle();
  if (!row) return { supabase, row: null, doc: null };
  return { supabase, row, doc: await toBookingFull(supabase, row) };
}

export async function membershipUpgradeOptions(bookingId) {
  const { supabase, doc } = await load(bookingId);
  if (!doc) return { ok: false, error: 'not_found' };
  const { data: planRows } = await supabase.from('memberships').select('*').eq('active', true);
  return upgradeOptionsFor(doc, (planRows || []).map(planFromRow), bookingPaidInr(doc));
}

export async function upgradeBookingToMembership({ bookingId, planId, method, actorId = null }) {
  if (!UPGRADE_METHODS.includes(method)) return { ok: false, error: 'method_required' };
  const quote = await membershipUpgradeOptions(bookingId);
  if (!quote.ok) return quote;
  const opt = quote.options.find((o) => o.planId === planId);
  if (!opt) return { ok: false, error: 'plan_not_eligible' };
  const { supabase, row, doc } = await load(bookingId);

  const { grantSubscription, consumeVisitForBooking } = await import('@/lib/memberships');
  const sub = await grantSubscription({
    customerId: doc.customerId, planId, actorId,
    payment: { method, ref: `upgrade:${doc.ref}` },
  });
  const after = await consumeVisitForBooking({
    subscription: sub, bookingId, keys: opt.keys, branchId: doc.branchId || null, atIso: doc.startAt || null, actorId,
  });

  const now = new Date().toISOString();
  let paymentId = null;
  if (opt.collectInr > 0) {
    paymentId = randomUUID();
    const { error: payErr } = await supabase.from('payments').insert({
      id: paymentId, booking_id: bookingId, customer_id: doc.customerId, amount: opt.collectInr,
      method, status: 'succeeded', created_at: now,
      data: { kind: 'membership_upgrade', ref: doc.ref, subscriptionId: sub.id, planName: opt.name, collectedBy: actorId },
    });
    if (payErr) console.error('membership upgrade payment row failed', payErr);
  }

  const upgrade = {
    subscriptionId: sub.id, planId, planName: opt.name, planPriceInr: opt.priceInr,
    paidBeforeInr: opt.paidInr, collectedInr: opt.collectInr, method, paymentId,
    previousPayment: row.payment, at: now, by: actorId,
  };
  const { error: upErr } = await supabase.from('bookings').update({
    payment: 'membership', updated_at: now,
    data: {
      ...(row.data || {}),
      membershipSubscriptionId: sub.id,
      membershipApplied: { subscriptionId: sub.id, planName: opt.name, type: 'sessions', sessionsConsumed: 1, coveredSlugs: opt.keys, visitKeys: opt.keys },
      membershipUpgrade: upgrade,
    },
  }).eq('id', bookingId);
  if (upErr) console.error('membership upgrade booking update failed', upErr);

  const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', bookingId).single();
  return { ok: true, upgrade, subscription: after, before: doc, after: await toBookingFull(supabase, afterRow) };
}
