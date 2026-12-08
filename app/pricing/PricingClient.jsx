'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Sparkles, User, Users, Crown } from 'lucide-react';
import { PlanCard } from '@/components/site/plan-card';

const TABS = [
  { id: 'solo',   label: 'Solo',        sub: 'Just you',     icon: User },
  { id: 'couple', label: 'Couple',      sub: 'For two',      icon: Users },
  { id: 'plans',  label: 'Memberships', sub: 'Come often',   icon: Crown },
];

const THERAPY_CHIPS = [
  { slug: 'salt-therapy',      label: 'Salt Cave' },
  { slug: 'float-therapy',     label: 'Float' },
  { slug: 'infrared-sauna',    label: 'Infrared Sauna' },
  { slug: 'cold-plunge',       label: 'Ice Cold Plunge' },
  { slug: 'red-light-therapy', label: 'Red Light' },
];

const GROUP_TITLES = { 1: 'Single therapies', 2: 'Two therapies', 3: 'Three therapies', 4: 'Four therapies', 5: 'All five therapies' };

// Popular cards use the old site's orange (#FF9933), as the client asked.
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function PricingClient({ packages = [], plans = [] }) {
  const [tab, setTab] = useState('solo');
  const [only, setOnly] = useState([]); // therapy slugs every shown package must include

  // /pricing#couple or #plans opens that tab.
  useEffect(() => {
    const h = window.location.hash.replace('#', '');
    if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);
  const choose = (id) => {
    setTab(id);
    window.history.replaceState(null, '', id === 'solo' ? window.location.pathname : `#${id}`);
  };

  const groups = useMemo(() => {
    const list = packages.filter((p) => p.mode === tab && only.every((s) => p.therapies.includes(s)));
    const by = {};
    for (const p of list) (by[p.therapies.length] ||= []).push(p);
    return Object.keys(by).map(Number).sort((a, b) => a - b).map((n) => ({ n, items: by[n] }));
  }, [packages, tab, only]);

  const toggle = (slug) => setOnly((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]));

  return (
    <>
      <div className="sticky top-16 z-30 bg-background/90 backdrop-blur-xl border-b border-border">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8 py-3 flex flex-col gap-3">
          {/* Segmented switch: one bar, three equal parts; the active part lifts. */}
          <div role="tablist" aria-label="Pricing" className="mx-auto w-full max-w-[520px] grid grid-cols-3 gap-1 p-1 rounded-2xl bg-muted border border-border">
            {TABS.map((t) => {
              const on = tab === t.id;
              const Icon = t.icon;
              return (
                <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => choose(t.id)}
                  className={`rounded-xl border px-2 py-2 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 transition-all ${on ? 'bg-card shadow-sm border-brand text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
                  <Icon className={`h-4 w-4 shrink-0 ${on ? 'text-brand' : ''}`} />
                  <span className="flex flex-col items-center sm:items-start leading-tight">
                    <span className="text-[13px] font-semibold">{t.label}</span>
                    <span className="text-[10.5px] text-muted-foreground">{t.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {tab !== 'plans' && (
            <div className="-mx-5 px-5 md:mx-0 md:px-0 flex items-center md:justify-center gap-1.5 overflow-x-auto md:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="text-[11.5px] text-muted-foreground mr-1 shrink-0">Includes:</span>
              {THERAPY_CHIPS.map((c) => {
                const on = only.includes(c.slug);
                return (
                  <button key={c.slug} type="button" aria-pressed={on} onClick={() => toggle(c.slug)}
                    className={`h-8 px-3 shrink-0 whitespace-nowrap rounded-full border text-[12px] font-medium inline-flex items-center gap-1 transition-colors ${on ? 'border-brand bg-brand-soft text-foreground' : 'border-border text-muted-foreground hover:text-foreground'}`}>
                    {on && <Check className="h-3 w-3 text-brand" />} {c.label}
                  </button>
                );
              })}
              {only.length > 0 && (
                <button type="button" onClick={() => setOnly([])} className="h-8 px-2 shrink-0 text-[12px] text-muted-foreground underline underline-offset-2 hover:text-foreground">Clear</button>
              )}
            </div>
          )}
        </div>
      </div>

      {tab === 'plans' ? (
        <section className="py-10 md:py-14">
          <div className="max-w-[1080px] mx-auto px-5 md:px-8">
            <p className="text-center text-[15px] leading-7 text-muted-foreground max-w-[640px] mx-auto">
              Come more often for less. Our memberships give you more sessions, or unlimited sessions, at a better price. For corporate offers, contact us.
            </p>
            {plans.length > 0 ? (
              <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                {plans.map((p) => <PlanCard key={p.id} p={p} />)}
              </div>
            ) : (
              <div className="mt-8 text-center"><Link href="/memberships" className="underline">See memberships</Link></div>
            )}
          </div>
        </section>
      ) : (
        <div className="py-8 md:py-12">
          {groups.length === 0 && (
            <p className="text-center text-[14px] text-muted-foreground py-16">No {tab} package includes all of those. Try fewer therapies.</p>
          )}
          {groups.map((g) => (
            <section key={g.n} className="pb-10">
              <div className="max-w-[1180px] mx-auto px-5 md:px-8">
                <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold mb-4">{GROUP_TITLES[g.n] || `${g.n} therapies`}</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {g.items.map((p) => <PackageCard key={p.slug} p={p} />)}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function PackageCard({ p }) {
  return (
    <div className={`relative rounded-2xl border p-5 flex flex-col ${p.popular ? 'border-[#FF9933] bg-[#FFF6EC]' : 'border-border bg-card'}`}>
      {p.popular && (
        <div className="absolute -top-2.5 left-5 h-5 px-2.5 rounded-full bg-[#FF9933] text-white text-[10px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1">
          <Sparkles className="h-2.5 w-2.5" /> Popular
        </div>
      )}
      <div className="text-[10.5px] uppercase tracking-[0.16em] font-semibold text-muted-foreground">{p.mode === 'couple' ? 'Couple' : 'Solo'}</div>
      <h3 className="mt-1 font-serif text-[21px] leading-tight tracking-tight">{p.name}</h3>
      <div className="mt-3 flex items-baseline flex-wrap gap-x-2 gap-y-1">
        <span className="font-serif text-[30px] leading-none tracking-tight">{inr(p.price)}</span>
        {p.was && <span className="text-[14px] text-muted-foreground line-through">{inr(p.was)}</span>}
        {p.was && <span className="text-[11px] font-semibold text-brand">Save {inr(p.was - p.price)}</span>}
      </div>
      <ul className="mt-4 space-y-1.5 text-[12.5px] leading-5 text-muted-foreground flex-1">
        {p.includes.map((x, i) => (
          <li key={i} className="flex items-start gap-2"><Check className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" /> <span>{x}</span></li>
        ))}
      </ul>
      <Link href={`/book?package=${p.slug}`}
        className={`mt-5 h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${p.popular ? 'bg-[#FF9933] text-white hover:bg-[#F0861F]' : 'bg-foreground text-background hover:bg-foreground/90'}`}>
        Experience Now <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
