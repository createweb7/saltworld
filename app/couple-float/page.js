import Link from 'next/link';
import { ArrowRight, Check, ChevronDown, EyeOff, Feather, Lock, Moon, ShieldCheck, Sparkles, Star, VolumeX, Waves, Wind } from 'lucide-react';
import { TopNav, SiteFooter, WhatsAppFab } from '@/components/site/shell';
import InstagramReels from '@/components/site/instagram-reels';
import { getSupabase } from '@/lib/supabase';
import { toTherapy } from '@/lib/db-mappers';
import { getPricingPackage, packagePrice } from '@/lib/pricing-packages';
import BookingCard from './BookingCard';
import FloatPrep from '@/components/site/landing/FloatPrep';
import { ZEROS, WHY, BENEFITS, ADDONS, REVIEWS, REELS, FAQS, POLICY, SEO_SECTIONS } from './content';
import SectionLink from '@/components/site/section-link';
import { siteUrl } from '@/lib/site-url';

// Old site's best-selling page, same URL (saltworld.in/couple-float).
// Prices come from the live therapy catalog via the same function /pricing
// uses, so the page always matches checkout.
export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between

export const metadata = {
  title: { absolute: 'Couple Float Tank in Bengaluru | Float Therapy for Couples | SaltWorld' },
  description: "Float together in India's largest float tank at Salt World, HSR Layout, Bengaluru. Private room, zero gravity, add a bath salt gift or drinks. A unique anniversary, birthday or Valentine's gift. Book online.",
  alternates: { canonical: siteUrl('/couple-float') },
  openGraph: { images: ['/couple-float/hero-tank.webp'] },
};

const ZERO_ICONS = [EyeOff, VolumeX, Wind, Feather];
const WHY_ICONS = [Lock, Waves, ShieldCheck, Moon];
const PAIR_WITH = ['couple-salt-day-out-1', 'couple-float-and-sauna-fusion-1', 'couple-float-and-ice-fusion-1', 'couple-wellness-day-out-1'];
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

async function loadMeta() {
  const { data: rows } = await getSupabase().from('therapies').select('*');
  const meta = {};
  for (const r of rows || []) { const t = toTherapy(r); meta[t.slug] = t; }
  return meta;
}

