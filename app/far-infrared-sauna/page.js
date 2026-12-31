import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/far-infrared-sauna';
import { withLegacySeo } from '@/lib/legacy-seo';

// Old site URL kept (saltworld.in/far-infrared-sauna). Content: lib/landing-pages/far-infrared-sauna.js
export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between
export const metadata = withLegacySeo('/far-infrared-sauna', landingMetadata(page));

export default function Page() {
  return <TherapyLanding page={page} />;
}
