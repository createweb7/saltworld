import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/contrast-therapy';

// Old site URL kept (saltworld.in/contrast-therapy). Content: lib/landing-pages/contrast-therapy.js
export const dynamic = 'force-dynamic';
export const metadata = landingMetadata(page);

export default function Page() {
  return <TherapyLanding page={page} />;
}
