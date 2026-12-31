import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/ice-cold-plunge';
import { withLegacySeo } from '@/lib/legacy-seo';

// Old site URL kept (saltworld.in/ice-cold-plunge). Content: lib/landing-pages/ice-cold-plunge.js
export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between
export const metadata = withLegacySeo('/ice-cold-plunge', landingMetadata(page));

export default function Page() {
  return <TherapyLanding page={page} />;
}
