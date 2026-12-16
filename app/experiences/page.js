import Link from 'next/link';
import { ArrowRight, ArrowUpRight, MessageCircle } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { RatingBadges } from '@/components/site/rating-badges';
import Reveal from '@/components/site/home/Reveal';
import PackagesShowcase from '@/components/site/home/PackagesShowcase';
import { loadTherapyMeta, pricedPackages } from '@/lib/priced-packages';
import { OUTCOMES } from '@/lib/outcomes';
import floatPage from '@/lib/landing-pages/sensory-deprivation-tank';
import saltPage from '@/lib/landing-pages/salt-therapy';
import saunaPage from '@/lib/landing-pages/far-infrared-sauna';
import icePage from '@/lib/landing-pages/ice-cold-plunge';
import lightPage from '@/lib/landing-pages/red-light-therapy';
import contrastPage from '@/lib/landing-pages/contrast-therapy';

// Experiences index at /experiences (/therapies redirects here, see next.config.js). Photos are Salt World's own,
// prices come live from the therapy catalog, and each row links to the
// experience's full landing page.
export const revalidate = 300;

export const metadata = {
  title: 'Experiences',
  description:
    'Six experiences under one roof in HSR Layout, Bengaluru: float, salt cave, far infrared sauna, ice cold plunge, red light therapy and hot & cold contrast. Solo or couple, with live prices.',
  alternates: { canonical: `${process.env.NEXT_PUBLIC_BASE_URL || ''}/experiences` },
};

const WHATSAPP = 'https://wa.me/917687878793';
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const EXPERIENCES = [
  {
    id: 'float', page: floatPage, kicker: 'Float therapy', name: 'Float', img: '/experiences/float.webp', pos: 'center 40%',
    alt: 'A guest floating in the Salt World float tank',
    tagline: 'Weightless. Quiet. Still.',
    body: 'Lie back in body-temperature water with 800 kg of Epsom salt, in Asia’s largest float tank. No light, no sound, no gravity. Just the deepest rest your mind and body have had in years.',
  },
  {
    id: 'salt-cave', page: saltPage, kicker: 'Salt therapy', name: 'Salt Cave', img: '/experiences/salt-cave.webp', pos: '70% center',
    alt: 'A guest relaxing in the Salt World salt cave',
    tagline: 'Breathe easy, naturally.',
    body: 'Sit back in our salt cave while dry, pharmaceutical-grade salt particles gently clear your airways and calm your skin. Natural, drug-free and gentle enough for children from 6 months.',
    together: 'Kids & families welcome',
  },
  {
    id: 'sauna', page: saunaPage, kicker: 'Far infrared sauna', name: 'Infrared Sauna', img: '/experiences/sauna.webp', pos: 'center 45%',
    alt: 'A guest relaxing in the Salt World infrared sauna',
    tagline: 'Rejuvenate from within.',
    body: 'Infrared light warms your body directly, not the air around you. It’s a gentler, more comfortable heat that gives you a deep, cleansing sweat.',
  },
  {
    id: 'ice', page: icePage, kicker: 'Cold therapy', name: 'Ice Cold Plunge', img: '/experiences/ice.webp', pos: 'center 60%',
    alt: 'A guest cheering in the Salt World ice cold plunge',
    tagline: 'Ultra-fast recovery.',
    body: 'A few minutes in 10–15°C water, fully guided by our team. Less soreness, sharper focus and a rush of energy that lasts all day.',
  },
  {
    id: 'red-light', page: lightPage, kicker: 'Light therapy', name: 'Red Light', img: '/experiences/red-light.webp', pos: 'center 30%',
    alt: 'A guest standing beside a full-body red light panel',
    tagline: 'Glow, from the inside out.',
    body: 'Full-body red and near-infrared light that works deep in your skin cells, for clearer skin, fewer fine lines, stronger hair and faster recovery. Painless, and no UV.',
  },
  {
    id: 'contrast', page: contrastPage, kicker: 'Hot & cold', name: 'Hot & Cold Contrast', img: '/experiences/contrast.webp', pos: 'center 40%',
    alt: 'A guest in the infrared sauna, then in the ice cold plunge',
    tagline: 'Restore, rejuvenate, rebalance.',
    body: 'Alternate the deep heat of the far infrared sauna with the shock of the ice cold plunge. It works like a natural pump for your circulation, and it’s the fastest reset we know.',
  },
];

