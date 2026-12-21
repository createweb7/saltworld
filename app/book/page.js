import BookingClient from './BookingClient';
import { siteUrl } from '@/lib/site-url';
import { withLegacySeo } from '@/lib/legacy-seo';

export const metadata = withLegacySeo('/book', {
  title: 'Book a session',
  description: 'Reserve your Salt World session in a few taps. Outcome, therapy, slot, done.',
  alternates: { canonical: siteUrl('/book') },
});

export default async function BookPage({ searchParams }) {
  const sp = await searchParams;
  return <BookingClient initialOutcome={sp?.outcome || null} initialPlan={sp?.plan || null} />;
}
