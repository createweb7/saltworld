// Staff override — "Move to now" for a guest who turns up early.
//
// Managers only (PERMISSIONS.BOOKINGS_OVERRIDE). Admin endpoints only — the
// customer booking flow never calls this module.
//
// What it skips (website booking rules):
//   • fixed start times (Float anchors 08:00 / 10:30 / …)
//   • lead time and the same-day cutoff
// What it still checks (the room must really be free):
//   • every leg's room against other bookings + their reset/cleaning time
//   • Salt Cave places (capacity, kids cap) — same check as the engine
//   • calendar blocks and maintenance
//   • this leg's own reset/cleaning time must end before the next booking
//   • the same guest isn't booked into something else at that time
// "Room is ready" tick: a session that has ALREADY finished no longer holds
// its room for its reset/cleaning time (staff have checked the room).
//
// Legs run back-to-back from the new start in the order they were booked,
// with the usual changeover wait between rooms. The full session must fit —
// nothing is shortened.

import { getSupabase } from '@/lib/supabase';
import { isContrastSequenceStep } from '@/lib/contrast';

export const MOVABLE_STATUSES = ['confirmed', 'booked', 'pending', 'checked_in'];
const IST_MS = 330 * 60000;
const EARLIEST_PAST_MIN = 30; // a start up to 30 min ago is allowed (guest already went in)

export const istDate = (ms) => new Date(ms + IST_MS).toISOString().slice(0, 10);
export const istTime = (ms) => new Date(ms + IST_MS).toISOString().slice(11, 16);

// Booked legs from the booking's schedule rows: one per therapy (Hot & Cold
// Contrast holds two rooms at once = two rows, one leg), in running order,
// each with its booked length.
export function legsFromSchedule(schedule) {
  const rows = [...(schedule || [])].filter((s) => s?.therapySlug && s.from && s.to)
    .sort((a, b) => new Date(a.from) - new Date(b.from));
  const bySlug = new Map();
  for (const s of rows) {
    const min = Math.round((new Date(s.to) - new Date(s.from)) / 60000);
    const cur = bySlug.get(s.therapySlug);
    if (!cur) bySlug.set(s.therapySlug, { therapySlug: s.therapySlug, durationMin: min, from: s.from, to: s.to });
    else cur.durationMin = Math.max(cur.durationMin, min);
  }
  return [...bySlug.values()];
}

// Back-to-back plan from `startMs`, same changeover rule as the engine's
// buildJourneyPlan, but with no Float anchor snapping.
export function buildOverridePlan(startMs, therapies, durations, { guests = 1, children = 0 } = {}) {
  const slugs = therapies.map((t) => t.slug);
  const plan = [];
  let cursor = startMs;
  let prevPost = 0;
  let prevClean = 0;
  therapies.forEach((t, i) => {
    const pre = Number(t.preBufferMin || 0);
    const post = Number(t.postBufferMin || 0);
    const clean = Number(t.cleaningBufferMin || 0);
    const dur = Number(durations?.[t.slug]) > 0 ? Number(durations[t.slug]) : Number(t.durationMin || 60);
    const gap = i === 0 ? 0
      : isContrastSequenceStep(slugs, therapies[i - 1].slug, t.slug) ? 0
        : Math.max(prevPost + pre, Math.min(prevClean, 30));
    const from = cursor + gap * 60000;
    const to = from + dur * 60000;
    plan.push({
      therapySlug: t.slug, name: t.name,
      from: new Date(from).toISOString(), to: new Date(to).toISOString(),
      durationMin: dur, preBufferMin: pre, postBufferMin: post, cleaningBufferMin: clean,
      guests: Math.max(1, Number(guests) || 1),
      children: Math.max(0, Math.min(3, Number(children) || 0)),
    });
    cursor = to;
    prevPost = post;
    prevClean = clean;
  });
  if (!plan.length) return null;
  const first = plan[0];
  const last = plan[plan.length - 1];
  const visitFrom = new Date(new Date(first.from).getTime() - first.preBufferMin * 60000).toISOString();
  const visitTo = new Date(new Date(last.to).getTime() + last.cleaningBufferMin * 60000).toISOString();
  return { plan, visitFrom, visitTo };
}

// "Room is ready": sessions that have already ended stop holding their room
// for reset/cleaning. Returns a copy; the loaded context is left untouched.
export function relaxFinishedBuffers(context, nowMs) {
  const scheduleByResource = new Map();
  for (const [rid, items] of context.scheduleByResource) {
    scheduleByResource.set(rid, items.map((it) => (new Date(it.endsAt).getTime() <= nowMs ? { ...it, bufferMin: 0 } : it)));
  }
  return { ...context, scheduleByResource };
}

// Start time must be today (IST) and not more than 30 min ago.
export function validateStart(startMs, nowMs) {
  if (!Number.isFinite(startMs)) return 'bad_start';
  if (istDate(startMs) !== istDate(nowMs)) return 'not_today';
  if (startMs < nowMs - EARLIEST_PAST_MIN * 60000) return 'too_early';
  return null;
}

