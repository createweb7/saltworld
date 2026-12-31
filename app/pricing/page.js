import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { loadTherapyMeta, pricedPackages } from '@/lib/priced-packages';
import PricingClient from './PricingClient';
import { siteUrl } from '@/lib/site-url';

// Prices come from the live therapy catalog, so admin price changes show here.
export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between

export const metadata = {
  title: 'Pricing',
  description: 'Salt Cave, Float, Infrared Sauna, Ice Cold Plunge and Red Light Therapy: Solo and Couple prices, combo packages and memberships at Salt World, HSR Layout, Bengaluru.',
  alternates: { canonical: siteUrl('/pricing') },
};

export default async function PricingPage() {
  // Membership plans aren't loaded here: they open only after a first visit (see /memberships).
  const meta = await loadTherapyMeta();
  const packages = pricedPackages(meta);

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />

      <section className="pt-32 md:pt-36 pb-8">
        <div className="max-w-[1080px] mx-auto px-5 md:px-8 text-center">
          <div className="text-[10.5px] uppercase tracking-[0.24em] font-semibold text-muted-foreground">Pricing</div>
          <div className="mt-3 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-tight text-balance"><h1>One therapy, or the whole day.</h1></div>
          <p className="mt-4 text-[16px] leading-8 text-muted-foreground max-w-[620px] mx-auto">Book a single session or combine therapies into a package for less. Every visit includes a freshly made drink.</p>
        </div>
      </section>

      <PricingClient packages={packages} />

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
