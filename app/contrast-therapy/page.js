import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/contrast-therapy';

// Old site URL kept (saltworld.in/contrast-therapy). Content: lib/landing-pages/contrast-therapy.js
export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between
export const metadata = landingMetadata(page);

export default function Page() {
  return <TherapyLanding page={page} />;
}
