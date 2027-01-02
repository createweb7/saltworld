'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Check, LogIn, Play, Square, XCircle, UserX, Loader2, Users, Calendar, PauseCircle, X, Sparkles, Copy, Zap } from 'lucide-react';
import AdminShell, { PageHeader, AdminSection } from '@/components/admin/shell';
import { cn } from '@/components/ss/utils';
import RescheduleDialog from '@/components/booking/RescheduleDialog';
import MoveNowDialog, { canOverride, movable } from '@/components/admin/move-now-dialog';
import HeldSessions from '@/components/admin/held-sessions';
import { sessionValues } from '@/lib/held-sessions';

async function fetchBooking(id) {
  const res = await fetch(`/api/admin/bookings/${id}`);
  if (!res.ok) throw new Error('failed');
  return res.json();
}

const ACTIONS = [
  { key: 'check-in', label: 'Check in',    icon: LogIn,   status: 'checked_in' },
  { key: 'start',    label: 'Start',       icon: Play,    status: 'in_session' },
  { key: 'complete', label: 'Complete',    icon: Check,   status: 'completed' },
  { key: 'no-show',  label: 'No-show',     icon: UserX,   status: 'no_show'   },
  { key: 'cancel',   label: 'Cancel',      icon: XCircle, status: 'cancelled' },
];

