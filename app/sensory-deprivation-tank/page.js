import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/sensory-deprivation-tank';
import { withLegacySeo } from '@/lib/legacy-seo';

// Old site URL kept (saltworld.in/sensory-deprivation-tank). Content: lib/landing-pages/sensory-deprivation-tank.js
export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between
export const metadata = withLegacySeo('/sensory-deprivation-tank', landingMetadata(page));

export default function Page() {
  return <TherapyLanding page={page} />;
}
