import PolicyPage from '@/components/site/policy-page';
import { PRIVACY } from '@/lib/legal-pages';
import { siteUrl } from '@/lib/site-url';
import { withLegacySeo } from '@/lib/legacy-seo';

export const metadata = withLegacySeo('/privacy-policy', {
  title: 'Privacy Policy',
  description: 'What personal information Salt World collects, how it is used, and how to contact us about it.',
  alternates: { canonical: siteUrl('/privacy-policy') },
});

export default function Page() {
  return <PolicyPage title="Privacy Policy" groups={[{ sections: PRIVACY }]} />;
}
