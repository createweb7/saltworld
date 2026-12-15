import Link from 'next/link';
import {
  ArrowRight, ArrowUpRight, Clock, Gift, MapPin, MessageCircle, Phone, Sparkles, Building2,
} from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar, WhatsAppFab } from '@/components/site/shell';
import GiftCardPreview from '@/components/site/gift-card-preview';
import { RatingBadges } from '@/components/site/rating-badges';
import Reveal from '@/components/site/home/Reveal';
import PackagesShowcase from '@/components/site/home/PackagesShowcase';
import CorporateEnquiry from '@/components/site/home/CorporateEnquiry';
import SaltNotes from '@/components/site/home/SaltNotes';
import { loadTherapyMeta, pricedPackages } from '@/lib/priced-packages';
import { REVIEWS as COUPLE_REVIEWS } from '@/app/couple-float/content';
import floatPage from '@/lib/landing-pages/sensory-deprivation-tank';
import saltPage from '@/lib/landing-pages/salt-therapy';
import saunaPage from '@/lib/landing-pages/far-infrared-sauna';
import icePage from '@/lib/landing-pages/ice-cold-plunge';
import lightPage from '@/lib/landing-pages/red-light-therapy';
import contrastPage from '@/lib/landing-pages/contrast-therapy';

// Home page. Everything on it is real: photos from the therapy landing pages,
// prices from the live therapy catalog and package engine,
// and reviews guests left on Google / TripAdvisor.
export const revalidate = 300;

export const metadata = {
  title: { absolute: 'Salt World · Float, Salt Cave, Sauna, Ice Plunge & Red Light in Bengaluru' },
  description: 'Salt World, HSR Layout, Bengaluru: Asia’s largest float tank, a natural salt cave, far infrared sauna, ice cold plunge, red light therapy and hot & cold contrast. Solo or couple. Book online.',
  alternates: { canonical: `${process.env.NEXT_PUBLIC_BASE_URL || ''}/` },
};

const WHATSAPP = 'https://wa.me/917687878793';
const PHONE = '+91 76878 78793';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=Salt+World+HSR+Layout+Bengaluru';
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const EXPERIENCES = [
  { page: floatPage, name: 'Float', img: '/home/float.webp', line: 'Asia’s largest float tank. 800 kg of Epsom salt, no light, no sound, no gravity.' },
  { page: saltPage, name: 'Salt Cave', img: '/home/salt-cave.webp', line: 'Breathe dry, pure salt air for clearer lungs and calmer skin. Kids from 6 months.' },
  { page: saunaPage, name: 'Infrared Sauna', img: '/home/sauna.webp', line: 'Gentle heat that warms you, not the air, for a deep, cleansing sweat.' },
  { page: icePage, name: 'Ice Cold Plunge', img: '/home/ice.webp', pos: 'center 85%', line: '10–15°C water, fully guided. Less soreness, sharper focus.' },
  { page: lightPage, name: 'Red Light', img: '/home/red-light.webp', line: 'Full-body red and near-infrared light. Clearer skin, faster recovery, no UV.' },
  { page: contrastPage, name: 'Hot & Cold Contrast', img: '/home/contrast.webp', line: 'Sauna, then ice. A natural pump for your circulation.' },
];

const GOALS = [
  { feel: 'breathe easier', exp: 'Salt Cave', href: '/salt-therapy' },
  { feel: 'switch off completely', exp: 'Float', href: '/sensory-deprivation-tank' },
  { feel: 'recover faster', exp: 'Hot & Cold Contrast', href: '/contrast-therapy' },
  { feel: 'wake up my body', exp: 'Ice Cold Plunge', href: '/ice-cold-plunge' },
  { feel: 'glow', exp: 'Red Light', href: '/red-light-therapy' },
  { feel: 'sweat it out', exp: 'Infrared Sauna', href: '/far-infrared-sauna' },
];

