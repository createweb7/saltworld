import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/ice-cold-plunge';

// Old site URL kept (saltworld.in/ice-cold-plunge). Content: lib/landing-pages/ice-cold-plunge.js
export const dynamic = 'force-dynamic';
export const metadata = landingMetadata(page);

export default function Page() {
  return <TherapyLanding page={page} />;
}
