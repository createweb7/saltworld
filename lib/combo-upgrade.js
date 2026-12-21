// Post-session combo upgrade. A guest who came for one therapy (say Float 60)
// can, within 24 hours of that session, move up to any combo that contains
// it (Float 60 + Salt Cave, …) at the combo's offer price, paying only the
// difference: combo price − what they already paid for this booking.
//
// The therapies the combo adds are kept on the booking as held sessions
// (lib/held-sessions.js), so they can be booked the same day or any later
// date — by reception (Rebook) or by the guest on their upgrade page.
//
// Two ways in:
//   • Reception, at the counter: admin booking page → Upgrade to combo
//     (paid by cash / card / UPI, recorded in Payments).
//   • The guest, online: a WhatsApp message goes out an hour after the
//     session is marked Complete (runComboUpgradeOffers, via the cron) with a
//     private link to /upgrade/<token>; they pick a combo and pay by Razorpay.
//
// Stored on the booking as data.comboUpgrade:
//   { at, key, slugs, addSlugs, floatDurationMin, comboPriceInr, paidBeforeInr,
//     payInr, method, provider, paymentId, by: 'staff'|'customer', actorId }
// and data.comboOffer = { sentAt } once the WhatsApp offer has gone out.

import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import { listCombos } from '@/lib/combo-pricing';
import { packageValueInr, heldExpiry } from '@/lib/held-sessions';

export const UPGRADE_WINDOW_HOURS = 24;
// Wait this long after Complete before the WhatsApp offer, so a guest who
// upgrades at the counter on the way out never gets it.
export const OFFER_DELAY_MIN = 60;
// WhatsApp only between these IST hours; later completions get it next morning.
export const OFFER_HOURS_IST = [8, 21];

const HOUR = 3600000;
const ELIGIBLE_STATUSES = ['checked_in', 'in_session', 'completed'];
// Membership sessions aren't paid per rupee, and carried-over bookings are
// already prepaid from an earlier package.
const EXCLUDED_PAYMENTS = ['membership', 'carried-over'];
const COMBO_SLUGS = new Set(['salt-therapy', 'float-therapy', 'infrared-sauna', 'cold-plunge', 'red-light-therapy']);

const SHORT = {
  'salt-therapy': 'Salt Cave', 'float-therapy': 'Float', 'infrared-sauna': 'Infrared Sauna',
  'cold-plunge': 'Ice Cold Plunge', 'red-light-therapy': 'Red Light',
};
export const shortName = (slug) => SHORT[slug] || slug;

/** Booked therapy slugs, with Hot & Cold Contrast counted as Sauna + Cold Plunge. */
function bookedSlugs(booking) {
  return [...new Set((booking?.therapies || []).flatMap((t) => (t.slug === 'hot-cold-contrast' ? ['infrared-sauna', 'cold-plunge'] : [t.slug])))];
}

function floatDuration(booking) {
  const f = (booking?.therapies || []).find((t) => t.slug === 'float-therapy');
  return f ? (Number(f.durationMin) === 90 ? 90 : 60) : null;
}

/** When the 24 hours start (the session's completion) and end. */
export function upgradeWindow(booking, now = new Date()) {
  const lastEnd = (booking?.schedule || []).map((s) => s.to).filter(Boolean).sort().pop();
  const startIso = booking?.completedAt || lastEnd || booking?.startAt || now.toISOString();
  const deadline = new Date(new Date(startIso).getTime() + UPGRADE_WINDOW_HOURS * HOUR);
  return { startsAt: startIso, deadline: deadline.toISOString(), open: now <= deadline };
}

/**
 * Why this booking can't be upgraded (a short code), or null if it can.
 * Pure — no database — so it's unit-tested.
 */
export function upgradeBlocker(booking, now = new Date()) {
  if (!booking) return 'not_found';
  if (booking.comboUpgrade) return 'already_upgraded';
  if (!ELIGIBLE_STATUSES.includes(booking.status)) return `status_${booking.status}`;
  if (EXCLUDED_PAYMENTS.includes(booking.payment)) return `payment_${booking.payment}`;
  if ((Number(booking.guests) || 1) > 2 || (Number(booking.children) || 0) > 0) return 'group_booking';
  const slugs = bookedSlugs(booking);
  if (!slugs.length || slugs.some((s) => !COMBO_SLUGS.has(s))) return 'not_combo_therapy';
  if (!upgradeWindow(booking, now).open) return 'window_closed';
  return null;
}

/**
 * The combos this booking can move up to, cheapest extra first.
 * `separatePrices` ({ 'salt-therapy|single|': 1600, … }) is optional: when
 * given, it shows what the added therapies cost on their own and drops any
 * combo that wouldn't save the guest money.
 * Each option: { key, slugs, addSlugs, floatDurationMin, comboPriceInr,
 *   paidInr, payInr, separateInr }.
 */
