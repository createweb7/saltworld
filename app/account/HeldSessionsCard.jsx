'use client';

// "Sessions to book" on the customer's account page: sessions left on their
// bookings to use another day (lib/held-sessions.js — e.g. a combo upgrade's
// added therapies, or a package split at the counter). They tick sessions
// and pick a time; it's free (already paid) and books like reception's rebook.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarPlus, Check } from 'lucide-react';
import { toast } from 'sonner';
import RescheduleDialog from '@/components/booking/RescheduleDialog';
import { heldStatus } from '@/lib/held-sessions';

const day = (iso) => new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });

export default function HeldSessionsCard({ bookings }) {
  const router = useRouter();
  const groups = (bookings || [])
    .map((b) => ({ b, open: (b.heldSessions || []).filter((h) => heldStatus(h) === 'held') }))
    .filter((g) => g.open.length > 0);
  const [sel, setSel] = useState({}); // bookingId -> [sessionIds]
  const [booking, setBooking] = useState(null); // bookingId being booked
  if (!groups.length) return null;

  const toggle = (bid, hid) => setSel((cur) => {
    const list = cur[bid] || [];
    return { [bid]: list.includes(hid) ? list.filter((x) => x !== hid) : [...list, hid] }; // one booking at a time
  });
  const active = groups.find((g) => g.b.id === booking);
  const picked = active ? active.open.filter((h) => (sel[active.b.id] || []).includes(h.id)) : [];
  const total = groups.reduce((n, g) => n + g.open.length, 0);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <h2 className="font-serif text-[24px] leading-none tracking-tight">Sessions to book</h2>
        <span className="text-[12.5px] text-muted-foreground">{total} waiting</span>
      </div>
      <p className="text-[13px] text-muted-foreground mb-4">Already paid for. Tick the ones you want and pick a time — book them together or on different days.</p>
      <div className="grid gap-3 md:gap-4">
        {groups.map(({ b, open }) => {
          const mine = sel[b.id] || [];
          return (
            <div key={b.id} className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-4 md:p-5">
              <div className="text-[12px] text-muted-foreground">From your visit <span className="font-mono">{b.ref}</span>{b.startAt ? ` on ${day(b.startAt)}` : ''}</div>
              <div className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
                {open.map((h) => (
                  <label key={h.id} className="flex items-center gap-3 px-4 py-3 cursor-pointer">
                    <input type="checkbox" checked={mine.includes(h.id)} onChange={() => toggle(b.id, h.id)} className="h-4 w-4 accent-[#ed7d3a]" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[14px] font-medium">{h.label}{h.durationMin ? <span className="text-muted-foreground font-normal"> · {h.durationMin} min</span> : null}</span>
                      <span className="block text-[11.5px] text-muted-foreground">Use by {day(h.expiresAt)}</span>
                    </span>
                    {mine.includes(h.id) && <Check className="h-4 w-4 text-[#ed7d3a]" />}
                  </label>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-3 flex-wrap">
                <button type="button" disabled={!mine.length} onClick={() => setBooking(b.id)}
                  className="h-10 px-5 rounded-full bg-cta text-white hover:bg-cta-hover text-[13.5px] font-semibold inline-flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                  <CalendarPlus className="h-4 w-4" /> Book a time
                </button>
                <span className="text-[12px] text-muted-foreground">{mine.length ? `${mine.length} selected` : 'Tick at least one session'}</span>
              </div>
            </div>
          );
        })}
      </div>
      {active && picked.length > 0 && (
        <RescheduleDialog
          booking={{ therapies: picked.map((h) => ({ slug: h.slug, label: h.label, durationMin: h.durationMin })), sessionMode: active.b.sessionMode, guests: active.b.guests, children: active.b.children, startAt: null }}
          submitUrl={`/api/bookings/${active.b.id}/held/rebook`}
          extraBody={{ sessionIds: picked.map((h) => h.id) }}
          maxDate={picked.map((h) => h.expiresAt.slice(0, 10)).sort()[0]}
          eyebrow="Book your sessions" title={picked.map((h) => h.label).join(' + ')} confirmVerb="Book" keepLabel="Not now"
          onClose={() => setBooking(null)}
          onSaved={(j) => {
            toast.success(`Booked${j?.rebooked?.ref ? ` as ${j.rebooked.ref}` : ''}. We've sent your confirmation.`);
            setBooking(null); setSel({}); router.refresh();
          }}
        />
      )}
    </div>
  );
}
