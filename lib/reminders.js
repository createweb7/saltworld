// Scheduled customer reminders, run by /api/cron/notifications every ~30 min.
// Each function is safe to run repeatedly: what was sent is recorded on the
// row itself, so a reminder goes out once.
//
//   runBookingReminders      — 12 hours before a confirmed booking starts
//   runWalletExpiryReminders — ₹500 booking-earn credit ("coupon"): 7 days and
//                              2 days before it expires, and on the expiry day
//   runUnlimitedMembershipUpdates — Unlimited Salt Cave members: an update
//                              every 15 days from the plan's start date
// (Client's notifications sheet, Dec 2026.)

import { getSupabase } from '@/lib/supabase';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const REMINDER_LEAD_MS = 12 * HOUR;

// IST calendar date ('YYYY-MM-DD') of a Date/ISO.
export function istDateOf(v) {
  return new Date(new Date(v).getTime() + 5.5 * HOUR).toISOString().slice(0, 10);
}
function istHourOf(v) {
  return new Date(new Date(v).getTime() + 5.5 * HOUR).getUTCHours();
}

/**
 * Which bookings are due a 12-hour reminder right now. Pure, for tests.
 * Due when: confirmed, starts within the next 12 h, not yet reminded for this
 * start time (a reschedule re-arms it), and booked more than 12 h ahead — a
 * guest who books for this evening just got the confirmation. Never for a
 * booking staff saved with "Send confirmation" unticked (data.notifySkipped).
 */
export function bookingsDueReminder(rows, now = new Date()) {
  const t = now.getTime();
  return rows.filter((b) => {
    if (b.status !== 'confirmed' || !b.start_at) return false;
    const start = new Date(b.start_at).getTime();
    if (!(start > t && start - t <= REMINDER_LEAD_MS)) return false;
    if (b.data?.reminder12h?.forStartAt === b.start_at) return false;
    // Staff booked it from the admin with "Send confirmation" unticked (a holding booking).
    if (b.data?.notifySkipped) return false;
    const created = new Date(b.created_at || 0).getTime();
    if (start - created < REMINDER_LEAD_MS) return false;
    return true;
  });
}

export async function runBookingReminders({ now = new Date(), dryRun = false } = {}) {
  const supabase = getSupabase();
  const { data: rows, error } = await supabase.from('bookings')
    .select('id,ref,status,start_at,created_at,customer_id,branch_id,contact_name,contact_phone,contact_email,outcome_label,data')
    .eq('status', 'confirmed')
    .gt('start_at', now.toISOString())
    .lte('start_at', new Date(now.getTime() + REMINDER_LEAD_MS).toISOString());
  if (error) throw error;
  const due = bookingsDueReminder(rows || [], now);
  if (dryRun) return due.map((b) => ({ ref: b.ref, startAt: b.start_at }));

  const { emit, NOTIFY_EVENTS } = await import('@/lib/notifications');
  const out = [];
  for (const b of due) {
    // Claim first so an overlapping run can't double-send.
    const mark = { ...(b.data || {}), reminder12h: { forStartAt: b.start_at, sentAt: new Date().toISOString() } };
    await supabase.from('bookings').update({ data: mark }).eq('id', b.id);
    const results = await emit(NOTIFY_EVENTS.BOOKING_REMINDER_12H, {
      to: { phone: b.contact_phone, email: b.contact_email, name: b.contact_name },
      customerId: b.customer_id, bookingId: b.id, branchId: b.branch_id,
      context: {
        name: b.contact_name || 'there', ref: b.ref,
        session: b.outcome_label || b.data?.therapyLabel || 'Your session',
        date: b.data?.slotDate || istDateOf(b.start_at),
        time: b.data?.slotTime || new Date(new Date(b.start_at).getTime() + 5.5 * HOUR).toISOString().slice(11, 16),
      },
    }).catch((e) => [{ sent: false, error: String(e?.message || e) }]);
    out.push({ ref: b.ref, results: results.map((r) => ({ channel: r.channel, sent: r.sent, error: r.error })) });
  }
  return out;
}