export function comboOptions(booking, { now = new Date(), separatePrices = null } = {}) {
  if (upgradeBlocker(booking, now)) return [];
  const have = bookedSlugs(booking);
  const mode = booking.sessionMode === 'couple' ? 'couple' : 'solo';
  const floatMin = floatDuration(booking);
  const paidInr = packageValueInr(booking);
  const out = [];
  for (const c of listCombos()) {
    if (c.mode !== mode) continue;
    if (c.slugs.length <= have.length || !have.every((s) => c.slugs.includes(s))) continue;
    if (floatMin && c.floatDurationMin !== floatMin) continue;
    const payInr = c.priceInr - paidInr;
    if (payInr <= 0) continue;
    const addSlugs = c.slugs.filter((s) => !have.includes(s));
    const separateInr = separatePrices
      ? addSlugs.reduce((sum, s) => sum + (Number(separatePrices[priceKey(s, booking.sessionMode, s === 'float-therapy' ? c.floatDurationMin : null)]) || 0), 0)
      : null;
    // Never offer a combo that costs more than adding the therapies on
    // their own (e.g. Float 60 + Ice Cold Plunge after a full-price Float).
    if (separateInr && payInr >= separateInr) continue;
    out.push({
      key: `${mode}|${c.slugs.join(',')}|${c.floatDurationMin || 'na'}`,
      slugs: c.slugs, addSlugs, floatDurationMin: c.floatDurationMin,
      comboPriceInr: c.priceInr, paidInr, payInr, separateInr: separateInr || null,
    });
  }
  return out.sort((a, b) => a.addSlugs.length - b.addSlugs.length || a.payInr - b.payInr);
}

export function priceKey(slug, sessionMode, durationMin) {
  return `${slug}|${sessionMode === 'couple' ? 'couple' : 'single'}|${durationMin || ''}`;
}

/** Each added therapy's own price, for "worth ₹X separately" and splitting the payment. */
export async function loadSeparatePrices(booking) {
  const { loadTherapyLines } = await import('@/lib/pricing');
  const mode = booking.sessionMode === 'couple' ? 'couple' : 'single';
  const reqs = [];
  for (const slug of COMBO_SLUGS) {
    if (slug === 'float-therapy') { reqs.push({ slug, durationMin: 60, sessionMode: mode }, { slug, durationMin: 90, sessionMode: mode }); }
    else reqs.push({ slug, sessionMode: mode });
  }
  const lines = await loadTherapyLines(reqs);
  const out = {};
  lines.forEach((l, i) => {
    const r = reqs[i];
    out[priceKey(r.slug, mode, r.slug === 'float-therapy' ? r.durationMin : null)] = Number(l.priceInr) || 0;
    if (r.slug !== 'float-therapy') out[`dur|${r.slug}`] = Number(l.durationMin) || null;
    out[`name|${r.slug}`] = l.name;
  });
  return out;
}

/* ---------- Private link for the guest (no login needed) ---------- */

function secret() {
  return process.env.CUSTOMER_JWT_SECRET || process.env.ADMIN_JWT_SECRET || 'sw-customer-dev-secret';
}
function sign(bookingId) {
  return createHmac('sha256', secret()).update(`combo-upgrade:${bookingId}`).digest('base64url').slice(0, 24);
}
export function upgradeToken(bookingId) {
  return `${bookingId}.${sign(bookingId)}`;
}
/** Booking id from a token, or null if it was tampered with. */
export function bookingIdFromToken(token) {
  const [id, sig] = String(token || '').split('.');
  if (!id || !sig) return null;
  const want = Buffer.from(sign(id));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}
export function upgradeLink(bookingId) {
  const base = (process.env.NEXT_PUBLIC_BASE_URL || 'https://saltworld.in').replace(/\/$/, '');
  return `${base}/upgrade/${upgradeToken(bookingId)}`;
}

/* ---------- Applying an upgrade ---------- */

async function loadBooking(supabase, bookingId) {
  const { toBookingFull } = await import('@/lib/db-mappers');
  const { data: row } = await supabase.from('bookings').select('*').eq('id', bookingId).maybeSingle();
  return row ? { row, booking: await toBookingFull(supabase, row) } : { row: null, booking: null };
}

/** Options for a booking id, with separate prices filled in. */
export async function quoteComboUpgrade(supabase, bookingId, now = new Date()) {
  const { row, booking } = await loadBooking(supabase, bookingId);
  if (!booking) return { ok: false, error: 'not_found' };
  const blocker = upgradeBlocker(booking, now);
  const separatePrices = blocker ? null : await loadSeparatePrices(booking);
  const options = blocker ? [] : comboOptions(booking, { now, separatePrices });
  return { ok: true, row, booking, blocker: blocker || (options.length ? null : 'no_combo'), options, window: upgradeWindow(booking, now) };
}

/**
 * Re-checks the chosen option and applies it: added therapies become held
 * sessions, the booking total grows by what was paid. Call only after the
 * money is collected (counter) or verified (Razorpay).
 */
