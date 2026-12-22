import Link from 'next/link';
import { ArrowUpRight, MessageCircle, Waves, Mountain, Flame, Snowflake, Sun } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import Reveal from '@/components/site/home/Reveal';
import OutcomeMotif from '@/components/site/outcome-motif';
import { OUTCOMES } from '@/lib/outcomes';
import { OUTCOME_PAGES, EXPERIENCE } from '@/lib/outcome-pages';
import { siteUrl } from '@/lib/site-url';

// Outcomes index: no photos (home and Experiences carry those). Each outcome
// is a coloured tile with its own animated line drawing.
export const metadata = {
  title: 'Outcomes',
  description:
    'Choose what you want to feel: less stress, better sleep, faster recovery, easier breathing, glowing skin and more. Each outcome shows the Salt World experiences that help, with live prices.',
  alternates: { canonical: siteUrl('/outcomes') },
};

const WHATSAPP = 'https://wa.me/917687878793';

// Tile tint and ink per outcome.
const TONE = {
  'stress-relief':        { bg: '#e2f1ee', ink: '#0f766e' },
  'sleep-mental-clarity': { bg: '#e6e7f5', ink: '#3d418f' },
  'muscle-recovery':      { bg: '#fbe6d9', ink: '#c2410c' },
  'pain-relief':          { bg: '#f9e2dc', ink: '#b23a2a' },
  'couple-activities':    { bg: '#f8e3ea', ink: '#b0305a' },
  longevity:              { bg: '#ece6f5', ink: '#6a45a6' },
  'respiratory-wellness': { bg: '#def0f5', ink: '#1d6e8a' },
  'skin-rejuvenation':    { bg: '#faeed6', ink: '#a8701a' },
  'detox-circulation':    { bg: '#ddefe7', ink: '#1d7656' },
  'unique-experience':    { bg: '#efe8dc', ink: '#7c5a26' },
  'corporate-wellness':   { bg: '#e4ebee', ink: '#30505f' },
};

// Icon per experience, for the chips.
const EXP_ICON = { 'float-therapy': Waves, 'salt-therapy': Mountain, 'infrared-sauna': Flame, 'cold-plunge': Snowflake, 'red-light-therapy': Sun };

// 12th card, so the two-column grid ends on a full row.
const HELP = {
  slug: 'not-sure', icon: MessageCircle, title: 'Not sure where to start?', href: WHATSAPP, border: true,
  tone: { bg: '#ffffff', ink: '#1f9d55' },
  page: { headline: 'Tell us how you feel.', headlineEm: 'We’ll help you choose.', intro: 'Message our team about sleep, stress, recovery or skin, and we’ll suggest the right experience to start with.' },
  exps: [], cta: 'Chat on WhatsApp',
};

// Hero ticker; the first phrase repeats at the end so the loop is seamless.
const WORDS = ['feel calmer.', 'sleep deeper.', 'recover faster.', 'breathe easier.', 'glow.', 'feel calmer.'];

