'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { CalendarPlus, Wallet, X } from 'lucide-react';
import { cn } from '@/components/ss/utils';
import RescheduleDialog from '@/components/booking/RescheduleDialog';
import { heldStatus, refundableInr } from '@/lib/held-sessions';

// Held sessions on one booking (rebook on a new date or refund to wallet).
// Used on the admin booking page and the customer page's Held sessions tab.

const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const fmtDay = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function Overlay({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-[100] bg-foreground/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background rounded-2xl border border-border shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

const HELD_PILL = {
  held:      ['Held', 'bg-amber-500/10 text-amber-700 dark:text-amber-400'],
  rebooked:  ['Rebooked', 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'],
  refunded:  ['Refunded', 'bg-blue-500/10 text-blue-700 dark:text-blue-400'],
  expired:   ['Expired', 'bg-red-500/10 text-red-600 dark:text-red-400'],
  cancelled: ['Cancelled', 'bg-muted text-muted-foreground'],
};

// Held sessions on this booking: rebook any of them on a new date (no
// charge), or refund them to the guest's wallet in special cases.
export default function HeldSessions({ booking: b, onChanged, heading = 'Held sessions', className = 'mt-6', bookingHref = (bid) => `/admin/bookings/${bid}` }) {
  const [sel, setSel] = useState([]);
  const [rebookOpen, setRebookOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const sessions = b.heldSessions || [];
  const open = sessions.filter((h) => heldStatus(h) === 'held');
  const picked = open.filter((h) => sel.includes(h.id));
  const toggle = (hid) => setSel((cur) => (cur.includes(hid) ? cur.filter((x) => x !== hid) : [...cur, hid]));
  const done = () => { setSel([]); setRebookOpen(false); setRefundOpen(false); onChanged(); };
  return (
    <div className={className}>
      {heading && <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-2">{heading}</div>}
      <div className="rounded-lg border border-border divide-y divide-border">
        {sessions.map((h) => {
          const st = heldStatus(h);
          const [label, cls] = HELD_PILL[st] || HELD_PILL.held;
          return (
            <label key={h.id} className={cn('flex items-center gap-3 px-4 py-2.5 text-[13px]', st === 'held' && 'cursor-pointer')}>
              <input type="checkbox" disabled={st !== 'held'} checked={sel.includes(h.id)} onChange={() => toggle(h.id)} className="h-4 w-4 disabled:opacity-30" />
              <span className="flex-1 min-w-0">
                <span className="font-medium">{h.label}</span>
                <span className="block text-[11px] text-muted-foreground">
                  {st === 'held' && `Valid until ${fmtDay(h.expiresAt)}`}
                  {st === 'expired' && `Expired ${fmtDay(h.expiresAt)}`}
                  {st === 'rebooked' && <>Booked as <Link href={bookingHref(h.rebookedBookingId)} className="font-mono underline underline-offset-2">{h.rebookedRef}</Link></>}
                  {st === 'refunded' && `${inr(h.refundInr)} added to wallet ${fmtDay(h.refundedAt)}`}
                  {st === 'cancelled' && 'Booking was cancelled'}
                </span>
              </span>
              <span className="font-mono text-[12px] text-muted-foreground">{inr(h.valueInr)}</span>
              <span className={cn('inline-flex items-center h-5 px-2 rounded-full text-[10.5px] font-semibold', cls)}>{label}</span>
            </label>
          );
        })}
      </div>
      {open.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => setRebookOpen(true)} disabled={!picked.length}
            className="h-9 px-3 rounded-md border border-border text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-muted disabled:opacity-40">
            <CalendarPlus className="h-3.5 w-3.5" /> Rebook selected
          </button>
          <button onClick={() => setRefundOpen(true)} disabled={!picked.length}
            className="h-9 px-3 rounded-md border border-border text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-muted disabled:opacity-40">
            <Wallet className="h-3.5 w-3.5" /> Refund to wallet
          </button>
          <span className="text-[11.5px] text-muted-foreground">{picked.length ? `${picked.length} selected` : 'Tick the sessions to rebook or refund. Rebook them together or on different days.'}</span>
        </div>
      )}
      {rebookOpen && (
        <RescheduleDialog
          booking={{ therapies: picked.map((h) => ({ slug: h.slug, label: h.label, durationMin: h.durationMin })), sessionMode: b.sessionMode, guests: b.guests, children: b.children, startAt: b.startAt }}
          submitUrl={`/api/admin/bookings/${b.id}/held/rebook`}
          extraBody={{ sessionIds: picked.map((h) => h.id) }}
          maxDate={picked.map((h) => h.expiresAt.slice(0, 10)).sort()[0]}
          eyebrow="Rebook held sessions" title={picked.map((h) => h.label).join(' + ')} confirmVerb="Book" keepLabel="Cancel"
          onClose={() => setRebookOpen(false)}
          onSaved={(j) => { toast.success(`Booked as ${j?.rebooked?.ref || 'a new booking'} — confirmation sent`); done(); }}
        />
      )}
      {refundOpen && <RefundDialog booking={b} sessions={picked} onClose={() => setRefundOpen(false)} onDone={done} />}
    </div>
  );
}

function RefundDialog({ booking: b, sessions, onClose, onDone }) {
  const max = refundableInr(b);
  const suggested = Math.min(max, sessions.reduce((s, h) => s + (Number(h.valueInr) || 0), 0));
  const [amount, setAmount] = useState(String(suggested));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const n = Math.round(Number(amount));
  const bad = !(n > 0) || n > max;
  const save = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}/held/refund`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionIds: sessions.map((h) => h.id), amountInr: n, note }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || j.error || 'failed');
      toast.success(`${inr(n)} added to the guest's wallet`);
      onDone();
    } catch (e) { toast.error(String(e.message)); setBusy(false); }
  };
  return (
    <Overlay onClose={onClose}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">Refund to wallet</div>
          <h2 className="mt-1 font-serif text-2xl">{sessions.map((h) => h.label).join(' + ')}</h2>
        </div>
        <button onClick={onClose} aria-label="Close" className="h-8 w-8 rounded-full hover:bg-muted inline-flex items-center justify-center"><X className="h-4 w-4" /></button>
      </div>
      <p className="mt-2 text-[12.5px] text-muted-foreground leading-[1.5]">
        For special cases. The amount goes to {b.contact?.name || 'the guest'}&rsquo;s Salt World wallet, and these sessions can no longer be rebooked.
      </p>
      <label className="mt-4 block text-[12px] font-medium" htmlFor="heldRefundAmount">Amount (₹)</label>
      <input id="heldRefundAmount" type="number" min="1" max={max} value={amount} onChange={(e) => setAmount(e.target.value)}
        className="mt-1 h-10 w-40 rounded-md border border-border bg-background px-3 font-mono text-[14px]" />
      <div className="mt-1 text-[11.5px] text-muted-foreground">Suggested {inr(suggested)} (their share of the package price). Up to {inr(max)}.</div>
      <label className="mt-4 block text-[12px] font-medium" htmlFor="heldRefundNote">Reason (optional)</label>
      <input id="heldRefundNote" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. medical reason"
        className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-[13px]" />
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className="h-9 px-3 rounded-md text-[12.5px] font-medium border border-border hover:bg-muted">Cancel</button>
        <button onClick={save} disabled={busy || bad} className="h-9 px-3 rounded-md text-[12.5px] font-semibold bg-foreground text-background disabled:opacity-40">
          {busy ? 'Saving…' : `Refund ${bad ? '' : inr(n)}`}
        </button>
      </div>
    </Overlay>
  );
}
