// Named multi-therapy bundle pricing — the old site (saltworld.in/pricing)
// sold every 2-5 therapy combination from {Salt Cave, Float, Infrared Sauna,
// Ice Cold Plunge, Red Light} as a fixed-price package, discounted below the
// sum of its individual therapy prices (e.g. Salt + Float 60 + Sauna, Solo:
// ₹6,450, vs ₹7,740 for the three therapies priced separately). The new
// booking engine had no equivalent — it only ever summed individual line
// prices — so any multi-therapy journey was overcharged relative to the old
// site. Prices are the "Offer Price" columns of the client's "Salt World
// Pricing Final.xlsx" (first tab, Dec 2026). Rows are matched by their
// description, not name: the sheet's Couple "1" packages are Float 90 and
// "2" are Float 60, the other way round from Solo.
//
// Table doesn't cover Family tier (not present in the source dump) or any
// combo involving >1 guest beyond "couple" (2 guests) — those fall back to
// the existing per-line summed pricing untouched.
const COMBOS = {
  'couple|cold-plunge,float-therapy,infrared-sauna,red-light-therapy,salt-therapy|60': 13190,
  'couple|cold-plunge,float-therapy,infrared-sauna,red-light-therapy,salt-therapy|90': 13560,
  'couple|cold-plunge,float-therapy,infrared-sauna,red-light-therapy|60': 11290,
  'couple|cold-plunge,float-therapy,infrared-sauna,red-light-therapy|90': 11440,
  'couple|cold-plunge,float-therapy,infrared-sauna,salt-therapy|60': 10380,
  'couple|cold-plunge,float-therapy,infrared-sauna,salt-therapy|90': 10540,
  'couple|cold-plunge,float-therapy,infrared-sauna|60': 9040,
  'couple|cold-plunge,float-therapy,infrared-sauna|90': 9370,
  'couple|cold-plunge,float-therapy,red-light-therapy,salt-therapy|60': 10200,
  'couple|cold-plunge,float-therapy,red-light-therapy,salt-therapy|90': 10570,
  'couple|cold-plunge,float-therapy,red-light-therapy|60': 7980,
  'couple|cold-plunge,float-therapy,red-light-therapy|90': 8340,
  'couple|cold-plunge,float-therapy,salt-therapy|60': 7140,
  'couple|cold-plunge,float-therapy,salt-therapy|90': 7550,
  'couple|cold-plunge,float-therapy|60': 5750,
  'couple|cold-plunge,float-therapy|90': 5970,
  'couple|cold-plunge,infrared-sauna,red-light-therapy,salt-therapy|na': 9220,
  'couple|cold-plunge,infrared-sauna,red-light-therapy|na': 7000,
  'couple|cold-plunge,infrared-sauna,salt-therapy|na': 6520,
  'couple|cold-plunge,infrared-sauna|na': 4700,
  'couple|cold-plunge,red-light-therapy,salt-therapy|na': 6020,
  'couple|cold-plunge,red-light-therapy|na': 3800,
  'couple|cold-plunge,salt-therapy|na': 3320,
  'couple|float-therapy,infrared-sauna,red-light-therapy,salt-therapy|60': 12320,
  'couple|float-therapy,infrared-sauna,red-light-therapy,salt-therapy|90': 12460,
  'couple|float-therapy,infrared-sauna,red-light-therapy|60': 9980,
  'couple|float-therapy,infrared-sauna,red-light-therapy|90': 10340,
  'couple|float-therapy,infrared-sauna,salt-therapy|60': 9160,
  'couple|float-therapy,infrared-sauna,salt-therapy|90': 9550,
  'couple|float-therapy,infrared-sauna|60': 8080,
  'couple|float-therapy,infrared-sauna|90': 8380,
  'couple|float-therapy,red-light-therapy,salt-therapy|60': 8880,
  'couple|float-therapy,red-light-therapy,salt-therapy|90': 9260,
  'couple|float-therapy,red-light-therapy|60': 6770,
  'couple|float-therapy,red-light-therapy|90': 7140,
  'couple|float-therapy,salt-therapy|60': 6220,
  'couple|float-therapy,salt-therapy|90': 6420,
  'couple|infrared-sauna,red-light-therapy,salt-therapy|na': 8020,
  'couple|infrared-sauna,red-light-therapy|na': 5900,
  'couple|infrared-sauna,salt-therapy|na': 5210,
  'couple|red-light-therapy,salt-therapy|na': 4820,
  'solo|cold-plunge,float-therapy,infrared-sauna,red-light-therapy,salt-therapy|60': 8840,
  'solo|cold-plunge,float-therapy,infrared-sauna,red-light-therapy,salt-therapy|90': 9180,
  'solo|cold-plunge,float-therapy,infrared-sauna,red-light-therapy|60': 7390,
  'solo|cold-plunge,float-therapy,infrared-sauna,red-light-therapy|90': 7730,
  'solo|cold-plunge,float-therapy,infrared-sauna,salt-therapy|60': 7460,
  'solo|cold-plunge,float-therapy,infrared-sauna,salt-therapy|90': 7630,
  'solo|cold-plunge,float-therapy,infrared-sauna|60': 5800,
  'solo|cold-plunge,float-therapy,infrared-sauna|90': 6120,
  'solo|cold-plunge,float-therapy,red-light-therapy,salt-therapy|60': 6740,
  'solo|cold-plunge,float-therapy,red-light-therapy,salt-therapy|90': 7080,
  'solo|cold-plunge,float-therapy,red-light-therapy|60': 5290,
  'solo|cold-plunge,float-therapy,red-light-therapy|90': 5630,
  'solo|cold-plunge,float-therapy,salt-therapy|60': 5160,
  'solo|cold-plunge,float-therapy,salt-therapy|90': 5470,
  'solo|cold-plunge,float-therapy|60': 3820,
  'solo|cold-plunge,float-therapy|90': 4010,
  'solo|cold-plunge,infrared-sauna,red-light-therapy,salt-therapy|na': 6150,
  'solo|cold-plunge,infrared-sauna,red-light-therapy|na': 4700,
  'solo|cold-plunge,infrared-sauna,salt-therapy|na': 4660,
  'solo|cold-plunge,infrared-sauna|na': 3000,
  'solo|cold-plunge,red-light-therapy,salt-therapy|na': 4050,
  'solo|cold-plunge,red-light-therapy|na': 2500,
  'solo|cold-plunge,salt-therapy|na': 2250,
  'solo|float-therapy,infrared-sauna,red-light-therapy,salt-therapy|60': 8140,
  'solo|float-therapy,infrared-sauna,red-light-therapy,salt-therapy|90': 8290,
  'solo|float-therapy,infrared-sauna,red-light-therapy|60': 6590,
  'solo|float-therapy,infrared-sauna,red-light-therapy|90': 6940,
  'solo|float-therapy,infrared-sauna,salt-therapy|60': 6450,
  'solo|float-therapy,infrared-sauna,salt-therapy|90': 6780,
  'solo|float-therapy,infrared-sauna|60': 5320,
  'solo|float-therapy,infrared-sauna|90': 5600,
  'solo|float-therapy,red-light-therapy,salt-therapy|60': 5940,
  'solo|float-therapy,red-light-therapy,salt-therapy|90': 6280,
  'solo|float-therapy,red-light-therapy|60': 4490,
  'solo|float-therapy,red-light-therapy|90': 4830,
  'solo|float-therapy,salt-therapy|60': 4460,
  'solo|float-therapy,salt-therapy|90': 4860,
  'solo|infrared-sauna,red-light-therapy,salt-therapy|na': 5350,
  'solo|infrared-sauna,red-light-therapy|na': 3800,
  'solo|infrared-sauna,salt-therapy|na': 3650,
  'solo|red-light-therapy,salt-therapy|na': 3250,
};

