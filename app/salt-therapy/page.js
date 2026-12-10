import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/salt-therapy';

// Old site URL kept (saltworld.in/salt-therapy). Content: lib/landing-pages/salt-therapy.js
export const dynamic = 'force-dynamic';
export const metadata = landingMetadata(page);

export default function Page() {
  return <TherapyLanding page={page} />;
}