export default function BookingDetailClient({ user, id, back = null }) {
  const qc = useQueryClient();
  const { data: b, isLoading } = useQuery({ queryKey: ['booking', id], queryFn: () => fetchBooking(id) });
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [holdOpen, setHoldOpen] = useState(false);
  const [moveNowOpen, setMoveNowOpen] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['booking', id] });
  // Moving between linked bookings keeps the way back to the customer.
  const bookingHref = (bid) => `/admin/bookings/${bid}${back ? `?customer=${back.customerId}${back.tab ? `&tab=${back.tab}` : ''}` : ''}`;

  // Booked by mistake (e.g. wrong customer): cancel quietly — no wallet
  // refund, no held sessions back, no message; its coupons are removed.
  const markCreatedInError = async () => {
    const reason = prompt(`Mark ${b.ref} as created in error?\n\nThe booking is cancelled and its slot freed, but:\n• no wallet refund and no held sessions are given back\n• the customer is not messaged\n• coupons it earned are removed\n• membership sessions it used go back on the plan\n\nReason (e.g. booked for the wrong customer):`);
    if (reason === null) return;
    try {
      const res = await fetch(`/api/admin/bookings/${b.id}/created-in-error`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'failed');
      toast.success(`Marked as created in error${j.couponsRemovedInr ? ` · ₹${j.couponsRemovedInr} coupon removed` : ''}`);
      if (j.paidNotRefundedInr > 0) toast.warning(`₹${j.paidNotRefundedInr} was paid for this booking and has not been refunded — settle it with the guest separately.`, { duration: 10000 });
      qc.invalidateQueries({ queryKey: ['booking', id] });
    } catch (e) { toast.error(`Could not update: ${e.message}`); }
  };

  const doAction = async (key) => {
    try {
      const res = await fetch(`/api/admin/bookings/${b.id}/${key}`, { method: 'POST' });
      if (!res.ok) throw new Error('failed');
      toast.success(`Marked ${key.replace('-', ' ')}`);
      qc.invalidateQueries({ queryKey: ['booking', id] });
    } catch { toast.error('Could not update'); }
  };

  return (
    <AdminShell user={user} title={b ? `Booking ${b.ref}` : 'Booking'}
      actions={back ? (
        <div className="flex items-center gap-2">
          <Link href={`/admin/customers/${back.customerId}${back.tab && back.tab !== 'overview' ? `?tab=${back.tab}` : ''}`} className="h-8 px-3 rounded-md border border-border text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-muted"><ArrowLeft className="h-3 w-3" /> Back to {b?.contact?.name ? b.contact.name.split(' ')[0] : 'customer'}</Link>
          <Link href="/admin/bookings" className="h-8 px-3 rounded-md text-[12.5px] text-muted-foreground inline-flex items-center hover:bg-muted">All bookings</Link>
        </div>
      ) : <Link href="/admin/bookings" className="h-8 px-3 rounded-md border border-border text-[12.5px] inline-flex items-center gap-1.5 hover:bg-muted"><ArrowLeft className="h-3 w-3" /> Bookings</Link>}
    >
      {isLoading && <div className="text-center py-16"><Loader2 className="h-4 w-4 mx-auto animate-spin text-muted-foreground" /></div>}
      {b && (
        <>
          <PageHeader eyebrow="Booking" title={b.ref} subtitle={`${b.contact?.name || 'Guest'} · ${b.slotDate} · ${b.slotTime}`} />
          <AdminSection>
            {b.paymentFailed && b.status === 'cancelled' && (
              <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-2.5 text-[12.5px]">
                <span className="font-semibold text-red-700 dark:text-red-400">Payment failed</span>
                {' '}&mdash; {b.paymentFailureReason || 'Payment not completed'}{b.paymentFailedAt ? ` · ${new Date(b.paymentFailedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}.
                {' '}The slot was released. {b.contact?.phone ? <>Follow up: <a href={`tel:${b.contact.phone}`} className="underline underline-offset-2">{b.contact.phone}</a>.</> : null}
              </div>
            )}
            {b.carriedOverFrom && (
              <div className="mb-4 rounded-lg border border-blue-500/30 bg-blue-500/5 px-4 py-2.5 text-[12.5px]">
                Prepaid sessions carried over from{' '}
                <Link href={bookingHref(b.carriedOverFrom.bookingId)} className="font-mono font-semibold underline underline-offset-2">{b.carriedOverFrom.ref}</Link>
                {' '}&mdash; nothing to collect.
              </div>
            )}
            <div className="grid md:grid-cols-3 gap-4">
              <Card label="Customer" items={[
                ['Name',  b.customerId ? (
                  // Open this customer's page (Visits tab), e.g. to see their membership or wallet.
                  <Link href={`/admin/customers/${b.customerId}?tab=visits`} className="text-brand hover:underline inline-flex items-center gap-1">
                    {b.contact?.name || 'Customer'} <span aria-hidden="true">→</span>
                  </Link>
                ) : b.contact?.name],
                ['Phone', b.contact?.phone],
                ['Email', b.contact?.email],
              ]} />
              <Card label="Session" items={[
                ['Outcome', b.outcome],
                ['Therapy', b.therapy],
                ['Mode',    b.sessionMode === 'couple' ? 'Couple' : b.sessionMode === 'single' ? 'Solo' : '—'],
                ['Guests',  b.guests || 1],
                ...(b.children > 0 ? [['Children', b.children]] : []),
                ['Notes',   b.contact?.notes || '—'],
              ]} />
              <Card label="Payment" items={[
                ['Method', b.payment === 'carried-over' ? 'Prepaid (carried over)' : typeof b.payment === 'string' ? b.payment : b.payment?.method || '—'],
                ['Total',  b.total ? '₹' + b.total.toLocaleString('en-IN') : '—'],
                ['Status', (() => {
                  const label = b.createdInError ? 'created in error' : b.paymentFailed && b.status === 'cancelled' ? 'Payment failed' : b.status;
                  const cls = b.createdInError ? 'text-muted-foreground line-through' : ['cancelled', 'no_show'].includes(b.status) ? 'text-red-600 dark:text-red-400' : b.status === 'confirmed' ? 'text-emerald-600 dark:text-emerald-400' : '';
                  return <span className={cls}>{label}</span>;
                })()],
                ...(b.paidAtCounter ? [['Paid', `${'₹' + Number(b.paidAtCounter.amountInr || 0).toLocaleString('en-IN')} by ${String(b.paidAtCounter.method).toUpperCase()} · ${new Date(b.paidAtCounter.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`]] : []),
              ]} />
            </div>

            <MarkPaid booking={b} onChanged={() => qc.invalidateQueries({ queryKey: ['booking', id] })} />

            <div className="mt-6">
              <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-2">Actions</div>
              <div className="flex flex-wrap gap-2">
                {!['cancelled', 'completed', 'no_show'].includes(b.status) && (
                  <button onClick={() => setRescheduleOpen(true)}
                    className="h-9 px-3 rounded-md border border-border text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-muted transition-colors">
                    <Calendar className="h-3.5 w-3.5" /> Reschedule
                  </button>
                )}
                {canOverride(user) && movable(b) && (
                  <button onClick={() => setMoveNowOpen(true)}
                    className="h-9 px-3 rounded-md border border-border text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-muted transition-colors">
                    <Zap className="h-3.5 w-3.5" /> Move to now (Override)
                  </button>
                )}
                {!['cancelled', 'no_show'].includes(b.status) && (b.therapies || []).length > 1 && (
                  <button onClick={() => setHoldOpen(true)}
                    className="h-9 px-3 rounded-md border border-border text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-muted transition-colors">
                    <PauseCircle className="h-3.5 w-3.5" /> Hold unused sessions
                  </button>
                )}
                {ACTIONS.map((a) => (
                  <button key={a.key} onClick={() => doAction(a.key)}
                    className={cn(
                      'h-9 px-3 rounded-md border border-border text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-muted transition-colors',
                      b.status === a.status && 'bg-muted text-muted-foreground pointer-events-none'
                    )}>
                    <a.icon className="h-3.5 w-3.5" /> {a.label}
                  </button>
                ))}
                {!['cancelled', 'expired'].includes(b.status) && (
                  <button onClick={markCreatedInError}
                    className="h-9 px-3 rounded-md border border-red-500/40 text-red-600 text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-red-500/10 transition-colors">
                    <X className="h-3.5 w-3.5" /> Created in error
                  </button>
                )}
              </div>
              {b.staffOverride && (
                <div className="mt-3 rounded-md border border-border bg-muted/40 px-3 py-2 text-[12.5px]">
                  <b>Moved by manager override</b> — {new Date(b.staffOverride.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  {b.staffOverride.byName ? ` by ${b.staffOverride.byName}` : ''}: {b.staffOverride.from ? new Date(b.staffOverride.from).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '?'} → {new Date(b.staffOverride.to).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                  {b.staffOverride.roomReady ? ' · room marked ready' : ''}{b.staffOverride.reason ? ` · “${b.staffOverride.reason}”` : ''}{b.staffOverride.notified ? ' · guest messaged' : ' · guest not messaged'}.
                </div>
              )}
              {b.createdInError && (
                <div className="mt-3 rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2 text-[12.5px]">
                  <b>Created in error</b> — {new Date(b.createdInError.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  {b.createdInError.byName ? ` by ${b.createdInError.byName}` : ''}{b.createdInError.reason ? ` · “${b.createdInError.reason}”` : ''}.
                  {' '}No refund or held sessions were given back and the customer wasn&rsquo;t messaged.
                </div>
              )}
            </div>

            <SessionsList booking={b} />
            {['checked_in', 'in_session', 'completed'].includes(b.status) && <ComboUpgradeAdmin booking={b} onChanged={refresh} />}
            {(b.heldSessions || []).length > 0 && <HeldSessions booking={b} onChanged={refresh} bookingHref={bookingHref} />}

            <MembershipUpgradeAdmin booking={b} onChanged={refresh} />
            {!['cancelled', 'completed', 'no_show'].includes(b.status) && b.sessionMode !== 'couple' && (
              <ConvertToCoupleAdmin booking={b} onConverted={() => qc.invalidateQueries({ queryKey: ['booking', id] })} />
            )}
          </AdminSection>

          {holdOpen && <HoldDialog booking={b} onClose={() => setHoldOpen(false)} onDone={() => { setHoldOpen(false); refresh(); }} />}
          {moveNowOpen && (
            <MoveNowDialog booking={b} onClose={() => setMoveNowOpen(false)}
              onDone={() => { setMoveNowOpen(false); refresh(); }} />
          )}
          {rescheduleOpen && (
            <RescheduleDialog
              booking={b}
              basePath={`/api/admin/bookings/${b.id}`}
              onClose={() => setRescheduleOpen(false)}
              onSaved={() => {
                setRescheduleOpen(false);
                toast.success('Booking rescheduled');
                qc.invalidateQueries({ queryKey: ['booking', id] });
              }}
            />
          )}
        </>
      )}
    </AdminShell>
  );
}

// Staff-side Solo -> Couple conversion — same date/time, price difference
// charged online (same quote/order/verify flow as the customer's account
// page; only the auth + endpoint prefix differ). Renders nothing when the
// booking isn't actually eligible (no session-mode-priced therapy, already
// Couple, or membership-covered).
function ConvertToCoupleAdmin({ booking, onConverted }) {
  const [quote, setQuote]   = useState(undefined); // undefined = loading
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let ok = true;
    fetch(`/api/admin/bookings/${booking.id}/session-mode-quote`)
      .then((r) => r.json())
      .then((d) => { if (ok) setQuote(d); })
      .catch(() => { if (ok) setQuote({ eligible: false }); });
    return () => { ok = false; };
  }, [booking.id]);

  const pay = async () => {
    setPaying(true);
    try {
      const orderRes = await fetch(`/api/admin/bookings/${booking.id}/session-mode/order`, { method: 'POST' });
      const orderJson = await orderRes.json();
      if (!orderRes.ok) throw new Error(orderJson.error || 'order_failed');
      if (typeof window.Razorpay !== 'function') throw new Error('checkout_not_ready');

      const rzp = new window.Razorpay({
        key: orderJson.keyId,
        amount: orderJson.order.amount,
        currency: orderJson.order.currency,
        order_id: orderJson.order.id,
        name: 'Salt World',
        description: `Convert ${booking.ref} to Couple`,
        prefill: { name: booking.contact?.name || '', email: booking.contact?.email || '', contact: booking.contact?.phone || '' },
        theme: { color: '#0f4c3a' },
        handler: async (response) => {
          try {
            const res = await fetch(`/api/admin/bookings/${booking.id}/session-mode/verify`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const j = await res.json();
            if (!res.ok) throw new Error(j.error || 'verify_failed');
            toast.success('Converted to Couple');
            onConverted();
          } catch (e) {
            toast.error(e.message === 'conversion_failed_after_payment'
              ? 'Paid, but this slot can no longer run as Couple (e.g. no couple tank free). Resolve manually — payment is on file.'
              : 'Payment succeeded but activation failed — resolve manually with the payment ID.');
          } finally { setPaying(false); }
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rzp.on('payment.failed', () => { toast.error('Payment failed.'); setPaying(false); });
      rzp.open();
    } catch (e) {
      toast.error('Could not start payment.');
      setPaying(false);
    }
  };

  if (!quote?.eligible) return null;

  return (
    <div className="mt-6">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-2">Convert to Couple</div>
      <button onClick={pay} disabled={paying}
        className="h-9 px-3 rounded-md border border-border text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-muted transition-colors disabled:opacity-40">
        {paying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Users className="h-3.5 w-3.5" />}
        {paying ? 'Processing…' : `Collect +₹${quote.diffInr.toLocaleString('en-IN')} & convert`}
      </button>
      <div className="mt-1.5 text-[11px] text-muted-foreground">Opens Razorpay Checkout for the price difference — same date & time.</div>
    </div>
  );
}

// Post-session combo upgrade at the counter (lib/combo-upgrade.js). Shown
// once the guest has checked in; open for 24 hours after the session.
const COMBO_NAMES = { 'salt-therapy': 'Salt Cave', 'float-therapy': 'Float', 'infrared-sauna': 'Infrared Sauna', 'cold-plunge': 'Ice Cold Plunge', 'red-light-therapy': 'Red Light' };
const comboLabel = (o) => o.slugs.map((sl) => (sl === 'float-therapy' && o.floatDurationMin ? `Float ${o.floatDurationMin}` : COMBO_NAMES[sl] || sl)).join(' + ');
const fmtWhen = (iso) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

function ComboUpgradeAdmin({ booking: b, onChanged }) {
  const [data, setData] = useState(null);
  const [key, setKey] = useState(null);
  const [method, setMethod] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => fetch(`/api/admin/bookings/${b.id}/combo-upgrade`).then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => setData(null));
  useEffect(() => { load(); }, [b.id, b.status, b.updatedAt]);

  if (!data) return null;
  if (data.upgrade) {
    const u = data.upgrade;
    return (
      <div className="mt-6 rounded-lg border border-border px-4 py-3 text-[13px]">
        <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-1">Combo upgrade</div>
        Upgraded to <b>{comboLabel(u)}</b> on {fmtWhen(u.at)} · {inr(u.payInr)} paid {u.provider === 'razorpay' ? 'online by the guest' : `by ${u.method?.toUpperCase()}`}.
        <span className="block text-[11.5px] text-muted-foreground mt-0.5">The added therapies are under Held sessions below: tick them and Rebook to give them a time.</span>
      </div>
    );
  }
  if (!data.eligible || !data.options?.length) return null;
  const opt = data.options.find((o) => o.key === key);
  const payAtVisit = b.payment === 'at-visit' && b.paymentStatus !== 'paid';

  const confirm = async () => {
    if (!opt || !method) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}/combo-upgrade`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: opt.key, method }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'failed');
      toast.success(`Upgraded to ${comboLabel(opt)}. Rebook the added therapies below.`);
      setKey(null); setMethod(null);
      onChanged();
    } catch (e) {
      toast.error(e.message === 'window_closed' ? 'The 24-hour upgrade window has closed.' : 'Could not upgrade this booking.');
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" /> Upgrade to combo
        </div>
        <div className="text-[11.5px] text-muted-foreground">
          Open until {fmtWhen(data.window.deadline)}
          {data.offerSentAt && <> · WhatsApp offer sent {fmtWhen(data.offerSentAt)}</>}
          <button onClick={() => navigator.clipboard.writeText(data.link).then(() => toast.success('Guest link copied'))}
            className="ml-2 inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground"><Copy className="h-3 w-3" /> Copy guest link</button>
        </div>
      </div>
      <div className="rounded-lg border border-border divide-y divide-border max-h-[320px] overflow-auto">
        {data.options.map((o) => (
          <label key={o.key} className={cn('flex items-center gap-3 px-4 py-2.5 text-[13px] cursor-pointer', key === o.key && 'bg-muted')}>
            <input type="radio" name="combo" checked={key === o.key} onChange={() => setKey(o.key)} className="h-4 w-4" />
            <span className="flex-1 min-w-0">
              <span className="font-medium">{comboLabel(o)}</span>
              <span className="block text-[11px] text-muted-foreground">
                Combo {inr(o.comboPriceInr)} − already {inr(o.paidInr)}{o.separateInr ? ` · adds ${inr(o.separateInr)} of therapies` : ''}
              </span>
            </span>
            <span className="font-mono text-[13px] font-semibold">+{inr(o.payInr)}</span>
          </label>
        ))}
      </div>
      {opt && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12.5px]">Collect <b>{inr(opt.payInr)}</b> by</span>
          {['cash', 'card', 'upi'].map((m) => (
            <button key={m} onClick={() => setMethod(m)}
              className={cn('h-8 px-3 rounded-md border text-[12.5px] font-medium', method === m ? 'border-foreground bg-foreground text-background' : 'border-border hover:bg-muted')}>
              {m.toUpperCase()}
            </button>
          ))}
          <button onClick={confirm} disabled={!method || busy}
            className="h-8 px-3 rounded-md bg-brand text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-40">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Paid, upgrade
          </button>
        </div>
      )}
      {payAtVisit && (
        <div className="mt-2 text-[11.5px] text-muted-foreground">This booking is pay at visit: if the guest hasn't paid its {inr(b.total)} yet, collect that too.</div>
      )}
    </div>
  );
}

// Therapy names from the catalogue, for bookings whose lines carry no label.
function useTherapyNames() {
  const { data } = useQuery({ queryKey: ['therapy-names'], staleTime: 600000,
    queryFn: () => fetch('/api/therapies').then((r) => (r.ok ? r.json() : [])) });
  return Object.fromEntries((data || []).map((t) => [t.slug, t.name]));
}

const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const istTime = (iso) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(11, 16);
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

// The sessions still on this booking, with their times.
function SessionsList({ booking: b }) {
  const names = useTherapyNames();
  const items = b.therapies || [];
  if (!items.length) return null;
  return (
    <div className="mt-6">
      <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-2">Sessions</div>
      <div className="rounded-lg border border-border divide-y divide-border">
        {items.map((t) => {
          const legs = (b.schedule || []).filter((s) => s.therapySlug === t.slug);
          return (
            <div key={t.slug} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
              <span className="font-medium">{t.label || names[t.slug] || t.slug}</span>
              <span className="font-mono text-[12px] text-muted-foreground">
                {legs[0] ? `${istTime(legs[0].from)} – ${istTime(legs[0].to)}` : '—'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Guest leaves part of the package for another day: pick the sessions they
// didn't take. Their rooms are freed; they can be rebooked or refunded later.
function HoldDialog({ booking: b, onClose, onDone }) {
  const names = useTherapyNames();
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const therapies = b.therapies || [];
  const values = sessionValues(b, therapies.map((t) => t.slug));
  const toggle = (slug) => setSel((cur) => (cur.includes(slug) ? cur.filter((x) => x !== slug) : [...cur, slug]));
  const tooMany = sel.length >= therapies.length;
  const save = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}/hold`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slugs: sel }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || j.error || 'failed');
      toast.success(`${sel.length} session${sel.length === 1 ? '' : 's'} held`);
      onDone();
    } catch (e) { toast.error(String(e.message)); setBusy(false); }
  };
  return (
    <Overlay onClose={onClose}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">Hold unused sessions</div>
          <h2 className="mt-1 font-serif text-2xl">Which sessions weren&rsquo;t taken?</h2>
        </div>
        <button onClick={onClose} aria-label="Close" className="h-8 w-8 rounded-full hover:bg-muted inline-flex items-center justify-center"><X className="h-4 w-4" /></button>
      </div>
      <p className="mt-2 text-[12.5px] text-muted-foreground leading-[1.5]">
        The rooms for these sessions are freed now. They stay prepaid on this booking and can be rebooked on any date until {fmtDay(new Date(new Date(b.createdAt).setFullYear(new Date(b.createdAt).getFullYear() + 1)))}, or refunded to the wallet.
      </p>
      <div className="mt-4 rounded-lg border border-border divide-y divide-border">
        {therapies.map((t) => (
          <label key={t.slug} className="flex items-center gap-3 px-4 py-2.5 text-[13px] cursor-pointer">
            <input type="checkbox" checked={sel.includes(t.slug)} onChange={() => toggle(t.slug)} className="h-4 w-4" />
            <span className="flex-1 font-medium">{t.label || names[t.slug] || t.slug}</span>
            <span className="font-mono text-[12px] text-muted-foreground">{inr(values[t.slug])}</span>
          </label>
        ))}
      </div>
      {tooMany && <div className="mt-2 text-[12px] text-red-600">Keep at least one session &mdash; to move the whole booking, use Reschedule.</div>}
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className="h-9 px-3 rounded-md text-[12.5px] font-medium border border-border hover:bg-muted">Cancel</button>
        <button onClick={save} disabled={busy || !sel.length || tooMany} className="h-9 px-3 rounded-md text-[12.5px] font-semibold bg-foreground text-background disabled:opacity-40">
          {busy ? 'Saving…' : `Hold ${sel.length || ''} session${sel.length === 1 ? '' : 's'}`}
        </button>
      </div>
    </Overlay>
  );
}

function Card({ label, items }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">{label}</div>
      <dl className="mt-3 space-y-2">
        {items.map(([k, v]) => (
          <div key={k} className="flex items-start gap-3 text-[13px]">
            <dt className="w-20 text-muted-foreground">{k}</dt>
            <dd className="flex-1 min-w-0 font-medium">{v || '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Pay-at-visit booking: staff record that the guest has paid at the counter.
// Once marked, a cancellation refunds the amount to the guest's wallet.
// Upgrade this visit to a session-pack membership at the counter: collect the
// plan price less what was paid for this booking; this visit is session 1.
function MembershipUpgradeAdmin({ booking: b, onChanged }) {
  const { data: q, refetch } = useQuery({
    queryKey: ['booking-membership-upgrade', b.id, b.payment, b.status],
    queryFn: async () => (await fetch(`/api/admin/bookings/${b.id}/membership-upgrade`)).json(),
  });
  const [planId, setPlanId] = useState(null);
  const [method, setMethod] = useState(null);
  const [busy, setBusy] = useState(false);
  if (b.membershipUpgrade) {
    const u = b.membershipUpgrade;
    return (
      <div className="mt-6">
        <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-2">Upgraded to membership</div>
        <div className="text-[12.5px]">
          {u.planName} — collected ₹{Number(u.collectedInr || 0).toLocaleString('en-IN')}{u.method ? ` by ${String(u.method).toUpperCase()}` : ''}
          {u.paidBeforeInr ? ` (₹${Number(u.paidBeforeInr).toLocaleString('en-IN')} already paid for this visit counted)` : ''}. This visit used 1 session.
        </div>
      </div>
    );
  }
  const options = q?.ok ? q.options || [] : [];
  if (!options.length) return null;
  const pick = options.find((o) => o.planId === planId) || null;
  const save = async () => {
    if (!pick || !method) return;
    if (!confirm(`Create "${pick.name}" for this customer, collect ₹${pick.collectInr.toLocaleString('en-IN')} by ${method.toUpperCase()}, and use this visit as session 1?`)) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}/membership-upgrade`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ planId: pick.planId, method }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'failed');
      toast.success(`Upgraded to ${pick.name} — ${pick.sessions - 1} sessions left`);
      setPlanId(null); setMethod(null);
      onChanged(); refetch();
    } catch (e) {
      toast.error(`Could not upgrade: ${e.message}`);
    } finally { setBusy(false); }
  };
  return (
    <div className="mt-6">
      <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-2">Upgrade to membership</div>
      <div className="rounded-lg border border-border divide-y divide-border">
        {options.map((o) => (
          <label key={o.planId} className={cn('flex items-center gap-3 px-3 py-2.5 cursor-pointer', planId === o.planId ? 'bg-brand-soft' : 'hover:bg-muted/40')}>
            <input type="radio" name="mu-plan" checked={planId === o.planId} onChange={() => setPlanId(o.planId)} />
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium">{o.name}</div>
              <div className="text-[11.5px] text-muted-foreground">
                Plan ₹{o.priceInr.toLocaleString('en-IN')}{o.paidInr ? ` − ₹${o.paidInr.toLocaleString('en-IN')} already paid` : ''} · this visit is session 1, {o.sessions - 1} left after
              </div>
            </div>
            <div className="font-mono text-[13px] font-semibold">₹{o.collectInr.toLocaleString('en-IN')}</div>
          </label>
        ))}
      </div>
      {pick && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12.5px]">Collect <b>₹{pick.collectInr.toLocaleString('en-IN')}</b> by</span>
          {['cash', 'card', 'upi'].map((m) => (
            <button key={m} onClick={() => setMethod(m)}
              className={cn('h-8 px-3 rounded-md border text-[12.5px] font-medium', method === m ? 'border-foreground bg-foreground text-background' : 'border-border hover:bg-muted')}>
              {m.toUpperCase()}
            </button>
          ))}
          <button onClick={save} disabled={!method || busy}
            className="h-8 px-3 rounded-md bg-brand text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-40">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Create membership
          </button>
        </div>
      )}
      <div className="mt-1.5 text-[11.5px] text-muted-foreground">
        {q?.paidInr ? `What the guest already paid for this visit (₹${q.paidInr.toLocaleString('en-IN')}) counts toward the plan.` : 'This visit isn’t paid yet, so the full plan price is collected — it covers this visit too.'}
      </div>
    </div>
  );
}

function MarkPaid({ booking: b, onChanged }) {
  const [method, setMethod] = useState(null);
  const [busy, setBusy] = useState(false);
  if (b.payment !== 'at-visit' || b.paymentStatus === 'paid' || !(b.total > 0)) return null;
  if (['cancelled', 'expired', 'payment_failed'].includes(b.status)) return null;
  const save = async () => {
    if (!method) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}/mark-paid`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ method }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'failed');
      toast.success(`Marked as paid by ${method.toUpperCase()}`);
      setMethod(null);
      onChanged();
    } catch (e) {
      toast.error(e.message === 'already_paid' ? 'This booking is already marked as paid.' : 'Could not mark as paid.');
    } finally { setBusy(false); }
  };
  return (
    <div className="mt-6">
      <div className="text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold mb-2">Payment at the counter</div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12.5px]">Guest paid <b>₹{b.total.toLocaleString('en-IN')}</b> by</span>
        {['cash', 'card', 'upi'].map((m) => (
          <button key={m} onClick={() => setMethod(m)}
            className={cn('h-8 px-3 rounded-md border text-[12.5px] font-medium', method === m ? 'border-foreground bg-foreground text-background' : 'border-border hover:bg-muted')}>
            {m.toUpperCase()}
          </button>
        ))}
        <button onClick={save} disabled={!method || busy}
          className="h-8 px-3 rounded-md bg-brand text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-40">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Mark as paid
        </button>
      </div>
      <div className="mt-1.5 text-[11.5px] text-muted-foreground">Only once the money is received. If the booking is cancelled later, this amount goes to the guest's wallet.</div>
    </div>
  );
}
