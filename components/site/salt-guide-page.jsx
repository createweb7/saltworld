import Link from 'next/link';
import {
  ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown, FileText, Info, MessageCircle, Quote, Sparkles, Star, Tv, XCircle,
} from 'lucide-react';
import { TopNav, SiteFooter, WhatsAppFab } from '@/components/site/shell';
import ContactForm from '@/components/site/contact-form';
import { loadTherapyMeta } from '@/lib/priced-packages';
import { siteUrl } from '@/lib/site-url';
import { CONDITION_LINKS, GUIDE_LINKS, COMPANY_LINKS } from '@/lib/salt-guide';
import { STUDIES, studiesFor } from '@/lib/salt-guide/studies';
import { PRESS } from '@/lib/salt-guide/press';

// One template for the old site's salt-therapy pages: the 11 condition pages,
// the guide pages (how it works, session, history, studies, yoga, kids, quit
// smoking) and two company pages (media, open a salt room).
// Content: lib/salt-guide/. Route: app/[legacySlug]/page.js.

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const WA = 'https://wa.me/917687878793?text=';

export function saltGuideMetadata(page) {
  return {
    title: { absolute: page.seo.title }, // already ends in the brand
    description: page.seo.description,
    alternates: { canonical: siteUrl(`/${page.slug}`) },
    openGraph: { title: page.seo.title, description: page.seo.description, images: [page.hero.img] },
  };
}

/** Lowest salt cave price in the live catalog, for the Book buttons. */
async function saltFrom() {
  try {
    const t = (await loadTherapyMeta())['salt-therapy'];
    if (!t) return null;
    const opts = Array.isArray(t.durationOptions) ? t.durationOptions : [];
    const all = opts.flatMap((o) => [Number(o.priceSingle), Number(o.priceCouple)]).filter((n) => n > 0);
    if (all.length) return Math.min(...all);
    return Number(t.defaultPrice) || null;
  } catch {
    return null;
  }
}

const Eyebrow = ({ children, className = '' }) => (
  <div className={`text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold ${className}`}>{children}</div>
);
const H2 = ({ children, className = '' }) => (
  <h2 className={`mt-3 font-serif text-[30px] md:text-[40px] leading-[1.06] tracking-tight text-balance ${className}`}>{children}</h2>
);
const Wrap = ({ children, className = '' }) => (
  <div className={`max-w-[1180px] mx-auto px-5 md:px-8 ${className}`}>{children}</div>
);

/* ------------------------------------------------------------------ */

function Hero({ page, from }) {
  const h = page.hero;
  const isCondition = page.group === 'condition';
  const cta = h.cta || { href: '/book?therapy=salt-therapy', label: `Book a salt cave session${from ? ` · from ${inr(from)}` : ''}` };
  const ask = encodeURIComponent(`Hi! I'd like to know more about ${isCondition ? `salt therapy for ${page.name.toLowerCase()}` : page.name.toLowerCase()}.`);
  return (
    <section className="pt-24 md:pt-32 pb-10 md:pb-16">
      <Wrap className="grid md:grid-cols-[1.05fr_1fr] gap-8 md:gap-12 items-center">
        <div className="order-2 md:order-1">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft text-brand px-3 py-1 text-[11px] uppercase tracking-[0.2em] font-semibold">
            <Sparkles className="h-3 w-3" /> {h.eyebrow || 'Salt therapy for'}{isCondition && !h.eyebrow ? ` ${page.name.toLowerCase()}` : ''}
          </div>
          <h1 className="mt-4 font-serif text-[40px] md:text-[64px] leading-[1.0] tracking-tight text-balance">
            {h.title} {h.em && <em className="italic font-normal text-brand">{h.em}</em>}
          </h1>
          <p className="mt-5 text-[16px] md:text-[17.5px] leading-8 text-muted-foreground max-w-[540px]">{h.body}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href={cta.href} className="h-12 px-6 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover transition-colors">
              {cta.label} <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={`${WA}${ask}`} target="_blank" rel="noreferrer" className="h-12 px-5 rounded-full border border-border text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-muted transition-colors">
              <MessageCircle className="h-4 w-4" /> Ask us
            </a>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Star className="h-3.5 w-3.5 fill-current text-[#FF9933]" /> Rated top on Google &amp; TripAdvisor</span>
            <span>HSR Layout, Bengaluru</span>
            {page.group !== 'company' && <span>Kids from 6 months</span>}
          </div>
        </div>
        <div className="order-1 md:order-2 relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={h.img} alt={h.alt} className="w-full aspect-[4/3] object-cover rounded-[28px]" fetchPriority="high" />
          {isCondition && page.plan && (
            <div className="absolute -bottom-5 left-4 md:-left-6 rounded-2xl bg-background/95 backdrop-blur border border-border shadow-lg px-4 py-3 flex items-center gap-4">
              <div>
                <div className="font-serif text-[24px] leading-none">{page.plan.sessions}</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">sessions</div>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <div className="font-serif text-[24px] leading-none">{page.plan.perWeek}</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">a week</div>
              </div>
            </div>
          )}
        </div>
      </Wrap>
    </section>
  );
}

