// Subscription plans: every Solo/Couple package as a 4, 8 or 12 session pack.
//
// Prices are the "Offer Price" columns of the client's "Salt World Pricing
// Final.xlsx", tab "4-8-12 session Package" (Dec 2026), including 5% GST.
// Agreed differences from the sheet:
//   • Couple Float 60 + Ice is priced from ₹5,750 a visit (the one-time
//     price), not the ₹5,970 in that tab.
//   • Light & Ice Reflect is Red Light + Ice (its description there lists
//     Red Light twice).
//   • Couple Hot & Cold Contrast 90 mins is left out: no 90 min version can
//     be booked.
//
// These rows become `memberships` plans through
// scripts/seed-subscription-plans.mjs. After that the database is what's sold,
// so an admin price change there is the one that counts.
import { PRICING_PACKAGES } from '@/lib/pricing-packages';

export const PLAN_SIZES = [4, 8, 12];
// Agreed Dec 2026: 4 sessions last 4 months, 8 last 8, 12 last 12.
const VALIDITY = { 4: { months: 4, days: 122 }, 8: { months: 8, days: 243 }, 12: { months: 12, days: 365 } };
export const PLAN_GST_PERCENT = 5;

// package slug: [4 sessions, 8 sessions, 12 sessions]
export const PLAN_PRICES = {
  'solo-salt-cave': [6052, 10680, 13884],
  'solo-float-60': [11200, 20160, 28000],
  'solo-ice-cold-plunge': [3264, 5760, 7488],
  'solo-float-90': [12460, 23140, 32930],
  'solo-infrared-sauna': [8840, 15600, 20280],
  'solo-salt-day-out-1': [15164, 26760, 34788],
  'solo-salt-day-out-2': [16524, 29160, 37908],
  'solo-hot-and-cold-contrast': [10200, 18000, 23400],
  'solo-salt-and-ice-duo': [7650, 13500, 17550],
  'solo-salt-and-sauna-duo': [12410, 21900, 28470],
  'solo-float-and-ice-fusion-1': [12988, 22920, 29796],
  'solo-float-and-ice-fusion-2': [13634, 24060, 31278],
  'solo-salt-sauna-and-ice-blend': [15844, 27960, 36348],
  'solo-float-sauna-ice-bundle-1': [19720, 34800, 45240],
  'solo-float-sauna-ice-bundle-2': [20808, 36720, 47736],
  'solo-salt-float-ice-delight-1': [17544, 30960, 40248],
  'solo-salt-float-ice-delight-2': [18598, 32820, 42666],
  'solo-float-and-sauna-fusion-1': [18088, 31920, 41496],
  'solo-float-and-sauna-fusion-2': [19040, 33600, 43680],
  'solo-salt-float-and-sauna-trio-1': [21930, 38700, 50310],
  'solo-salt-float-and-sauna-trio-2': [23052, 40680, 52884],
  'solo-wellness-day-out-1': [25364, 44760, 58188],
  'solo-wellness-day-out-2': [25942, 45780, 59514],
  'solo-red-light-therapy': [7480, 13200, 17160],
  'solo-salt-and-light-core': [11050, 19500, 25350],
  'solo-float-and-light-refresh-1': [15266, 26940, 35022],
  'solo-float-and-light-refresh-2': [16422, 28980, 37674],
  'solo-ir-sauna-and-red-light-optima': [12920, 22800, 29640],
  'solo-light-and-ice-reflect': [8500, 15000, 19500],
  'solo-salt-float-and-light-ultimate-1': [20196, 35640, 46332],
  'solo-salt-float-and-light-ultimate-2': [21352, 37680, 48984],
  'solo-light-sauna-and-ice-treat': [15980, 28200, 36660],
  'solo-salt-light-sauna-detox': [18190, 32100, 41730],
  'solo-salt-light-ice-chill': [13770, 24300, 31590],
  'solo-float-light-sauna-radiant-1': [22406, 39540, 51402],
  'solo-float-light-sauna-radiant-2': [23596, 41640, 54132],
  'solo-float-light-and-ice-restore-1': [17986, 31740, 41262],
  'solo-float-light-and-ice-restore-2': [19142, 33780, 43914],
  'solo-salt-light-sauna-and-ice-reset': [20910, 36900, 47970],
  'solo-salt-float-sauna-light-combo-1': [27676, 48840, 63492],
  'solo-salt-float-sauna-and-light-combo-2': [28186, 49740, 64662],
  'solo-float-light-sauna-ice-glow-1': [25126, 44340, 57642],
  'solo-float-light-sauna-ice-glow-2': [26282, 46380, 60294],
  'solo-salt-float-light-ice-excite-1': [22916, 40440, 52572],
  'solo-salt-float-light-ice-excite-2': [24072, 42480, 55224],
  'solo-ultra-wellness-day-out-1': [30056, 53040, 68952],
  'solo-ultra-wellness-day-out-2': [31212, 55080, 71604],
  'couple-float-60': [18270, 33930, 48285],
  'couple-ice-cold-plunge': [4896, 8640, 11232],
  'couple-float-90': [17344, 30352, 43360],
  'couple-infrared-sauna': [13260, 23400, 30420],
  'couple-salt-day-out-1': [21828, 38520, 50076],
  'couple-salt-day-out-2': [21148, 37320, 48516],
  'couple-hot-and-cold-contrast': [15980, 28200, 36660],
  'couple-salt-and-ice-duo': [11288, 19920, 25896],
  'couple-salt-and-sauna-duo': [17714, 31260, 40638],
  'couple-float-and-ice-fusion-1': [20298, 35820, 46566],
  'couple-float-and-ice-fusion-2': [19550, 34500, 44850],
  'couple-salt-sauna-and-ice-blend': [22168, 39120, 50856],
  'couple-float-sauna-ice-bundle-1': [31858, 56220, 73086],
  'couple-float-sauna-ice-bundle-2': [30736, 54240, 70512],
  'couple-salt-float-ice-delight-1': [25670, 45300, 58890],
  'couple-salt-float-ice-delight-2': [24276, 42840, 55692],
  'couple-float-and-sauna-fusion-1': [28492, 50280, 65364],
  'couple-float-and-sauna-fusion-2': [27472, 48480, 63024],
  'couple-salt-float-and-sauna-trio-1': [32470, 57300, 74490],
  'couple-salt-float-and-sauna-trio-2': [31144, 54960, 71448],
  'couple-wellness-day-out-1': [35836, 63240, 82212],
  'couple-wellness-day-out-2': [35292, 62280, 80964],
  'couple-red-light-therapy': [11220, 19800, 25740],
  'couple-salt-and-light-core': [16388, 28920, 37596],
  'couple-float-and-light-refresh-1': [24276, 42840, 55692],
  'couple-float-and-light-refresh-2': [23018, 40620, 52806],
  'couple-ir-sauna-and-red-light-optima': [20060, 35400, 46020],
  'couple-light-and-ice-reflect': [12920, 22800, 29640],
  'couple-salt-float-and-light-ultimate-1': [31484, 55560, 72228],
  'couple-salt-float-and-light-ultimate-2': [30192, 53280, 69264],
  'couple-light-sauna-and-ice-treat': [23800, 42000, 54600],
  'couple-salt-light-sauna-detox': [27268, 48120, 62556],
  'couple-salt-light-ice-chill': [20468, 36120, 46956],
  'couple-float-light-sauna-radiant-1': [35156, 62040, 80652],
  'couple-float-light-sauna-radiant-2': [33932, 59880, 77844],
  'couple-float-light-and-ice-restore-1': [28356, 50040, 65052],
  'couple-float-light-and-ice-restore-2': [27132, 47880, 62244],
  'couple-salt-light-sauna-and-ice-reset': [31348, 55320, 71916],
  'couple-salt-float-sauna-light-combo-1': [42364, 74760, 97188],
  'couple-salt-float-sauna-and-light-combo-2': [41888, 73920, 96096],
  'couple-float-light-sauna-ice-glow-1': [38896, 68640, 89232],
  'couple-float-light-sauna-ice-glow-2': [38386, 67740, 88062],
  'couple-salt-float-light-ice-excite-1': [35938, 63420, 82446],
  'couple-salt-float-light-ice-excite-2': [34680, 61200, 79560],
  'couple-ultra-wellness-day-out-1': [46104, 81360, 105768],
  'couple-ultra-wellness-day-out-2': [44846, 79140, 102882],
  'couple-salt-cave': [9078, 16020, 20826],
};

