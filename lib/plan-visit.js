// Subscription plans sold per package ("Solo Float 60 · 4 Sessions") carry
// plan.visit = { packageSlug, packageName, mode, therapies, floatMin }.
// Each therapy in the package has its own count: a 12-session combo is 12 of
// each, booked in any mix on any day (one therapy uses one of its own count).
// Counts live in member_subscriptions.data.therapyRemaining ({ slug: n });
// a plan without them yet starts every therapy at sessions_remaining, which
// is kept as the highest count (0 only when every therapy is used up).
// Plans without plan.visit keep the older rule: any covered therapy, one
// session each from the shared count.
import { CONTRAST_SLUG, SAUNA_SLUG, COLD_SLUG } from '@/lib/contrast';

/**
 * The plan's visit therapies (count keys) these booked slugs use, or null
 * when any of them is not part of the plan. Sauna + Cold Plunge together use
 * a plan's Hot & Cold Contrast, and Contrast uses a plan's Sauna + Cold.
 */
export function visitKeysFor(plan, slugs = []) {
  const keys = plan?.visit?.therapies || [];
  if (!keys.length) return null;
  const set = new Set(slugs);
  const pair = set.has(CONTRAST_SLUG) || (set.has(SAUNA_SLUG) && set.has(COLD_SLUG));
  const out = new Set();
  for (const s of set) {
    if (keys.includes(s)) out.add(s);
    else if ([CONTRAST_SLUG, SAUNA_SLUG, COLD_SLUG].includes(s) && pair && keys.includes(CONTRAST_SLUG)) out.add(CONTRAST_SLUG);
    else if (s === CONTRAST_SLUG && keys.includes(SAUNA_SLUG) && keys.includes(COLD_SLUG)) { out.add(SAUNA_SLUG); out.add(COLD_SLUG); }
    else return null;
  }
  return [...out];
}

/**
 * Does this booking fit the plan's visit? Any of the plan's therapies, in
 * the plan's Solo/Couple, with the plan's float length when float is booked.
 * lines: [{ slug, durationMin, sessionMode }]
 * Returns null for plans without a visit, { ok: true, keys }, or { ok: false, reason }.
 */
export function checkPlanVisit(plan, { lines = [], guests = 1, children = 0 } = {}) {
  const v = plan?.visit;
  if (!v?.therapies?.length) return null;
  const keys = visitKeysFor(plan, lines.map((l) => l.slug));
  if (!keys?.length) return { ok: false, reason: 'different_therapies' };
  const people = Math.max(1, Number(guests) || 1);
  if (Number(children) > 0 || people > 2) return { ok: false, reason: 'party_not_covered' };
  const couple = people === 2 || lines.some((l) => l.sessionMode === 'couple');
  if (couple !== (v.mode === 'couple')) return { ok: false, reason: couple ? 'plan_is_solo' : 'plan_is_couple' };
  const float = lines.find((l) => l.slug === 'float-therapy');
  if (v.floatMin && float) {
    const mins = Number(float.durationMin) || 60;
    if (mins !== Number(v.floatMin)) return { ok: false, reason: 'float_length_differs' };
  }
  return { ok: true, keys };
}

/** { slug: sessions left } for each therapy of a package plan, else null. */
export function visitBalances(sub) {
  const keys = sub?.planSnapshot?.visit?.therapies || [];
  if (!keys.length) return null;
  const saved = sub.therapyRemaining || {};
  const base = Math.max(0, Number(sub.sessionsRemaining) || 0);
  return Object.fromEntries(keys.map((k) => [k, saved[k] != null ? Math.max(0, Number(saved[k]) || 0) : base]));
}

/** Therapies (keys) of this booking with none left on the plan. */
export function visitShortfall(sub, keys = []) {
  const bal = visitBalances(sub) || {};
  return keys.filter((k) => !(bal[k] > 0));
}

/** Balances after using one of each key; sessionsRemaining = the highest count. */
export function visitBalancesAfter(sub, keys = [], delta = -1) {
  const bal = { ...(visitBalances(sub) || {}) };
  for (const k of keys) if (k in bal) bal[k] = Math.max(0, bal[k] + delta);
  return { therapyRemaining: bal, sessionsRemaining: Math.max(0, ...Object.values(bal)) };
}

/** Sessions a booking uses: one per therapy (package plans count per therapy, see visitKeysFor). */
export function sessionsForBooking(plan, therapyCount) {
  return Math.max(1, Number(therapyCount) || 1);
}

const REASONS = {
  different_therapies: 'it does not include this therapy',
  party_not_covered: 'it does not cover groups or children',
  plan_is_solo: 'it is a Solo plan and this is a Couple booking',
  plan_is_couple: 'it is a Couple plan and this is a Solo booking',
  float_length_differs: 'it is for a different float length',
};
export const planVisitMessage = (reason) => REASONS[reason] || null;

/** "4 months" for plans sold by the month, else "90 days". */
export function planValidityLabel(p) {
  const m = Number(p?.validityMonths) || 0;
  return m > 0 ? `${m} month${m === 1 ? '' : 's'}` : `${Number(p?.validityDays) || 0} days`;
}

/** Expiry for a plan starting at `from`: calendar months when sold by the month (31 Oct + 4 = 28/29 Feb). */
export function planEndDate(plan, from) {
  const end = new Date(from);
  const m = Number(plan?.validityMonths) || 0;
  if (m > 0) {
    const day = end.getUTCDate();
    end.setUTCDate(1);
    end.setUTCMonth(end.getUTCMonth() + m);
    const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
    end.setUTCDate(Math.min(day, last));
  } else end.setUTCDate(end.getUTCDate() + (Number(plan?.validityDays) || 30));
  return end;
}

/** "red-light-therapy" → "Red Light Therapy" (for count lists). */
export const therapyLabel = (slug = '') => String(slug).replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
