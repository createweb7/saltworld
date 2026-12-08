import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { getSupabase } from '@/lib/supabase';
import { toTherapy } from '@/lib/db-mappers';
import { PRICING_PACKAGES, packagePrice } from '@/lib/pricing-packages';
import { loadActivePlans } from '@/lib/membership-plans';
import PricingClient from './PricingClient';

// Prices come from the live therapy catalog, so admin price changes show here.
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Pricing · Salt World',
  description: 'Salt Cave, Float, Infrared Sauna, Ice Cold Plunge and Red Light Therapy: Solo and Couple prices, combo packages and memberships at Salt World, HSR Layout, Bengaluru.',
  alternates: { canonical: `${process.env.NEXT_PUBLIC_BASE_URL || ''}/pricing` },
};

async function loadTherapyMeta() {
  const { data: rows } = await getSupabase().from('therapies').select('*');
  const meta = {};
  for (const r of rows || []) { const t = toTherapy(r); meta[t.slug] = t; }
  return meta;
}

export default async function PricingPage() {
  const [meta, plans] = await Promise.all([loadTherapyMeta(), loadActivePlans()]);
  const packages = PRICING_PACKAGES
    .map((p) => {
      const price = packagePrice(p, meta);
      return {
        slug: p.slug, mode: p.mode, name: p.name, therapies: p.therapies, floatMin: p.floatMin,
        includes: p.includes, popular: !!p.popular, price,
        was: p.was && price != null && p.was > price ? p.was : null,
      };
    })
    .filter((p) => p.price != null && p.price > 0);

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />

      <section className="pt-32 md:pt-36 pb-8">
        <div className="max-w-[1080px] mx-auto px-5 md:px-8 text-center">
          <div className="text-[10.5px] uppercase tracking-[0.24em] font-semibold text-muted-foreground">Pricing</div>
          <h1 className="mt-3 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-tight text-balance">One therapy, or <em className="italic font-normal">the whole day.</em></h1>
          <p className="mt-4 text-[16px] leading-8 text-muted-foreground max-w-[620px] mx-auto">Book a single session or combine therapies into a package for less. Every visit includes a freshly made drink.</p>
        </div>
      </section>

      <PricingClient packages={packages} plans={plans} />

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
