import PolicyPage from '@/components/site/policy-page';
import { TERMS } from '@/lib/legal-pages';
import { siteUrl } from '@/lib/site-url';
import { withLegacySeo } from '@/lib/legacy-seo';

export const metadata = withLegacySeo('/terms-and-conditions', {
  title: 'Terms & Conditions',
  description: 'The terms that apply when you use the Salt World website, book a session or buy a product.',
  alternates: { canonical: siteUrl('/terms-and-conditions') },
});

export default function Page() {
  return <PolicyPage title="Terms & Conditions" groups={[{ sections: TERMS }]} />;
}
