import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/salt-therapy';
import { withLegacySeo } from '@/lib/legacy-seo';

// Old site URL kept (saltworld.in/salt-therapy). Content: lib/landing-pages/salt-therapy.js
export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between
export const metadata = withLegacySeo('/salt-therapy', landingMetadata(page));

export default function Page() {
  return <TherapyLanding page={page} />;
}