/**
 * Looks up the fixed bundle price for a set of 2+ distinct therapy slugs,
 * if one exists. Returns null when there's no match (any guest count other
 * than 1/2, any therapy outside the 5 covered, or a combo the old site
 * never sold as a package) — callers should fall back to summing
 * individual line prices as before.
 */
export function resolveComboPrice({ slugs = [], sessionMode = 'single', floatDurationMin } = {}) {
  // Hot & Cold Contrast (Contrast Experience) is priced as Sauna + Cold
  // Plunge — on its own or inside a bigger package (lib/contrast.js).
  const distinct = [...new Set(slugs.flatMap((s) => (s === 'hot-cold-contrast' ? ['infrared-sauna', 'cold-plunge'] : [s])))];
  if (distinct.length < 2) return null;
  const type = sessionMode === 'couple' ? 'couple' : 'solo';
  const sortedSlugs = [...distinct].sort().join(',');
  const floatKey = distinct.includes('float-therapy') ? String(Number(floatDurationMin) || 60) : 'na';
  const key = `${type}|${sortedSlugs}|${floatKey}`;
  return Object.prototype.hasOwnProperty.call(COMBOS, key) ? COMBOS[key] : null;
}

/**
 * Every fixed-price combo as { mode: 'solo'|'couple', slugs: [...sorted],
 * floatDurationMin: 60|90|null, priceInr }. Used by the post-session combo
 * upgrade (lib/combo-upgrade.js) to offer the combos a guest can still move to.
 */
export function listCombos() {
  return Object.entries(COMBOS).map(([key, priceInr]) => {
    const [mode, slugs, floatKey] = key.split('|');
    return { mode, slugs: slugs.split(','), floatDurationMin: floatKey === 'na' ? null : Number(floatKey), priceInr };
  });
}
