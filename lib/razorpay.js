// Razorpay integration helper — test-mode oriented.
// Reads keys from process.env first, falls back to the integrations collection
// (populated via Admin → Settings → Integrations) so the marketing team can plug
// keys in without a deploy. Never expose key_secret to the client.

import crypto from 'crypto';
import { getSupabase } from '@/lib/supabase';

let _cachedSecret = null;
let _cachedId = null;
let _cachedWebhook = null;
let _cachedAt = 0;
const CACHE_MS = 30_000;

async function readIntegrationConfig() {
  const now = Date.now();
  if (now - _cachedAt < CACHE_MS && (_cachedSecret || _cachedId)) {
    return { keyId: _cachedId, keySecret: _cachedSecret, webhookSecret: _cachedWebhook };
  }
  const supabase = getSupabase();
  const { data: row } = await supabase.from('integrations').select('value').eq('key', 'razorpay').maybeSingle();
  const cfg = row?.value?.config || {};
  // Trimmed: a key pasted with a trailing space or newline breaks signature checks.
  const clean = (v) => (typeof v === 'string' && v.trim()) || null;
  _cachedId      = clean(process.env.RAZORPAY_KEY_ID)         || clean(cfg.keyId)         || null;
  _cachedSecret  = clean(process.env.RAZORPAY_KEY_SECRET)     || clean(cfg.keySecret)     || null;
  _cachedWebhook = clean(process.env.RAZORPAY_WEBHOOK_SECRET) || clean(cfg.webhookSecret) || null;
  _cachedAt = now;
  return { keyId: _cachedId, keySecret: _cachedSecret, webhookSecret: _cachedWebhook };
}

function isPlaceholder(v) {
  return !v || /placeholder|xxx|your_/i.test(String(v));
}

export async function razorpayIsConfigured() {
  const { keyId, keySecret } = await readIntegrationConfig();
  return Boolean(keyId && keySecret && !isPlaceholder(keyId) && !isPlaceholder(keySecret));
}

export async function getPublicKeyId() {
  const { keyId } = await readIntegrationConfig();
  return keyId;
}

async function razorpayClient() {
  const { keyId, keySecret } = await readIntegrationConfig();
  if (!keyId || !keySecret) throw new Error('razorpay_not_configured');
  const mod = await import('razorpay');
  const Razorpay = mod.default || mod;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

/**
 * Create a Razorpay Order (amount MUST be in paise).
 * @param {{amountPaise:number, currency?:string, receipt?:string, notes?:object}} p
 * @returns Razorpay order object.
 */
export async function createOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new Error('invalid_amount_paise');
  }
  const rp = await razorpayClient();
  return rp.orders.create({
    amount: amountPaise,
    currency,
    receipt: receipt || undefined,
    notes,
    payment_capture: 1,
  });
}

/**
 * Verify Razorpay Checkout signature.
 * signature = HMAC_SHA256(order_id + '|' + payment_id, key_secret)
 */
export async function verifySignature({ orderId, paymentId, signature }) {
  const { keySecret } = await readIntegrationConfig();
  if (!keySecret) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  // constant-time compare
  let ok = false;
  try {
    ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature || '')));
  } catch {
    ok = false;
  }
  if (ok) return true;
  // Fallback: ask Razorpay directly (server to server, with our own keys)
  // whether this payment really was made against this order. Covers a
  // secret that signs differently from the one the order was created with,
  // so a customer who has paid is never shown a failure.
  return paymentIsPaidForOrder({ orderId, paymentId });
}

async function paymentIsPaidForOrder({ orderId, paymentId }) {
  if (!orderId || !/^pay_[A-Za-z0-9]+$/.test(String(paymentId || ''))) return false;
  try {
    const rp = await razorpayClient();
    const p = await rp.payments.fetch(paymentId);
    const paid = p && p.order_id === orderId && ['captured', 'authorized'].includes(p.status);
    if (paid) console.warn('razorpay signature mismatch; payment confirmed via API', { orderId, paymentId, status: p.status });
    return !!paid;
  } catch (e) {
    console.error('razorpay payment fetch failed', e?.message || e);
    return false;
  }
}

/**
 * Verify a webhook payload against the configured webhook secret.
 * @param {string} rawBody raw request body (must not be re-serialised)
 * @param {string} signature value of X-Razorpay-Signature header
 */
export async function verifyWebhookSignature(rawBody, signature) {
  const { webhookSecret } = await readIntegrationConfig();
  if (!webhookSecret) return false;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature || '')));
  } catch {
    return false;
  }
}

// Reset the module-level cache (used by admin endpoint after integration is updated)
export function _resetRazorpayCache() {
  _cachedId = _cachedSecret = _cachedWebhook = null;
  _cachedAt = 0;
}
