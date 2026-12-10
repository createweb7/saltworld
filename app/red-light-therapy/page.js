import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/red-light-therapy';

// Old site URL kept (saltworld.in/red-light-therapy). Content: lib/landing-pages/red-light-therapy.js
export const dynamic = 'force-dynamic';
export const metadata = landingMetadata(page);

export default function Page() {
  return <TherapyLanding page={page} />;
}
