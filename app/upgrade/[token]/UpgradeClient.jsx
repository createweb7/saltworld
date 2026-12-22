'use client';

// Guest side of the post-session combo upgrade (lib/combo-upgrade.js):
// pick a combo that contains today's therapy, pay the difference online,
// then pick a time for the added therapies (now or any later date).

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { Check, Clock, Loader2, Sparkles, CalendarPlus, MessageCircle } from 'lucide-react';
import RescheduleDialog from '@/components/booking/RescheduleDialog';
import { BUSINESS } from '@/lib/business';

const NAMES = { 'salt-therapy': 'Salt Cave', 'float-therapy': 'Float', 'infrared-sauna': 'Infrared Sauna', 'cold-plunge': 'Ice Cold Plunge', 'red-light-therapy': 'Red Light' };
const name = (slug, floatMin) => (slug === 'float-therapy' && floatMin ? `Float ${floatMin} min` : NAMES[slug] || slug);
const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
const when = (iso) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
const day = (iso) => new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });

export default function UpgradeClient({ token }) {
  const [data, setData] = useState(undefined); // undefined = loading, null = bad link
  const [key, setKey] = useState(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [sel, setSel] = useState([]);
  const [booked, setBooked] = useState(null);

  const load = () => fetch(`/api/combo-upgrade/${token}`).then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => setData(null));
  useEffect(() => { load(); }, [token]);

  if (data === undefined) {
    return <Shell><div className="py-20 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div></Shell>;
  }
  if (data === null) {
    return <Shell><Heading title="This link isn't valid." /><Help /></Shell>;
  }

  const today = data.therapies.map((t) => name(t.slug, t.durationMin)).join(' + ');
  const hi = data.firstName ? `Hi ${data.firstName}, ` : '';

  // Already upgraded: show the added therapies and let them pick times.
  if (data.upgrade) {
    const open = data.heldSessions.filter((h) => h.status === 'held');
    const picked = open.filter((h) => sel.includes(h.id));
    return (
      <Shell>
        <Heading eyebrow="Combo upgrade" title={`${hi}your combo is ready.`}
          body={`You've upgraded booking ${data.ref} to ${data.upgrade.slugs.map((s) => name(s, s === 'float-therapy' ? data.therapies.find((t) => t.slug === 'float-therapy')?.durationMin : null)).join(' + ')}. Book a time for the rest, today or any day before they expire.`} />
        {booked && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] text-emerald-900">
            <Check className="inline h-4 w-4 mr-1" /> Booked as <b>{booked.ref}</b>. A confirmation is on its way.
          </div>
        )}
        <div className="mt-8 rounded-2xl border border-border divide-y divide-border bg-card">
          {data.heldSessions.map((h) => (
            <label key={h.id} className={`flex items-center gap-3 px-5 py-4 ${h.status === 'held' ? 'cursor-pointer' : ''}`}>
              <input type="checkbox" className="h-4 w-4" disabled={h.status !== 'held'} checked={sel.includes(h.id)}
                onChange={() => setSel((c) => (c.includes(h.id) ? c.filter((x) => x !== h.id) : [...c, h.id]))} />
              <span className="flex-1">
                <span className="font-medium text-[15px]">{h.label}</span>
                <span className="block text-[12.5px] text-muted-foreground">
                  {h.status === 'held' ? `Book any time before ${day(h.expiresAt)}` : h.status === 'rebooked' ? `Booked: ${h.rebookedRef}` : 'Not available'}
                </span>
              </span>
            </label>
          ))}
        </div>
        {open.length > 0 && (
          <button onClick={() => setBookOpen(true)} disabled={!picked.length}
            className="mt-5 h-12 px-6 rounded-full bg-cta hover:bg-cta-hover text-white font-semibold inline-flex items-center gap-2 disabled:opacity-40">
            <CalendarPlus className="h-4 w-4" /> {picked.length ? `Pick a time for ${picked.map((h) => h.label).join(' + ')}` : 'Tick what you want to book'}
          </button>
        )}
        {bookOpen && (
          <RescheduleDialog
            booking={{ therapies: picked.map((h) => ({ slug: h.slug, label: h.label, durationMin: h.durationMin })), sessionMode: data.sessionMode, guests: data.guests, children: data.children, startAt: null }}
            submitUrl={`/api/combo-upgrade/${token}/rebook`}
            extraBody={{ sessionIds: picked.map((h) => h.id) }}
            maxDate={picked.map((h) => h.expiresAt.slice(0, 10)).sort()[0]}
            eyebrow="Book your combo" title={picked.map((h) => h.label).join(' + ')} confirmVerb="Book" keepLabel="Not now"
            onClose={() => setBookOpen(false)}
            onSaved={(j) => { setBooked(j?.rebooked || null); setBookOpen(false); setSel([]); load(); }}
          />
        )}
        <Help />
      </Shell>
    );
  }

  if (!data.eligible || !data.options.length) {
    const closed = data.reason === 'window_closed';
    return (
      <Shell>
        <Heading title={closed ? 'This combo offer has ended.' : "This booking can't be upgraded online."}
          body={closed ? 'The upgrade was open for 24 hours after your session. You can still book any combo at its offer price.' : 'Message us and we will sort it out for you.'} />
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/pricing" className="h-11 px-5 rounded-full bg-cta hover:bg-cta-hover text-white font-semibold inline-flex items-center">See combo prices</Link>
        </div>
        <Help />
      </Shell>
    );
  }

  const opt = data.options.find((o) => o.key === key);
  const pay = async () => {
    if (!opt) return;
    setPaying(true); setError(null);
    try {
      const r = await fetch(`/api/combo-upgrade/${token}/order`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: opt.key }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'order_failed');
      if (typeof window.Razorpay !== 'function') throw new Error('checkout_not_ready');
      const rzp = new window.Razorpay({
        key: j.keyId, amount: j.order.amount, currency: j.order.currency, order_id: j.order.id,
        name: 'Salt World', description: `Upgrade ${data.ref} to a combo`, prefill: j.prefill, theme: { color: '#ed7d3a' },
        handler: async (resp) => {
          const v = await fetch(`/api/combo-upgrade/${token}/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resp) });
          if (!v.ok) {
            setError('Your payment went through, but we could not finish the upgrade. Please message us on WhatsApp and we will sort it out right away.');
            setPaying(false);
            return;
          }
          await load();
          setPaying(false);
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rzp.on('payment.failed', () => { setError('The payment did not go through. Please try again.'); setPaying(false); });
      rzp.open();
    } catch (e) {
      setError(e.message === 'window_closed' ? 'Sorry, this offer has just ended.' : 'Could not start the payment. Please try again.');
      setPaying(false);
    }
  };

  return (
    <Shell>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <Heading eyebrow="Combo offer" title={`${hi}make your ${today} a combo.`}
        body="Add more therapies at the combo price and pay only the difference. Book them today or any later date." />
      <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-cta/10 text-cta px-3.5 py-1.5 text-[13px] font-semibold">
        <Clock className="h-3.5 w-3.5" /> Offer ends {when(data.window.deadline)}
      </div>

      <div className="mt-8 grid gap-3">
        {data.options.map((o) => {
          const fm = o.floatDurationMin;
          const saves = o.separateInr && o.separateInr > o.payInr ? o.separateInr - o.payInr : 0;
          return (
            <button key={o.key} onClick={() => setKey(o.key)}
              className={`text-left rounded-2xl border px-5 py-4 bg-card transition-colors ${key === o.key ? 'border-cta ring-2 ring-cta/30' : 'border-border hover:border-foreground/30'}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-[16px]">Add {o.addSlugs.map((s) => name(s, fm)).join(' + ')}</div>
                  <div className="mt-0.5 text-[13px] text-muted-foreground">{o.slugs.map((s) => name(s, fm)).join(' + ')} combo · {inr(o.comboPriceInr)}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold text-[18px]">+{inr(o.payInr)}</div>
                  {saves > 0 && <div className="text-[12px] text-emerald-700">save {inr(saves)}</div>}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sticky bottom-4 mt-6">
        <button onClick={pay} disabled={!opt || paying}
          className="w-full h-13 py-3.5 rounded-full bg-cta hover:bg-cta-hover text-white font-semibold text-[16px] inline-flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg">
          {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {opt ? `Pay ${inr(opt.payInr)} and upgrade` : 'Choose a combo'}
        </button>
      </div>
      {error && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-800">{error}</div>}
      <Help />
    </Shell>
  );
}

function Shell({ children }) {
  return <div className="max-w-[640px] mx-auto px-5">{children}</div>;
}

function Heading({ eyebrow, title, body }) {
  return (
    <>
      {eyebrow && <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">{eyebrow}</div>}
      <div className="mt-2 font-serif text-[34px] md:text-[44px] leading-[1.08] tracking-tight text-balance"><h1>{title}</h1></div>
      {body && <p className="mt-3 text-[16px] leading-[1.55] text-muted-foreground">{body}</p>}
    </>
  );
}

function Help() {
  return (
    <p className="mt-10 text-[13.5px] text-muted-foreground">
      Questions? <a href={`${BUSINESS.whatsapp}?text=${encodeURIComponent('Hi! I have a question about my combo upgrade.')}`} className="underline underline-offset-2 inline-flex items-center gap-1">
        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp us</a> or call {BUSINESS.phone}.
    </p>
  );
}
