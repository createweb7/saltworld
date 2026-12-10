import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/sensory-deprivation-tank';

// Old site URL kept (saltworld.in/sensory-deprivation-tank). Content: lib/landing-pages/sensory-deprivation-tank.js
export const dynamic = 'force-dynamic';
export const metadata = landingMetadata(page);

export default function Page() {
  return <TherapyLanding page={page} />;
}
