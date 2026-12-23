// Abandoned checkouts: the guest filled in everything up to the booking
// Confirm step but never pressed "Pay & confirm", so no booking (and no slot
// hold) exists. Kept so reception can follow up, and so the guest can pick
// up where they left off from the cart.
//
// Stored in `leads` (source 'abandoned_checkout'), details in `data`:
//   { phone, customerId, summary, startAt, total, entry, snapshot, bookingId }
// status: open | contacted | recovered | dismissed
import { randomUUID } from 'crypto';
import { getSupabase } from '@/lib/supabase';
import { normalizePhone } from '@/lib/enquiry';

export const SOURCE = 'abandoned_checkout';
export const STATUSES = ['open', 'contacted', 'recovered', 'dismissed'];
const MAX_SNAPSHOT = 20000; // bytes of wizard state

const str = (v, max) => String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);

/** Create or update the guest's open abandoned checkout. Returns { id } or { error }. */
export async function saveCheckoutDraft(body = {}, { customerId = null, ipHash = null } = {}) {
  // Signed-in guests may not have typed their details yet: use the account's.
  if (customerId) {
    const { data: c } = await getSupabase().from('customers').select('name, phone, email').eq('id', customerId).maybeSingle();
    if (c) body = { ...body, contact: { name: body.contact?.name || c.name, phone: body.contact?.phone || c.phone, email: body.contact?.email || c.email } };
  }
  const phone = normalizePhone(body.contact?.phone);
  if (!phone && !customerId) return { error: 'no_contact' };
  const snapshot = body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : {};
  if (JSON.stringify(snapshot).length > MAX_SNAPSHOT) return { error: 'too_large' };
  const startAt = body.startAt && !Number.isNaN(Date.parse(body.startAt)) ? new Date(body.startAt).toISOString() : null;
  if (!startAt || Date.parse(startAt) < Date.now() - 3600e3) return { error: 'no_slot' };

  const now = new Date().toISOString();
  const name = str(body.contact?.name, 80);
  const email = str(body.contact?.email, 254).toLowerCase();
  const data = {
    phone, customerId, summary: str(body.summary, 160), startAt,
    total: Math.max(0, Math.round(Number(body.total) || 0)),
    entry: str(body.entry, 300), snapshot,
  };
  const supabase = getSupabase();

  // Same guest, still open → update that row instead of adding another.
  let existing = null;
  if (body.id && /^[0-9a-f-]{36}$/i.test(String(body.id))) {
    const { data: row } = await supabase.from('leads').select('id, data').eq('id', body.id).eq('source', SOURCE).eq('status', 'open').maybeSingle();
    if (row && (row.data?.phone === phone || (customerId && row.data?.customerId === customerId))) existing = row;
  }
  if (!existing) {
    let q = supabase.from('leads').select('id, data').eq('source', SOURCE).eq('status', 'open').order('created_at', { ascending: false }).limit(1);
    q = customerId ? q.eq('data->>customerId', customerId) : q.eq('data->>phone', phone);
    existing = (await q).data?.[0] || null;
  }

  if (existing) {
    const { error } = await supabase.from('leads').update({ name: name || 'Guest', email, data: { ...existing.data, ...data, updatedAt: now } }).eq('id', existing.id);
    return error ? { error: 'save_failed' } : { id: existing.id };
  }
  const id = randomUUID();
  const { error } = await supabase.from('leads').insert({
    id, name: name || 'Guest', email, source: SOURCE, status: 'open', created_at: now, notes: '',
    data: { ...data, ipHash, updatedAt: now },
  });
  return error ? { error: 'save_failed' } : { id };
}

/** The guest dropped it from their cart. */
export async function dismissCheckoutDraft(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return;
  await getSupabase().from('leads').update({ status: 'dismissed' }).eq('id', id).eq('source', SOURCE).eq('status', 'open');
}

/** A booking was created: close the guest's open abandoned checkouts. */
export async function markCheckoutRecovered({ draftId, customerId, phone, bookingId }) {
  const supabase = getSupabase();
  const p = normalizePhone(phone);
  const filters = [];
  if (draftId && /^[0-9a-f-]{36}$/i.test(String(draftId))) filters.push(`id.eq.${draftId}`);
  if (customerId) filters.push(`data->>customerId.eq.${customerId}`);
  if (p) filters.push(`data->>phone.eq.${p}`);
  if (!filters.length) return;
  const { data: rows } = await supabase.from('leads').select('id, data').eq('source', SOURCE).in('status', ['open', 'contacted']).or(filters.join(','));
  for (const r of rows || []) {
    await supabase.from('leads').update({ status: 'recovered', data: { ...r.data, bookingId, recoveredAt: new Date().toISOString() } }).eq('id', r.id);
  }
}

/** Admin list (newest first). */
export async function listCheckoutDrafts({ status } = {}) {
  let q = getSupabase().from('leads').select('*').eq('source', SOURCE).order('created_at', { ascending: false }).limit(500);
  if (status && STATUSES.includes(status)) q = q.eq('status', status);
  const { data } = await q;
  return (data || []).map((r) => ({
    id: r.id, status: r.status, name: r.name, email: r.email, phone: r.data?.phone || '',
    customerId: r.data?.customerId || null, summary: r.data?.summary || '', startAt: r.data?.startAt || null,
    total: r.data?.total || 0, bookingId: r.data?.bookingId || null,
    createdAt: r.created_at, updatedAt: r.data?.updatedAt || r.created_at,
  }));
}

export async function setCheckoutDraftStatus(id, status) {
  if (!STATUSES.includes(status)) return false;
  const { error } = await getSupabase().from('leads').update({ status }).eq('id', id).eq('source', SOURCE);
  return !error;
}
