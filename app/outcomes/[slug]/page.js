import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronDown, Clock, MessageCircle, Repeat, Building2 } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { RatingBadges } from '@/components/site/rating-badges';
import Reveal from '@/components/site/home/Reveal';
import PackagesShowcase from '@/components/site/home/PackagesShowcase';
import CorporateEnquiry from '@/components/site/home/CorporateEnquiry';
import { OUTCOMES, getOutcome } from '@/lib/outcomes';
import { OUTCOME_PAGES, EXPERIENCE } from '@/lib/outcome-pages';
import { loadTherapyMeta, pricedPackages } from '@/lib/priced-packages';
import { REVIEWS as COUPLE_REVIEWS } from '@/app/couple-float/content';
import floatPage from '@/lib/landing-pages/sensory-deprivation-tank';
import saltPage from '@/lib/landing-pages/salt-therapy';
import saunaPage from '@/lib/landing-pages/far-infrared-sauna';
import icePage from '@/lib/landing-pages/ice-cold-plunge';
import lightPage from '@/lib/landing-pages/red-light-therapy';
import contrastPage from '@/lib/landing-pages/contrast-therapy';
import SectionLink from '@/components/site/section-link';
import { siteUrl } from '@/lib/site-url';

// One page per outcome. The outcome list and therapy mapping come from
// lib/outcomes.js, page copy from lib/outcome-pages.js, prices live from the
// therapy catalog, FAQs from the therapy landing pages.
export const dynamicParams = false;
export const revalidate = 300;

const WHATSAPP = 'https://wa.me/917687878793';
const LANDING = Object.fromEntries([floatPage, saltPage, saunaPage, icePage, lightPage, contrastPage].map((p) => [p.slug, p]));
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export function generateStaticParams() {
  return OUTCOMES.map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const o = getOutcome(slug);
  const page = OUTCOME_PAGES[slug];
  if (!o || !page) return { title: 'Not found' };
  const title = `${o.title} in Bengaluru | Salt World`;
  const url = siteUrl(`/outcomes/${slug}`);
  return {
    title: { absolute: title },
    description: page.intro,
    alternates: { canonical: url },
    openGraph: { title, description: page.intro, url, type: 'article', images: [{ url: page.img, alt: o.title }] },
    twitter: { card: 'summary_large_image', title, description: page.intro, images: [page.img] },
  };
}

function facts(t) {
  if (!t) return {};
  const opts = Array.isArray(t.durationOptions) ? t.durationOptions : [];
  const solo = opts.map((o) => Number(o.priceSingle)).filter(Boolean);
  return {
    from: solo.length ? Math.min(...solo) : Number(t.defaultPrice) || null,
    duration: opts.length ? opts.map((o) => o.label || `${o.durationMin} min`).join(' / ') : (t.durationMin ? `${t.durationMin} min` : ''),
  };
}

/** Combination packages that only use this outcome's experiences (falls back
 *  to any that include its main one), most experiences first. */
function packagesFor(meta, therapies) {
  const set = new Set(therapies);
  const multi = pricedPackages(meta, (p) => p.therapies.length > 1);
  let fit = multi.filter((p) => p.therapies.every((t) => set.has(t)));
  if (fit.length < 2) fit = multi.filter((p) => p.therapies.includes(therapies[0]));
  const rank = (p) => (p.popular ? 100 : 0) + p.therapies.filter((t) => set.has(t)).length * 10 - (p.floatMin === 90 ? 1 : 0);
  const sorted = [...fit].sort((a, b) => rank(b) - rank(a));
  return {
    solo: sorted.filter((p) => p.mode === 'solo').slice(0, 4),
    couple: sorted.filter((p) => p.mode === 'couple').slice(0, 4),
  };
}

const Eyebrow = ({ children, light = false }) => (
  <div className={`rise text-[11px] uppercase tracking-[0.22em] font-semibold ${light ? 'text-white/60' : 'text-muted-foreground'}`}>{children}</div>
);