/**
 * Which wallet credits are due an expiry reminder right now. Pure, for tests.
 * Grants are `booking_earn` rows with data.expiresAt. Reminders go out from
 * 09:00 IST: '7d' / '2d' when the credit expires 7 / 2 days from today (IST),
 * 'today' on the expiry date itself. Already-expired or already-reminded
 * grants skip.
 */
const CREDIT_REMINDERS = [{ kind: '7d', days: 7, key: 'd7' }, { kind: '2d', days: 2, key: 'd2' }, { kind: 'today', days: 0, key: 'today' }];
export function creditsDueReminder(grants, now = new Date()) {
  if (istHourOf(now) < 9) return [];
  const due = [];
  for (const g of grants) {
    const exp = g.data?.expiresAt;
    if (!exp || g.data?.expiredProcessed) continue;
    const expDay = istDateOf(exp);
    const r = CREDIT_REMINDERS.find((x) => expDay === istDateOf(new Date(now.getTime() + x.days * DAY)));
    if (r && !g.data?.expiryReminders?.[r.key]) due.push({ grant: g, kind: r.kind });
  }
  return due;
}

/**
 * One message per customer per reminder: credits expiring the same day are
 * added up ("You have 2 Coupons of worth ₹500 each"), capped at what's still
 * in the wallet. Pure, for tests.
 */
export function groupCreditReminders(due, balances = {}) {
  const groups = new Map();
  for (const d of due) {
    const k = `${d.grant.customer_id}|${d.kind}|${istDateOf(d.grant.data.expiresAt)}`;
    if (!groups.has(k)) groups.set(k, { customerId: d.grant.customer_id, kind: d.kind, expiresAt: d.grant.data.expiresAt, grants: [], total: 0 });
    const g = groups.get(k);
    g.grants.push(d.grant); g.total += Number(d.grant.points) || 0;
  }
  return [...groups.values()].map((g) => {
    const balance = Number(balances[g.customerId]) || 0;
    return { ...g, balance, amount: Math.min(g.total, balance) };
  });
}

export async function runWalletExpiryReminders({ now = new Date(), dryRun = false } = {}) {
  const supabase = getSupabase();
  const { LOYALTY_TYPES } = await import('@/lib/loyalty');
  const from = new Date(now.getTime() - 2 * DAY).toISOString();
  const to = new Date(now.getTime() + 9 * DAY).toISOString();
  const { data: grants, error } = await supabase.from('wallet_transactions')
    .select('id,customer_id,points,data')
    .eq('type', LOYALTY_TYPES.BOOKING_EARN)
    .gte('data->>expiresAt', from).lte('data->>expiresAt', to);
  if (error) throw error;
  const due = creditsDueReminder(grants || [], now);
  if (!due.length) return [];

  const ids = [...new Set(due.map((d) => d.grant.customer_id))];
  const { data: customers } = await supabase.from('customers').select('id,name,phone,email,wallet_balance').in('id', ids);
  const byId = Object.fromEntries((customers || []).map((c) => [c.id, c]));
  const groups = groupCreditReminders(due, Object.fromEntries((customers || []).map((c) => [c.id, c.wallet_balance])));

  const { emit, NOTIFY_EVENTS } = await import('@/lib/notifications');
  const EVENT = { '7d': NOTIFY_EVENTS.WALLET_CREDIT_EXPIRY_7D, '2d': NOTIFY_EVENTS.WALLET_CREDIT_EXPIRY_2D, today: NOTIFY_EVENTS.WALLET_CREDIT_EXPIRY_TODAY };
  const out = [];
  for (const g of groups) {
    const c = byId[g.customerId];
    if (dryRun) { out.push({ customerId: g.customerId, kind: g.kind, amount: g.amount, balance: g.balance }); continue; }
    // Claim every grant in the group first so an overlapping run can't double-send.
    const key = CREDIT_REMINDERS.find((x) => x.kind === g.kind).key;
    const stamp = g.amount > 0 && c ? new Date().toISOString() : 'skipped_no_balance';
    for (const grant of g.grants) {
      const mark = { ...(grant.data || {}), expiryReminders: { ...(grant.data?.expiryReminders || {}), [key]: stamp } };
      await supabase.from('wallet_transactions').update({ data: mark }).eq('id', grant.id);
    }
    // Spent already (or no customer)? Nothing to remind about.
    if (g.amount <= 0 || !c) { out.push({ customerId: g.customerId, kind: g.kind, skipped: 'no_balance' }); continue; }
    const results = await emit(EVENT[g.kind], {
      to: { phone: c.phone, email: c.email, name: c.name },
      customerId: c.id,
      context: { name: c.name || 'there', amount: g.amount, balance: g.balance, expiresAt: g.expiresAt },
    }).catch((e) => [{ sent: false, error: String(e?.message || e) }]);
    out.push({ customerId: c.id, kind: g.kind, amount: g.amount, results: results.map((r) => ({ channel: r.channel, sent: r.sent, error: r.error })) });
  }
  return out;
}

