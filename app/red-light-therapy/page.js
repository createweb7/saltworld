import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/red-light-therapy';

// Old site URL kept (saltworld.in/red-light-therapy). Content: lib/landing-pages/red-light-therapy.js
export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between
export const metadata = landingMetadata(page);

export default function Page() {
  return <TherapyLanding page={page} />;
}
