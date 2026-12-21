import TherapyLanding, { landingMetadata } from '@/components/site/landing/TherapyLanding';
import page from '@/lib/landing-pages/far-infrared-sauna';
import { withLegacySeo } from '@/lib/legacy-seo';

// Old site URL kept (saltworld.in/far-infrared-sauna). Content: lib/landing-pages/far-infrared-sauna.js
export const dynamic = 'force-dynamic';
export const metadata = withLegacySeo('/far-infrared-sauna', landingMetadata(page));

export default function Page() {
  return <TherapyLanding page={page} />;
}
