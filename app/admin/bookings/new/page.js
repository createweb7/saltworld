import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import NewBookingClient from './NewBookingClient';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Staff booking inside the admin: pick a therapy or package, then the same
// Date & time step as the website, then an admin confirm step.
export default async function NewBookingPage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect('/admin/login');
  const sp = (await searchParams) || {};
  const one = (v) => (typeof v === 'string' ? v : null);
  const customerId = one(sp.customerId);
  let customer = null;
  if (customerId && UUID_RE.test(customerId)) {
    const { data } = await getSupabase().from('customers').select('id, name, phone, email').eq('id', customerId).maybeSingle();
    if (data) customer = { id: data.id, name: data.name || '', phone: data.phone || '', email: data.email || '' };
  }
  return (
    <NewBookingClient
      user={user}
      customer={customer}
      therapy={one(sp.therapy)}
      pkg={one(sp.package)}
    />
  );
}