/** Chip row linking the pages of the same group. */
function SiblingNav({ page }) {
  const links = page.group === 'condition' ? CONDITION_LINKS : [...GUIDE_LINKS, ...COMPANY_LINKS];
  const title = page.group === 'condition' ? 'Salt therapy for' : 'Salt therapy guide';
  const here = `/${page.slug}`;
  return (
    <nav aria-label={title} className="border-y border-border bg-card">
      <Wrap className="py-3 flex items-center gap-3 overflow-x-auto [scrollbar-width:none]">
        <span className="shrink-0 text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">{title}</span>
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={l.href === here ? 'page' : undefined}
            className={`shrink-0 h-8 px-3.5 rounded-full text-[13px] inline-flex items-center border transition-colors ${l.href === here ? 'bg-foreground text-background border-foreground' : 'border-border bg-background hover:bg-muted'}`}>
            {l.label}
          </Link>
        ))}
      </Wrap>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Blocks                                                             */

function Prose({ b }) {
  return (
    <section className="py-14 md:py-20">
      <Wrap className="grid md:grid-cols-2 gap-10 md:gap-14 items-center">
        <div className={b.flip ? 'md:order-2' : ''}>
          {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
          <H2>{b.h}</H2>
          {b.paras.map((p) => <p key={p.slice(0, 40)} className="mt-4 text-[15.5px] leading-8 text-muted-foreground">{p}</p>)}
          {b.link && (
            <Link href={b.link.href} className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold underline underline-offset-4 decoration-border hover:decoration-foreground">
              {b.link.label} <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
        {b.img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.img} alt={b.alt || ''} loading="lazy" className={`w-full aspect-[4/3] object-cover rounded-[24px] ${b.flip ? 'md:order-1' : ''}`} />
        )}
      </Wrap>
    </section>
  );
}

function Cards({ b }) {
  return (
    <section className="py-14 md:py-20 bg-card border-y border-border">
      <Wrap>
        {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
        <H2 className="max-w-[760px]">{b.h}</H2>
        {b.intro && <p className="mt-4 text-[15px] leading-7 text-muted-foreground max-w-[680px]">{b.intro}</p>}
        <div className={`mt-8 grid sm:grid-cols-2 ${b.items.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-4`}>
          {b.items.map((it) => {
            const Icon = it.icon || Check;
            return (
              <div key={it.title} className="rounded-2xl border border-border bg-background p-5">
                <div className="h-10 w-10 rounded-xl bg-brand-soft flex items-center justify-center"><Icon className="h-5 w-5 text-brand" /></div>
                <div className="mt-4 font-serif text-[20px] leading-tight tracking-tight">{it.title}</div>
                <p className="mt-2 text-[13.5px] leading-6 text-muted-foreground">{it.body}</p>
              </div>
            );
          })}
        </div>
      </Wrap>
    </section>
  );
}

function Steps({ b }) {
  return (
    <section className="py-14 md:py-20">
      <Wrap>
        {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
        <H2 className="max-w-[760px]">{b.h}</H2>
        <ol className={`mt-8 grid sm:grid-cols-2 ${b.items.length > 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
          {b.items.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-border bg-card p-5">
              <span className="font-serif text-[40px] leading-none text-brand/30">{String(i + 1).padStart(2, '0')}</span>
              <div className="mt-3 text-[15.5px] font-semibold">{s.title}</div>
              <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </Wrap>
    </section>
  );
}

function Timeline({ b }) {
  return (
    <section className="py-14 md:py-20 bg-card border-y border-border">
      <Wrap className="max-w-[900px]">
        {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
        <H2>{b.h}</H2>
        <ol className="mt-10 relative border-l border-border ml-2">
          {b.items.map((t) => (
            <li key={t.when} className="pl-7 pb-9 last:pb-0 relative">
              <span className="absolute -left-[7px] top-1.5 h-3.5 w-3.5 rounded-full bg-brand ring-4 ring-card" />
              <div className="text-[11px] uppercase tracking-[0.2em] text-brand font-semibold">{t.when}</div>
              <div className="mt-1 font-serif text-[22px] tracking-tight">{t.title}</div>
              <p className="mt-1.5 text-[14.5px] leading-7 text-muted-foreground">{t.body}</p>
            </li>
          ))}
        </ol>
      </Wrap>
    </section>
  );
}

function Checks({ b }) {
  return (
    <section className="py-14 md:py-20 bg-card border-y border-border">
      <Wrap>
        {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
        <H2>{b.h}</H2>
        <div className="mt-8 grid md:grid-cols-2 gap-4">
          {b.columns.map((c) => {
            const Icon = c.tone === 'do' ? CheckCircle2 : XCircle;
            return (
              <div key={c.title} className="rounded-2xl border border-border bg-background p-6">
                <div className="font-serif text-[22px]">{c.title}</div>
                <ul className="mt-4 space-y-3">
                  {c.items.map((x) => (
                    <li key={x} className="flex gap-3 text-[14.5px] leading-6">
                      <Icon className={`h-5 w-5 shrink-0 ${c.tone === 'do' ? 'text-brand' : 'text-[#c2410c]'}`} /> {x}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Wrap>
    </section>
  );
}

function Chips({ b }) {
  return (
    <section className="py-14 md:py-16">
      <Wrap>
        {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
        <H2>{b.h}</H2>
        <div className="mt-7 flex flex-wrap gap-2.5">
          {b.items.map((x) => (
            <span key={x} className="h-10 px-4 rounded-full border border-border bg-card text-[14px] inline-flex items-center gap-2"><Check className="h-4 w-4 text-brand" /> {x}</span>
          ))}
        </div>
      </Wrap>
    </section>
  );
}

function Gallery({ b }) {
  return (
    <section className="py-14 md:py-20">
      <Wrap>
        {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
        <H2>{b.h}</H2>
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          {b.images.map((im, i) => {
            // First photo is large; with an odd number of small ones the last spans two cells, so no gap.
            const wideLast = i === b.images.length - 1 && (b.images.length - 1) % 2 === 1;
            const cls = i === 0 ? 'col-span-2 row-span-2 aspect-square md:aspect-auto md:h-full' : wideLast ? 'col-span-2 aspect-[2/1] md:aspect-auto md:h-full' : 'aspect-[4/3]';
            // eslint-disable-next-line @next/next/no-img-element
            return <img key={im.src} src={im.src} alt={im.alt} loading="lazy" className={`w-full object-cover rounded-2xl ${cls}`} />;
          })}
        </div>
      </Wrap>
    </section>
  );
}

function StudyList({ studies }) {
  return (
    <ul className="mt-8 grid md:grid-cols-2 gap-3">
      {studies.map((s) => (
        <li key={s.file}>
          <a href={`/${s.file}`} target="_blank" rel="noreferrer"
            className="group h-full rounded-2xl border border-border bg-background p-5 flex gap-4 hover:border-foreground/30 transition-colors">
            <span className="h-10 w-10 shrink-0 rounded-xl bg-brand-soft flex items-center justify-center"><FileText className="h-5 w-5 text-brand" /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14.5px] font-semibold leading-6">{s.title}</span>
              <span className="mt-1 block text-[12.5px] text-muted-foreground">{s.source} · PDF</span>
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
          </a>
        </li>
      ))}
    </ul>
  );
}

function Studies({ b }) {
  return (
    <section className="py-14 md:py-20 bg-card border-y border-border">
      <Wrap>
        {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
        <H2>{b.h}</H2>
        {b.intro && <p className="mt-4 text-[15px] leading-7 text-muted-foreground max-w-[760px]">{b.intro}</p>}
        <StudyList studies={STUDIES} />
      </Wrap>
    </section>
  );
}

function Press({ b }) {
  return (
    <section className="py-14 md:py-20">
      <Wrap>
        {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
        <H2>{b.h}</H2>
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {PRESS.map((p) => {
            const inner = (
              <>
                <div className="h-24 rounded-xl bg-white flex items-center justify-center p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.logo} alt={p.name} loading="lazy" className="max-h-full max-w-full object-contain" />
                </div>
                <div className="mt-3 text-[14px] font-semibold">{p.name}</div>
                <div className="mt-0.5 text-[12.5px] text-muted-foreground">{[p.title, p.date].filter(Boolean).join(' · ') || 'Article'}</div>
                <div className="mt-3 text-[12.5px] font-semibold inline-flex items-center gap-1.5">
                  {p.file ? <>Read the article <ArrowUpRight className="h-3.5 w-3.5" /></> : <><Tv className="h-3.5 w-3.5" /> On TV</>}
                </div>
              </>
            );
            return p.file
              ? <a key={p.name} href={p.file} target="_blank" rel="noreferrer" className="rounded-2xl border border-border bg-card p-4 hover:border-foreground/30 transition-colors">{inner}</a>
              : <div key={p.name} className="rounded-2xl border border-border bg-card p-4">{inner}</div>;
          })}
        </div>
      </Wrap>
    </section>
  );
}

function Enquiry({ b }) {
  return (
    <section id={b.id || 'enquiry'} className="py-14 md:py-20 bg-card border-y border-border scroll-mt-24">
      <Wrap className="grid lg:grid-cols-[0.8fr_1.2fr] gap-10">
        <div>
          {b.eyebrow && <Eyebrow>{b.eyebrow}</Eyebrow>}
          <H2>{b.h}</H2>
          <p className="mt-4 text-[15px] leading-7 text-muted-foreground">{b.body}</p>
          <p className="mt-6 text-[14px] text-muted-foreground">Or call <a href="tel:+917687878793" className="font-semibold text-foreground">+91 76878 78793</a></p>
        </div>
        <div className="rounded-3xl border border-border bg-background p-5 md:p-7">
          <ContactForm source={b.source || 'contact'} topic={b.topic || ''} messageLabel={b.messageLabel} />
        </div>
      </Wrap>
    </section>
  );
}

const BLOCKS = { prose: Prose, cards: Cards, steps: Steps, timeline: Timeline, checks: Checks, chips: Chips, gallery: Gallery, studies: Studies, press: Press, enquiry: Enquiry };

/* ------------------------------------------------------------------ */
/* Condition page sections                                            */

function ConditionBody({ page, from }) {
  const studies = studiesFor(page.topic);
  return (
    <>
      <section className="py-14 md:py-20">
        <Wrap className="grid lg:grid-cols-[1.25fr_1fr] gap-10 lg:gap-14 items-start">
          <div>
            <Eyebrow>About {page.name.toLowerCase()}</Eyebrow>
            <H2>What is {page.name.toLowerCase()}?</H2>
            {page.about.map((p) => <p key={p.slice(0, 40)} className="mt-4 text-[15.5px] leading-8 text-muted-foreground">{p}</p>)}
          </div>
          <div className="rounded-3xl border border-border bg-card p-6">
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Common signs</div>
            <ul className="mt-4 space-y-2.5">
              {page.symptoms.map((s) => (
                <li key={s} className="flex items-center gap-3 text-[14.5px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand shrink-0" /> {s}
                </li>
              ))}
            </ul>
          </div>
        </Wrap>
      </section>

      <Cards b={{ eyebrow: 'How salt therapy may help', h: `Salt therapy and ${page.name.toLowerCase()}.`, items: page.help }} />

      <section className="py-14 md:py-20 bg-[#0b1a1f] text-white">
        <Wrap className="grid md:grid-cols-[1fr_1.1fr] gap-10 items-center">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-white/60 font-semibold">How often to come</div>
            <h2 className="mt-3 font-serif text-[30px] md:text-[40px] leading-[1.06] tracking-tight">A course, not a one-off.</h2>
            <p className="mt-4 text-[15px] leading-7 text-white/75">{page.plan.note}</p>
            <Link href="/book?therapy=salt-therapy" className="mt-7 h-12 px-6 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover transition-colors">
              Book a session{from ? ` · from ${inr(from)}` : ''} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/memberships" className="mt-3 sm:mt-0 sm:ml-3 h-12 px-5 rounded-full border border-white/30 text-[14px] font-semibold inline-flex items-center hover:bg-white/10">Session packs</Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[[page.plan.sessions, 'sessions for a course'], [page.plan.perWeek, 'sessions a week'], ['60', 'minutes each']].map(([v, l]) => (
              <div key={l} className="rounded-2xl border border-white/10 bg-white/5 p-4 md:p-5">
                <div className="font-serif text-[24px] sm:text-[30px] md:text-[44px] leading-none whitespace-nowrap">{v}</div>
                <div className="mt-2 text-[12px] md:text-[13px] leading-5 text-white/65">{l}</div>
              </div>
            ))}
          </div>
        </Wrap>
      </section>

      {page.stories?.length > 0 && (
        <section className="py-14 md:py-20">
          <Wrap>
            <Eyebrow>From our guests</Eyebrow>
            <H2>In their words.</H2>
            <div className="mt-8 grid md:grid-cols-2 gap-4">
              {page.stories.map((r) => (
                <figure key={r.author} className="rounded-2xl border border-border bg-card p-6">
                  <Quote className="h-5 w-5 text-brand" />
                  <blockquote className="mt-3 text-[15px] leading-7">{r.quote}</blockquote>
                  <figcaption className="mt-4 text-[13px] font-semibold">{r.author}</figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-4 text-[12.5px] text-muted-foreground">Individual experiences. Results vary from person to person.</p>
          </Wrap>
        </section>
      )}

      {studies.length > 0 && (
        <section className="py-14 md:py-20 bg-card border-y border-border">
          <Wrap>
            <Eyebrow>The research</Eyebrow>
            <H2>Studies on salt and {page.name.toLowerCase()}.</H2>
            <StudyList studies={studies} />
            <Link href="/clinical-studies" className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold underline underline-offset-4 decoration-border hover:decoration-foreground">
              All clinical studies <ArrowRight className="h-4 w-4" />
            </Link>
          </Wrap>
        </section>
      )}
    </>
  );
}

function Faqs({ faqs }) {
  if (!faqs?.length) return null;
  return (
    <section className="py-14 md:py-20">
      <Wrap className="max-w-[820px]">
        <Eyebrow>FAQs</Eyebrow>
        <H2>Questions, answered.</H2>
        <div className="mt-8 divide-y divide-border border-y border-border">
          {faqs.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="cursor-pointer list-none flex items-start justify-between gap-4 text-[15px] font-semibold">
                {f.q} <ChevronDown className="h-4 w-4 mt-1 shrink-0 text-muted-foreground group-open:rotate-180 transition-transform" />
              </summary>
              <p className="mt-2 text-[14.5px] leading-7 text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </Wrap>
    </section>
  );
}

function Disclaimer() {
  return (
    <Wrap className="pb-14">
      <div className="rounded-2xl border border-border bg-card p-5 flex gap-3">
        <Info className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
        <p className="text-[13.5px] leading-6 text-muted-foreground">
          Salt therapy is a complementary wellness session. It does not diagnose, treat or cure any disease, and it does not replace medical care.
          Keep taking your medicines, and talk to your doctor before starting if you are pregnant or have a heart condition or a serious lung condition.{' '}
          <Link href="/salt-therapy#safety" className="underline underline-offset-2 text-foreground">Who should avoid salt therapy</Link>
        </p>
      </div>
    </Wrap>
  );
}

function MoreLinks({ page }) {
  const isCondition = page.group === 'condition';
  const links = isCondition
    ? CONDITION_LINKS.filter((l) => l.href !== `/${page.slug}`)
    : [...CONDITION_LINKS, { href: '/salt-therapy', label: 'About salt therapy', icon: Sparkles }];
  return (
    <section className="py-14 md:py-20 bg-card border-t border-border">
      <Wrap>
        <Eyebrow>{isCondition ? 'Other conditions' : 'Salt therapy for'}</Eyebrow>
        <H2>{isCondition ? 'Explore more.' : 'What brings people in.'}</H2>
        <div className={`mt-8 grid grid-cols-2 md:grid-cols-3 ${isCondition ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-3`}>
          {links.map((l) => {
            const Icon = l.icon;
            return (
              <Link key={l.href} href={l.href} className="group rounded-2xl border border-border bg-background p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3 hover:border-foreground/30 transition-colors">
                {Icon && <span className="hidden sm:flex h-9 w-9 shrink-0 rounded-xl bg-brand-soft items-center justify-center"><Icon className="h-4 w-4 text-brand" /></span>}
                <span className="text-[13.5px] sm:text-[14px] font-semibold leading-5 flex-1 min-w-0">{l.label}</span>
                <ArrowRight className="hidden sm:block h-4 w-4 shrink-0 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
              </Link>
            );
          })}
        </div>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px]">
          <Link href="/salt-therapy" className="font-semibold underline underline-offset-4 decoration-border hover:decoration-foreground">About salt therapy</Link>
          {GUIDE_LINKS.filter((l) => l.href !== `/${page.slug}`).map((l) => (
            <Link key={l.href} href={l.href} className="text-muted-foreground hover:text-foreground">{l.label}</Link>
          ))}
        </div>
      </Wrap>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export default async function SaltGuidePage({ page }) {
  const from = await saltFrom();
  const isCondition = page.group === 'condition';
  const health = page.group !== 'company';
  const faqLd = page.faqs?.length ? {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: page.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  } : null;

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />
      {faqLd && (
        // eslint-disable-next-line react/no-danger
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      )}
      <main>
        <Hero page={page} from={from} />
        <SiblingNav page={page} />
        {isCondition
          ? <ConditionBody page={page} from={from} />
          : page.blocks.map((b, i) => {
            const Block = BLOCKS[b.type];
            return Block ? <Block key={`${b.type}-${i}`} b={b} /> : null;
          })}
        <Faqs faqs={page.faqs} />
        {health && <Disclaimer />}
        {health && <MoreLinks page={page} />}
      </main>
      <SiteFooter />
      <WhatsAppFab message={`Hi! I'd like to know more about ${isCondition ? `salt therapy for ${page.name.toLowerCase()}` : 'salt therapy'}.`} />
    </div>
  );
}
