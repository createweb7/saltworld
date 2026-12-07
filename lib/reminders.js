// Scheduled customer reminders, run by /api/cron/notifications every ~30 min.
// Each function is safe to run repeatedly: what was sent is recorded on the
// row itself, so a reminder goes out once.
//
//   runBookingReminders      — 12 hours before a confirmed booking starts
//   runWalletExpiryReminders — ₹500 booking-earn credit: 7 days before it
//                              expires, and a final one on the expiry day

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
 * guest who books for this evening just got the confirmation.
 */
export function bookingsDueReminder(rows, now = new Date()) {
  const t = now.getTime();
  return rows.filter((b) => {
    if (b.status !== 'confirmed' || !b.start_at) return false;
    const start = new Date(b.start_at).getTime();
    if (!(start > t && start - t <= REMINDER_LEAD_MS)) return false;
    if (b.data?.reminder12h?.forStartAt === b.start_at) return false;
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
 * 09:00 IST: '7d' when the credit expires 7 days from today (IST), 'today'
 * on the expiry date itself. Already-expired or already-reminded grants skip.
 */
export function creditsDueReminder(grants, now = new Date()) {
  if (istHourOf(now) < 9) return [];
  const today = istDateOf(now);
  const in7 = istDateOf(new Date(now.getTime() + 7 * DAY));
  const due = [];
  for (const g of grants) {
    const exp = g.data?.expiresAt;
    if (!exp || g.data?.expiredProcessed) continue;
    const expDay = istDateOf(exp);
    if (expDay === in7 && !g.data?.expiryReminders?.d7) due.push({ grant: g, kind: '7d' });
    else if (expDay === today && !g.data?.expiryReminders?.today) due.push({ grant: g, kind: 'today' });
  }
  return due;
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

  const { emit, NOTIFY_EVENTS } = await import('@/lib/notifications');
  const out = [];
  for (const { grant, kind } of due) {
    const c = byId[grant.customer_id];
    const balance = Number(c?.wallet_balance) || 0;
    // Spent already (or no customer)? Nothing to remind about.
    const amount = Math.min(Number(grant.points) || 0, balance);
    const key = kind === '7d' ? 'd7' : 'today';
    if (dryRun) { out.push({ customerId: grant.customer_id, kind, amount, balance }); continue; }
    const mark = { ...(grant.data || {}), expiryReminders: { ...(grant.data?.expiryReminders || {}), [key]: amount > 0 ? new Date().toISOString() : 'skipped_no_balance' } };
    await supabase.from('wallet_transactions').update({ data: mark }).eq('id', grant.id);
    if (amount <= 0 || !c) { out.push({ customerId: grant.customer_id, kind, skipped: 'no_balance' }); continue; }
    const results = await emit(kind === '7d' ? NOTIFY_EVENTS.WALLET_CREDIT_EXPIRY_7D : NOTIFY_EVENTS.WALLET_CREDIT_EXPIRY_TODAY, {
      to: { phone: c.phone, email: c.email, name: c.name },
      customerId: c.id,
      context: { name: c.name || 'there', amount, balance, expiresAt: grant.data.expiresAt },
    }).catch((e) => [{ sent: false, error: String(e?.message || e) }]);
    out.push({ customerId: c.id, kind, amount, results: results.map((r) => ({ channel: r.channel, sent: r.sent, error: r.error })) });
  }
  return out;
}
