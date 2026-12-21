import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/salt-therapy';
import { withLegacySeo } from '@/lib/legacy-seo';

// Old site URL kept (saltworld.in/salt-therapy). Content: lib/landing-pages/salt-therapy.js
export const dynamic = 'force-dynamic';
export const metadata = withLegacySeo('/salt-therapy', landingMetadata(page));

export default function Page() {
  return <TherapyLanding page={page} />;
}