// "Not sure where to start?" Each feeling jumps to the experience we'd suggest.
const MOODS = [
  ['I’m stressed', 'float'],
  ['I can’t sleep', 'float'],
  ['I want to breathe easier', 'salt-cave'],
  ['My body is sore', 'contrast'],
  ['I need energy', 'ice'],
  ['I want to glow', 'red-light'],
  ['I want a good sweat', 'sauna'],
];

/** Duration, lowest solo price and the couple price for a therapy, from the catalog. */
function facts(t) {
  if (!t) return {};
  const opts = Array.isArray(t.durationOptions) ? t.durationOptions : [];
  const solo = opts.map((o) => Number(o.priceSingle)).filter(Boolean);
  const couple = opts.map((o) => Number(o.priceCouple)).filter(Boolean);
  return {
    from: solo.length ? Math.min(...solo) : Number(t.defaultPrice) || null,
    couple: couple.length ? Math.min(...couple) : null,
    duration: opts.length ? opts.map((o) => o.label || `${o.durationMin} min`).join(' / ') : (t.durationMin ? `${t.durationMin} min` : ''),
  };
}

/** Outcome programmes an experience is part of. Contrast isn't listed on its own,
 *  so it borrows the outcomes that use both the sauna and the ice plunge. */
function outcomesFor(therapy) {
  const uses = (o, slug) => o.protocol?.therapies?.some((t) => t.slug === slug);
  if (therapy === 'hot-cold-contrast') return OUTCOMES.filter((o) => uses(o, 'infrared-sauna') && uses(o, 'cold-plunge'));
  return OUTCOMES.filter((o) => uses(o, therapy));
}

const Eyebrow = ({ children, light = false }) => (
  <div className={`rise text-[11px] uppercase tracking-[0.22em] font-semibold ${light ? 'text-white/60' : 'text-muted-foreground'}`}>{children}</div>
);

