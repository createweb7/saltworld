'use client';

// Admin → Bookings → "Abandoned checkout": guests who filled in everything
// up to the Confirm step but never pressed Pay & confirm (no booking, no slot
// held). Reception can call / WhatsApp them and mark the row.
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, MessageCircle, Phone } from 'lucide-react';
import { cn } from '@/components/ss/utils';
import { formatRelative } from '@/lib/date';

const LABEL = { open: 'Not followed up', contacted: 'Contacted', recovered: 'Booked', dismissed: 'Dismissed' };
const TONE = {
  open: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  contacted: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
  recovered: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  dismissed: 'bg-muted text-muted-foreground',
};
const btn = 'h-7 px-2 rounded-md border border-border text-[11.5px] font-medium hover:bg-muted inline-flex items-center gap-1';

const when = (iso) => iso ? new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '—';

export async function fetchAbandonedCheckouts() {
  const r = await fetch('/api/admin/abandoned-checkouts');
  if (!r.ok) throw new Error(r.status === 403 ? 'Your role can’t view these.' : 'Could not load. Please refresh.');
  return r.json();
}

export default function AbandonedCheckouts({ q = '' }) {
  const query = useQuery({ queryKey: ['abandoned-checkouts'], queryFn: fetchAbandonedCheckouts });
  const needle = q.trim().toLowerCase();
  const rows = (query.data || []).filter((r) => !needle || [r.name, r.phone, r.email, r.summary].some((v) => String(v || '').toLowerCase().includes(needle)));

  const mark = async (id, status) => {
    const r = await fetch(`/api/admin/abandoned-checkouts/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    if (!r.ok) { toast.error('Could not save'); return; }
    await query.refetch();
    toast.success(`Marked as ${LABEL[status].toLowerCase()}`);
  };

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <p className="px-4 py-2.5 text-[12px] text-muted-foreground border-b border-border bg-muted/20">
        Guests who reached the Confirm step but didn&rsquo;t press Pay &amp; confirm. No booking was made and the slot wasn&rsquo;t held. Rows turn &ldquo;Booked&rdquo; on their own when the guest books.
      </p>
      <table className="w-full text-left">
        <thead className="bg-muted/40">
          <tr className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground font-semibold">
            <th className="px-4 py-2.5">Guest</th>
            <th className="px-4 py-2.5">Wanted</th>
            <th className="px-4 py-2.5">Total</th>
            <th className="px-4 py-2.5">Left</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody>
          {query.isLoading && <tr><td colSpan={6} className="px-4 py-10 text-center"><Loader2 className="h-4 w-4 mx-auto animate-spin text-muted-foreground" /></td></tr>}
          {query.error && <tr><td colSpan={6} className="px-4 py-10 text-center text-[12.5px] text-red-700">{query.error.message}</td></tr>}
          {!query.isLoading && !query.error && rows.length === 0 && (
            <tr><td colSpan={6} className="px-4 py-16 text-center text-[12.5px] text-muted-foreground">No abandoned checkouts.</td></tr>
          )}
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-border align-top">
              <td className="px-4 py-3">
                <div className="text-[13px] font-medium">{r.name || 'Guest'}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5 break-all">{r.phone || r.email || '—'}</div>
              </td>
              <td className="px-4 py-3 text-[12.5px]">
                <div>{r.summary || '—'}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{when(r.startAt)}</div>
              </td>
              <td className="px-4 py-3 font-mono text-[12.5px]">{r.total ? `₹${Number(r.total).toLocaleString('en-IN')}` : '—'}</td>
              <td className="px-4 py-3 text-[12px] text-muted-foreground">{formatRelative(r.updatedAt)}</td>
              <td className="px-4 py-3">
                <span className={cn('inline-flex h-5 px-2 items-center rounded-full text-[10.5px] font-semibold whitespace-nowrap', TONE[r.status] || TONE.open)}>{LABEL[r.status] || r.status}</span>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap justify-end gap-1.5">
                  {r.phone && <a className={btn} href={`tel:${r.phone}`}><Phone className="h-3 w-3" /> Call</a>}
                  {r.phone && <a className={btn} href={`https://wa.me/${r.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><MessageCircle className="h-3 w-3" /> WhatsApp</a>}
                  {r.status === 'open' && <button type="button" className={btn} onClick={() => mark(r.id, 'contacted')}>Mark contacted</button>}
                  {(r.status === 'open' || r.status === 'contacted') && <button type="button" className={btn} onClick={() => mark(r.id, 'dismissed')}>Dismiss</button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