export default function OutcomesIndex() {
  const cards = OUTCOMES.filter((o) => OUTCOME_PAGES[o.slug]).map((o) => ({
    ...o,
    page: OUTCOME_PAGES[o.slug],
    tone: TONE[o.slug] || TONE['stress-relief'],
    href: `/outcomes/${o.slug}`,
    exps: (o.protocol?.therapies || []).filter((t) => EXPERIENCE[t.slug]).map((t) => ({ slug: t.slug, name: EXPERIENCE[t.slug].name, Icon: EXP_ICON[t.slug] })),
  }));

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />

      <main>
        {/* Hero ----------------------------------------------------------- */}
        <Reveal className="pt-32 md:pt-40 pb-12 md:pb-16">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8">
            <div className="rise text-[11px] uppercase tracking-[0.22em] font-semibold text-muted-foreground">
              Outcomes · {cards.length} ways in
            </div>
            <div className="sr-only"><h1>I want to feel better.</h1></div>
            <div aria-hidden="true" className="rise mt-4 font-serif text-[44px] sm:text-[60px] md:text-[88px] leading-[1.02] tracking-tight">
              I want to
              <span aria-hidden="true" className="block h-[1.3em] -mb-[0.2em] overflow-hidden text-brand">
                <span className="block om-words">
                  {WORDS.map((w, i) => (
                    <em key={i} className="block h-[1.3em] leading-[1.3em] italic font-normal">{w}</em>
                  ))}
                </span>
              </span>
            </div>
            <p className="rise mt-6 text-[15.5px] md:text-[17px] leading-8 text-muted-foreground max-w-[560px]">
              Pick what matters to you. Each outcome shows which experiences help, in what order and how often.
            </p>
          </div>
        </Reveal>

        {/* Outcomes ------------------------------------------------------- */}
        <Reveal className="pb-16 md:pb-24">
          <ul className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-2 gap-4">
            {[...cards, HELP].map((o, i) => {
              const Icon = o.icon;
              const ext = o.href.startsWith('http');
              return (
                <li key={o.slug} id={o.slug} className="rise scroll-mt-24" style={{ transitionDelay: `${(i % 2) * 90}ms` }}>
                  <Link href={o.href} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className={`group relative flex flex-col sm:flex-row sm:items-center gap-2 h-full overflow-hidden rounded-[28px] p-6 md:p-8 pt-20 md:pt-24 transition-transform duration-500 ease-out hover:-translate-y-1.5 ${o.border ? 'border border-border' : ''}`}
                    style={{ backgroundColor: o.tone.bg, color: o.tone.ink, '--om-bg': o.tone.bg }}>
                    <span className="absolute left-6 top-6 md:left-8 md:top-8 h-11 w-11 rounded-2xl grid place-items-center text-white shadow-sm" style={{ backgroundColor: o.tone.ink }}>
                      {Icon && <Icon className="h-5 w-5" />}
                    </span>
                    <span className="absolute right-6 top-6 md:right-8 md:top-8 h-11 w-11 rounded-full grid place-items-center text-white transition-transform duration-300 group-hover:rotate-45" style={{ backgroundColor: o.tone.ink }}>
                      <ArrowUpRight className="h-5 w-5" />
                    </span>

                    <div className="sm:order-2 sm:w-[42%] shrink-0 flex">
                      <OutcomeMotif slug={o.slug}
                        className="mx-auto h-52 w-52 md:h-60 md:w-60 transition-transform duration-700 ease-out group-hover:scale-105" />
                    </div>

                    <div className="relative flex-1 self-stretch flex flex-col justify-center">
                      <div className="font-serif text-[28px] md:text-[32px] leading-[1.04] tracking-tight text-foreground"><h2>{o.title}</h2></div>
                      <p className="mt-2 text-[15px] leading-6 text-foreground/70">
                        {o.page.headline} <em className="italic">{o.page.headlineEm}</em>
                      </p>
                      <p className="mt-3 text-[14.5px] leading-6 text-foreground/65 line-clamp-3">{o.page.intro}</p>
                      {o.exps.length > 0 && (
                        <div className="mt-5 flex flex-wrap gap-2">
                          {o.exps.map(({ slug, name, Icon: E }) => (
                            <span key={slug} className="h-9 pl-2 pr-3.5 rounded-full bg-white/80 text-[13.5px] font-semibold inline-flex items-center gap-1.5 text-foreground/85 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                              <span className="h-6 w-6 rounded-full grid place-items-center text-white" style={{ backgroundColor: o.tone.ink }}>
                                {E && <E className="h-3.5 w-3.5" />}
                              </span>
                              {name}
                            </span>
                          ))}
                        </div>
                      )}
                      {o.cta && (
                        <span className="mt-5 self-start h-11 px-5 rounded-full text-white inline-flex items-center gap-2 font-semibold text-[14px]" style={{ backgroundColor: o.tone.ink }}>
                          <MessageCircle className="h-4 w-4" /> {o.cta}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </main>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