export default async function CoupleFloatPage() {
  const meta = await loadMeta();
  const prices = {};
  for (const slug of ['couple-float-60', 'couple-float-90', 'solo-float-60', 'solo-float-90']) {
    const p = getPricingPackage(slug);
    prices[slug] = packagePrice(p, meta);
    if (p?.was) prices[`was-${slug}`] = p.was;
  }
  const from = prices['couple-float-60'];
  const pairs = PAIR_WITH.map(getPricingPackage).filter(Boolean).map((p) => ({ ...p, price: packagePrice(p, meta) }));

  const faqLd = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero />
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* Hero */}
      <section className="relative md:min-h-[92vh] md:flex md:items-end overflow-hidden bg-[#0b1a1f]">
        {/* Mobile: clear photo block on top, text below */}
        <div className="relative md:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/couple-float/hero-mobile.webp" alt="Couple floating together in Salt World's float tank" className="block w-full aspect-[4/3] object-cover" />
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0b1a1f] to-transparent" />
        </div>
        {/* Desktop: full-bleed banner */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/couple-float/hero-tank.webp" alt="" aria-hidden="true" className="hidden md:block absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#0b1a1f] via-[#0b1a1f]/50 to-[#0b1a1f]/10" />
        <div className="relative w-full max-w-[1180px] mx-auto px-5 md:px-8 pb-12 md:pb-20 pt-2 md:pt-32">
          <div className="max-w-[640px] text-white">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur px-3 py-1 text-[11px] uppercase tracking-[0.2em] font-semibold">
              <Sparkles className="h-3 w-3" /> Couple Float · HSR Layout
            </div>
            <div className="mt-4 font-serif text-[46px] md:text-[76px] leading-[0.98] tracking-tight text-balance"><h1>
              Float in love.
            </h1></div>
            <p className="mt-5 text-[16px] md:text-[18px] leading-8 text-white/85 max-w-[540px]">
              Zero gravity, side by side, in Asia&rsquo;s largest float tank. A deeply intimate experience — and a gift your partner will never forget.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#book" className="h-12 px-6 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover">
                Book for two{from ? ` · from ${inr(from)}` : ''} <ArrowRight className="h-4 w-4" />
              </a>
              <Link href="/gift/couple-activities" className="h-12 px-6 rounded-full border border-white/40 text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-white/10">
                Gift a Couple Float
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-white/80">
              <span className="inline-flex items-center gap-1.5"><Star className="h-3.5 w-3.5 fill-current text-[#FF9933]" /> Rated top on Google &amp; TripAdvisor</span>
              <span>Gifted 100+ times</span>
              <span>100% privacy</span>
            </div>
          </div>
        </div>
      </section>

      {/* Booking + Experience a Zero */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8 grid lg:grid-cols-[1fr_400px] gap-10 lg:gap-14 items-start">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Experience a zero</div>
            <div className="mt-3 font-serif text-[34px] md:text-[46px] leading-[1.05] tracking-tight"><h2>Nothing but the two of you.</h2></div>
            <p className="mt-4 text-[15.5px] leading-8 text-muted-foreground max-w-[560px]">
              Body-temperature water with half a tonne of dissolved Epsom salt holds you both up effortlessly. The world goes quiet, your bodies let go, and the mind drifts into deep calm.
            </p>
            <div className="mt-8 grid sm:grid-cols-2 gap-3">
              {ZEROS.map((z, i) => {
                const Icon = ZERO_ICONS[i];
                return (
                  <div key={z.title} className="rounded-2xl border border-border bg-card p-5">
                    <div className="h-10 w-10 rounded-xl bg-brand-soft flex items-center justify-center"><Icon className="h-5 w-5 text-brand" /></div>
                    <div className="mt-3 font-serif text-[20px] tracking-tight">{z.title}</div>
                    <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">{z.body}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/couple-float/couple-float-1.webp" alt="Couple floating in the tank" className="rounded-2xl aspect-[4/3] object-cover w-full" loading="lazy" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/couple-float/couple-float-3.webp" alt="Salt World's spacious float tank" className="rounded-2xl aspect-[4/3] object-cover w-full" loading="lazy" />
            </div>
          </div>
          <div className="lg:sticky lg:top-24">
            <BookingCard prices={prices} />
          </div>
        </div>
      </section>

      {/* Why couples choose us */}
      <section className="py-14 md:py-20 bg-card border-y border-border">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8">
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Why couples choose Salt World</div>
          <div className="mt-3 font-serif text-[32px] md:text-[42px] leading-[1.05] tracking-tight max-w-[700px]"><h2>Not just a gift. A retreat for body and mind.</h2></div>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WHY.map((w, i) => {
              const Icon = WHY_ICONS[i];
              return (
                <div key={w.title} className="rounded-2xl border border-border bg-background p-5">
                  <Icon className="h-5 w-5 text-brand" />
                  <div className="mt-3 text-[15px] font-semibold">{w.title}</div>
                  <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">{w.body}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-10 grid md:grid-cols-2 gap-x-10 gap-y-3">
            {BENEFITS.map((b) => (
              <div key={b} className="flex items-start gap-3 text-[14.5px]"><Check className="h-4 w-4 mt-1 text-brand shrink-0" /> {b}</div>
            ))}
          </div>
        </div>
      </section>

      {/* Make it an occasion */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8">
          <div className="grid md:grid-cols-[1fr_auto] gap-6 items-end">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Make it an occasion</div>
              <div className="mt-3 font-serif text-[32px] md:text-[42px] leading-[1.05] tracking-tight"><h2>Gifts, drinks and a little surprise.</h2></div>
              <p className="mt-3 text-[15px] leading-7 text-muted-foreground max-w-[600px]">Celebrate an anniversary, birthday or proposal with your float. Add a bath salt gift, a gift voucher or refreshment drinks when you book — our team confirms them with you on WhatsApp.</p>
            </div>
            <a href="#book" className="h-11 px-5 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[13.5px] font-semibold inline-flex items-center gap-2 justify-self-start">Plan your surprise <ArrowRight className="h-4 w-4" /></a>
          </div>
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 [&>figure:last-child:nth-child(odd)]:col-span-2 md:[&>figure:last-child:nth-child(odd)]:col-span-1 [&>figure:last-child:nth-child(odd)_img]:aspect-[2/1] md:[&>figure:last-child:nth-child(odd)_img]:aspect-[4/3]">
            {ADDONS.map((a) => (
              <figure key={a.key} className="rounded-2xl overflow-hidden border border-border bg-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.img} alt={a.label} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                <figcaption className="px-3 py-2.5 text-[13px] font-medium">{a.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Host */}
      <section className="py-14 md:py-20 bg-card border-y border-border">
        <div className="max-w-[980px] mx-auto px-5 md:px-8 grid md:grid-cols-[220px_1fr] gap-8 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/couple-float/host-deepthi.webp" alt="Deepthi Babu, founder of Salt World" className="h-[220px] w-[220px] rounded-3xl object-cover" loading="lazy" />
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Meet your host</div>
            <div className="mt-2 font-serif text-[32px] tracking-tight"><h2>Deepthi Babu</h2></div>
            <div className="text-[13px] text-muted-foreground">Founder &amp; your host at Salt World</div>
            <p className="mt-4 text-[15px] leading-7">
              Deepthi has hosted 2000+ guests and 1000+ couples in the float tank, with care, warmth and real knowledge of floating. She&rsquo;s behind every 5-star rating on Google, Facebook and TripAdvisor — and she&rsquo;ll make sure your first float together feels easy and special.
            </p>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Rated top on Google &amp; TripAdvisor</div>
              <div className="mt-3 font-serif text-[32px] md:text-[42px] leading-[1.05] tracking-tight"><h2>What do couples say?</h2></div>
            </div>
            <div className="flex gap-3 text-[13px]">
              <a href="https://www.google.com/search?q=Salt+World+HSR+Bengaluru" target="_blank" rel="noreferrer" className="underline underline-offset-2 text-muted-foreground hover:text-foreground">Read on Google</a>
              <a href="https://www.tripadvisor.in/Search?q=Salt%20World%20Bangalore" target="_blank" rel="noreferrer" className="underline underline-offset-2 text-muted-foreground hover:text-foreground">Read on TripAdvisor</a>
            </div>
          </div>
          <div className="mt-8 grid md:grid-cols-3 gap-4">
            {REVIEWS.map((r) => (
              <figure key={r.author} className="rounded-2xl border border-border bg-card p-5 flex flex-col">
                <div className="flex gap-0.5">{[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-3.5 w-3.5 fill-current text-[#FF9933]" />)}</div>
                <blockquote className="mt-3 text-[14px] leading-7 flex-1">&ldquo;{r.quote}&rdquo;</blockquote>
                <figcaption className="mt-4 text-[12.5px] text-muted-foreground"><span className="font-semibold text-foreground">{r.author}</span> · {r.source}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <InstagramReels reels={REELS} title="Couples at Salt World" />

      {/* Pair it with a package */}
      <section className="py-14 md:py-20 border-t border-border">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Make a day of it</div>
              <div className="mt-3 font-serif text-[32px] md:text-[42px] leading-[1.05] tracking-tight"><h2>Couple packages with Float.</h2></div>
            </div>
            <SectionLink href="/pricing#couple">All couple packages</SectionLink>
          </div>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {pairs.map((p) => (
              <div key={p.slug} className="rounded-2xl border border-border bg-card p-5 flex flex-col">
                <div className="text-[10.5px] uppercase tracking-[0.16em] font-semibold text-muted-foreground">Couple</div>
                <div className="mt-1 font-serif text-[20px] leading-tight tracking-tight"><h3>{p.name}</h3></div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-serif text-[26px] leading-none">{inr(p.price)}</span>
                  {p.was && p.was > p.price && <span className="text-[13px] text-muted-foreground line-through">{inr(p.was)}</span>}
                </div>
                <ul className="mt-3 space-y-1 text-[12.5px] text-muted-foreground flex-1">
                  {p.includes.filter((x) => /mins/.test(x)).map((x) => <li key={x} className="flex gap-2"><Check className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" /> {x}</li>)}
                </ul>
                <Link href={`/book?package=${p.slug}`} className="mt-4 h-10 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[13px] font-semibold inline-flex items-center justify-center gap-1.5">Book <ArrowRight className="h-3.5 w-3.5" /></Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FloatPrep className="border-t border-border" />

      {/* FAQs + policy */}
      <section className="py-14 md:py-20 bg-card border-y border-border">
        <div className="max-w-[820px] mx-auto px-5 md:px-8">
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">FAQs</div>
          <div className="mt-3 font-serif text-[32px] md:text-[42px] leading-[1.05] tracking-tight"><h2>Before you float.</h2></div>
          <div className="mt-8 divide-y divide-border border-y border-border">
            {FAQS.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none flex items-start justify-between gap-4 text-[15px] font-semibold">
                  <h3>{f.q}</h3> <ChevronDown className="h-4 w-4 mt-1 shrink-0 text-muted-foreground group-open:rotate-180 transition-transform" />
                </summary>
                <p className="mt-2 text-[14.5px] leading-7 text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
          <details className="group mt-8 rounded-2xl border border-border bg-background px-5 py-4">
            <summary className="cursor-pointer list-none flex items-center justify-between text-[14px] font-semibold">
              Cancellation &amp; reschedule policy <ChevronDown className="h-4 w-4 text-muted-foreground group-open:rotate-180 transition-transform" />
            </summary>
            <ol className="mt-3 list-decimal pl-5 space-y-1.5 text-[13.5px] leading-6 text-muted-foreground">
              {POLICY.map((p) => <li key={p}>{p}</li>)}
            </ol>
          </details>
        </div>
      </section>

      {/* SEO copy */}
      <section className="py-14 md:py-16">
        <div className="max-w-[820px] mx-auto px-5 md:px-8 space-y-8">
          {SEO_SECTIONS.map((s) => (
            <div key={s.h}>
              <div className="font-serif text-[24px] tracking-tight"><h2>{s.h}</h2></div>
              <p className="mt-2 text-[14.5px] leading-7 text-muted-foreground">{s.p}</p>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
      <WhatsAppFab message="Hi! I'd like to know more about Couple Float." />

      {/* Mobile booking bar */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-xl">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-muted-foreground">Couple Float from</div>
            <div className="font-serif text-[20px] leading-none">{from ? inr(from) : ''}</div>
          </div>
          <a href="#book" className="h-11 px-6 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[14px] font-semibold inline-flex items-center gap-2">Book <ArrowRight className="h-4 w-4" /></a>
        </div>
      </div>
    </div>
  );
}
