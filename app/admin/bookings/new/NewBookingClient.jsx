'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, Loader2, User } from 'lucide-react';
import AdminShell from '@/components/admin/shell';
import { cn } from '@/components/ss/utils';
import BookingClient from '@/app/book/BookingClient';
import { PRICING_PACKAGES, getPricingPackage, packagePrice } from '@/lib/pricing-packages';

const THERAPY_ORDER = ['salt-therapy', 'float-therapy', 'infrared-sauna', 'cold-plunge', 'red-light-therapy', 'hot-cold-contrast'];
const SHORT = { 'salt-therapy': 'Salt Cave', 'float-therapy': 'Float', 'infrared-sauna': 'Sauna', 'cold-plunge': 'Cold Plunge', 'red-light-therapy': 'Red Light' };
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

function fromPrice(t) {
  const opts = Array.isArray(t.durationOptions) ? t.durationOptions : [];
  const prices = opts.map((o) => Number(o.priceSingle)).filter((x) => x > 0);
  if (prices.length) return Math.min(...prices);
  return Number(t.defaultPrice) || 0;
}

export default function NewBookingClient({ user, customer, therapy, pkg }) {
  const base = customer ? `/admin/bookings/new?customerId=${customer.id}` : '/admin/bookings/new';
  const join = (k, v) => `${base}${base.includes('?') ? '&' : '?'}${k}=${encodeURIComponent(v)}`;
  const picked = therapy || pkg;
  const pkgDoc = pkg ? getPricingPackage(pkg) : null;
  const backHref = customer ? `/admin/customers/${customer.id}` : '/admin/bookings';

  return (
    <AdminShell
      user={user}
      title={customer ? `New booking · ${customer.name}` : 'New booking'}
      actions={
        <Link href={picked ? base : backHref} className="h-8 px-3 rounded-md border border-border text-[12.5px] inline-flex items-center gap-1.5 hover:bg-muted">
          <ArrowLeft className="h-3 w-3" /> {picked ? 'Change therapy' : 'Back'}
        </Link>
      }
    >
      {!customer ? (
        <CustomerPick />
      ) : picked ? (
        <BookingClient
          key={`${therapy || ''}|${pkg || ''}`}
          admin={{ customer, homeHref: base, packageName: pkgDoc ? `${pkgDoc.name} (${pkgDoc.mode === 'couple' ? 'Couple' : 'Solo'})` : null }}
        />
      ) : (
        <Picker customer={customer} hrefFor={join} />
      )}
    </AdminShell>
  );
}

function CustomerStrip({ customer }) {
  return (
    <div className="flex items-center gap-3 text-[13px]">
      <div className="h-9 w-9 rounded-full bg-foreground text-background flex items-center justify-center text-[12px] font-semibold">
        {(customer.name || 'U').split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase()}
      </div>
      <div>
        <div className="font-semibold">{customer.name}</div>
        <div className="text-muted-foreground text-[12px]">{[customer.phone, customer.email].filter(Boolean).join(' · ') || 'No phone or email on file'}</div>
      </div>
    </div>
  );
}

function Picker({ customer, hrefFor }) {
  const [meta, setMeta] = useState(null);
  const [mode, setMode] = useState('solo');
  useEffect(() => {
    fetch('/api/therapies').then((r) => (r.ok ? r.json() : [])).then((docs) => {
      const by = {};
      for (const d of docs || []) by[d.slug] = d;
      setMeta(by);
    }).catch(() => setMeta({}));
  }, []);
  const therapies = useMemo(() => (meta ? THERAPY_ORDER.map((s) => meta[s]).filter(Boolean) : []), [meta]);
  const packages = PRICING_PACKAGES.filter((p) => p.mode === mode && p.therapies.length >= 2);

  return (
    <div className="px-5 md:px-8 py-6 space-y-8">
      <CustomerStrip customer={customer} />

      <section>
        <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">Therapy</h2>
        <p className="mt-1 text-[12.5px] text-muted-foreground">Pick one; you can add more therapies, Solo / Couple and float length on the next screen.</p>
        {!meta ? (
          <div className="mt-4 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : (
          <div className="mt-3 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {therapies.map((t) => (
              <Link key={t.slug} href={hrefFor('therapy', t.slug)}
                className="rounded-xl border border-border bg-card p-4 hover:border-foreground/40 hover:bg-muted/40 transition-colors">
                <div className="text-[15px] font-semibold leading-tight">{t.name}</div>
                <div className="mt-1 text-[12px] text-muted-foreground">{t.durationMin} min{fromPrice(t) ? ` · from ${inr(fromPrice(t))}` : ''}</div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">Packages</h2>
          <div className="inline-flex rounded-md border border-border p-0.5">
            {['solo', 'couple'].map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)}
                className={cn('h-8 px-4 rounded text-[12.5px] font-medium capitalize', mode === m ? 'bg-foreground text-background' : 'hover:bg-muted')}>
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {packages.map((p) => {
            const price = meta ? packagePrice(p, meta) : null;
            return (
              <Link key={p.slug} href={hrefFor('package', p.slug)}
                className="rounded-xl border border-border bg-card p-4 hover:border-foreground/40 hover:bg-muted/40 transition-colors flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-[15px] font-semibold leading-tight">{p.name}</div>
                  {price != null && (
                    <div className="text-right shrink-0">
                      <div className="font-mono text-[14px] font-semibold">{inr(price)}</div>
                      {p.was && p.was > price ? <div className="font-mono text-[11px] text-muted-foreground line-through">{inr(p.was)}</div> : null}
                    </div>
                  )}
                </div>
                <div className="mt-1.5 text-[12px] text-muted-foreground">
                  {p.therapies.map((s) => (s === 'float-therapy' && p.floatMin ? `Float ${p.floatMin}` : SHORT[s] || s)).join(' + ')}
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// No customer chosen yet (opened from Bookings): find or open one first.
function CustomerPick() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRows(null); return undefined; }
    const t = setTimeout(() => {
      fetch(`/api/admin/customers?q=${encodeURIComponent(term)}`).then((r) => (r.ok ? r.json() : [])).then((d) => {
        setRows(Array.isArray(d) ? d : (d?.customers || d?.items || []));
      }).catch(() => setRows([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <div className="px-5 md:px-8 py-6 max-w-xl">
      <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">Customer</h2>
      <div className="relative mt-3">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone…"
          className="w-full h-10 pl-9 pr-3 rounded-md border border-input bg-background text-[14px] focus:outline-none focus:ring-2 focus:ring-ring" />
      </div>
      <div className="mt-3 space-y-2">
        {(rows || []).slice(0, 12).map((c) => (
          <Link key={c.id} href={`/admin/bookings/new?customerId=${c.id}`}
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 hover:bg-muted/40">
            <User className="h-4 w-4 text-muted-foreground" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium truncate">{c.name}</div>
              <div className="text-[12px] text-muted-foreground truncate">{[c.phone, c.email].filter(Boolean).join(' · ') || '—'}</div>
            </div>
          </Link>
        ))}
        {rows && rows.length === 0 && <div className="text-[13px] text-muted-foreground">No customer found. Add them under Customers → New customer first.</div>}
      </div>
    </div>
  );
}
