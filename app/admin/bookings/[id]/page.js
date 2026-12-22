import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import BookingDetailClient from './BookingDetailClient';

export const dynamic = 'force-dynamic';

export default async function BookingDetail({ params, searchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect('/admin/login');
  const { id } = await params;
  const sp = (await searchParams) || {};
  // Opened from a customer page → offer a way back to it (same tab).
  const back = typeof sp.customer === 'string' && /^[\w-]{1,64}$/.test(sp.customer)
    ? { customerId: sp.customer, tab: typeof sp.tab === 'string' && /^[a-z]{1,20}$/.test(sp.tab) ? sp.tab : null }
    : null;
  return <BookingDetailClient user={user} id={id} back={back} />;
}
