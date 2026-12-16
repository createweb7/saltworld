import Link from 'next/link';
import { ArrowRight, ArrowUpRight, MessageCircle } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { RatingBadges } from '@/components/site/rating-badges';
import Reveal from '@/components/site/home/Reveal';
import { OUTCOMES } from '@/lib/outcomes';
import { OUTCOME_PAGES, EXPERIENCE } from '@/lib/outcome-pages';

// Outcomes index: pick what you want to feel, each card opens that outcome's page.
export const metadata = {
  title: 'Outcomes',
  description:
    'Choose what you want to feel: less stress, better sleep, faster recovery, easier breathing, glowing skin and more. Each outcome shows the Salt World experiences that help, with live prices.',
  alternates: { canonical: `${process.env.NEXT_PUBLIC_BASE_URL || ''}/outcomes` },
};

const WHATSAPP = 'https://wa.me/917687878793';

export default function OutcomesIndex() {
  const cards = OUTCOMES.filter((o) => OUTCOME_PAGES[o.slug]).map((o) => ({
    ...o,
    page: OUTCOME_PAGES[o.slug],
    names: (o.protocol?.therapies || []).map((t) => EXPERIENCE[t.slug]?.name).filter(Boolean),
  }));

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero />

      <main>
        {/* 1 · Hero --------------------------------------------------------- */}
        <Reveal className="relative bg-[#0b1a1f] text-white overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_50%_at_85%_0%,rgba(43,179,166,0.25),transparent_70%)]" />
          <div className="relative max-w-[1240px] mx-auto px-5 md:px-8 pt-28 md:pt-36 pb-14 md:pb-20">
            <div className="text-[11px] uppercase tracking-[0.22em] font-semibold text-white/60 rise">Outcomes</div>
            <h1 className="rise mt-3 font-serif text-[46px] md:text-[76px] leading-[0.98] tracking-tight max-w-[900px]">
              Start with <em className="italic font-normal text-[#9fe3dc]">how you want to feel.</em>
            </h1>
            <p className="rise mt-6 text-[15.5px] md:text-[17px] leading-8 text-white/75 max-w-[600px]">
              Pick a goal and we’ll show you which experiences help, in what order and how often. Eleven ways in, one place in HSR Layout.
            </p>

            {/* Quick links, each with its icon */}
            <ul className="rise mt-9 flex flex-wrap gap-2">
              {cards.map((o) => {
                const Icon = o.icon;
                return (
                  <li key={o.slug}>
                    <a href={`#${o.slug}`} className="group h-10 pl-1.5 pr-4 rounded-full bg-white/[0.07] border border-white/15 text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-white hover:text-[#0b1a1f] transition-colors">
                      <span className="h-7 w-7 rounded-full bg-[#9fe3dc]/15 text-[#9fe3dc] grid place-items-center group-hover:bg-[#0b1a1f] transition-colors">
                        {Icon && <Icon className="h-3.5 w-3.5" />}
                      </span>
                      {o.title}
                    </a>
                  </li>
                );
              })}
            </ul>
            <RatingBadges tone="dark" className="rise mt-9" />
          </div>
        </Reveal>

        {/* 2 · Outcome cards ------------------------------------------------ */}
        <Reveal className="py-16 md:py-24">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cards.map((o, i) => {
              const Icon = o.icon;
              // 3-column grid: wide cards at 1 and 6, the last one full width, so every row fills.
              const last = i === cards.length - 1;
              const wide = i === 0 || i === 5 || last;
              return (
                <article key={o.slug} id={o.slug}
                  className={`rise group relative scroll-mt-24 overflow-hidden rounded-[28px] bg-[#0b1a1f] text-white min-h-[420px] ${last ? 'sm:col-span-2 lg:col-span-3 lg:min-h-[380px]' : wide ? 'lg:col-span-2' : ''}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.page.img} alt="" loading={i < 3 ? 'eager' : 'lazy'} style={o.page.pos ? { objectPosition: o.page.pos } : undefined}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.05]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1a1f] via-[#0b1a1f]/55 to-[#0b1a1f]/5" />
                  <Link href={`/outcomes/${o.slug}`} className="absolute inset-0 z-10" aria-label={o.title} />
                  <div className="absolute left-4 top-4 right-4 flex">
                    <span className="h-10 pl-1.5 pr-4 rounded-full bg-[#0b1a1f]/55 backdrop-blur-md border border-white/20 text-[13px] font-semibold inline-flex items-center gap-2 shadow-[0_4px_20px_rgba(0,0,0,0.25)]">
                      <span className="h-7 w-7 rounded-full bg-[#9fe3dc] text-[#0b1a1f] grid place-items-center">
                        {Icon && <Icon className="h-3.5 w-3.5" />}
                      </span>
                      {o.title}
                    </span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-6 md:p-7">
                    <h2 className={`font-serif tracking-tight leading-[1.04] ${wide ? 'text-[32px] md:text-[44px]' : 'text-[28px]'}`}>
                      {o.page.headline} <em className="italic font-normal">{o.page.headlineEm}</em>
                    </h2>
                    {wide && <p className="mt-2 text-[14.5px] leading-7 text-white/75 max-w-[520px] line-clamp-2">{o.page.intro}</p>}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {o.names.map((n) => (
                        <span key={n} className="h-7 px-3 rounded-full bg-white/10 border border-white/15 text-[11.5px] font-medium inline-flex items-center">{n}</span>
                      ))}
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold group-hover:gap-2.5 transition-all">
                      Explore <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </Reveal>

        {/* 3 · Not sure ----------------------------------------------------- */}
        <Reveal className="pb-20 md:pb-28">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8">
            <div className="rise rounded-[28px] bg-card border border-border p-8 md:p-12 flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
              <div className="flex-1">
                <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Not sure yet?</div>
                <h3 className="mt-2 font-serif text-[28px] md:text-[38px] leading-[1.05] tracking-tight">Tell us how you feel. <em className="italic font-normal">We’ll help you choose.</em></h3>
                <p className="mt-3 text-[14.5px] leading-7 text-muted-foreground max-w-[520px]">
                  Message our team about sleep, stress, recovery or skin, and we’ll suggest where to start.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="h-11 px-5 rounded-full border border-border inline-flex items-center gap-2 font-semibold text-[14px] hover:bg-muted transition-colors">
                  <MessageCircle className="h-4 w-4" /> WhatsApp us
                </a>
                <Link href="/experiences" className="h-11 px-5 rounded-full bg-cta text-white inline-flex items-center gap-1.5 font-semibold text-[14px] hover:bg-cta-hover">
                  See all experiences <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </main>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