/** Plan input (for normalizePlan) for one package and size. */
export function buildSubscriptionPlan(pkg, size) {
  const prices = PLAN_PRICES[pkg.slug];
  const i = PLAN_SIZES.indexOf(size);
  if (!prices || i < 0) return null;
  const hasContrast = pkg.therapies.includes('infrared-sauna') && pkg.therapies.includes('cold-plunge');
  return {
    slug: `${pkg.slug}-${size}-sessions`,
    name: `${pkg.mode === 'couple' ? 'Couple' : 'Solo'} ${pkg.name} · ${size} Sessions`,
    type: 'sessions',
    price: prices[i],
    gstPercent: PLAN_GST_PERCENT,
    validityDays: VALIDITY[size].days,
    validityMonths: VALIDITY[size].months,
    sessionsIncluded: size,
    // Hot & Cold Contrast can be booked as one combined session.
    applicableTherapies: hasContrast ? [...pkg.therapies, 'hot-cold-contrast'] : [...pkg.therapies],
    // What one session buys: this exact visit (lib/plan-visit.js).
    visit: { packageSlug: pkg.slug, packageName: pkg.name, mode: pkg.mode, therapies: [...pkg.therapies], floatMin: pkg.floatMin },
    includes: pkg.includes,
    order: 1000 + PRICING_PACKAGES.indexOf(pkg) * 10 + i,
  };
}

export function allSubscriptionPlans() {
  return PRICING_PACKAGES.flatMap((p) => PLAN_SIZES.map((n) => buildSubscriptionPlan(p, n))).filter(Boolean);
}
