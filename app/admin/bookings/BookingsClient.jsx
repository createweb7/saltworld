'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Search, Calendar as CalIcon, ArrowRight, Loader2, Download, Plus } from 'lucide-react';
import AdminShell, { PageHeader, AdminSection } from '@/components/admin/shell';
import { cn } from '@/components/ss/utils';
import { formatDate, formatTime, rangeFromChip } from '@/lib/date';
import AbandonedCheckouts, { fetchAbandonedCheckouts } from './AbandonedCheckouts';

const STATUSES = [
  { key: '',                label: 'All'             },
  { key: 'payment_pending',  label: 'Booking in progress'},
  { key: 'confirmed',   label: 'Confirmed'   },
  { key: 'checked_in',  label: 'Checked in'  },
  { key: 'in_session',  label: 'In session'  },
  { key: 'completed',   label: 'Completed'   },
  { key: 'no_show',     label: 'No-show'     },
  { key: 'cancelled',   label: 'Cancelled'   },
  // Not a status: online bookings whose payment never went through.
  { key: 'payment_failed', label: 'Payment failed' },
  // Not a status: bookings with unused sessions still waiting to be rebooked.
  { key: 'held',        label: 'Held sessions' },
  // Not bookings at all: left at the Confirm step without paying (no slot held).
  { key: 'abandoned',   label: 'Abandoned checkout' },
];

const DATE_CHIPS = [
  { key: '',         label: 'All time'  },
  { key: 'today',    label: 'Today'     },
  { key: 'tomorrow', label: 'Tomorrow'  },
  { key: 'week',     label: 'This week' },
  { key: 'month',    label: 'This month'},
  { key: 'custom',   label: 'Custom…'   },
];

async function fetchBookings({ q, status, from, to }) {
  const params = new URLSearchParams();
  if (q)      params.set('q', q);
  if (status === 'held') params.set('held', '1');
  else if (status) params.set('status', status);
  if (from)   params.set('from', from);
  if (to)     params.set('to', to);
  const res = await fetch(`/api/admin/bookings?${params}`);
  if (!res.ok) throw new Error('failed');
  return res.json();
}

