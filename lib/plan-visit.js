// Subscription plans sold per package ("Solo Float 60 · 4 Sessions") carry
// plan.visit = { packageSlug, packageName, mode, therapies, floatMin }. One
// session pays for one whole visit of exactly that package. Plans without
// plan.visit keep the older rule: any covered therapy, one session each.
import { CONTRAST_SLUG, SAUNA_SLUG, COLD_SLUG } from '@/lib/contrast';

const expand = (slugs) => [...new Set(slugs.flatMap((s) => (s === CONTRAST_SLUG ? [SAUNA_SLUG, COLD_SLUG] : [s])))].sort();

/**
 * Does this booking match the plan's visit?
 * lines: [{ slug, durationMin, sessionMode }]
 * Returns null for plans without a visit, { ok: true }, or { ok: false, reason }.
 */
export function checkPlanVisit(plan, { lines = [], guests = 1, children = 0 } = {}) {
  const v = plan?.visit;
  if (!v?.therapies?.length) return null;
  if (expand(lines.map((l) => l.slug)).join() !== expand(v.therapies).join()) return { ok: false, reason: 'different_therapies' };
  const people = Math.max(1, Number(guests) || 1);
  if (Number(children) > 0 || people > 2) return { ok: false, reason: 'party_not_covered' };
  const couple = people === 2 || lines.some((l) => l.sessionMode === 'couple');
  if (couple !== (v.mode === 'couple')) return { ok: false, reason: couple ? 'plan_is_solo' : 'plan_is_couple' };
  if (v.floatMin) {
    const mins = Number(lines.find((l) => l.slug === 'float-therapy')?.durationMin) || 60;
    if (mins !== Number(v.floatMin)) return { ok: false, reason: 'float_length_differs' };
  }
  return { ok: true };
}

/** Sessions a booking uses: one per visit on package plans, else one per therapy. */
export function sessionsForBooking(plan, therapyCount) {
  return plan?.visit?.therapies?.length ? 1 : Math.max(1, therapyCount);
}

const REASONS = {
  different_therapies: 'it is for a different set of therapies',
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
