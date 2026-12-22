// Books held sessions (lib/held-sessions.js) on a new date as their own
// prepaid booking. Shared by reception (POST /api/admin/bookings/:id/held/rebook)
// and the guest's combo-upgrade page (POST /api/combo-upgrade/:token/rebook),
// so both follow the same booking rules and room checks.
//
// Returns { ok: true, booking, rebooked } or { ok: false, status, code, extra }.

import { randomUUID } from 'crypto';
import { toBookingFull } from '@/lib/db-mappers';
import { heldStatus } from '@/lib/held-sessions';

/**
 * A booking made from held sessions (data.carriedOverFrom) was cancelled:
 * put those sessions back to 'held' on the original booking so they can be
 * booked again (no refund — the session itself is returned). Returns
 * { returned, until } or null.
 */
export async function returnHeldSessions(supabase, cancelledRow) {
  const from = cancelledRow?.data?.carriedOverFrom;
  if (!from?.bookingId || !Array.isArray(from.sessionIds) || !from.sessionIds.length) return null;
  const { data: orig } = await supabase.from('bookings').select('*').eq('id', from.bookingId).maybeSingle();
  if (!orig) return null;
  const now = new Date().toISOString();
  let returned = 0; let until = null;
  const sessions = (orig.data?.heldSessions || []).map((h) => {
    if (!from.sessionIds.includes(h.id) || h.status !== 'rebooked' || h.rebookedBookingId !== cancelledRow.id) return h;
    returned += 1;
    if (!until || h.expiresAt < until) until = h.expiresAt;
    const { rebookedBookingId, rebookedRef, rebookedAt, ...rest } = h;
    return { ...rest, status: 'held', returnedAt: now, returnedFrom: cancelledRow.ref };
  });
  if (!returned) return null;
  await supabase.from('bookings').update({ updated_at: now, data: { ...orig.data, heldSessions: sessions } }).eq('id', orig.id);
  return { returned, until };
}