export function reasonMessage(reason, legName) {
  const r = String(reason || '');
  const leg = legName || 'This session';
  if (r === 'not_today') return 'Move to now only works for a time today.';
  if (r === 'too_early') return `The start can be at most ${EARLIEST_PAST_MIN} minutes ago.`;
  if (r === 'bad_start') return 'Pick a start time.';
  if (r === 'not_movable') return 'This booking can\u2019t be moved (it is cancelled, finished, in session or not paid yet).';
  if (r === 'no_sessions') return 'This booking has no sessions scheduled to move.';
  if (r === 'therapies_not_found') return 'A therapy on this booking no longer exists.';
  if (r === 'customer_busy') return 'The guest has another booking at that time.';
  if (r.startsWith('capacity_full_') && r.endsWith('_children')) return `${leg}: not enough places for children at that time.`;
  if (r.startsWith('capacity_full_salt')) return `${leg}: not enough places left in the Salt Cave at that time (it fills with other bookings). Doesn\u2019t fit.`;
  if (r.startsWith('capacity_full_')) return `${leg}: the room is not free for the whole session (another booking or its cleaning time). Doesn\u2019t fit.`;
  if (r.startsWith('calendar_block_')) return `${leg}: that time is blocked on the calendar.`;
  if (r.startsWith('maintenance_')) return `${leg}: the room is under maintenance then.`;
  if (r.startsWith('no_') && r.includes('float_tank')) return `${leg}: no tank for this Solo/Couple choice.`;
  if (r.startsWith('no_resources_for_')) return `${leg}: no room is set up for this therapy.`;
  return `${leg}: doesn\u2019t fit at that time.`;
}

/**
 * Check whether a booking can be moved to start at `startIso`.
 * Reads only — never writes. Returns
 *   { ok:true, journey:{plan,visitFrom,visitTo}, assignments, legs, warnings }
 *   { ok:false, reason, message, leg? }
 */
export async function checkMoveNow({ row, doc, startIso, roomReady = false, nowMs = Date.now() }) {
  const fail = (reason, leg = null) => ({ ok: false, reason, message: reasonMessage(reason, leg), leg });
  if (!row || !doc) return fail('not_movable');
  if (!MOVABLE_STATUSES.includes(row.status) || row.data?.createdInError) return fail('not_movable');
  const startMs = new Date(startIso).getTime();
  const bad = validateStart(startMs, nowMs);
  if (bad) return fail(bad);

  const legs = legsFromSchedule(doc.schedule);
  if (!legs.length) return fail('no_sessions');
  const supabase = getSupabase();
  const { loadTherapies, loadAvailabilityContext, checkJourneyAvailability } = await import('@/lib/scheduling');
  const therapies = await loadTherapies(supabase, legs.map((l) => l.therapySlug));
  if (therapies.length !== legs.length) return fail('therapies_not_found');
  const durations = Object.fromEntries(legs.map((l) => [l.therapySlug, l.durationMin]));
  const guests = Math.max(1, Number(doc.guests) || 1);
  const children = Math.max(0, Number(doc.children) || 0);
  const journey = buildOverridePlan(startMs, therapies, durations, { guests, children });
  if (!journey) return fail('no_sessions');

  let context = await loadAvailabilityContext({
    resourceIds: therapies.flatMap((t) => t.resourceIds || []), branchId: doc.branchId || null,
    fromIso: new Date(startMs - 24 * 3600000).toISOString(),
    toIso: new Date(startMs + 48 * 3600000).toISOString(),
    excludeBookingId: row.id,
  });
  if (roomReady) context = relaxFinishedBuffers(context, nowMs);

  // Each leg on its own, so the message names the one that doesn't fit.
  const sessionMode = row.session_mode || doc.sessionMode || null;
  const assignments = [];
  for (let i = 0; i < journey.plan.length; i++) {
    const step = journey.plan[i];
    const c = await checkJourneyAvailability({ plan: [step], therapies: [therapies[i]], branchId: doc.branchId || null, sessionMode, context });
    if (!c.ok) return fail(c.reason, therapies[i].name || step.therapySlug);
    assignments.push(...c.assignments);
  }
  // Two legs of this booking can't share a single-place room at once.
  for (let i = 0; i < assignments.length; i++) {
    for (let j = i + 1; j < assignments.length; j++) {
      const a = assignments[i], b = assignments[j];
      if (a.resourceId !== b.resourceId || a.therapySlug === b.therapySlug) continue;
      const cap = Number(context.resourcesById.get(a.resourceId)?.capacity) || 1;
      if (cap <= 1 && new Date(a.from) < new Date(b.to) && new Date(b.from) < new Date(a.to)) return fail('capacity_full_self', therapies[j]?.name);
    }
  }

  // The same guest can't be in two places: their other live bookings.
  if (row.customer_id) {
    const { data: others } = await supabase.from('bookings').select('id, ref, status, data, blocked_from, blocked_to')
      .eq('customer_id', row.customer_id).neq('id', row.id)
      .lt('blocked_from', journey.visitTo).gt('blocked_to', journey.visitFrom);
    const clash = (others || []).find((o) => !['cancelled', 'no_show', 'completed', 'expired', 'payment_failed'].includes(o.status) && !o.data?.createdInError);
    if (clash) return { ...fail('customer_busy'), message: `The guest has another booking at that time (${clash.ref}).` };
  }

  const warnings = [];
  const endIst = istTime(new Date(journey.plan[journey.plan.length - 1].to).getTime());
  if (endIst > '21:00' || istDate(new Date(journey.visitTo).getTime()) !== istDate(startMs)) warnings.push(`Ends at ${endIst}, after normal hours.`);
  return {
    ok: true, journey, assignments, warnings,
    legs: journey.plan.map((p) => ({
      therapySlug: p.therapySlug, name: p.name, from: p.from, to: p.to, durationMin: p.durationMin,
      rooms: assignments.filter((a) => a.therapySlug === p.therapySlug).map((a) => a.resourceName).join(' + '),
    })),
  };
}
