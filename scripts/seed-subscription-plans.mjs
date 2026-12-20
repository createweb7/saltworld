// Puts the 4 / 8 / 12 session subscription plans (lib/subscription-plans.js)
// into `memberships` and hides every plan that isn't one of them. Hidden plans
// aren't deleted: anyone who owns one keeps it.
//
//   node --import ./tests/automated/support/register.mjs scripts/seed-subscription-plans.mjs
//   … --apply   saves it
//
// Run --apply only once the code that understands plan.visit is live. Safe to
// re-run, but it puts prices back to the sheet's.
import { randomUUID } from 'crypto';
import { getSupabase } from '../lib/supabase.js';
import { normalizePlan } from '../lib/memberships.js';
import { allSubscriptionPlans } from '../lib/subscription-plans.js';

process.loadEnvFile('.env');
const supabase = getSupabase();
const { data: existing, error } = await supabase.from('memberships').select('id, slug, name, active, created_at');
if (error) throw error;
const bySlug = new Map(existing.map((r) => [r.slug, r]));

const rows = allSubscriptionPlans().map((p) => {
  const old = bySlug.get(p.slug);
  const { id, slug, name, active, createdAt, updatedAt, ...plan } = normalizePlan({ ...p, id: old?.id || randomUUID(), createdAt: old?.created_at });
  return { id, slug, name, active, plan, created_at: createdAt, updated_at: updatedAt };
});
const keep = new Set(rows.map((r) => r.slug));
const hide = existing.filter((r) => r.active && !keep.has(r.slug));

console.log(`${rows.length} plans to save (${rows.filter((r) => !bySlug.has(r.slug)).length} new)`);
console.log(`${hide.length} plans to hide: ${hide.map((r) => r.name).join(', ')}`);
if (process.argv.includes('--apply')) {
  const up = await supabase.from('memberships').upsert(rows, { onConflict: 'id' });
  if (up.error) throw up.error;
  if (hide.length) {
    const h = await supabase.from('memberships').update({ active: false, updated_at: new Date().toISOString() }).in('id', hide.map((r) => r.id));
    if (h.error) throw h.error;
  }
  console.log('Saved.');
} else console.log('Dry run, nothing saved. Add --apply to save.');
