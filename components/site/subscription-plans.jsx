'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, Check, Clock, User, Users } from 'lucide-react';
import { planValidityLabel } from '@/lib/plan-visit';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const MODES = [
  { id: 'solo', label: 'Solo', sub: 'Just you', icon: User },
  { id: 'couple', label: 'Couple', sub: 'For two', icon: Users },
];
const CHIPS = [
  { slug: 'salt-therapy', label: 'Salt Cave' },
  { slug: 'float-therapy', label: 'Float' },
  { slug: 'infrared-sauna', label: 'Infrared Sauna' },
  { slug: 'cold-plunge', label: 'Ice Cold Plunge' },
  { slug: 'red-light-therapy', label: 'Red Light' },
];
const GROUPS = { 1: 'Single therapies', 2: 'Two therapies', 3: 'Three therapies', 4: 'Four therapies', 5: 'All five therapies' };

// Package subscription plans (/memberships): pick Solo or Couple and how many
// sessions; every card shows that size.
export default function SubscriptionPlans({ cards = [] }) {
  const sizes = useMemo(() => [...new Set(cards.flatMap((c) => c.sizes.map((s) => s.sessions)))].sort((a, b) => a - b), [cards]);
  const [mode, setMode] = useState('solo');
  const [size, setSize] = useState(sizes[0]);
  const [only, setOnly] = useState([]);

  const groups = useMemo(() => {
    const by = {};
    for (const c of cards) {
      if (c.mode !== mode || !only.every((s) => c.therapies.includes(s))) continue;
      const s = c.sizes.find((x) => x.sessions === size);
      if (s) (by[c.therapies.length] ||= []).push({ c, s });
    }
    return Object.keys(by).map(Number).sort((a, b) => a - b).map((n) => ({ n, items: by[n] }));
  }, [cards, mode, size, only]);

  const validity = cards.flatMap((c) => c.sizes).find((s) => s.sessions === size);
  const toggle = (slug) => setOnly((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]));
  const seg = (on) => `rounded-xl border px-2 h-12 flex items-center justify-center gap-2 transition-all ${on ? 'bg-card shadow-sm border-brand text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`;

  return (
    <>
      <div className="sticky top-16 z-30 bg-background/90 backdrop-blur-xl border-b border-border">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8 py-3 flex flex-col gap-3">
          <div className="mx-auto w-full max-w-[640px] grid sm:grid-cols-[2fr_3fr] gap-2">
            <div role="group" aria-label="Who is it for" className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-muted border border-border">
              {MODES.map((m) => {
                const Icon = m.icon;
                return (
                  <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} className={seg(mode === m.id)}>
                    <Icon className={`h-4 w-4 shrink-0 ${mode === m.id ? 'text-brand' : ''}`} />
                    <span className="text-[13px] font-semibold">{m.label}</span>
                  </button>
                );
              })}
            </div>
            <div role="group" aria-label="Number of sessions" className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-muted border border-border">
              {sizes.map((n) => (
                <button key={n} type="button" aria-pressed={size === n} onClick={() => setSize(n)} className={seg(size === n)}>
                  <span className="text-[13px] font-semibold whitespace-nowrap">{n} sessions</span>
                </button>
              ))}
            </div>
          </div>
          <div className="-mx-5 px-5 md:mx-0 md:px-0 flex items-center md:justify-center gap-1.5 overflow-x-auto md:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="text-[11.5px] text-muted-foreground mr-1 shrink-0">Includes:</span>
            {CHIPS.map((c) => {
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
        </div>
      </div>

      <div className="py-8 md:py-12">
        {validity && (
          <p className="max-w-[1180px] mx-auto px-5 md:px-8 pb-8 text-center text-[13.5px] text-muted-foreground">
            {size} visits, to use within <span className="font-semibold text-foreground">{planValidityLabel(validity)}</span>. Prices include {validity.gstPercent}% GST.
          </p>
        )}
        {groups.length === 0 && (
          <p className="text-center text-[14px] text-muted-foreground py-16">No {mode} plan includes all of those. Try fewer therapies.</p>
        )}
        {groups.map((g) => (
          <section key={g.n} className="pb-10">
            <div className="max-w-[1180px] mx-auto px-5 md:px-8">
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold mb-4"><h2>{GROUPS[g.n] || `${g.n} therapies`}</h2></div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {g.items.map(({ c, s }) => <PlanPackCard key={c.slug} c={c} s={s} />)}
              </div>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

function PlanPackCard({ c, s }) {
  const full = c.single ? c.single * s.sessions : null;
  const save = full && full > s.price ? full - s.price : 0;
  return (
    <div className="rounded-2xl border border-border bg-card p-5 flex flex-col">
      <div className="text-[10.5px] uppercase tracking-[0.16em] font-semibold text-muted-foreground">{c.mode === 'couple' ? 'Couple' : 'Solo'} · {s.sessions} sessions</div>
      <div className="mt-1 font-serif text-[21px] leading-tight tracking-tight"><h3>{c.name}</h3></div>
      <div className="mt-3 flex items-baseline flex-wrap gap-x-2 gap-y-1">
        <span className="font-serif text-[30px] leading-none tracking-tight">{inr(s.price)}</span>
        {save > 0 && <span className="text-[14px] text-muted-foreground line-through">{inr(full)}</span>}
      </div>
      <div className="mt-1.5 text-[12.5px] leading-5">
        <span className="font-medium">{inr(Math.round(s.price / s.sessions))} a visit</span>
        {save > 0 && <span className="font-semibold text-brand"> · Save {inr(save)}</span>}
      </div>
      <div className="mt-4 text-[11.5px] font-semibold">Every visit includes</div>
      <ul className="mt-1.5 space-y-1.5 text-[12.5px] leading-5 text-muted-foreground flex-1">
        {c.includes.map((x, i) => (
          <li key={i} className="flex items-start gap-2"><Check className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" /> <span>{x}</span></li>
        ))}
        <li className="flex items-start gap-2 pt-1"><Clock className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" /> <span>Use within {planValidityLabel(s)}</span></li>
      </ul>
      <Link href={`/memberships/${s.slug}`} aria-label={`Choose ${c.mode === 'couple' ? 'Couple' : 'Solo'} ${c.name}, ${s.sessions} sessions`}
        className="mt-5 h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors bg-cta text-white hover:bg-cta-hover">
        Choose plan <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
