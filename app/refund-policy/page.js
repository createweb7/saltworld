import PolicyPage from '@/components/site/policy-page';
import { BOOKING_POLICY } from '@/lib/booking-policy';
import { RETURNS } from '@/lib/legal-pages';
import { siteUrl } from '@/lib/site-url';
import { withLegacySeo } from '@/lib/legacy-seo';

export const metadata = withLegacySeo('/refund-policy', {
  title: 'Refund Policy',
  description: 'Salt World’s cancellation and reschedule policy for sessions, and the delivery, return and refund policy for products.',
  alternates: { canonical: siteUrl('/refund-policy') },
});

export default function Page() {
  return (
    <PolicyPage
      title="Refund Policy"
      intro="Sessions and shop products follow different rules. Find yours below."
      groups={[
        // The same rules customers accept when they book.
        { title: 'Sessions: cancellation & reschedule', list: BOOKING_POLICY },
        { title: 'Products: delivery, returns & refunds', sections: RETURNS },
      ]}
    />
  );
}
