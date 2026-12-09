'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Gift, Heart, User } from 'lucide-react';
import { ADDONS, OCCASIONS } from './content';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * The booking card on /couple-float. Picks Couple / For my partner and
 * 60 / 90 min, shows the live price (same as checkout — see
 * lib/pricing-packages.js), and hands off to /book?package=… on the
 * Date & time step. Add-ons and the occasion travel as the booking's note,
 * so staff see them on the booking and confirm on WhatsApp.
 */
export default function BookingCard({ prices = {}, compact = false }) {
  const [mode, setMode] = useState('couple');
  const [mins, setMins] = useState(90);
  const [addons, setAddons] = useState([]);
  const [occasion, setOccasion] = useState('');

  const slug = `${mode}-float-${mins}`;
  const price = prices[slug];
  const was = mode === 'couple' ? prices[`was-${slug}`] : null;

  const href = useMemo(() => {
    const picked = ADDONS.filter((a) => addons.includes(a.key)).map((a) => a.label);
    const parts = [];
    if (occasion) parts.push(`Occasion: ${occasion}`);
    if (picked.length) parts.push(`Add-ons requested: ${picked.join(', ')}`);
    const q = new URLSearchParams({ package: slug });
    if (parts.length) q.set('note', `Couple Float page. ${parts.join('. ')}.`);
    return `/book?${q.toString()}`;
  }, [slug, addons, occasion]);

  const toggle = (k) => setAddons((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  return (
    <div id="book" className={`scroll-mt-24 rounded-3xl border border-border bg-card shadow-sm ${compact ? 'p-5' : 'p-6 md:p-7'}`}>
      <div className="text-[10.5px] uppercase tracking-[0.2em] font-semibold text-muted-foreground">Book your float</div>

      <div role="radiogroup" aria-label="Who is floating" className="mt-3 grid grid-cols-2 gap-1 p-1 rounded-2xl bg-muted border border-border">
        {[
          { id: 'couple', label: 'Couple float', sub: 'Both of you', icon: Heart },
          { id: 'solo',   label: 'For my partner', sub: 'One person', icon: User },
        ].map((o) => {
          const on = mode === o.id; const Icon = o.icon;
          return (
            <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => setMode(o.id)}
              className={`rounded-xl border px-2 py-2.5 flex items-center justify-center gap-2 transition-all ${on ? 'bg-card shadow-sm border-brand text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
              <Icon className={`h-4 w-4 shrink-0 ${on ? 'text-brand' : ''}`} />
              <span className="flex flex-col items-start leading-tight">
                <span className="text-[13px] font-semibold">{o.label}</span>
                <span className="text-[10.5px] text-muted-foreground">{o.sub}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {[60, 90].map((m) => {
          const on = mins === m; const p = prices[`${mode}-float-${m}`];
          return (
            <button key={m} type="button" aria-pressed={on} onClick={() => setMins(m)}
              className={`rounded-2xl border px-3 py-3 text-left transition-colors ${on ? 'border-brand bg-brand-soft' : 'border-border hover:border-foreground/30'}`}>
              <div className="text-[13px] font-semibold">{m} minutes</div>
              <div className="text-[12px] text-muted-foreground">{p ? inr(p) : '—'}</div>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-baseline gap-2">
        <span className="font-serif text-[36px] leading-none tracking-tight">{price ? inr(price) : '—'}</span>
        {was && price && was > price && <span className="text-[14px] text-muted-foreground line-through">{inr(was)}</span>}
        <span className="text-[12px] text-muted-foreground">{mode === 'couple' ? 'for two' : 'for one'} · {mins} min</span>
      </div>
      <div className="mt-1 text-[12px] text-muted-foreground">Includes a freshly made refreshing drink.</div>

      <details className="mt-5 group rounded-2xl border border-border">
        <summary className="cursor-pointer list-none px-4 py-3 flex items-center justify-between text-[13px] font-semibold">
          <span>Make it an occasion <span className="font-normal text-muted-foreground">(optional)</span></span>
          <span className="text-muted-foreground group-open:rotate-45 transition-transform text-[18px] leading-none">+</span>
        </summary>
        <div className="px-4 pb-4">
          <label className="block text-[11.5px] text-muted-foreground mb-1" htmlFor="cf-occasion">Occasion</label>
          <select id="cf-occasion" value={occasion} onChange={(e) => setOccasion(e.target.value)}
            className="w-full h-10 rounded-xl border border-border bg-background px-3 text-[13px]">
            <option value="">Choose…</option>
            {OCCASIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <div className="mt-3 text-[11.5px] text-muted-foreground">Add-ons (our team confirms these with you)</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ADDONS.map((a) => {
              const on = addons.includes(a.key);
              return (
                <button key={a.key} type="button" aria-pressed={on} onClick={() => toggle(a.key)}
                  className={`h-8 px-3 rounded-full border text-[12px] font-medium inline-flex items-center gap-1 ${on ? 'border-brand bg-brand-soft text-foreground' : 'border-border text-muted-foreground hover:text-foreground'}`}>
                  {on && <Check className="h-3 w-3 text-brand" />} {a.label}
                </button>
              );
            })}
          </div>
        </div>
      </details>

      <Link href={href}
        className="mt-5 h-12 w-full rounded-full bg-foreground text-background text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-foreground/90 transition-colors">
        Check availability <ArrowRight className="h-4 w-4" />
      </Link>
      <Link href="/gift/couple-activities"
        className="mt-2 h-11 w-full rounded-full border border-border text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:border-foreground/40 transition-colors">
        <Gift className="h-4 w-4" /> Gift it instead
      </Link>
      <ul className="mt-4 space-y-1.5 text-[12px] text-muted-foreground">
        <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand" /> Pick a real time slot and pay online</li>
        <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand" /> Instant WhatsApp + email confirmation</li>
      </ul>
    </div>
  );
}