export async function applyComboUpgrade(supabase, { bookingId, key, method, provider, paymentId = null, by, actorId = null, now = new Date() }) {
  const q = await quoteComboUpgrade(supabase, bookingId, now);
  if (!q.ok) return q;
  if (q.blocker) return { ok: false, error: q.blocker };
  const opt = q.options.find((o) => o.key === key);
  if (!opt) return { ok: false, error: 'option_not_available' };
  const { row, booking } = q;
  const prices = await loadSeparatePrices(booking);
  const nowIso = now.toISOString();
  const expiresAt = heldExpiry(nowIso);
  // Split what was paid across the added therapies by their own price, so a
  // held Float is worth more than a held Red Light (same as Hold does).
  const own = opt.addSlugs.map((s) => Number(prices[priceKey(s, booking.sessionMode, s === 'float-therapy' ? opt.floatDurationMin : null)]) || 1);
  const ownSum = own.reduce((a, b) => a + b, 0);
  let given = 0;
  const added = opt.addSlugs.map((slug, i) => {
    const valueInr = i === opt.addSlugs.length - 1 ? opt.payInr - given : Math.round((opt.payInr * own[i]) / ownSum);
    given += valueInr;
    return {
      id: randomUUID(), slug, label: prices[`name|${slug}`] || shortName(slug),
      durationMin: slug === 'float-therapy' ? opt.floatDurationMin : (prices[`dur|${slug}`] || null),
      valueInr, heldAt: nowIso, heldBy: actorId, expiresAt, status: 'held', fromComboUpgrade: true,
    };
  });
  const comboUpgrade = {
    at: nowIso, key: opt.key, slugs: opt.slugs, addSlugs: opt.addSlugs, floatDurationMin: opt.floatDurationMin,
    comboPriceInr: opt.comboPriceInr, paidBeforeInr: opt.paidInr, payInr: opt.payInr,
    method, provider, paymentId, by, actorId,
  };
  const sessions = Array.isArray(row.data?.heldSessions) ? row.data.heldSessions : [];
  await supabase.from('bookings').update({
    total: (Number(row.total) || 0) + opt.payInr,
    updated_at: nowIso,
    data: { ...row.data, comboUpgrade, heldSessions: [...sessions, ...added] },
  }).eq('id', bookingId);
  const after = await loadBooking(supabase, bookingId);
  return { ok: true, option: opt, booking: after.booking, before: booking };
}

/* ---------- WhatsApp offer (cron) ---------- */

function istHour(d) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }).format(d)) % 24;
}

/** Completed bookings that are due the offer now. Pure, for tests. */
export function bookingsDueOffer(bookings, now = new Date()) {
  const h = istHour(now);
  if (h < OFFER_HOURS_IST[0] || h >= OFFER_HOURS_IST[1]) return [];
  return bookings.filter((b) => {
    if (b.status !== 'completed' || !b.completedAt || b.comboOffer?.sentAt) return false;
    if (now - new Date(b.completedAt) < OFFER_DELAY_MIN * 60000) return false;
    return !upgradeBlocker(b, now);
  });
}

export async function runComboUpgradeOffers({ now = new Date(), dryRun = false } = {}) {
  const { getSupabase } = await import('@/lib/supabase');
  const { toBookingFull } = await import('@/lib/db-mappers');
  const supabase = getSupabase();
  const since = new Date(now.getTime() - UPGRADE_WINDOW_HOURS * HOUR).toISOString();
  const { data: rows, error } = await supabase.from('bookings').select('*')
    .eq('status', 'completed').gte('updated_at', since).limit(200);
  if (error) throw error;
  const docs = [];
  for (const r of rows || []) {
    if (!r.data?.completedAt || r.data?.comboOffer || r.data?.comboUpgrade || !r.contact_phone) continue;
    docs.push(await toBookingFull(supabase, r));
  }
  const due = bookingsDueOffer(docs, now);
  const out = [];
  const { emit, NOTIFY_EVENTS } = dryRun ? {} : await import('@/lib/notifications');
  for (const b of due) {
    const separatePrices = await loadSeparatePrices(b);
    const options = comboOptions(b, { now, separatePrices });
    if (!options.length) continue;
    const cheapest = options.reduce((a, o) => (o.payInr < a.payInr ? o : a));
    const win = upgradeWindow(b, now);
    const context = {
      name: b.contact?.name || 'there', ref: b.ref,
      therapy: bookedSlugs(b).map(shortName).join(' + '),
      fromInr: cheapest.payInr, deadline: win.deadline, link: upgradeLink(b.id),
    };
    if (dryRun) { out.push({ ref: b.ref, ...context }); continue; }
    // Claim first so an overlapping run can't double-send.
    const { data: fresh } = await supabase.from('bookings').select('data').eq('id', b.id).single();
    if (fresh?.data?.comboOffer) continue;
    await supabase.from('bookings').update({ data: { ...fresh.data, comboOffer: { sentAt: new Date().toISOString() } } }).eq('id', b.id);
    const results = await emit(NOTIFY_EVENTS.COMBO_UPGRADE_OFFER, {
      to: { phone: b.contact?.phone, email: b.contact?.email, name: b.contact?.name },
      customerId: b.customerId, bookingId: b.id, branchId: b.branchId, context,
    }).catch((e) => [{ sent: false, error: String(e?.message || e) }]);
    out.push({ ref: b.ref, results: results.map((r) => ({ channel: r.channel, sent: r.sent, error: r.error })) });
  }
  return out;
}