// `background` runs the confirmation message after the response (the API
// routes pass their after-response helper so Vercel doesn't cut it off).
export async function rebookHeldSessions({ supabase, row, sessionIds, body = {}, createdBy = 'staff', actorId = null, background = (fn) => fn() }) {
  const id = row.id;
  const sessions = Array.isArray(row.data?.heldSessions) ? row.data.heldSessions : [];
  const ids = [...new Set(Array.isArray(sessionIds) ? sessionIds : [])];
  const picked = sessions.filter((h) => ids.includes(h.id));
  if (!ids.length || picked.length !== ids.length) return { ok: false, status: 400, code: 'invalid_sessions' };
  const notHeld = picked.find((h) => heldStatus(h) !== 'held');
  if (notHeld) return { ok: false, status: 400, code: `session_${heldStatus(notHeld)}` };

  const now = new Date().toISOString();
  let newStart = body.startAt || null;
  if (!newStart && body.slotDate && body.slotTime) newStart = `${body.slotDate}T${body.slotTime}:00+05:30`;
  if (!newStart) return { ok: false, status: 400, code: 'startAt_required' };
  if (new Date(newStart) > new Date(picked[0].expiresAt)) {
    return { ok: false, status: 400, code: 'session_expired', extra: { message: 'That date is after these sessions expire.' } };
  }
  const therapySlugs = picked.map((h) => h.slug);
  const durationOverrides = Object.fromEntries(picked.filter((h) => Number(h.durationMin) > 0).map((h) => [h.slug, Number(h.durationMin)]));
  const sessionMode = row.session_mode || null;
  const guests = Math.max(1, Number(row.guests) || 1);
  const children = Math.max(0, Number(row.data?.children) || 0);
  const suppliedPlan = Array.isArray(body.plan) && body.plan.length > 0 ? body.plan : null;
  {
    const { assertCanBook } = await import('@/lib/booking-rules');
    for (const step of suppliedPlan || [{ therapySlug: therapySlugs[0], from: newStart }]) {
      const stepSlug = step.therapySlug || step.slug;
      if (!stepSlug || !step.from) continue;
      const rc = await assertCanBook({ therapies: [stepSlug], startIso: step.from, branchId: row.branch_id });
      if (!rc.ok) return { ok: false, status: 400, code: rc.code || 'booking_rule_violation', extra: { message: rc.message, meta: rc.meta || null } };
    }
  }
  const { allocateJourney, suggestNextAvailableSlots } = await import('@/lib/scheduling');
  const r = await allocateJourney({ therapySlugs, branchId: row.branch_id, startIso: newStart, sessionMode, durationOverrides, guests, children, plan: suppliedPlan });
  if (!r.ok) {
    const suggestions = await suggestNextAvailableSlots({ therapySlugs, branchId: row.branch_id, startIso: newStart, sessionMode, durationOverrides, guests, children, limit: 5 }).catch(() => []);
    return { ok: false, status: 409, code: 'slot_unavailable', extra: { reason: r.reason, suggestions } };
  }
  const d = new Date();
  const newRef = `SW-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const newId = randomUUID();
  const labels = picked.map((h) => h.label).join(' + ');
  const startAt = r.blockedFrom || newStart;
  const { error: insErr } = await supabase.from('bookings').insert({
    id: newId, ref: newRef, branch_id: row.branch_id, customer_id: row.customer_id, booked_for_other: row.booked_for_other,
    // Name only the sessions being rebooked, not the original package
    // (that label lists every therapy and reads as if all were rebooked).
    outcome: row.outcome, outcome_label: labels, session_mode: sessionMode,
    contact_name: row.contact_name, contact_phone: row.contact_phone, contact_email: row.contact_email,
    start_at: startAt, blocked_from: r.blockedFrom, blocked_to: r.blockedTo, guests,
    status: 'confirmed', payment: 'carried-over', total: 0,
    pricing_breakdown: { currency: 'INR', carriedOver: true, payableInr: 0, baseSubtotalInr: 0,
      lines: picked.map((h) => ({ slug: h.slug, name: h.label, priceInr: 0, prepaidValueInr: h.valueInr, durationMin: h.durationMin })) },
    primary_resource_id: r.resourceId, primary_resource_name: r.resourceName,
    created_at: now, updated_at: now,
    data: { slotDate: body.slotDate || startAt.slice(0, 10), slotTime: body.slotTime || null, children,
      therapyLabel: labels, priceLine: `Prepaid — carried over from ${row.ref}`,
      carriedOverFrom: { bookingId: id, ref: row.ref, sessionIds: ids }, createdBy, createdByUserId: actorId },
  });
  if (insErr) { console.error('held rebook insert failed', insErr); return { ok: false, status: 500, code: 'booking_insert_failed' }; }
  let pos = 0;
  for (const h of picked) {
    await supabase.from('booking_therapies').insert({
      id: randomUUID(), booking_id: newId, therapy_slug: h.slug, label: h.label, role: null, duration_min: h.durationMin || null, position: pos++,
    });
  }
  let spos = 0;
  for (const sItem of r.schedule || []) {
    await supabase.from('booking_schedule_items').insert({
      id: randomUUID(), booking_id: newId, therapy_slug: sItem.therapySlug || null, resource_id: sItem.resourceId,
      starts_at: sItem.from, ends_at: sItem.to, position: spos++,
    });
  }
  const updatedSessions = sessions.map((h) => (ids.includes(h.id) ? { ...h, status: 'rebooked', rebookedBookingId: newId, rebookedRef: newRef, rebookedAt: now } : h));
  await supabase.from('bookings').update({ updated_at: now, data: { ...row.data, heldSessions: updatedSessions } }).eq('id', id);
  const { data: newRow } = await supabase.from('bookings').select('*').eq('id', newId).single();
  const rebooked = await toBookingFull(supabase, newRow);
  background(() => import('@/lib/notifications').then(({ emit, NOTIFY_EVENTS }) => emit(NOTIFY_EVENTS.BOOKING_CONFIRMATION, {
    to: { phone: row.contact_phone, email: row.contact_email }, customerId: row.customer_id, bookingId: newId, branchId: row.branch_id,
    context: { name: row.contact_name || 'there', ref: newRef, outcome: labels, therapy: labels,
      date: rebooked.slotDate || '', time: rebooked.slotTime || '' },
  })));
  import('@/lib/google-calendar').then(({ syncBookingSoon }) => syncBookingSoon(newId, background)).catch(() => {});
  const { data: afterRow } = await supabase.from('bookings').select('*').eq('id', id).single();
  const booking = await toBookingFull(supabase, afterRow);
  return { ok: true, booking, rebooked };
}
