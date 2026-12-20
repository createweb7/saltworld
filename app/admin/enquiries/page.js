import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import EnquiriesClient from './EnquiriesClient';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) redirect('/admin/login');
  return <EnquiriesClient user={user} />;
}
