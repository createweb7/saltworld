// Turns the active package plans (one database row per size) into one card per
// package with its 4 / 8 / 12 session choices, for /memberships.
import { PRICING_PACKAGES, packagePrice, getPricingPackage } from '@/lib/pricing-packages';

/** What one visit costs without a plan, at today's prices. Null when unknown. */
export function singleVisitPrice(plan, therapyMeta) {
  const pkg = getPricingPackage(plan?.visit?.packageSlug);
  return pkg ? packagePrice(pkg, therapyMeta) : null;
}

export function planCards(plans, therapyMeta = {}) {
  const by = new Map();
  for (const p of plans) {
    const v = p.visit;
    if (!v?.packageSlug || !(p.sessionsIncluded > 0)) continue;
    if (!by.has(v.packageSlug)) {
      const pkg = getPricingPackage(v.packageSlug);
      by.set(v.packageSlug, {
        slug: v.packageSlug, name: v.packageName, mode: v.mode, therapies: v.therapies,
        includes: p.includes || pkg?.includes || [], popular: !!pkg?.popular,
        single: singleVisitPrice(p, therapyMeta), sizes: [],
      });
    }
    by.get(v.packageSlug).sizes.push({
      slug: p.slug, sessions: p.sessionsIncluded, price: p.price, gstPercent: p.gstPercent,
      validityMonths: p.validityMonths || 0, validityDays: p.validityDays,
    });
  }
  const pos = new Map(PRICING_PACKAGES.map((p, i) => [p.slug, i]));
  const cards = [...by.values()].sort((a, b) => (pos.get(a.slug) ?? 999) - (pos.get(b.slug) ?? 999));
  for (const c of cards) c.sizes.sort((a, b) => a.sessions - b.sessions);
  return cards;
}
