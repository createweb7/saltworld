'use client';

// Manager override: move a booking to start now (or a time later today),
// past the website booking rules, as long as every room is really free.
// Server side: POST /api/admin/bookings/:id/move-now[/check].

import { useEffect, useState } from 'react';
import { Loader2, X, Zap, AlertTriangle, Check } from 'lucide-react';
import { toast } from 'sonner';
import { hasPermission, PERMISSIONS } from '@/lib/permissions';

const IST = 330 * 60000;
const istHHmm = (ms) => new Date(ms + IST).toISOString().slice(11, 16);
const istYmd = (ms) => new Date(ms + IST).toISOString().slice(0, 10);
// Next 5-minute mark from now, IST wall clock.
const nextFive = () => istHHmm(Math.ceil(Date.now() / 300000) * 300000);

export const canOverride = (user) => hasPermission(user, PERMISSIONS.BOOKINGS_OVERRIDE);

// Only today's bookings that haven't started yet can be moved.
export const movable = (b) => !!b && ['confirmed', 'booked', 'pending', 'checked_in'].includes(b.status)
  && !b.createdInError && b.startAt && istYmd(new Date(b.startAt).getTime()) === istYmd(Date.now());

export default function MoveNowDialog({ booking, onClose, onDone }) {
  const [time, setTime] = useState(nextFive);
  const [roomReady, setRoomReady] = useState(false);
  const [notify, setNotify] = useState(false);
  const [reason, setReason] = useState('');
  const [check, setCheck] = useState(null); // null = checking
  const [saving, setSaving] = useState(false);
  const startAt = `${istYmd(Date.now())}T${time}:00+05:30`;

  useEffect(() => {
    let live = true;
    setCheck(null);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/bookings/${booking.id}/move-now/check`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ startAt, roomReady }),
        });
        const j = await res.json().catch(() => ({}));
        if (!live) return;
        if (!res.ok && !('ok' in j)) setCheck({ ok: false, message: j.error === 'forbidden' ? 'Only managers can do this.' : 'Could not check.' });
        else setCheck(j);
      } catch { if (live) setCheck({ ok: false, message: 'Could not check.' }); }
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [booking.id, startAt, roomReady]);

  const save = async () => {
    if (!reason.trim()) { toast.error('Add a reason'); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}/move-now`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startAt, roomReady, notify, reason: reason.trim() }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(j.message || 'Could not move'); setSaving(false); return; }
      toast.success(`Moved to ${time}${notify ? ' · guest messaged' : ''}`);
      onDone?.(j);
    } catch { toast.error('Could not move'); setSaving(false); }
  };

  const bookedAt = booking.startAt ? istHHmm(new Date(booking.startAt).getTime()) : booking.slotTime;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="w-full sm:max-w-md bg-card rounded-t-xl sm:rounded-xl border border-border p-5 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[15px] font-semibold inline-flex items-center gap-1.5"><Zap className="h-4 w-4" /> Move to now (Override)</div>
            <div className="text-[12px] text-muted-foreground mt-0.5">{booking.ref} · booked for {bookedAt}. Manager override: ignores the fixed start times and lead time, but the room must be free.</div>
          </div>
          <button onClick={onClose} className="h-7 w-7 rounded-md hover:bg-muted inline-flex items-center justify-center" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>

        <label className="block mt-4 text-[12px] font-medium">Start at (today)</label>
        <div className="mt-1 flex items-center gap-2">
          <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)}
            className="h-9 px-2 rounded-md border border-border bg-background text-[13px]" />
          <button onClick={() => setTime(nextFive())} className="h-9 px-3 rounded-md border border-border text-[12px] hover:bg-muted">Now</button>
        </div>

        <label className="mt-3 flex items-start gap-2 text-[12.5px]">
          <input type="checkbox" className="mt-0.5" checked={roomReady} onChange={(e) => setRoomReady(e.target.checked)} />
          <span><b>Room is ready</b> &mdash; the previous session is over and the room is already cleaned/reset, so skip its cleaning time.</span>
        </label>

        <div className="mt-3 rounded-md border border-border px-3 py-2.5 text-[12.5px] min-h-[52px]">
          {check === null && <span className="text-muted-foreground inline-flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking rooms…</span>}
          {check && !check.ok && (
            <div className="text-red-600 dark:text-red-400 flex items-start gap-1.5"><AlertTriangle className="h-4 w-4 shrink-0 mt-px" /> <span>{check.message || 'Doesn’t fit.'}</span></div>
          )}
          {check?.ok && (
            <div className="space-y-1">
              <div className="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1.5"><Check className="h-4 w-4" /> Fits</div>
              {check.legs.map((l) => (
                <div key={l.therapySlug} className="flex justify-between gap-3">
                  <span>{l.name}{l.rooms ? <span className="text-muted-foreground"> · {l.rooms}</span> : null}</span>
                  <span className="font-mono">{istHHmm(new Date(l.from).getTime())}–{istHHmm(new Date(l.to).getTime())}</span>
                </div>
              ))}
              {(check.warnings || []).map((w) => <div key={w} className="text-orange-600 text-[12px]">{w}</div>)}
            </div>
          )}
        </div>

        <label className="block mt-3 text-[12px] font-medium">Reason</label>
        <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. Guest arrived early"
          className="mt-1 w-full h-9 px-2 rounded-md border border-border bg-background text-[13px]" />

        <label className="mt-3 flex items-center gap-2 text-[12.5px]">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Send the guest a reschedule message
        </label>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="h-9 px-3 rounded-md border border-border text-[12.5px] hover:bg-muted">Cancel</button>
          <button onClick={save} disabled={!check?.ok || saving || !reason.trim()}
            className="h-9 px-4 rounded-md bg-foreground text-background text-[12.5px] font-semibold disabled:opacity-40 inline-flex items-center gap-1.5">
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Move to {time}
          </button>
        </div>
      </div>
    </div>
  );
}
