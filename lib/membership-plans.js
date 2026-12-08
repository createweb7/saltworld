// Active membership plans in display order (/memberships, /pricing).
import { getSupabase } from '@/lib/supabase';

export async function loadActivePlans() {
  const supabase = getSupabase();
  const { data: rows } = await supabase.from('memberships').select('*').eq('active', true);
  const plans = (rows || []).map((r) => ({ ...r.plan, id: r.id, slug: r.slug, name: r.name, active: r.active, createdAt: r.created_at, updatedAt: r.updated_at }));
  plans.sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999) || (Number(a.price) || 0) - (Number(b.price) || 0));
  return plans;
}
