'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';

// Home page "most loved" packages with a Solo / Couple switch. Prices come in
// from the server (lib/priced-packages), so they match what checkout charges.
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;


export default function PackagesShowcase({ solo, couple }) {
  const [mode, setMode] = useState(solo.length ? 'solo' : 'couple');
  const list = mode === 'solo' ? solo : couple;

  return (
    <div>
      <div className="inline-flex rounded-full border border-border bg-card p-1" role="tablist" aria-label="Solo or couple">
        {[['solo', 'Solo'], ['couple', 'Couple']].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
            className={`h-9 px-5 rounded-full text-[13px] font-semibold transition-colors ${mode === k ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {list.map((p) => (
          <article key={p.slug} className="group relative flex flex-col rounded-3xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(11,26,31,0.45)]">
            {p.was && (
              <div className="absolute right-5 top-5 rounded-full bg-brand-soft px-2.5 py-1 text-[10.5px] font-semibold text-brand">
                Save {inr(p.was - p.price)}
              </div>
            )}
            <div className="text-[10.5px] uppercase tracking-[0.18em] font-semibold text-muted-foreground">
              {p.therapies.length > 1 ? `${p.therapies.length} experiences` : 'Single experience'}
            </div>
            <div className="mt-2 font-serif text-[24px] leading-[1.1] tracking-tight pr-16"><h3>{p.name}</h3></div>
            <ul className="mt-4 space-y-1.5 text-[12.5px] leading-5 text-muted-foreground flex-1">
              {p.includes.filter((x) => !/drink|water/i.test(x)).slice(0, 4).map((x) => (
                <li key={x} className="flex items-start gap-2"><Check className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" />{x}</li>
              ))}
              <li className="flex items-start gap-2"><Check className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" />Freshly made drinks</li>
            </ul>
            <div className="mt-6 pt-5 border-t border-border flex items-end justify-between gap-3">
              <div>
                {p.was && <div className="text-[12px] text-muted-foreground line-through">{inr(p.was)}</div>}
                <div className="font-serif text-[28px] leading-none tracking-tight">{inr(p.price)}</div>
                <div className="mt-1 text-[11px] text-muted-foreground">{mode === 'couple' ? 'for two' : 'per person'}</div>
              </div>
              <Link href={`/book?package=${p.slug}`} aria-label={`Book ${p.name}`}
                className="h-11 w-11 shrink-0 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors inline-flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
