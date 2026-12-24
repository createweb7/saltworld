'use client';

// Combo (package) membership: each therapy has its own count. The member
// ticks the therapies for this visit and books just those
// (/book?package=<slug>&pick=a,b — app/book/BookingClient.jsx).
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';

export default function ComboBooker({ packageSlug, included = 0, balances = [], canBook = false }) {
  const [picked, setPicked] = useState(() => balances.filter((b) => b.left > 0).map((b) => b.slug));
  const toggle = (slug) => setPicked((p) => (p.includes(slug) ? p.filter((s) => s !== slug) : [...p, slug]));
  const href = `/book?package=${encodeURIComponent(packageSlug)}&pick=${encodeURIComponent(picked.join(','))}`;

  return (
    <div className="mt-4 pt-4 border-t border-border">
      <div className="text-[11.5px] text-muted-foreground mb-2">
        {canBook ? 'Each therapy has its own sessions. Tick what you want this visit.' : 'Sessions left for each therapy'}
      </div>
      <div className="grid sm:grid-cols-2 gap-2">
        {balances.map((b) => {
          const on = canBook && picked.includes(b.slug);
          const usable = canBook && b.left > 0;
          return (
            <button
              key={b.slug}
              type="button"
              disabled={!usable}
              onClick={() => toggle(b.slug)}
              aria-pressed={on}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                on ? 'border-brand bg-brand-soft' : 'border-border'} ${usable ? 'hover:bg-muted/40 cursor-pointer' : 'cursor-default opacity-70'}`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {canBook && (
                  <span className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 ${on ? 'bg-brand border-brand text-white' : 'border-border'}`}>
                    {on && <Check className="h-3 w-3" />}
                  </span>
                )}
                <span className="text-[13px] font-medium truncate">{b.label}</span>
              </span>
              <span className="font-mono text-[12.5px] shrink-0">
                <span className="font-semibold text-[15px]">{b.left}</span>
                {included > 0 && <span className="text-muted-foreground"> / {included}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {canBook && (
        picked.length > 0 ? (
          <Link href={href} className="mt-4 h-10 px-4 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[13px] font-semibold inline-flex items-center gap-1.5">
            Book {picked.length === balances.length ? 'all' : picked.length} {picked.length === 1 ? 'therapy' : 'therapies'} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <div className="mt-4 text-[12px] text-muted-foreground">Tick at least one therapy to book.</div>
        )
      )}
    </div>
  );
}