/**
 * Unlimited Salt Cave members due their 15-day update right now. Pure, for
 * tests. Due from 09:00 IST on day 15, 30, 45… after the plan's start date
 * (IST), while the plan is active and not yet expired, once per 15-day mark.
 */
export const UNLIMITED_UPDATE_EVERY_DAYS = 15;
export function unlimitedDueUpdate(subs, now = new Date()) {
  if (istHourOf(now) < 9) return [];
  const today = istDateOf(now);
  const dayNo = (d) => Math.round(new Date(`${d}T00:00:00Z`).getTime() / DAY);
  const due = [];
  for (const s of subs) {
    if (s.status !== 'active' || (s.plan_snapshot?.type || '') !== 'unlimited') continue;
    if (!s.starts_at || !s.expires_at || new Date(s.expires_at).getTime() <= now.getTime()) continue;
    const elapsed = dayNo(today) - dayNo(istDateOf(s.starts_at));
    if (elapsed < UNLIMITED_UPDATE_EVERY_DAYS) continue;
    const mark = Math.floor(elapsed / UNLIMITED_UPDATE_EVERY_DAYS);
    if ((Number(s.data?.unlimitedUpdates?.lastMark) || 0) >= mark) continue;
    const daysLeft = Math.max(0, dayNo(istDateOf(s.expires_at)) - dayNo(today));
    if (daysLeft <= 0) continue;
    due.push({ sub: s, mark, daysLeft });
  }
  return due;
}

export async function runUnlimitedMembershipUpdates({ now = new Date(), dryRun = false } = {}) {
  const supabase = getSupabase();
  const { data: subs, error } = await supabase.from('member_subscriptions')
    .select('id,customer_id,plan_name,plan_snapshot,status,starts_at,expires_at,data')
    .eq('status', 'active').gt('expires_at', now.toISOString());
  if (error) throw error;
  const due = unlimitedDueUpdate(subs || [], now);
  if (!due.length) return [];
  if (dryRun) return due.map((d) => ({ subscriptionId: d.sub.id, plan: d.sub.plan_name, mark: d.mark, daysLeft: d.daysLeft }));

  const ids = [...new Set(due.map((d) => d.sub.customer_id))];
  const { data: customers } = await supabase.from('customers').select('id,name,phone,email').in('id', ids);
  const byId = Object.fromEntries((customers || []).map((c) => [c.id, c]));
  const { emit, NOTIFY_EVENTS } = await import('@/lib/notifications');
  const out = [];
  for (const { sub, mark, daysLeft } of due) {
    // Claim first so an overlapping run can't double-send.
    await supabase.from('member_subscriptions').update({
      data: { ...(sub.data || {}), unlimitedUpdates: { lastMark: mark, sentAt: new Date().toISOString() } },
    }).eq('id', sub.id);
    const c = byId[sub.customer_id];
    if (!c) { out.push({ subscriptionId: sub.id, skipped: 'no_customer' }); continue; }
    const results = await emit(NOTIFY_EVENTS.MEMBERSHIP_UNLIMITED_UPDATE, {
      to: { phone: c.phone, email: c.email, name: c.name },
      customerId: c.id,
      context: { name: c.name || 'there', plan: sub.plan_name || sub.plan_snapshot?.name || 'Salt Cave', expiresAt: sub.expires_at, daysLeft },
    }).catch((e) => [{ sent: false, error: String(e?.message || e) }]);
    out.push({ subscriptionId: sub.id, mark, daysLeft, results: results.map((r) => ({ channel: r.channel, sent: r.sent, error: r.error })) });
  }
  return out;
}
