import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import CustomerDetailClient from './CustomerDetailClient';

export const dynamic = 'force-dynamic';

export default async function CustomerPage({ params, searchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect('/admin/login');
  const { id } = await params;
  const { tab } = (await searchParams) || {};
  return <CustomerDetailClient user={user} id={id} initialTab={typeof tab === 'string' ? tab : undefined} />;
}