export default function BookingsClient({ user }) {
  const [q, setQ]             = useState('');
  const [status, setStatus]   = useState('');
  const [dateChip, setDateChip] = useState('');
  const [customRange, setCustomRange] = useState({ from: '', to: '' });

  const { from, to } = useMemo(() => {
    if (dateChip === 'custom') return {
      from: customRange.from ? new Date(customRange.from + 'T00:00:00').toISOString() : '',
      to:   customRange.to   ? new Date(customRange.to   + 'T23:59:59.999').toISOString() : '',
    };
    const r = rangeFromChip(dateChip);
    return { from: r?.from || '', to: r?.to || '' };
  }, [dateChip, customRange]);

  const { data = [], isLoading } = useQuery({
    queryKey: ['bookings', q, status, from, to],
    queryFn: () => fetchBookings({ q, status, from, to }),
    enabled: status !== 'abandoned',
  });
  // Badge on the "Abandoned checkout" chip: ones nobody has followed up yet.
  const { data: abandoned = [] } = useQuery({
    queryKey: ['abandoned-checkouts'],
    queryFn: fetchAbandonedCheckouts,
    retry: false,
  });
  const abandonedOpen = abandoned.filter((a) => a.status === 'open').length;

  const exportCsv = () => {
    const rows = [
      ['Ref', 'Customer', 'Phone', 'Email', 'Date', 'Time', 'Outcome', 'Therapy', 'Total (INR)', 'Payment', 'Status', 'Created'],
      ...data.map((b) => [
        b.ref || '',
        b.contact?.name  || '',
        b.contact?.phone || '',
        b.contact?.email || '',
        b.slotDate || '',
        b.slotTime || '',
        b.outcomeLabel || b.outcome || '',
        b.therapyLabel || b.therapy || '',
        b.total || 0,
        b.payment === 'online' ? (['paid', 'captured'].includes(b.paymentStatus) ? 'Paid online' : 'Payment incomplete') : b.payment === 'membership' ? 'Membership' : 'Pay at visit',
        b.status || '',
        formatDate(b.createdAt),
      ]),
    ];
    const csv = rows.map((r) => r.map((cell) => {
      const s = String(cell ?? '').replace(/"/g, '""');
      return /[",\n]/.test(s) ? `"${s}"` : s;
    }).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `bookings-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
  };

  return (
    <AdminShell
      user={user}
      title="Bookings"
      actions={
        <>
          <button
            onClick={exportCsv}
            disabled={data.length === 0}
            className="h-8 px-3 rounded-md border border-border text-[12.5px] font-medium hover:bg-muted inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Export the currently-filtered rows to CSV"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <Link href="/admin/bookings/new"
            className="h-8 px-3 rounded-md bg-foreground text-background text-[12.5px] font-semibold hover:bg-foreground/90 inline-flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New booking
          </Link>
          <Link href="/admin/bookings/calendar" className="h-8 px-3 rounded-md border border-border text-[12.5px] font-medium hover:bg-muted inline-flex items-center gap-1.5">
            <CalIcon className="h-3.5 w-3.5" /> Calendar
          </Link>
        </>
      }
    >
      <PageHeader eyebrow="Operations" title="Bookings" subtitle="Search, filter and open any booking. Export the filtered result to CSV for spreadsheets." />
      <AdminSection>
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <div className="relative flex-1 max-w-md min-w-[220px]">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ref, name, phone…"
              className="w-full h-9 pl-9 pr-3 rounded-md border border-input bg-background text-[13px] focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <div className="flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5 flex-wrap">
            {STATUSES.map((s) => (
              <button key={s.key || 'all'} onClick={() => setStatus(s.key)}
                className={cn('h-7 px-2.5 rounded-[5px] text-[11.5px] font-medium transition-colors',
                  status === s.key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground hover:bg-muted')}>
                {s.label}
                {s.key === 'abandoned' && abandonedOpen > 0 && (
                  <span className="ml-1.5 inline-flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-amber-500 text-white text-[10px] font-bold">{abandonedOpen}</span>
                )}
              </button>
            ))}
          </div>
          {status !== 'abandoned' && <div className="text-[12px] text-muted-foreground ml-auto">{data.length} result{data.length === 1 ? '' : 's'}</div>}
        </div>

        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <div className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mr-1">Date</div>
          <div className="flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5 flex-wrap">
            {DATE_CHIPS.map((c) => (
              <button
                key={c.key || 'all-time'}
                onClick={() => setDateChip(c.key)}
                className={cn('h-7 px-2.5 rounded-[5px] text-[11.5px] font-medium transition-colors',
                  dateChip === c.key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground hover:bg-muted')}
              >
                {c.label}
              </button>
            ))}
          </div>
          {dateChip === 'custom' && (
            <div className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5">
              <input type="date" value={customRange.from} onChange={(e) => setCustomRange({ ...customRange, from: e.target.value })} className="h-7 px-1 bg-transparent text-[12px] focus:outline-none" />
              <span className="text-muted-foreground text-[12px]">→</span>
              <input type="date" value={customRange.to} onChange={(e) => setCustomRange({ ...customRange, to: e.target.value })} className="h-7 px-1 bg-transparent text-[12px] focus:outline-none" />
            </div>
          )}
        </div>

        {status === 'abandoned' ? <AbandonedCheckouts q={q} /> : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-muted/40">
              <tr className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground font-semibold">
                <th className="px-4 py-2.5">Ref</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">When</th>
                <th className="px-4 py-2.5">Therapy / Outcome</th>
                <th className="px-4 py-2.5">Total</th>
                <th className="px-4 py-2.5">Payment</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={8} className="px-4 py-10 text-center"><Loader2 className="h-4 w-4 mx-auto animate-spin text-muted-foreground" /></td></tr>
              )}
              {!isLoading && data.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-16 text-center text-[12.5px] text-muted-foreground">No bookings match this filter.</td></tr>
              )}
              {data.map((b) => (
                <tr key={b.id || b.ref} className="border-t border-border hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-mono text-[12.5px]">{b.ref}</td>
                  <td className="px-4 py-3">
                    <div className="text-[13px] font-medium">{b.contact?.name || 'Guest'}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{b.contact?.phone || b.contact?.email || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-muted-foreground">
                    <div>{b.slotDate || '—'}</div>
                    <div className="text-[11px] mt-0.5">{b.slotTime || ''}</div>
                  </td>
                  <td className="px-4 py-3 text-[12.5px]">
                    <div>{b.therapyLabel || b.therapy || b.outcomeLabel || b.outcome || '—'}</div>
                    {(() => {
                      const n = (b.heldSessions || []).filter((h) => h.status === 'held' && new Date(h.expiresAt) >= new Date()).length;
                      return n > 0 ? <div className="mt-1 inline-flex h-5 px-2 items-center rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10.5px] font-semibold">{n} held</div> : null;
                    })()}
                    {b.resourceName && <div className="text-[11px] text-muted-foreground mt-0.5">{b.resourceName}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12.5px]">{b.total ? '₹' + b.total.toLocaleString('en-IN') : '—'}</td>
                  <td className="px-4 py-3"><PaymentPill booking={b} /></td>
                  <td className="px-4 py-3"><StatusPill status={b.createdInError ? 'created_in_error' : b.paymentFailed && b.status === 'cancelled' ? 'payment_failed' : b.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/bookings/${b.id || b.ref}`} className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground">
                      Open <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </AdminSection>
    </AdminShell>
  );
}

function StatusPill({ status }) {
  const map = {
    payment_pending: ['Booking in progress', 'bg-orange-500/10 text-orange-700 dark:text-orange-400'],
    confirmed:   ['Confirmed', 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'],
    booked:      ['Booked',    'bg-blue-500/10 text-blue-700 dark:text-blue-400'],
    checked_in:  ['Checked in','bg-amber-500/10 text-amber-700 dark:text-amber-400'],
    in_session:  ['In session','bg-purple-500/10 text-purple-700 dark:text-purple-400'],
    completed:   ['Done',      'bg-muted text-muted-foreground'],
    no_show:     ['No-show',   'bg-red-500/10 text-red-600 dark:text-red-400'],
    cancelled:   ['Cancelled', 'bg-red-500/10 text-red-600 dark:text-red-400'],
    payment_failed: ['Payment failed', 'bg-red-500/10 text-red-600 dark:text-red-400'],
    created_in_error: ['Created in error', 'bg-muted text-muted-foreground line-through decoration-1'],
  };
  const [label, cls] = map[status] || ['—', 'bg-muted text-muted-foreground'];
  return <span className={cn('inline-flex items-center h-5 px-2 rounded-full text-[10.5px] font-semibold', cls)}>{label}</span>;
}

// Distinguishes a genuinely settled payment from a booking record that
// exists but was never actually paid for — e.g. a customer who started
// Razorpay checkout (creating the booking) and then abandoned the payment
// modal. The booking row itself looks identical to a paid one without this.
function PaymentPill({ booking: b }) {
  let label, cls;
  if (b.payment === 'membership') {
    [label, cls] = ['Membership', 'bg-blue-500/10 text-blue-700 dark:text-blue-400'];
  } else if (b.payment === 'online') {
    [label, cls] = ['paid', 'captured'].includes(b.paymentStatus)
      ? ['Paid online', 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400']
      : ['Payment incomplete', 'bg-red-500/10 text-red-600 dark:text-red-400'];
  } else if (b.payment === 'carried-over') {
    [label, cls] = ['Prepaid (carried over)', 'bg-blue-500/10 text-blue-700 dark:text-blue-400'];
  } else if (b.payment === 'at-visit' && b.paymentStatus === 'paid') {
    [label, cls] = [`Paid by ${(b.paidAtCounter?.method || 'counter').toUpperCase()}`, 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'];
  } else if (b.payment === 'at-visit') {
    [label, cls] = ['Pay at visit', 'bg-muted text-muted-foreground'];
  } else {
    [label, cls] = ['—', 'bg-muted text-muted-foreground'];
  }
  return <span className={cn('inline-flex items-center h-5 px-2 rounded-full text-[10.5px] font-semibold', cls)}>{label}</span>;
}