export default async function ExperiencesPage() {
  const meta = await loadTherapyMeta();
  const list = EXPERIENCES.map((e) => {
    const f = facts(meta[e.page.therapy]);
    // "60 / 90 min" → "60 / 90 minutes" for the eyebrow
    return { ...e, ...f, minutes: f.duration ? f.duration.replace(/ min/g, '') + ' minutes' : '', outcomes: outcomesFor(e.page.therapy) };
  });
  const popular = pricedPackages(meta, (p) => p.popular);
  const solo = popular.filter((p) => p.mode === 'solo' && p.therapies.length > 1).slice(0, 4);
  const couple = popular.filter((p) => p.mode === 'couple' && p.therapies.length > 1).slice(0, 4);
  const byId = Object.fromEntries(list.map((e) => [e.id, e]));

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero />

      <main>
        {/* 1 · Hero with a photo strip that doubles as the index ---------- */}
        <Reveal className="relative bg-[#0b1a1f] text-white overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_50%_at_15%_0%,rgba(43,179,166,0.22),transparent_70%)]" />
          <div className="relative max-w-[1240px] mx-auto px-5 md:px-8 pt-28 md:pt-36 pb-12 md:pb-16">
            <div className="grid lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-16 items-end">
              <div>
                <Eyebrow light>The experiences</Eyebrow>
                <h1 className="rise mt-3 font-serif text-[46px] md:text-[76px] leading-[0.98] tracking-tight">
                  Six ways <em className="italic font-normal text-[#9fe3dc]">to reset.</em>
                </h1>
              </div>
              <div>
                <p className="rise text-[15.5px] md:text-[17px] leading-8 text-white/75 max-w-[460px]">
                  Float, breathe, sweat, chill and glow, on their own or together. Solo or with someone, and every session ends with a freshly made drink.
                </p>
                <RatingBadges tone="dark" className="rise mt-5" />
              </div>
            </div>

            <ul className="rise mt-10 md:mt-14 -mx-5 px-5 md:mx-0 md:px-0 flex gap-3 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] lg:overflow-visible lg:h-[420px]">
              {list.map((e, i) => (
                <li key={e.id} className="group relative shrink-0 w-[68vw] sm:w-[40vw] h-[300px] lg:w-auto lg:h-full lg:flex-1 lg:hover:flex-[2.4] transition-[flex] duration-700 ease-out snap-start rounded-[24px] overflow-hidden bg-[#13262c]">
                  <a href={`#${e.id}`} className="absolute inset-0 z-10" aria-label={`${e.name}: jump to details`} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={e.img} alt="" loading={i < 4 ? 'eager' : 'lazy'} style={{ objectPosition: e.pos }}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1a1f]/90 via-[#0b1a1f]/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <div className="text-[11px] font-semibold tracking-[0.18em] text-white/55">0{i + 1}</div>
                    <div className="mt-1 font-serif text-[22px] xl:text-[24px] leading-[1.1] tracking-tight">{e.name}</div>
                    <div className="mt-1 text-[12.5px] text-white/65 whitespace-nowrap lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-500">
                      {[e.duration, e.from && `from ${inr(e.from)}`].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* 2 · Jump bar --------------------------------------------------- */}
        <nav aria-label="Experiences" className="sticky top-16 z-30 bg-background/85 backdrop-blur-md border-b border-border">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8 flex gap-1.5 overflow-x-auto [scrollbar-width:none] py-2.5">
            {list.map((e) => (
              <a key={e.id} href={`#${e.id}`} className="shrink-0 h-9 px-4 rounded-full text-[13px] font-medium inline-flex items-center hover:bg-muted transition-colors">
                {e.name}
              </a>
            ))}
            <a href="#together" className="shrink-0 h-9 px-4 rounded-full text-[13px] font-semibold inline-flex items-center text-brand hover:bg-muted transition-colors">
              Packages
            </a>
          </div>
        </nav>

        {/* 3 · One row per experience ------------------------------------- */}
        <div className="py-8 md:py-12">
          {list.map((e, i) => {
            const flip = i % 2 === 1;
            return (
              <Reveal key={e.id} id={e.id} className="scroll-mt-32 py-12 md:py-16">
                <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-12 gap-8 lg:gap-14 items-center">
                  <div className={`rise lg:col-span-7 ${flip ? 'lg:order-2' : ''}`}>
                    <Link href={`/${e.page.slug}`} className="group block relative aspect-[4/3] lg:aspect-[7/6] overflow-hidden rounded-[28px] bg-muted" aria-label={`Everything about ${e.name}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={e.img} alt={e.alt} loading="lazy" style={{ objectPosition: e.pos }}
                        className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.04]" />
                      <span className="absolute left-4 top-4 h-8 px-3 rounded-full bg-white/85 backdrop-blur text-[#0b1a1f] text-[11px] font-semibold tracking-[0.16em] inline-flex items-center">
                        0{i + 1} / 0{list.length}
                      </span>
                    </Link>
                  </div>

                  <div className={`lg:col-span-5 ${flip ? 'lg:order-1' : ''}`}>
                    <Eyebrow>0{i + 1} · {e.minutes} · {e.kicker}</Eyebrow>
                    <h2 className="rise mt-3 font-serif text-[40px] md:text-[54px] leading-[1] tracking-tight">{e.name}</h2>
                    <p className="rise mt-2 font-serif italic text-[20px] md:text-[22px] text-brand">{e.tagline}</p>
                    {e.outcomes.length > 0 && (
                      <div className="rise mt-6">
                        <div className="text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">Choose it for</div>
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {e.outcomes.map((o) => {
                            const Icon = o.icon;
                            return (
                              <li key={o.slug}>
                                <Link href={`/outcomes/${o.slug}`}
                                  className="group h-10 pl-1.5 pr-3.5 rounded-full bg-brand/[0.08] border border-brand/15 text-[13px] font-semibold text-foreground inline-flex items-center gap-2 hover:bg-[#0b1a1f] hover:border-[#0b1a1f] hover:text-white transition-colors">
                                  <span className="h-7 w-7 rounded-full bg-background grid place-items-center text-brand group-hover:bg-white/10 group-hover:text-[#9fe3dc] transition-colors">
                                    {Icon && <Icon className="h-3.5 w-3.5" />}
                                  </span>
                                  {o.title}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                    <p className="rise mt-5 text-[15.5px] leading-8 text-muted-foreground">{e.body}</p>

                    <dl className="rise mt-7 grid grid-cols-3 rounded-2xl border border-border divide-x divide-border">
                      {[
                        ['Duration', e.duration || '—'],
                        ['Solo', e.from ? `from ${inr(e.from)}` : '—'],
                        ['For two', e.couple ? inr(e.couple) : (e.together || '—')],
                      ].map(([k, v]) => (
                        <div key={k} className="px-3.5 py-3 md:px-4">
                          <dt className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">{k}</dt>
                          <dd className="mt-1 text-[14px] md:text-[15px] font-semibold leading-snug">{v}</dd>
                        </div>
                      ))}
                    </dl>


                    <div className="rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                      <Link href={`/book?therapy=${e.page.therapy}`} className="h-11 px-5 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover">
                        Book {e.name} <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link href={`/${e.page.slug}`} className="text-[14px] font-semibold inline-flex items-center gap-1 underline underline-offset-4 decoration-border hover:decoration-foreground">
                        Everything about it <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* 4 · Better together: packages ---------------------------------- */}
        {(solo.length > 0 || couple.length > 0) && (
          <Reveal id="together" className="scroll-mt-32 py-20 md:py-28 bg-card border-y border-border">
            <div className="max-w-[1240px] mx-auto px-5 md:px-8">
              <div className="flex items-end justify-between flex-wrap gap-6">
                <div className="max-w-[640px]">
                  <Eyebrow>Packages</Eyebrow>
                  <h2 className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight">Better <em className="italic font-normal">together.</em></h2>
                  <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[520px]">
                    Each experience works on its own, and they work even better together. These combinations cost less than booking each one separately.
                  </p>
                </div>
                <Link href="/pricing" className="rise inline-flex items-center gap-1.5 text-[14px] font-semibold hover:gap-2.5 transition-all">
                  See every package <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="rise mt-10">
                <PackagesShowcase solo={solo} couple={couple} />
              </div>
            </div>
          </Reveal>
        )}

        {/* 5 · Not sure where to start? ----------------------------------- */}
        <Reveal className="py-20 md:py-28 bg-[#0b1a1f] text-white">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-[1fr_1.3fr] gap-10 lg:gap-16 items-center">
            <div>
              <Eyebrow light>Not sure where to start?</Eyebrow>
              <h2 className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight">Start with <em className="italic font-normal text-[#9fe3dc]">how you feel.</em></h2>
              <p className="rise mt-5 text-[15px] leading-8 text-white/70 max-w-[440px]">
                Pick what sounds like you and we’ll show you where to begin. Or message us, and our team will help you choose.
              </p>
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="rise mt-7 h-11 px-5 rounded-full border border-white/30 text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-white/10">
                <MessageCircle className="h-4 w-4" /> Ask us on WhatsApp
              </a>
            </div>
            <ul className="rise grid sm:grid-cols-2 gap-3">
              {MOODS.map(([label, id]) => (
                <li key={label}>
                  <a href={`#${id}`} className="group flex items-center justify-between gap-4 rounded-2xl border border-white/15 px-5 py-4 hover:bg-white/[0.06] hover:border-white/30 transition-colors">
                    <span>
                      <span className="block text-[15px] font-semibold">{label}</span>
                      <span className="block mt-0.5 text-[13px] text-[#9fe3dc]">Try {byId[id].name}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-white/50 transition-transform group-hover:translate-x-1 group-hover:text-white" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </main>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