export default async function OutcomePage({ params }) {
  const { slug } = await params;
  const outcome = getOutcome(slug);
  const page = OUTCOME_PAGES[slug];
  if (!outcome || !page) notFound();

  const meta = await loadTherapyMeta();
  const Icon = outcome.icon;
  const steps = (outcome.protocol?.therapies || [])
    .filter((t) => EXPERIENCE[t.slug])
    .map((t) => ({ ...t, ...EXPERIENCE[t.slug], ...facts(meta[t.slug]), why: page.why?.[t.slug] }));
  const lowest = Math.min(...steps.map((s) => s.from).filter(Boolean));
  const { solo, couple } = packagesFor(meta, steps.map((s) => s.slug));
  // Same questions as the therapy pages, minus their "1. " numbering.
  const faqs = (page.faqs || []).map(([l, i]) => LANDING[l]?.faqs?.[i]).filter(Boolean).map((f) => ({ ...f, q: f.q.replace(/^\d+\.\s*/, '') }));
  const hasFloat = steps.some((s) => s.slug === 'float-therapy');
  const pool = hasFloat
    ? COUPLE_REVIEWS.map((r) => ({ quote: r.quote, author: r.author, meta: r.source }))
    : (saltPage.reviews || []).map((r) => ({ quote: r.quote, author: r.author, meta: 'Salt Cave guest' }));
  const start = OUTCOMES.findIndex((o) => o.slug === slug) % Math.max(pool.length, 1);
  const reviews = [pool[start], pool[(start + 1) % pool.length]].filter(Boolean);
  const related = OUTCOMES.filter((o) => o.slug !== slug && (outcome.related || []).includes(o.slug));
  const others = OUTCOMES.filter((o) => o.slug !== slug && !related.includes(o));
  const bookHref = page.corporate ? '#enquire' : `/book?outcome=${slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Outcomes', item: siteUrl('/outcomes') },
          { '@type': 'ListItem', position: 3, name: outcome.title },
        ],
      },
      {
        '@type': 'Service',
        name: outcome.title,
        description: page.intro,
        provider: { '@type': 'HealthAndBeautyBusiness', name: 'Salt World', areaServed: 'Bengaluru' },
        ...(Number.isFinite(lowest) ? { offers: { '@type': 'AggregateOffer', lowPrice: lowest, priceCurrency: 'INR' } } : {}),
      },
      ...(faqs.length ? [{
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: String(f.a) } })),
      }] : []),
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TopNav transparentHero />

      <main>
        {/* 1 · Hero --------------------------------------------------------- */}
        <Reveal className="relative bg-[#0b1a1f] text-white overflow-hidden">
          <div className="relative md:absolute md:inset-y-0 md:right-0 md:w-[58%] aspect-[4/3] md:aspect-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={page.img} alt="" className="absolute inset-0 h-full w-full object-cover" style={page.pos ? { objectPosition: page.pos } : undefined} />
            <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#0b1a1f] via-[#0b1a1f]/30 md:via-[#0b1a1f]/40 to-transparent" />
            <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0b1a1f]/80 to-transparent" />
          </div>
          <div className="relative max-w-[1240px] mx-auto px-5 md:px-8 -mt-24 md:mt-0 pb-12 md:pt-36 md:pb-20 md:min-h-[640px] flex items-end md:items-center">
            <div className="max-w-[560px]">
              <nav aria-label="Breadcrumb" className="rise hidden md:flex items-center gap-1.5 text-[12.5px] text-white/55">
                <Link href="/outcomes" className="hover:text-white">Outcomes</Link><span>/</span><span className="text-white/80">{outcome.title}</span>
              </nav>
              <div className="rise mt-5 inline-flex items-center gap-2.5 h-10 pl-1.5 pr-4 rounded-full bg-white/10 border border-white/15 backdrop-blur text-[13px] font-semibold">
                <span className="h-7 w-7 rounded-full bg-[#9fe3dc] text-[#0b1a1f] grid place-items-center">{Icon && <Icon className="h-3.5 w-3.5" />}</span>
                {outcome.title}
              </div>
              <div className="rise mt-5 font-serif text-[44px] md:text-[68px] leading-[0.98] tracking-tight"><h1>
                {page.headline}{' '}{page.headlineEm}
              </h1></div>
              <p className="rise mt-5 text-[15.5px] md:text-[17px] leading-8 text-white/75">{page.intro}</p>
              <div className="rise mt-8 flex flex-wrap items-center gap-3">
                <Link href={bookHref} className="h-12 px-6 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover">
                  {page.corporate ? 'Plan a team day' : 'Book this'} <ArrowRight className="h-4 w-4" />
                </Link>
                {page.cta ? (
                  <Link href={page.cta.href} className="h-12 px-6 rounded-full border border-white/35 text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-white/10">{page.cta.label}</Link>
                ) : (
                  <a href="#experiences" className="h-12 px-6 rounded-full border border-white/35 text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-white/10">How it works</a>
                )}
              </div>
              <dl className="rise mt-10 grid grid-cols-3 border-t border-white/15 pt-5 gap-4">
                <div><dt className="text-[11px] uppercase tracking-[0.16em] text-white/50 font-semibold">Experiences</dt><dd className="mt-1 font-serif text-[19px] md:text-[22px] whitespace-nowrap">{steps.length}</dd></div>
                <div><dt className="text-[11px] uppercase tracking-[0.16em] text-white/50 font-semibold">From</dt><dd className="mt-1 font-serif text-[19px] md:text-[22px] whitespace-nowrap">{Number.isFinite(lowest) ? inr(lowest) : '—'}</dd></div>
                <div><dt className="text-[11px] uppercase tracking-[0.16em] text-white/50 font-semibold">Where</dt><dd className="mt-1 font-serif text-[19px] md:text-[22px] whitespace-nowrap">HSR Layout</dd></div>
              </dl>
            </div>
          </div>
        </Reveal>

        {/* 2 · The experiences, in visit order ------------------------------ */}
        <Reveal id="experiences" className="scroll-mt-20 py-20 md:py-28">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8">
            <div className="flex items-end justify-between flex-wrap gap-6">
              <div className="max-w-[640px]">
                <Eyebrow>How it works</Eyebrow>
                <div className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight"><h2>
                  {steps.length > 1 ? <>{steps.length} experiences, one goal.</> : <>One experience, one goal.</>}
                </h2></div>
                <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[540px]">
                  Book one on its own or combine them in a single visit. If you do more than one, this is the order we suggest.
                </p>
              </div>
              <div className="rise inline-flex items-start gap-3 rounded-2xl bg-card border border-border px-5 py-4 max-w-[380px]">
                <Repeat className="h-4 w-4 mt-1 text-brand shrink-0" />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">Suggested rhythm</div>
                  <div className="mt-1 text-[14px] font-medium leading-6">{page.rhythm}</div>
                </div>
              </div>
            </div>

            <ol className={`mt-12 grid gap-4 sm:grid-cols-2 ${steps.length >= 5 ? 'lg:grid-cols-5' : steps.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
              {steps.map((s, i) => (
                <li key={s.slug} className="rise group relative flex flex-col rounded-[24px] border border-border bg-card overflow-hidden">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.img} alt={`${s.name} at Salt World`} loading="lazy" style={{ objectPosition: s.pos }}
                      className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105" />
                    <span className="absolute left-3 top-3 h-8 min-w-8 px-2.5 rounded-full bg-white/90 text-[#0b1a1f] text-[12px] font-semibold grid place-items-center">{i + 1}</span>
                    {/^primary$/i.test(s.role) && steps.length > 1 && (
                      <span className="absolute right-3 top-3 h-7 px-3 rounded-full bg-[#0b1a1f]/80 text-[#9fe3dc] text-[11px] font-semibold tracking-wide inline-flex items-center">Core</span>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col p-5">
                    <div className="font-serif text-[24px] leading-tight tracking-tight"><h3>{s.name}</h3></div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                      <Clock className="h-3 w-3" />{[s.duration, s.from && `from ${inr(s.from)}`].filter(Boolean).join(' · ')}
                    </div>
                    {s.why && <p className="mt-3 text-[14px] leading-6 text-foreground/80 flex-1">{s.why}</p>}
                    <div className="mt-5 flex items-center gap-2">
                      <Link href={`/book?therapy=${s.slug}`} className="h-9 px-4 rounded-full bg-cta text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-cta-hover">
                        Book <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link href={`/${s.landing}`} className="h-9 px-3.5 rounded-full border border-border text-[12.5px] font-semibold inline-flex items-center gap-1 hover:bg-muted">
                        Details <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>

        {/* 3 · Packages, or the team enquiry for corporate ------------------ */}
        {page.corporate ? (
          <Reveal id="enquire" className="scroll-mt-20 py-20 md:py-28 bg-card border-y border-border">
            <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
              <div>
                <div className="rise inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5" /> For teams
                </div>
                <div className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight"><h2>Tell us about your team.</h2></div>
                <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[480px]">
                  Team outings, offsites and corporate gifting, planned around your group. Share a few details and we&rsquo;ll put together a proposal.
                </p>
              </div>
              <div className="rise rounded-[28px] border border-border bg-background p-6 md:p-8">
                <CorporateEnquiry />
              </div>
            </div>
          </Reveal>
        ) : (solo.length > 0 || couple.length > 0) && (
          <Reveal id="packages" className="scroll-mt-20 py-20 md:py-28 bg-card border-y border-border">
            <div className="max-w-[1240px] mx-auto px-5 md:px-8">
              <div className="flex items-end justify-between flex-wrap gap-6">
                <div className="max-w-[640px]">
                  <Eyebrow>Packages</Eyebrow>
                  <div className="rise mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight"><h2>Do it all in one visit.</h2></div>
                  <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[520px]">
                    Combinations of these experiences, priced for less than booking each one separately.
                  </p>
                </div>
                <SectionLink href="/pricing" className="rise">See every package</SectionLink>
              </div>
              <div className="rise mt-10">
                <PackagesShowcase solo={solo} couple={couple} />
              </div>
            </div>
          </Reveal>
        )}

        {/* 4 · Guests ------------------------------------------------------- */}
        {reviews.length > 0 && (
          <Reveal className="py-20 md:py-28 bg-[#0b1a1f] text-white">
            <div className="max-w-[1240px] mx-auto px-5 md:px-8">
              <div className="flex items-end justify-between flex-wrap gap-6">
                <div>
                  <Eyebrow light>In their words</Eyebrow>
                  <div className="rise mt-3 font-serif text-[32px] md:text-[44px] leading-[1.05] tracking-tight"><h2>Loved by our guests.</h2></div>
                </div>
                <RatingBadges tone="dark" className="rise" />
              </div>
              <div className="mt-10 grid md:grid-cols-2 gap-4">
                {reviews.map((r) => (
                  <figure key={r.author} className="rise rounded-[24px] border border-white/12 bg-white/[0.04] p-7 md:p-8">
                    <blockquote className="font-serif text-[21px] md:text-[24px] leading-[1.4] tracking-tight">&ldquo;{r.quote}&rdquo;</blockquote>
                    <figcaption className="mt-5 text-[13.5px] text-white/60"><span className="text-white font-semibold">{r.author}</span> · {r.meta}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </Reveal>
        )}

        {/* 5 · FAQ ---------------------------------------------------------- */}
        {faqs.length > 0 && (
          <Reveal className="py-20 md:py-28">
            <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-[1fr_1.5fr] gap-10 lg:gap-16">
              <div>
                {/* Same outline as the therapy pages: the FAQ section's h2 is "Frequently Asked Questions", each question an h3. */}
                <Eyebrow><h2>Frequently Asked Questions</h2></Eyebrow>
                <div className="rise mt-3 font-serif text-[38px] md:text-[50px] leading-[1.02] tracking-tight">Questions, <em className="italic font-normal">answered.</em></div>
                <p className="rise mt-5 text-[15px] leading-8 text-muted-foreground max-w-[380px]">Something else on your mind? Our team is happy to help.</p>
                <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="rise mt-6 h-11 px-5 rounded-full border border-border text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-muted">
                  <MessageCircle className="h-4 w-4" /> Ask us on WhatsApp
                </a>
              </div>
              <div className="rise divide-y divide-border border-y border-border">
                {faqs.map((f, i) => (
                  <details key={`${i}-${f.q}`} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[16px] md:text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                      <h3>{f.q}</h3>
                      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="mt-3 text-[14.5px] leading-7 text-muted-foreground">{f.a}</div>
                  </details>
                ))}
              </div>
            </div>
          </Reveal>
        )}

        {/* 6 · Other outcomes ----------------------------------------------- */}
        <Reveal className="py-20 md:py-24 bg-card border-t border-border">
          <div className="max-w-[1240px] mx-auto px-5 md:px-8">
            <div className="flex items-end justify-between flex-wrap gap-6">
              <div>
                <Eyebrow>Explore more</Eyebrow>
                <div className="rise mt-3 font-serif text-[32px] md:text-[44px] leading-[1.05] tracking-tight"><h2>Looking for something else?</h2></div>
              </div>
              <SectionLink href="/outcomes" className="rise">All outcomes</SectionLink>
            </div>
            <ul className="rise mt-8 flex flex-wrap gap-2.5">
              {[...related, ...others].map((o) => {
                const OIcon = o.icon;
                return (
                  <li key={o.slug}>
                    <Link href={`/outcomes/${o.slug}`}
                      className="group h-11 pl-1.5 pr-4 rounded-full bg-background border border-border text-[13.5px] font-semibold inline-flex items-center gap-2.5 hover:bg-[#0b1a1f] hover:border-[#0b1a1f] hover:text-white transition-colors">
                      <span className="h-8 w-8 rounded-full bg-brand/[0.08] grid place-items-center text-brand group-hover:bg-white/10 group-hover:text-[#9fe3dc] transition-colors">
                        {OIcon && <OIcon className="h-4 w-4" />}
                      </span>
                      {o.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </Reveal>
      </main>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
