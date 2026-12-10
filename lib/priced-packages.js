// Server-side: the Solo/Couple packages with live prices from the therapy
// catalog. Used by /pricing and the therapy landing pages, so every card
// shows what checkout charges.
import { getSupabase } from '@/lib/supabase';
import { toTherapy } from '@/lib/db-mappers';
import { PRICING_PACKAGES, packagePrice } from '@/lib/pricing-packages';

export async function loadTherapyMeta() {
  const { data: rows } = await getSupabase().from('therapies').select('*');
  const meta = {};
  for (const r of rows || []) { const t = toTherapy(r); meta[t.slug] = t; }
  return meta;
}

/** Card-ready packages (price, was, includes…), dropping any that can't be priced. */
export function pricedPackages(meta, filter = () => true) {
  return PRICING_PACKAGES
    .filter(filter)
    .map((p) => {
      const price = packagePrice(p, meta);
      return {
        slug: p.slug, mode: p.mode, name: p.name, therapies: p.therapies, floatMin: p.floatMin,
        includes: p.includes, popular: !!p.popular, price,
        was: p.was && price != null && p.was > price ? p.was : null,
      };
    })
    .filter((p) => p.price != null && p.price > 0);
}
