'use client';

// One header cart for both: shop items (localStorage, lib/product-cart)
// and the signed-in customer's unpaid booking hold. Badge = items + hold.
//
// Header "cart" affordance — always visible, like a normal e-commerce
// cart icon, so it reads as a stable part of the nav rather than a
// surprise. It only badges up when the signed-in customer has an unpaid
// booking (status: payment_pending), making that hold visible
// instead of it silently sitting there and colliding with the customer's
// next attempt as a confusing slot-conflict error — see the resume-
// payment flow this dropdown drives (reuses the SAME booking id for
// checkout, never creates a duplicate).

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ShoppingCart, X, Clock, ArrowRight, Package } from 'lucide-react';
import { getCart, cartCount } from '@/lib/product-cart';
import { readCheckoutDraft, CHECKOUT_DRAFT_KEY, CHECKOUT_DRAFT_EVENT } from '@/lib/checkout-draft';
import { cn } from '@/lib/utils';

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.Razorpay) return resolve();
    const existing = document.getElementById('razorpay-checkout-js');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Could not load payment gateway.')));
      return;
    }
    const s = document.createElement('script');
    s.id = 'razorpay-checkout-js';
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load payment gateway.'));
    document.body.appendChild(s);
  });
}

export default function CartWidget({ inverted = false }) {
  const [pending, setPending] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [items, setItems] = useState(0);
  const [draft, setDraft] = useState(null); // abandoned checkout (no booking yet)
  const ref = useRef(null);

  useEffect(() => {
    const load = () => setDraft(readCheckoutDraft());
    load();
    window.addEventListener(CHECKOUT_DRAFT_EVENT, load);
    window.addEventListener('storage', load);
    window.addEventListener('focus', load);
    return () => {
      window.removeEventListener(CHECKOUT_DRAFT_EVENT, load);
      window.removeEventListener('storage', load);
      window.removeEventListener('focus', load);
    };
  }, []);
  // An unpaid booking supersedes the draft it came from.
  const showDraft = !pending && draft;
  const dropDraft = () => {
    if (draft?.id) fetch(`/api/bookings/checkout-draft/${draft.id}`, { method: 'DELETE' }).catch(() => {});
    try { localStorage.removeItem(CHECKOUT_DRAFT_KEY); } catch {}
    setDraft(null);
  };
  const draftWhen = showDraft
    ? new Date(draft.startAt).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
    : '';
  const resumeHref = showDraft ? `/book?${new URLSearchParams([...new URLSearchParams(draft.entry || ''), ['resume', 'checkout']]).toString()}` : '/book';

  useEffect(() => {
    setItems(cartCount(getCart()));
    const onChange = (e) => setItems(cartCount(e?.detail || getCart()));
    window.addEventListener('sw-cart-change', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('sw-cart-change', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);

  const badge = items + (pending || showDraft ? 1 : 0);
  const heldUntil = pending?.expiresAt
    ? new Date(pending.expiresAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
    : null;

  const refresh = () => {
    fetch('/api/bookings/pending')
      .then((r) => r.ok ? r.json() : null)
      .then((d) => setPending(d?.booking || null))
      .catch(() => {});
  };

  useEffect(() => {
    refresh();
    // Re-check when the customer comes back to the tab — this is exactly
    // the "left mid-checkout, came back later" case the badge exists for.
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    const interval = setInterval(refresh, 60000);
    return () => { window.removeEventListener('focus', onFocus); clearInterval(interval); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey  = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const payNow = async () => {
    setBusy(true); setError(null);
    try {
      await loadRazorpayScript();
      const statusRes = await fetch('/api/payments/status').then((r) => r.json());
      if (!statusRes?.configured) throw new Error('Online payment is temporarily unavailable.');
      const co = await fetch('/api/payments/create-order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: pending.id, amountPaise: Math.round((Number(pending.total) || 0) * 100), notes: { ref: pending.ref } }),
      });
      const coJson = await co.json();
      if (!co.ok) throw new Error(coJson?.error === 'booking_not_payable' ? 'This booking is no longer awaiting payment.' : 'Could not start payment.');
      await new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: coJson.keyId || statusRes.keyId,
          amount: coJson.order.amount,
          currency: coJson.order.currency || 'INR',
          name: 'Salt World',
          description: `Booking ${pending.ref}`,
          order_id: coJson.order.id,
          prefill: {
            name: pending.contact?.name || '',
            email: pending.contact?.email || '',
            contact: pending.contact?.phone || '',
          },
          theme: { color: '#0a3838' },
          handler: async (response) => {
            try {
              const v = await fetch('/api/payments/verify-signature', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  bookingId: pending.id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              const j = await v.json();
              if (!v.ok || !j?.success) return reject(new Error('Signature verification failed.'));
              resolve();
            } catch (e) { reject(e); }
          },
          modal: { ondismiss: () => reject(new Error('Payment cancelled.')) },
        });
        rzp.open();
      });
      setPending(null);
      setOpen(false);
      window.location.assign(`/book/confirm/${pending.id}`);
    } catch (e) {
      setError(e.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true); setError(null);
    try {
      const r = await fetch(`/api/bookings/${pending.id}/cancel`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'removed_from_cart' }),
      });
      if (!r.ok) throw new Error('Could not remove.');
      setPending(null);
      setOpen(false);
    } catch (e) {
      setError(e.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={badge ? `Your cart, ${badge} item${badge > 1 ? 's' : ''}` : 'Your cart'}
        className={cn(
          'relative inline-flex items-center justify-center h-9 w-9 rounded-full transition-colors',
          inverted ? 'text-white hover:bg-white/10' : 'text-foreground hover:bg-muted'
        )}
      >
        <ShoppingCart className="h-4 w-4" />
        {badge > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">{badge > 9 ? '9+' : badge}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[300px] rounded-xl border border-border bg-background shadow-xl p-4 z-[70]">
          <div className="flex items-start justify-between gap-2">
            <div className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">
              Your cart
            </div>
            <button onClick={() => setOpen(false)} className="h-6 w-6 rounded-full hover:bg-muted inline-flex items-center justify-center"><X className="h-3.5 w-3.5" /></button>
          </div>

          {pending && (
            <div className="mt-3">
              <div className="text-[10.5px] uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400 font-semibold">Booking · awaiting payment</div>
              <div className="mt-1.5 text-[14.5px] font-medium">{pending.outcomeLabel || pending.therapyLabel || 'Your booking'}</div>
              <div className="mt-1 text-[12.5px] text-muted-foreground">
                {pending.slotDate}{pending.slotTime ? ` · ${pending.slotTime}` : ''} · Ref {pending.ref}
              </div>
              <div className="mt-3 flex items-center justify-between text-[13.5px]">
                <span className="text-muted-foreground">Total</span>
                <span className="font-semibold">₹{Number(pending.total || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="mt-1 flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                <Clock className="h-3 w-3" /> {heldUntil ? `Slot held until ${heldUntil}. Pay before then to keep it.` : 'This hold releases automatically if unpaid.'}
              </div>
              {error && <div className="mt-2 text-[12px] text-red-600">{error}</div>}
              <div className="mt-4 flex items-center gap-2">
                <button onClick={remove} disabled={busy} className="h-9 flex-1 rounded-md border border-border text-[12.5px] font-medium hover:bg-muted disabled:opacity-40">
                  Remove
                </button>
                <button onClick={payNow} disabled={busy} className="h-9 flex-1 rounded-md bg-cta text-white hover:bg-cta-hover transition-colors text-[12.5px] font-semibold disabled:opacity-40">
                  {busy ? 'Working…' : 'Pay now'}
                </button>
              </div>
            </div>
          )}

          {showDraft && (
            <div className="mt-3">
              <div className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">Booking · not finished</div>
              <div className="mt-1.5 text-[14.5px] font-medium">{draft.summary || 'Your booking'}</div>
              <div className="mt-1 text-[12.5px] text-muted-foreground">{draftWhen}</div>
              {draft.total > 0 && (
                <div className="mt-3 flex items-center justify-between text-[13.5px]">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-semibold">₹{Number(draft.total).toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="mt-1 text-[11px] text-muted-foreground">The slot isn&rsquo;t held until you pay.</div>
              <div className="mt-4 flex items-center gap-2">
                <button onClick={dropDraft} className="h-9 flex-1 rounded-md border border-border text-[12.5px] font-medium hover:bg-muted">Remove</button>
                <Link href={resumeHref} onClick={() => setOpen(false)} className="h-9 flex-1 rounded-md bg-cta text-white hover:bg-cta-hover transition-colors text-[12.5px] font-semibold inline-flex items-center justify-center">
                  Finish booking
                </Link>
              </div>
            </div>
          )}

          {items > 0 && (
            <div className={cn('mt-3', (pending || showDraft) && 'pt-3 border-t border-border')}>
              <div className="flex items-center gap-2 text-[13.5px]">
                <Package className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{items} shop item{items > 1 ? 's' : ''}</span>
              </div>
              <Link
                href="/cart"
                onClick={() => setOpen(false)}
                className="mt-3 h-9 w-full rounded-md bg-cta text-white hover:bg-cta-hover transition-colors text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                View cart &amp; checkout <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {!pending && !showDraft && items === 0 && (
            <>
              <p className="mt-2 text-[13px] text-muted-foreground leading-relaxed">
                Nothing here yet. Start a booking and, if you don&rsquo;t finish paying, it&rsquo;ll wait for you right here.
              </p>
              <Link
                href="/book"
                onClick={() => setOpen(false)}
                className="mt-4 h-9 w-full rounded-md bg-cta text-white hover:bg-cta-hover transition-colors text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                Book a session <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/products" onClick={() => setOpen(false)} className="mt-2 block text-center text-[12.5px] text-muted-foreground hover:text-foreground underline-offset-2 hover:underline">
                or browse the shop
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
