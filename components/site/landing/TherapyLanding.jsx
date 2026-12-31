import Link from 'next/link';
import FloatPrep from '@/components/site/landing/FloatPrep';
import { AlertTriangle, ArrowRight, Check, ChevronDown, FlaskConical, Quote, Sparkles, Star } from 'lucide-react';
import { TopNav, SiteFooter, WhatsAppFab } from '@/components/site/shell';
import { loadTherapyMeta } from '@/lib/priced-packages';
import LandingBookingCard from './LandingBookingCard';
import { siteUrl, pageTitle } from '@/lib/site-url';

// Shared template for the old site's therapy landing pages (salt-therapy,
// sensory-deprivation-tank, ice-cold-plunge, …), in the /couple-float look.
// Each page is a content file in lib/landing-pages/; prices come from the
// therapy catalog, and every Book button opens the booking system
// (/book?therapy=…) with all of that therapy's options.

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export function landingMetadata(page) {
  return {
    title: pageTitle(page.seo.title),
    description: page.seo.description,
    alternates: { canonical: siteUrl(`/${page.slug}`) },
    openGraph: { title: page.seo.title, description: page.seo.description, images: [page.hero.img] },
  };
}

const Eyebrow = ({ children }) => (
  <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">{children}</div>
);
// Heading tags stay bare (<h2>text</h2>, as on the old site); the look sits on a wrapper.
const Bare = ({ as: Tag, className, children }) => (Tag === 'div' ? <div className={className}>{children}</div> : <div className={className}><Tag>{children}</Tag></div>);
const H2 = ({ children, className = '', as: Tag = 'h2' }) => (
  <Bare as={Tag} className={`mt-3 font-serif text-[32px] md:text-[42px] leading-[1.05] tracking-tight ${className}`}>{children}</Bare>
);

// Section heading. Pages with `headings` (the old site's h1/h2/h3 outline,
// kept for SEO) put the old heading text in the small label as the real <h2>
// and show the big design line as plain text; sections the old page didn't
// have get no heading tag, so the page outline matches the old one.
const EYEBROW_CLS = 'text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold';
function SectionHead({ page, k, eyebrow, h, className = '' }) {
  const old = page.headings?.[k];
  if (old) return (<><Bare as="h2" className={EYEBROW_CLS}>{old}</Bare><H2 as="div" className={className}>{h}</H2></>);
  return (<><Eyebrow>{eyebrow}</Eyebrow><H2 as={page.headings ? 'div' : 'h2'} className={className}>{h}</H2></>);
}

/** The therapy's options and prices as admin set them in the catalog. */
function therapyRates(t) {
  if (!t) return { options: [], from: null };
  const opts = Array.isArray(t.durationOptions) ? t.durationOptions : [];
  if (opts.length) {
    const options = opts.map((o) => ({
      label: o.label || `${o.durationMin} min`,
      solo: Number(o.priceSingle) || null,
      couple: Number(o.priceCouple) || null,
      coupleWas: Number(o.priceCoupleOriginal) || null,
    }));
    const all = options.flatMap((o) => [o.solo, o.couple]).filter(Boolean);
    return { options, from: all.length ? Math.min(...all) : null };
  }
  const first = Number(t.defaultPrice) || null;
  return {
    options: [],
    perPerson: first ? { first, mins: t.durationMin, max: Number(t.maxCapacity) || 1, extra: t.additionalGuestPriceInr != null ? Number(t.additionalGuestPriceInr) : null } : null,
    from: first,
  };
}

