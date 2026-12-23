// Browser-side key for the abandoned checkout (see lib/abandoned-checkouts.js).
// Shared by the booking page (writes it) and the header cart (shows it).
export const CHECKOUT_DRAFT_KEY = 'sw_checkout_draft';
export const CHECKOUT_DRAFT_EVENT = 'sw-checkout-draft';

/** The saved draft, or null if missing / its slot has passed. */
export function readCheckoutDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(CHECKOUT_DRAFT_KEY) || 'null');
    if (!d?.snapshot || !d.startAt) return null;
    if (Date.parse(d.startAt) < Date.now()) { localStorage.removeItem(CHECKOUT_DRAFT_KEY); return null; }
    return d;
  } catch { return null; }
}
