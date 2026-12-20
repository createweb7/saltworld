// Marketing conversions (Google Ads, GA4, Meta) for the public site.
//
// The tags themselves are configured in Admin → Settings → Analytics and
// loaded by components/site/analytics.jsx. The client's Tag Manager container
// fires its sale conversion on the old site's /pricing/orderSuccess/ URL and
// its WhatsApp conversion on api.whatsapp.com links. Neither exists here, so
// both are sent from code using the same Google Ads conversion labels.

// Tags load only on these hosts, so previews and localhost stay out of the
// client's live reports.
const LIVE_HOSTS = ['saltworld.in', 'www.saltworld.in'];

export const ADS_SALE = 'AW-830813565/R-UJCOiDhIMBEP3qlIwD';
// The GA4 property inside the Tag Manager container. Events from code only
// reach it when addressed by id.
export const GTM_GA4_ID = 'G-2T3429RF4K';
export const ADS_WHATSAPP = 'AW-830813565/nziuCISTuZQaEP3qlIwD';

const QUEUE_KEY = 'sw_sales_queue';
const SENT_PREFIX = 'sw_sale_sent_';
export const SALE_EVENT = 'sw:sale';

export function isLiveHost(hostname) {
  return LIVE_HOSTS.includes(String(hostname || '').toLowerCase());
}

/** A link that opens a chat with Salt World (not a "share on WhatsApp" link). */
export function isWhatsappChatLink(href) {
  return /^https:\/\/(wa\.me\/\d|api\.whatsapp\.com\/send\/?\?(.*&)?phone=)/.test(String(href || ''));
}

function readQueue() {
  try { return JSON.parse(sessionStorage.getItem(QUEUE_KEY)) || []; } catch { return []; }
}

/**
 * Record a paid sale. Queued in sessionStorage so it survives the page change
 * that follows payment, then sent once per id by <Analytics />.
 * kind: 'booking' | 'membership' | 'gift' | 'shop'
 */
export function trackSale({ id, value, kind }) {
  try {
    const amount = Number(value) || 0;
    if (!id || amount <= 0 || !isLiveHost(window.location.hostname)) return;
    if (localStorage.getItem(SENT_PREFIX + id)) return;
    const queue = readQueue();
    if (!queue.some((s) => s.id === id)) {
      sessionStorage.setItem(QUEUE_KEY, JSON.stringify([...queue, { id, value: amount, kind }]));
    }
    window.dispatchEvent(new Event(SALE_EVENT));
  } catch { /* tracking must never break checkout */ }
}

function gtag() {
  window.dataLayer = window.dataLayer || [];
  // gtag commands must be pushed as an `arguments` object, not an array.
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

export function flushSales({ ga4Id } = {}) {
  try {
    const queue = readQueue();
    sessionStorage.removeItem(QUEUE_KEY);
    for (const sale of queue) {
      if (localStorage.getItem(SENT_PREFIX + sale.id)) continue;
      localStorage.setItem(SENT_PREFIX + sale.id, '1');
      const money = { value: sale.value, currency: 'INR', transaction_id: sale.id };
      gtag('event', 'conversion', { send_to: ADS_SALE, ...money });
      gtag('event', 'purchase', {
        send_to: ga4Id || GTM_GA4_ID,
        ...money,
        items: [{ item_id: sale.kind, item_name: sale.kind, price: sale.value, quantity: 1 }],
      });
      window.fbq?.('track', 'Purchase', { value: sale.value, currency: 'INR', content_category: sale.kind }, { eventID: sale.id });
    }
  } catch { /* ignore */ }
}

export function trackWhatsappClick() {
  if (!isLiveHost(window.location.hostname)) return;
  gtag('event', 'conversion', { send_to: ADS_WHATSAPP });
  window.fbq?.('track', 'Contact');
}