export default async function TherapyLanding({ page }) {
  const meta = await loadTherapyMeta();
  const rates = therapyRates(meta[page.therapy]);
  const from = rates.from;

  const faqLd = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: page.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const h = page.hero;

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero />
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* Hero */}
      <section className="relative md:min-h-[88vh] md:flex md:items-end overflow-hidden bg-[#0b1a1f]">
        <div className="relative md:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={h.imgMobile} alt={h.alt} className="block w-full aspect-[4/3] object-cover" />
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0b1a1f] to-transparent" />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={h.img} alt="" aria-hidden="true" className="hidden md:block absolute inset-0 h-full w-full object-cover opacity-70" style={h.position ? { objectPosition: h.position } : undefined} />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#0b1a1f] via-[#0b1a1f]/50 to-[#0b1a1f]/10" />
        <div className="relative w-full max-w-[1180px] mx-auto px-5 md:px-8 pb-12 md:pb-20 pt-2 md:pt-32">
          <div className="max-w-[680px] text-white">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur px-3 py-1 text-[11px] uppercase tracking-[0.2em] font-semibold">
              <Sparkles className="h-3 w-3 shrink-0" />
              {page.headings?.h1 ? <><h1>{page.headings.h1}</h1>{h.place ? <span className="font-normal opacity-80">· {h.place}</span> : null}</> : h.eyebrow}
            </div>
            {page.headings?.h1 ? (
              <p className="mt-4 font-serif text-[44px] md:text-[72px] leading-[0.98] tracking-tight text-balance">
                {h.title} {h.titleEm && <em className="italic font-normal">{h.titleEm}</em>}
              </p>
            ) : (
              <div className="mt-4 font-serif text-[44px] md:text-[72px] leading-[0.98] tracking-tight text-balance">
                <h1>{h.title}{h.titleEm ? ` ${h.titleEm}` : ''}</h1>
              </div>
            )}
            <p className="mt-5 text-[16px] md:text-[18px] leading-8 text-white/85 max-w-[560px]">{h.body}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#book" className="h-12 px-6 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover">
                {h.cta || 'Book a session'}{from ? ` · from ${inr(from)}` : ''} <ArrowRight className="h-4 w-4" />
              </a>
              <Link href={`/gifts?therapy=${page.therapy}`} className="h-12 px-6 rounded-full border border-white/40 text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-white/10">
                Gift it
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-white/80">
              <span className="inline-flex items-center gap-1.5"><Star className="h-3.5 w-3.5 fill-current text-[#FF9933]" /> Rated top on Google &amp; TripAdvisor</span>
              {(h.badges || []).map((b) => <span key={b}>{b}</span>)}
            </div>
          </div>
        </div>
      </section>

      {/* What it is + booking card */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8 grid lg:grid-cols-[1fr_400px] gap-10 lg:gap-14 items-start">
          <div>
            <SectionHead page={page} k="intro" eyebrow={page.intro.eyebrow} h={page.intro.h} />
            {page.intro.paras.map((p) => (
              <p key={p.slice(0, 40)} className="mt-4 text-[15.5px] leading-8 text-muted-foreground max-w-[620px]">{p}</p>
            ))}
            {page.intro.tiles?.length > 0 && (
              <div className="mt-8 grid sm:grid-cols-2 gap-3">
                {page.intro.tiles.map((z) => {
                  const Icon = z.icon;
                  return (
                    <div key={z.title} className="rounded-2xl border border-border bg-card p-5">
                      <div className="h-10 w-10 rounded-xl bg-brand-soft flex items-center justify-center"><Icon className="h-5 w-5 text-brand" /></div>
                      <div className="mt-3 font-serif text-[20px] tracking-tight">{z.title}</div>
                      <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">{z.body}</p>
                    </div>
                  );
                })}
              </div>
            )}
            {page.intro.photos?.length > 0 && (
              <div className={`mt-8 grid gap-3 ${page.intro.photos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {page.intro.photos.map((ph) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={ph.src} src={ph.src} alt={ph.alt} className="rounded-2xl aspect-[4/3] object-cover w-full" loading="lazy" />
                ))}
              </div>
            )}
          </div>
          <div className="lg:sticky lg:top-24">
            <LandingBookingCard
              title={page.booking.title}
              therapy={page.therapy}
              rates={rates}
              note={page.booking.note}
              link={page.booking.link}
            />
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-14 md:py-20 bg-card border-y border-border">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8">
          <SectionHead page={page} k="benefits" eyebrow={page.benefits.eyebrow || 'Benefits'} h={page.benefits.h} className="max-w-[760px]" />
          {page.benefits.intro && <p className="mt-4 text-[15px] leading-7 text-muted-foreground max-w-[680px]">{page.benefits.intro}</p>}
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {page.benefits.items.map((b) => {
              const Icon = b.icon || Check;
              const body = (
                <>
                  <Icon className="h-5 w-5 text-brand" />
                  <div className="mt-3 text-[15px] font-semibold">{b.title}</div>
                  <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">{b.body}</p>
                  {b.href && <span className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold">Read more <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" /></span>}
                </>
              );
              return b.href
                ? <Link key={b.title} href={b.href} className="group rounded-2xl border border-border bg-background p-5 hover:border-foreground/30 transition-colors">{body}</Link>
                : <div key={b.title} className="rounded-2xl border border-border bg-background p-5">{body}</div>;
            })}
          </div>
          {page.benefits.list?.length > 0 && (
            <div className="mt-10">
              {page.benefits.listTitle && <div className="text-[13px] font-semibold mb-3">{page.benefits.listTitle}</div>}
              <div className="flex flex-wrap gap-2">
                {page.benefits.list.map((x) => {
                  const [label, href] = Array.isArray(x) ? x : [x];
                  const cls = 'h-8 px-3 rounded-full border border-border bg-background text-[12.5px] inline-flex items-center gap-1.5';
                  return href
                    ? <Link key={label} href={href} className={`${cls} hover:border-foreground/30 underline-offset-2 hover:underline`}><Check className="h-3.5 w-3.5 text-brand" /> {label}</Link>
                    : <span key={label} className={cls}><Check className="h-3.5 w-3.5 text-brand" /> {label}</span>;
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      {page.how && (
        <section className="py-14 md:py-20">
          <div className="max-w-[1180px] mx-auto px-5 md:px-8 grid md:grid-cols-2 gap-10 items-start">
            <div>
              <SectionHead page={page} k="how" eyebrow={page.how.eyebrow || 'How it works'} h={page.how.h} />
              {page.how.paras.map((p) => (
                <p key={p.slice(0, 40)} className="mt-4 text-[15px] leading-8 text-muted-foreground">{p}</p>
              ))}
              {page.how.links?.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {page.how.links.map(([label, href]) => (
                    <Link key={href} href={href} className="h-9 px-4 rounded-full border border-border text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-muted transition-colors">{label} <ArrowRight className="h-3.5 w-3.5" /></Link>
                  ))}
                </div>
              )}
            </div>
            {page.how.steps?.length > 0 && (
              <ol className="rounded-3xl border border-border bg-card p-6 md:p-7 space-y-4">
                {page.how.stepsTitle && (() => { const T = page.headings?.howSteps ? 'h3' : 'div'; return <Bare as={T} className="text-[10.5px] uppercase tracking-[0.2em] font-semibold text-muted-foreground">{page.headings?.howSteps || page.how.stepsTitle}</Bare>; })()}
                {page.how.steps.map((s, i) => (
                  <li key={s} className="flex gap-4">
                    <span className="h-8 w-8 shrink-0 rounded-full bg-brand-soft text-brand text-[13px] font-semibold flex items-center justify-center">{i + 1}</span>
                    <span className="text-[14.5px] leading-7 pt-0.5">{s}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      )}

      {/* Guide pages */}
      {page.guides?.items?.length > 0 && (
        <section className="py-14 md:py-20 bg-card border-y border-border">
          <div className="max-w-[1180px] mx-auto px-5 md:px-8">
            <SectionHead page={page} k="guides" eyebrow={page.guides.eyebrow || 'Salt therapy guide'} h={page.guides.h} />
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
              {page.guides.items.map((g) => (
                <Link key={g.href} href={g.href} className="group rounded-2xl border border-border bg-background overflow-hidden flex flex-col hover:border-foreground/30 transition-colors">
                  <div className="aspect-[4/3] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.img} alt={g.alt} loading="lazy" className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                  </div>
                  <div className="p-4 md:p-5 flex-1 flex flex-col">
                    <div className="font-serif text-[18px] md:text-[21px] leading-tight tracking-tight">{g.title}</div>
                    <p className="mt-1.5 text-[12.5px] md:text-[13.5px] leading-5 md:leading-6 text-muted-foreground flex-1">{g.body}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold">Read <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" /></span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Videos */}
      {page.videos?.length > 0 && (
        <section className="py-14 md:py-20 bg-[#0b1a1f] text-white">
          <div className="max-w-[1180px] mx-auto px-5 md:px-8">
            <div className="text-[11px] uppercase tracking-[0.2em] text-white/60 font-semibold">Watch</div>
            <H2 as={page.headings ? 'div' : 'h2'}>{page.videosTitle || 'See it for yourself.'}</H2>
            <div className={`mt-8 grid gap-4 ${page.videos.length > 1 ? 'md:grid-cols-2' : 'max-w-[860px]'}`}>
              {page.videos.map((v) => (
                <div key={v} className="aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black">
                  <iframe src={`https://www.youtube-nocookie.com/embed/${v}?rel=0`} title="Salt World video" loading="lazy"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="h-full w-full" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Science */}
      {page.science && (
        <section className="py-14 md:py-20">
          <div className="max-w-[1180px] mx-auto px-5 md:px-8">
            <SectionHead page={page} k="science" eyebrow={page.science.eyebrow || 'The research'} h={page.science.h} className="max-w-[760px]" />
            <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {page.science.items.map((s) => (
                <div key={s.title} className="rounded-2xl border border-border bg-card p-5">
                  <FlaskConical className="h-5 w-5 text-brand" />
                  <div className="mt-3 text-[15px] font-semibold">{s.title}</div>
                  <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">{s.body}</p>
                  {s.href && <a href={s.href} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[12.5px] underline underline-offset-2 text-muted-foreground hover:text-foreground">Read the study</a>}
                </div>
              ))}
            </div>
            {page.science.more && (
              <Link href={page.science.more.href} className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold underline underline-offset-4 decoration-border hover:decoration-foreground">{page.science.more.label} <ArrowRight className="h-4 w-4" /></Link>
            )}
          </div>
        </section>
      )}

      {/* Experts */}
      {page.experts?.length > 0 && (
        <section className="py-14 md:py-20 bg-card border-y border-border">
          <div className="max-w-[1180px] mx-auto px-5 md:px-8">
            <SectionHead page={page} k="experts" eyebrow="Insights from the pros" h="What experts say." />
            <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {page.experts.map((e) => (
                <figure key={e.name} className="rounded-2xl border border-border bg-background p-5 flex flex-col">
                  <Quote className="h-5 w-5 text-brand" />
                  <blockquote className="mt-3 text-[14px] leading-7 flex-1">{e.quote}</blockquote>
                  <figcaption className="mt-4 text-[12.5px] text-muted-foreground"><span className="font-semibold text-foreground">{e.name}</span> · {e.role}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      {page.reviews?.length > 0 && (
        <section className="py-14 md:py-20">
          <div className="max-w-[1180px] mx-auto px-5 md:px-8">
            <SectionHead page={page} k="reviews" eyebrow="Testimonials" h={page.reviewsTitle || 'What do our guests say?'} />
            <div className="mt-8 grid md:grid-cols-2 gap-4">
              {page.reviews.map((r) => (
                <figure key={r.author} className="rounded-2xl border border-border bg-card p-5 flex flex-col">
                  <div className="flex gap-0.5">{[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-3.5 w-3.5 fill-current text-[#FF9933]" />)}</div>
                  <blockquote className="mt-3 text-[14px] leading-7 flex-1">&ldquo;{r.quote}&rdquo;</blockquote>
                  <figcaption className="mt-4 text-[12.5px] text-muted-foreground"><span className="font-semibold text-foreground">{r.author}</span>{r.role ? ` · ${r.role}` : ''}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Who should avoid */}
      {page.avoid && (
        <section id="safety" className="py-14 md:py-20 border-t border-border scroll-mt-24">
          <div className="max-w-[1180px] mx-auto px-5 md:px-8">
            <SectionHead page={page} k="avoid" eyebrow="Your safety" h={page.avoid.h} />
            {page.avoid.intro && <p className="mt-4 text-[15px] leading-7 text-muted-foreground max-w-[700px]">{page.avoid.intro}</p>}
            <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {page.avoid.items.map((a) => (
                <div key={a.title} className="rounded-2xl border border-border bg-card p-4 flex gap-3">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-[#FF9933]" />
                  <div>
                    <div className="text-[14px] font-semibold">{a.title}</div>
                    {a.body && <p className="mt-1 text-[13px] leading-6 text-muted-foreground">{a.body}</p>}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-[13px] text-muted-foreground">Not sure? Tell us about your health when you book, or message us on WhatsApp — our team will advise you.</p>
          </div>
        </section>
      )}

      {page.floatPrep && <FloatPrep headingTag={page.headings ? 'div' : 'h2'} className="border-t border-border" />}

      {/* FAQs */}
      <section className="py-14 md:py-20 bg-card border-y border-border">
        <div className="max-w-[820px] mx-auto px-5 md:px-8">
          <SectionHead page={page} k="faq" eyebrow="FAQs" h={page.faqTitle || 'Questions, answered.'} />
          <div className="mt-8 divide-y divide-border border-y border-border">
            {page.faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none flex items-start justify-between gap-4 text-[15px] font-semibold">
                  <h3>{f.q}</h3> <ChevronDown className="h-4 w-4 mt-1 shrink-0 text-muted-foreground group-open:rotate-180 transition-transform" />
                </summary>
                <p className="mt-2 text-[14.5px] leading-7 text-muted-foreground whitespace-pre-line">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/book?therapy=${page.therapy}`} className="h-11 px-5 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[13.5px] font-semibold inline-flex items-center gap-2">Book a session <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/contact" className="h-11 px-5 rounded-full border border-border text-[13.5px] font-semibold inline-flex items-center">Ask us a question</Link>
          </div>
        </div>
      </section>

      {/* SEO copy */}
      {page.seoSections?.length > 0 && (
        <section className="py-14 md:py-16">
          <div className="max-w-[820px] mx-auto px-5 md:px-8 space-y-8">
            {page.seoSections.map((s) => (
              <div key={s.h}>
                {(() => {
                  // tag: 'h2' | 'h3' as on the old page; untagged copy on a
                  // `headings` page isn't a heading there, so it gets none here.
                  const T = s.tag || (page.headings ? 'div' : 'h2');
                  return <Bare as={T} className={`font-serif tracking-tight ${T === 'h3' ? 'text-[20px]' : 'text-[24px]'}`}>{s.h}</Bare>;
                })()}
                {(Array.isArray(s.p) ? s.p : [s.p]).map((p) => (
                  <p key={p.slice(0, 40)} className="mt-2 text-[14.5px] leading-7 text-muted-foreground">{p}</p>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <SiteFooter />
      <WhatsAppFab message={page.whatsapp} />

      {/* Mobile booking bar */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-xl">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-muted-foreground">{page.name} from</div>
            <div className="font-serif text-[20px] leading-none">{from ? inr(from) : ''}</div>
          </div>
          <Link href={`/book?therapy=${page.therapy}`} className="h-11 px-6 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[14px] font-semibold inline-flex items-center gap-2">Book <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </div>
  );
}
