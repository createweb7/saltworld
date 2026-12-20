// Single-therapy prices from the client's "Salt World Pricing Final.xlsx"
// (Dec 2026). Combo prices are in lib/combo-pricing.js; run this when that
// code is deployed, so single and combo prices change together.
//
//   node scripts/update-prices-dec-2026.mjs           shows what would change
//   node scripts/update-prices-dec-2026.mjs --apply   saves it
//
// Ice Cold Plunge, Infrared Sauna, Red Light and Hot & Cold Contrast are
// unchanged in the sheet. The Salt Cave child price isn't in the sheet, so it
// stays as it is. Safe to re-run.
import { createClient } from '@supabase/supabase-js';
import { pathToFileURL } from 'url';

const FLOAT = {
  60: { priceSingle: 3360, priceCouple: 5220, priceCoupleOriginal: 6720 },
  90: { priceSingle: 3560, priceCouple: 5420, priceCoupleOriginal: 7120 },
};

/** New column values for a therapies row, or null when its price doesn't change. */
export function newPrices(row) {
  if (row.slug === 'salt-therapy') {
    // Couple ₹2,670 = 2 × ₹1,335. The same per-person rate applies to groups.
    return { default_price: 1780, data: { ...row.data, additionalGuestPriceInr: 1335 } };
  }
  if (row.slug === 'float-therapy') {
    return {
      default_price: 3360,
      duration_options: row.duration_options.map((o) => ({ ...o, ...(FLOAT[o.durationMin] || {}) })),
    };
  }
  return null;
}

async function main() {
  process.loadEnvFile('.env');
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
  const { data: rows, error } = await supabase.from('therapies').select('*').in('slug', ['salt-therapy', 'float-therapy']);
  if (error) throw error;
  if (rows.length !== 2) throw new Error(`expected 2 therapies, found ${rows.length}`);
  const apply = process.argv.includes('--apply');
  for (const row of rows) {
    const next = newPrices(row);
    const before = Object.fromEntries(Object.keys(next).map((k) => [k, row[k]]));
    console.log(`\n${row.slug}\n  before ${JSON.stringify(before)}\n  after  ${JSON.stringify(next)}`);
    if (!apply) continue;
    const { error: e } = await supabase.from('therapies').update({ ...next, updated_at: new Date().toISOString() }).eq('id', row.id);
    if (e) throw e;
  }
  console.log(apply ? '\nSaved.' : '\nDry run, nothing saved. Add --apply to save.');
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