/** Durations and the lowest solo price for a therapy, from the catalog. */
function therapyFacts(t) {
  if (!t) return { from: null, duration: '' };
  const opts = Array.isArray(t.durationOptions) ? t.durationOptions : [];
  const solo = opts.map((o) => Number(o.priceSingle)).filter(Boolean);
  const from = solo.length ? Math.min(...solo) : Number(t.defaultPrice) || null;
  const duration = opts.length ? opts.map((o) => o.label || `${o.durationMin} min`).join(' / ') : (t.durationMin ? `${t.durationMin} min` : '');
  return { from, duration };
}

const Eyebrow = ({ children, light = false }) => (
  <div className={`rise text-[11px] uppercase tracking-[0.22em] font-semibold ${light ? 'text-white/60' : 'text-muted-foreground'}`}>{children}</div>
);

export default async function HomePage() {
  const meta = await loadTherapyMeta();

  const experiences = EXPERIENCES.map((e) => ({ ...e, ...therapyFacts(meta[e.page.therapy]) }));
  const lowest = Math.min(...experiences.map((e) => e.from).filter(Boolean));
  const popular = pricedPackages(meta, (p) => p.popular);
  const solo = popular.filter((p) => p.mode === 'solo' && p.therapies.length > 1).slice(0, 4);
  const couple = popular.filter((p) => p.mode === 'couple' && p.therapies.length > 1).slice(0, 4);
  const coupleFloat = meta['float-therapy']?.durationOptions?.[0]?.priceCouple;

  const reviews = [
    ...COUPLE_REVIEWS.map((r) => ({ quote: r.quote, author: r.author, meta: r.source })),
    ...(saltPage.reviews || []).map((r) => ({ quote: r.quote, author: r.author, meta: 'Salt Cave guest' })),
  ];
  const [featured, ...moreReviews] = [reviews[2], ...reviews.filter((_, i) => i !== 2)];

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero />

      <main>
        {/* 1 · Hero ------------------------------------------------------ */}
        <section className="relative md:min-h-[100svh] md:flex md:flex-col overflow-hidden bg-[#0b1a1f] text-white">
          <div className="relative md:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/home/hero-mobile.webp" alt="A couple floating in the Salt World float tank" className="block w-full aspect-[4/3] object-cover" fetchPriority="high" />
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/50 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0b1a1f] to-transparent" />
          </div>
          {/* Desktop: a soft blurred copy of the photo fills the whole hero, and the
              sharp photo sits on the right, fading into it, so the couple stays
              clear of the headline on any screen width. */}
          <div className="hidden md:block absolute inset-0 overflow-hidden" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/home/hero.webp" alt="" className="h-full w-full object-cover object-left scale-110 blur-2xl opacity-70" />
          </div>
          <div className="hidden md:block absolute inset-y-0 right-0 w-[72%] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_40%)]" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/home/hero.webp" alt="" className="h-full w-full object-cover object-center anim-kenburns" fetchPriority="high" />
          </div>
          <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#0b1a1f]/70 via-[#0b1a1f]/30 to-transparent" />
          <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#0b1a1f]/85 via-transparent to-[#0b1a1f]/25" />

          <div className="relative flex-1 flex items-end md:items-center">
            <div className="w-full max-w-[1240px] mx-auto px-5 md:px-8 pt-2 pb-10 md:pt-36 md:pb-16">
              <div className="max-w-[700px]">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 backdrop-blur px-3 py-1 text-[11px] uppercase tracking-[0.2em] font-semibold">
                  <Sparkles className="h-3 w-3" /> HSR Layout · Bengaluru
                </div>
                <h1 className="mt-5 font-serif text-[50px] md:text-[92px] leading-[0.95] tracking-tight">
                  Float. Breathe.<br /><em className="italic font-normal text-[#9fe3dc]">Restore.</em>
                </h1>
                <p className="mt-6 text-[16px] md:text-[18.5px] leading-8 text-white/80 max-w-[560px]">
                  Six science-backed experiences under one roof: salt cave, float, infrared sauna, ice plunge,
                  red light and hot &amp; cold contrast. Come for an hour, or stay for the day.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/book" className="h-12 px-6 rounded-full bg-white text-[#0b1a1f] text-[14.5px] font-semibold inline-flex items-center gap-2 hover:bg-white/90 transition-colors">
                    Book a session{Number.isFinite(lowest) ? ` · from ${inr(lowest)}` : ''} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a href="#experiences" className="h-12 px-6 rounded-full border border-white/35 text-white text-[14.5px] font-semibold inline-flex items-center gap-2 hover:bg-white/10 transition-colors">
                    Explore experiences
                  </a>
                </div>
                <RatingBadges tone="dark" className="mt-7" />
              </div>
            </div>
          </div>

          <div className="relative border-t border-white/10 bg-[#0b1a1f]/60 backdrop-blur-md">
            <dl className="max-w-[1240px] mx-auto px-5 md:px-8 grid grid-cols-2 md:grid-cols-4">
              {[
                ['Asia’s largest', 'float tank'],
                ['800 kg', 'of Epsom salt in our float tank'],
                ['Kids welcome', 'in the salt cave from 6 months'],
                ['Open daily', '6:00 AM – 9:00 PM'],
              ].map(([k, v], i) => (
                <div key={k} className={`py-5 md:py-7 ${i % 2 ? 'pl-5 md:pl-8 border-l border-white/10' : i ? 'md:pl-8 md:border-l md:border-white/10' : ''} ${i > 1 ? 'border-t border-white/10 md:border-t-0' : ''}`}>
                  <dt className="font-serif text-[22px] md:text-[28px] leading-none tracking-tight">{k}</dt>
                  <dd className="mt-2 text-[12.5px] text-white/60">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 2 · Experiences ---------------------------------------------- */}
        <Reveal id="experiences" className="py-20 md:py-28 scroll-mt-16">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8">
            <div className="flex items-end justify-between flex-wrap gap-6">
              <div className="max-w-[640px]">
                <Eyebrow>The experiences</Eyebrow>
                <h2 className="rise mt-3 font-serif text-[40px] md:text-[60px] leading-[1] tracking-tight">Six ways <em className="italic font-normal">to reset.</em></h2>
                <p className="rise mt-5 text-[15.5px] leading-8 text-muted-foreground max-w-[540px]">
                  Each one works on its own, and they work even better together. Every session, solo or couple, ends with a freshly made drink.
                </p>
              </div>
              <Link href="/pricing" className="rise inline-flex items-center gap-1.5 text-[14px] font-semibold hover:gap-2.5 transition-all">
                All prices <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 lg:auto-rows-[310px] gap-4">
              {experiences.map((e, i) => (
                <article key={e.page.slug}
                  className={`rise group relative overflow-hidden rounded-[28px] bg-[#0b1a1f] text-white min-h-[380px] lg:min-h-0 ${i === 0 ? 'md:col-span-2 lg:row-span-2' : ''}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={e.img} alt={`${e.name} at Salt World`} loading={i < 3 ? 'eager' : 'lazy'}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.05]" style={e.pos ? { objectPosition: e.pos } : undefined} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1a1f] via-[#0b1a1f]/60 to-[#0b1a1f]/0" />
                  <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#0b1a1f]/80 to-transparent" />
                  <Link href={`/${e.page.slug}`} className="absolute inset-0 z-10" aria-label={`Discover ${e.name}`} />
                  <div className="absolute inset-x-0 bottom-0 p-6 md:p-7 flex flex-col">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-white/70 font-semibold">
                      {e.duration && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{e.duration}</span>}
                      {e.from && <><span className="text-white/30">·</span><span>From {inr(e.from)}</span></>}
                    </div>
                    <h3 className={`mt-2 font-serif tracking-tight leading-[1.02] ${i === 0 ? 'text-[38px] md:text-[54px]' : 'text-[30px]'}`}>{e.name}</h3>
                    <p className={`mt-2 text-white/75 leading-6 ${i === 0 ? 'text-[15px] max-w-[440px]' : 'text-[13.5px]'}`}>{e.line}</p>
                    <div className="relative z-20 mt-5 flex items-center gap-2">
                      <Link href={`/book?therapy=${e.page.therapy}`} className="h-10 px-4 rounded-full bg-white text-[#0b1a1f] text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-white/90">
                        Book <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <span className="h-10 px-4 rounded-full border border-white/30 text-[13px] font-semibold inline-flex items-center gap-1.5 pointer-events-none group-hover:bg-white/10 transition-colors">
                        Discover <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </Reveal>

        {/* 3 · Goals ---------------------------------------------------- */}
        <Reveal className="py-20 md:py-28 bg-card border-y border-border">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20">
            <div>
              <Eyebrow>Not sure where to start?</Eyebrow>
              <h2 className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight">Start with how you <em className="italic font-normal">want to feel.</em></h2>
              <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[420px]">
                Pick a feeling and we&rsquo;ll show you the experience made for it. Still unsure? Message us and our team will help you choose.
              </p>
              <a href={`${WHATSAPP}?text=${encodeURIComponent('Hi! Can you help me choose an experience at Salt World?')}`} target="_blank" rel="noreferrer"
                className="rise mt-7 h-11 px-5 rounded-full border border-border bg-background text-[13.5px] font-semibold inline-flex items-center gap-2 hover:bg-muted transition-colors">
                <MessageCircle className="h-4 w-4" /> Help me choose
              </a>
              <figure className="rise mt-10 hidden lg:block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/home/kids-salt-cave.webp" alt="Children playing in the Salt World kids salt cave" loading="lazy" className="w-full aspect-[4/3] object-cover rounded-[24px]" />
                <figcaption className="mt-3 text-[12.5px] text-muted-foreground">Kids are welcome in the salt cave from 6 months, with a parent.</figcaption>
              </figure>
            </div>
            <ul className="border-t border-border">
              {GOALS.map((g) => (
                <li key={g.feel} className="rise border-b border-border">
                  <Link href={g.href} className="group flex items-center justify-between gap-6 py-5 md:py-6">
                    <span className="font-serif text-[26px] md:text-[38px] leading-tight tracking-tight">
                      <span className="text-muted-foreground/70">I want to </span>
                      <em className="italic font-normal transition-colors group-hover:text-brand">{g.feel}</em>
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-3 text-[12.5px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                      <span className="hidden sm:inline">{g.exp}</span>
                      <span className="h-10 w-10 rounded-full border border-border inline-flex items-center justify-center transition-all group-hover:bg-foreground group-hover:text-background group-hover:border-foreground">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* 4 · Couple float -------------------------------------------- */}
        <Reveal className="relative overflow-hidden bg-[#0b1a1f] text-white">
          <div className="grid lg:grid-cols-2 items-stretch">
            <div className="relative min-h-[340px] lg:min-h-[640px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/home/couple-float.webp" alt="A couple floating together at Salt World" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-b lg:bg-gradient-to-r from-transparent via-transparent to-[#0b1a1f]" />
            </div>
            <div className="relative flex items-center">
              <div className="px-5 md:px-12 lg:px-16 py-14 lg:py-20 max-w-[600px]">
                <Eyebrow light>For two</Eyebrow>
                <h2 className="rise mt-3 font-serif text-[42px] md:text-[64px] leading-[0.98] tracking-tight">Float <em className="italic font-normal text-[#9fe3dc]">together.</em></h2>
                <p className="rise mt-5 text-[15.5px] md:text-[16.5px] leading-8 text-white/75">
                  A private float room built for two, in Asia&rsquo;s largest float tank. Weightless, quiet, side by side.
                  Add a cake, flowers or a bottle of bath salts and make it the date they remember.
                </p>
                <ul className="rise mt-6 grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13.5px] text-white/80">
                  {['Private room & shower', '60 or 90 minutes', 'Freshly made drinks', 'Celebration add-ons'].map((x) => (
                    <li key={x} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#9fe3dc]" />{x}</li>
                  ))}
                </ul>
                <div className="rise mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/couple-float" className="h-12 px-6 rounded-full bg-white text-[#0b1a1f] text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-white/90">
                    Plan a couple float{coupleFloat ? ` · ${inr(coupleFloat)}` : ''} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/gifts" className="h-12 px-6 rounded-full border border-white/35 text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-white/10">
                    <Gift className="h-4 w-4" /> Gift it
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* 5 · Packages ------------------------------------------------- */}
        {(solo.length > 0 || couple.length > 0) && (
          <Reveal className="py-20 md:py-28">
            <div className="max-w-[1240px] mx-auto px-5 md:px-8">
              <div className="flex items-end justify-between flex-wrap gap-6">
                <div className="max-w-[640px]">
                  <Eyebrow>Packages</Eyebrow>
                  <h2 className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight">Make a <em className="italic font-normal">day of it.</em></h2>
                  <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[520px]">
                    Our most-loved combinations, priced for less than booking each one separately.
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

        {/* 6 · Your visit ---------------------------------------------- */}
        <Reveal className="py-20 md:py-28 bg-card border-y border-border">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8">
            <div className="max-w-[640px]">
              <Eyebrow>Your visit</Eyebrow>
              <h2 className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight">Simple, <em className="italic font-normal">from start to finish.</em></h2>
            </div>
            <ol className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-px rounded-[28px] overflow-hidden border border-border bg-border">
              {[
                ['Choose', 'Pick an experience or a package, solo or couple, and a time that suits you. It takes a minute online.'],
                ['Arrive', 'Our team welcomes you and walks you through everything. First time? We’ll explain how it works.'],
                ['Unwind', 'Clean, private rooms with a shower. Towels, shampoo, body wash and earplugs are all provided.'],
                ['Sip & reset', 'Every session ends with a freshly made drink, so you can ease back into your day.'],
              ].map(([t, b], i) => (
                <li key={t} className="rise bg-background p-7 md:p-8">
                  <div className="font-serif text-[44px] leading-none tracking-tight text-brand/80">0{i + 1}</div>
                  <div className="mt-6 font-serif text-[24px] tracking-tight">{t}</div>
                  <p className="mt-2 text-[14px] leading-7 text-muted-foreground">{b}</p>
                </li>
              ))}
            </ol>
            <div className="rise mt-8 flex flex-wrap items-center gap-3">
              <Link href="/book" className="h-11 px-5 rounded-full bg-foreground text-background text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-foreground/90">
                Book your visit <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="h-11 px-5 rounded-full border border-border text-[14px] font-semibold inline-flex items-center hover:bg-muted">
                Ask a question
              </Link>
            </div>
          </div>
        </Reveal>

        {/* 7 · Memberships: earned after a first visit, no prices here --- */}
        <Reveal className="py-20 md:py-28">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div>
              <Eyebrow>Memberships</Eyebrow>
              <h2 className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight">Make it <em className="italic font-normal">a habit.</em></h2>
              <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[460px]">
                Membership is for guests who already know the feeling. Come in once, find the experience that’s yours, and we’ll open the door to unlimited salt cave access and session packs.
              </p>

              <ol className="mt-9">
                {[
                  { t: 'Book your first visit', d: 'Any experience, solo or together.' },
                  { t: 'Find your ritual', d: 'Float, salt, heat or cold. Notice what your body enjoys.' },
                  { t: 'Unlock membership', d: 'After your first visit, memberships and session packs open up for you.' },
                ].map((s, i) => (
                  <li key={s.t} className="rise relative flex gap-5 pb-7 last:pb-0">
                    {i < 2 && <span aria-hidden="true" className="absolute left-[19px] top-10 bottom-0 w-px bg-border" />}
                    <span className={`relative z-10 h-10 w-10 shrink-0 rounded-full grid place-items-center text-[13px] font-semibold ${i === 2 ? 'bg-foreground text-background' : 'bg-background border border-border text-foreground'}`}>
                      {i === 2 ? <Sparkles className="h-4 w-4" /> : `0${i + 1}`}
                    </span>
                    <div className="pt-1.5">
                      <p className="font-serif text-[21px] leading-tight tracking-tight">{s.t}</p>
                      <p className="mt-1 text-[14px] leading-6 text-muted-foreground">{s.d}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="rise mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href="/book" className="h-11 px-5 rounded-full bg-foreground text-background text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-foreground/90">
                  Book your first visit <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/memberships" className="text-[14px] font-semibold underline underline-offset-4 decoration-border hover:decoration-foreground">
                  Been here before? See memberships
                </Link>
              </div>
            </div>

            <div className="rise relative">
              <div className="relative aspect-[4/5] md:aspect-[5/4] lg:aspect-[4/5] overflow-hidden rounded-[28px]">
                <img src="/home/membership.webp" alt="A guest floating alone in the Salt World float pool" loading="lazy"
                  className="h-full w-full object-cover object-[78%_center] transition-transform duration-1000 hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1a1f]/80 via-[#0b1a1f]/10 to-transparent" />
                <div className="absolute left-5 right-5 bottom-5 md:left-7 md:right-auto md:bottom-7 md:max-w-[340px] rounded-[20px] bg-white/12 backdrop-blur-md border border-white/20 p-5 text-white">
                  <p className="text-[10.5px] uppercase tracking-[0.2em] font-semibold text-[#9fe3dc]">Members only</p>
                  <p className="mt-2 font-serif text-[22px] leading-snug">Your first visit is the key.</p>
                  <p className="hidden md:block mt-1.5 text-[13px] leading-6 text-white/75">Once you’ve floated, sat in the salt or braved the plunge, membership is yours to choose.</p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* 8 · Reviews ------------------------------------------------- */}
        <Reveal className="py-20 md:py-28 bg-[#0b1a1f] text-white">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8">
            <div className="flex items-end justify-between flex-wrap gap-6">
              <div>
                <Eyebrow light>In their words</Eyebrow>
                <h2 className="rise mt-3 font-serif text-[32px] md:text-[44px] leading-[1.05] tracking-tight">Loved by our guests.</h2>
              </div>
              <RatingBadges tone="dark" className="rise" />
            </div>
            <figure className="rise mt-8 max-w-[980px]">
              <blockquote className="font-serif text-[30px] md:text-[48px] leading-[1.15] tracking-tight text-balance">&ldquo;{featured.quote}&rdquo;</blockquote>
              <figcaption className="mt-6 text-[14px] text-white/60"><span className="text-white font-semibold">{featured.author}</span> · {featured.meta}</figcaption>
            </figure>
            <div className="mt-14 -mx-5 px-5 md:mx-0 md:px-0 flex md:grid md:grid-cols-3 gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none]">
              {moreReviews.slice(0, 6).map((r) => (
                <figure key={r.author} className="rise snap-start shrink-0 w-[82%] sm:w-[60%] md:w-auto rounded-[24px] border border-white/10 bg-white/[0.04] p-6 flex flex-col">
                  <blockquote className="text-[14.5px] leading-7 text-white/85 flex-1">&ldquo;{r.quote}&rdquo;</blockquote>
                  <figcaption className="mt-5 pt-4 border-t border-white/10 text-[12.5px] text-white/55"><span className="text-white font-semibold">{r.author}</span> · {r.meta}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </Reveal>

        {/* 9 · Gifts --------------------------------------------------- */}
        <Reveal className="py-20 md:py-28 overflow-hidden">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid md:grid-cols-2 gap-12 md:gap-16 items-center">
            <div className="order-2 md:order-1">
              <Eyebrow>Gift cards</Eyebrow>
              <h2 className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight">The gift of <em className="italic font-normal">an hour off.</em></h2>
              <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[460px]">
                Birthdays, anniversaries, a thank-you, or just because. Choose an experience or an amount, pick a design and send it by email or WhatsApp.
              </p>
              <div className="rise mt-8 flex flex-wrap items-center gap-3">
                <Link href="/gifts" className="h-11 px-5 rounded-full bg-foreground text-background text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-foreground/90">
                  Send a gift <ArrowRight className="h-4 w-4" />
                </Link>
                <a href={`${WHATSAPP}?text=${encodeURIComponent('Hi! I’d like to send a Salt World gift.')}`} target="_blank" rel="noreferrer"
                  className="h-11 px-5 rounded-full border border-border text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-muted">
                  <MessageCircle className="h-4 w-4" /> Gift on WhatsApp
                </a>
              </div>
            </div>
            <div className="order-1 md:order-2 rise">
              <div className="relative flex items-center justify-center min-h-[300px] md:min-h-[420px]">
                <div className="absolute inset-0 rounded-[40px]" style={{ background: 'radial-gradient(circle at 50% 50%, hsl(var(--brand) / 0.12), transparent 65%)' }} />
                <div className="absolute -rotate-[8deg] -translate-x-10 -translate-y-3 opacity-90 hidden sm:block">
                  <GiftCardPreview designId="bone" amount={5000} occasion="Thank you" size="sm" />
                </div>
                <div className="absolute rotate-[6deg] translate-x-12 translate-y-8 opacity-90 hidden sm:block">
                  <GiftCardPreview designId="driftwood" amount={10000} occasion="Anniversary" size="sm" />
                </div>
                <div className="relative z-10">
                  <GiftCardPreview designId="halite" amount={5000} occasion="Birthday" size="md" />
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* 10 · Teams -------------------------------------------------- */}
        <Reveal id="corporate" className="py-20 md:py-28 bg-card border-y border-border scroll-mt-16">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div>
              <div className="rise inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-muted-foreground">
                <Building2 className="h-3.5 w-3.5" /> For teams
              </div>
              <h2 className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight">A wellness day <em className="italic font-normal">for your team.</em></h2>
              <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[480px]">
                Team outings, offsites and corporate gifting, planned around your group. Tell us what you have in mind and we&rsquo;ll put together a proposal.
              </p>
            </div>
            <div className="rise rounded-[28px] border border-border bg-background p-6 md:p-8">
              <CorporateEnquiry />
            </div>
          </div>
        </Reveal>

        <SaltNotes />

        {/* 11 · Visit us + final CTA ---------------------------------- */}
        <section className="relative overflow-hidden bg-[#0b1a1f] text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/salt-lounge.webp" alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b1a1f] via-[#0b1a1f]/80 to-[#0b1a1f]" />
          <div className="relative max-w-[1240px] mx-auto px-5 md:px-8 py-24 md:py-32">
            <div className="max-w-[820px]">
              <div className="text-[11px] uppercase tracking-[0.22em] font-semibold text-white/60">Visit us</div>
              <h2 className="mt-4 font-serif text-[46px] md:text-[84px] leading-[0.96] tracking-tight">Your quiet hour <em className="italic font-normal text-[#9fe3dc]">is waiting.</em></h2>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/book" className="h-12 px-6 rounded-full bg-white text-[#0b1a1f] text-[14.5px] font-semibold inline-flex items-center gap-2 hover:bg-white/90">
                  Book a session <ArrowRight className="h-4 w-4" />
                </Link>
                <a href={WHATSAPP} target="_blank" rel="noreferrer" className="h-12 px-6 rounded-full border border-white/35 text-[14.5px] font-semibold inline-flex items-center gap-2 hover:bg-white/10">
                  <MessageCircle className="h-4 w-4" /> WhatsApp us
                </a>
              </div>
            </div>
            <div className="mt-16 pt-10 border-t border-white/10 grid sm:grid-cols-3 gap-8 text-[14px]">
              <a href={MAPS} target="_blank" rel="noreferrer" className="group flex gap-3">
                <MapPin className="h-5 w-5 mt-0.5 text-[#9fe3dc] shrink-0" />
                <span>
                  <span className="block font-semibold">Find us</span>
                  <span className="block mt-1 text-white/65 leading-6">3rd Floor, 6th Cross, Sector 7,<br />HSR Layout, Bengaluru 560102</span>
                  <span className="mt-2 inline-flex items-center gap-1 text-[12.5px] text-white/80 group-hover:text-white">Get directions <ArrowUpRight className="h-3.5 w-3.5" /></span>
                </span>
              </a>
              <div className="flex gap-3">
                <Clock className="h-5 w-5 mt-0.5 text-[#9fe3dc] shrink-0" />
                <span>
                  <span className="block font-semibold">Open every day</span>
                  <span className="block mt-1 text-white/65">6:00 AM – 9:00 PM</span>
                </span>
              </div>
              <a href="tel:+917687878793" className="group flex gap-3">
                <Phone className="h-5 w-5 mt-0.5 text-[#9fe3dc] shrink-0" />
                <span>
                  <span className="block font-semibold">Call us</span>
                  <span className="block mt-1 text-white/65 group-hover:text-white">{PHONE}</span>
                </span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <StickyBookingBar />
      <WhatsAppFab />
    </div>
  );
}
