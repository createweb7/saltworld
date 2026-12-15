// Memberships are for returning guests: a customer can see and buy plans only
// after they have booked at least once. A booking counts unless it was
// cancelled or a no-show (confirmed, checked-in, in-session and completed all
// count). Bookings are matched to the customer the same way the account
// dashboard does: by customer_id, or by contact phone for guest checkouts
// made before they had an account.
import { getSupabase } from '@/lib/supabase';

const NOT_A_VISIT = ['cancelled', 'no_show'];

export async function hasBookedBefore(customer) {
  if (!customer?.id) return false;
  const supabase = getSupabase();
  let q = supabase.from('bookings').select('id', { count: 'exact', head: true })
    .not('status', 'in', `(${NOT_A_VISIT.join(',')})`);
  q = customer.phone
    ? q.or(`customer_id.eq.${customer.id},contact_phone.eq.${customer.phone}`)
    : q.eq('customer_id', customer.id);
  const { count, error } = await q;
  if (error) throw error;
  return (count || 0) > 0;
}
