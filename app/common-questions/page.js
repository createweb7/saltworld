import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { TopNav, SiteFooter, WhatsAppFab } from '@/components/site/shell';
import { FAQS as COUPLE_FAQS } from '@/app/couple-float/content';
import { siteUrl } from '@/lib/site-url';
import floatPage from '@/lib/landing-pages/sensory-deprivation-tank';
import saltPage from '@/lib/landing-pages/salt-therapy';
import saunaPage from '@/lib/landing-pages/far-infrared-sauna';
import icePage from '@/lib/landing-pages/ice-cold-plunge';
import lightPage from '@/lib/landing-pages/red-light-therapy';
import contrastPage from '@/lib/landing-pages/contrast-therapy';
import { withLegacySeo } from '@/lib/legacy-seo';

// Every therapy page's FAQs in one place (old site URL kept). No FAQ structured
// data here: the therapy pages already carry it for these same questions.
export const metadata = withLegacySeo('/common-questions', {
  title: 'Common Questions',
  description: 'Answers about the salt cave, float tank, infrared sauna, ice cold plunge, red light and contrast therapy at Salt World, HSR Layout, Bengaluru.',
  alternates: { canonical: siteUrl('/common-questions') },
});

const GROUPS = [
  { id: 'salt-cave', name: 'Salt cave', href: '/salt-therapy', faqs: saltPage.faqs },
  { id: 'float', name: 'Float tank', href: '/sensory-deprivation-tank', faqs: floatPage.faqs },
  { id: 'couple-float', name: 'Couple float', href: '/couple-float', faqs: COUPLE_FAQS },
  { id: 'sauna', name: 'Infrared sauna', href: '/far-infrared-sauna', faqs: saunaPage.faqs },
  { id: 'ice', name: 'Ice cold plunge', href: '/ice-cold-plunge', faqs: icePage.faqs },
  { id: 'red-light', name: 'Red light', href: '/red-light-therapy', faqs: lightPage.faqs },
  { id: 'contrast', name: 'Hot & cold contrast', href: '/contrast-therapy', faqs: contrastPage.faqs },
];

export default function CommonQuestionsPage() {
  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />
      <main className="pt-28 md:pt-36 pb-16 md:pb-24">
        <div className="max-w-[820px] mx-auto px-5 md:px-8">
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Help</div>
          <div className="mt-3 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-tight text-balance"><h1>Common questions.</h1></div>
          <nav aria-label="Jump to a therapy" className="mt-7 flex flex-wrap gap-2">
            {GROUPS.map((g) => <a key={g.id} href={`#${g.id}`} className="h-10 px-4 rounded-full border border-border bg-card text-[13.5px] font-semibold inline-flex items-center hover:bg-muted">{g.name}</a>)}
          </nav>

          {GROUPS.map((g) => (
            <section key={g.id} id={g.id} className="mt-14 scroll-mt-24">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div className="font-serif text-[30px] md:text-[36px] leading-tight tracking-tight"><h2>{g.name}</h2></div>
                <Link href={g.href} className="text-[13.5px] font-semibold inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground" aria-label={`About ${g.name}`}>About {g.name} <ArrowRight className="h-3.5 w-3.5" /></Link>
              </div>
              <div className="mt-4 divide-y divide-border border-y border-border">
                {g.faqs.map((f) => (
                  <details key={f.q} className="group py-4">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-4 text-[15px] font-semibold">
                      <h3>{f.q}</h3> <ChevronDown className="h-4 w-4 mt-1 shrink-0 text-muted-foreground group-open:rotate-180 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[14.5px] leading-7 text-muted-foreground whitespace-pre-line">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}

          <p className="mt-12 text-[15px] text-muted-foreground">Still unsure? <Link href="/contact" className="text-foreground underline underline-offset-2">Contact us</Link>.</p>
        </div>
      </main>
      <SiteFooter />
      <WhatsAppFab />
    </div>
  );
}
