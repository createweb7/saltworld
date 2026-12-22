// Bookings → the centre's Google Calendar (one event per therapy, like the
// events the old saltworld.in site already adds there).
//
// Server-to-server with a Google service account; no user login. Setup:
//   1. Google Cloud console → enable "Google Calendar API" → create a service
//      account → Keys → Add key (JSON).
//   2. In Google Calendar (signed in as the centre account) → Settings for
//      the calendar → "Share with specific people" → add the service
//      account's email with "Make changes to events".
//   3. Env: GOOGLE_SERVICE_ACCOUNT_JSON = the key file's contents (raw JSON
//      or base64 of it); GOOGLE_CALENDAR_ID optional (defaults below).
// Without GOOGLE_SERVICE_ACCOUNT_JSON every function here is a no-op.
//
// Event ids are derived from the booking id (+ step number), so syncing is
// idempotent: a repeat sync updates the same events instead of duplicating, and
// nothing has to be written back onto the booking row. What was last sent
// is remembered (as a hash) in app_settings 'gcal_sync', only so unchanged
// bookings are skipped; losing it just costs an extra API call.

import { createHash, createSign } from 'node:crypto';
import { getSupabase } from '@/lib/supabase';

const DEFAULT_CALENDAR_ID = 'saltworld.acc@gmail.com';
const API = 'https://www.googleapis.com/calendar/v3';
const STATE_KEY = 'gcal_sync';
const TZ = 'Asia/Kolkata';

// Statuses that belong on the calendar. payment_pending isn't a real
// appointment yet; cancelled / expired ones are taken off.
const SHOWN = new Set(['confirmed', 'checked_in', 'in_session', 'completed', 'no_show']);

// Only bookings made after the calendar link went live are added (client's
// choice, 22 Dec 2026): earlier ones in the new system were mostly tests,
// and the old site adds its own bookings itself.
const SYNC_FROM = process.env.GOOGLE_CALENDAR_FROM || '2026-12-22T13:56:00Z';
const inScope = (createdAt) => !createdAt || new Date(createdAt) >= new Date(SYNC_FROM);

function serviceAccount() {
  const raw = (process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw) return null;
  try {
    const json = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    const sa = JSON.parse(json);
    if (!sa.client_email || !sa.private_key) return null;
    return { email: sa.client_email, key: sa.private_key.replace(/\\n/g, '\n') };
  } catch { return null; }
}

export function calendarIsConfigured() { return Boolean(serviceAccount()); }
export function calendarId() { return (process.env.GOOGLE_CALENDAR_ID || DEFAULT_CALENDAR_ID).trim(); }

let cachedToken = null; // { token, exp }
async function accessToken() {
  if (cachedToken && cachedToken.exp > Date.now() + 60e3) return cachedToken.token;
  const sa = serviceAccount();
  if (!sa) throw new Error('google_calendar_not_configured');
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.email, scope: 'https://www.googleapis.com/auth/calendar.events',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  })}`;
  const sig = createSign('RSA-SHA256').update(unsigned).sign(sa.key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${sig}` }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`google_token_failed: ${j.error || r.status} ${j.error_description || ''}`.trim());
  cachedToken = { token: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return cachedToken.token;
}

async function gcal(method, path, body) {
  const r = await fetch(`${API}/calendars/${encodeURIComponent(calendarId())}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await accessToken()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, body: j };
}

/** Google event ids allow 0-9 a-v: the booking uuid without dashes + the step number. */
export function eventIdFor(bookingId, i = 0) { return `${String(bookingId).replace(/-/g, '').toLowerCase()}${String(i).padStart(2, '0')}`; }
const MAX_STEPS = 6; // most therapies one visit can have (5) + 1

const istTime = (iso) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(11, 16);
const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

function paymentLine(b) {
  const total = inr(b.total);
  if (b.payment === 'online') return `Paid online · ${total}`;
  if (b.payment === 'membership') return 'Membership';
  if (b.payment === 'giftcard' || b.payment === 'gift_card') return `Gift card · ${total}`;
  return `Pay at centre · ${total}${b.payment && !['at_visit', 'pay_at_visit', 'offline', 'reception'].includes(b.payment) ? ` (${b.payment})` : ''}`;
}

const STATUS_TAG = { checked_in: 'Checked in', in_session: 'In session', completed: 'Completed', no_show: 'No-show' };
// Google's fixed event colours: 10 basil (green), 8 graphite, 11 tomato.
const STATUS_COLOR = { checked_in: '10', in_session: '10', completed: '8', no_show: '11' };

// Same look as the events the old saltworld.in site already puts in this
// calendar: one event per therapy, "Salt Cave - Couple for Maino", with the
// centre's address as the location.
const OLD_NAME = {
  'salt-therapy': 'Salt Cave', 'float-therapy': 'Float', 'infrared-sauna': 'Infrared Sauna',
  'cold-plunge': 'Ice Cold Plunge', 'red-light-therapy': 'Red-Light',
};
const LOCATION = 'Salt World, Site #1, 2nd Floor, Sri Chakra building, 18th Main, HSR Layout Sec 3, Behind Saibaba temple, Bengaluru (HSR Layout), 560102, Karnataka, IN';

function therapyName(slug, therapies) {
  const t = (therapies || []).find((x) => x.slug === slug);
  if (slug === 'float-therapy' && t?.durationMin) return `Float ${t.durationMin}`;
  return OLD_NAME[slug] || t?.label || slug || 'Session';
}

/**
 * The events a booking should have: [{ id, event }], one per therapy (empty
 * if it shouldn't be on the calendar). `b` is a booking from
 * toBookingFull(); `rooms` maps resource id → room name.
 */
export function buildEvents(b, rooms = {}, baseUrl = '') {
  if (!b || !SHOWN.has(b.status)) return [];
  // Steps of the same therapy at the same time (e.g. two rooms) are one event.
  const steps = [];
  for (const s of (b.schedule || []).filter((x) => x.from && x.to).sort((x, y) => new Date(x.from) - new Date(y.from))) {
    const same = steps.find((x) => x.therapySlug === s.therapySlug && x.from === s.from && x.to === s.to);
    if (same) same.rooms.push(rooms[s.resourceId]);
    else steps.push({ ...s, rooms: [rooms[s.resourceId]] });
  }
  if (!steps.length) {
    if (!b.startAt) return [];
    const end = b.blockedTo && new Date(b.blockedTo) > new Date(b.startAt) ? b.blockedTo : new Date(new Date(b.startAt).getTime() + 3600e3).toISOString();
    steps.push({ therapySlug: (b.therapies || [])[0]?.slug, label: (b.therapies || []).map((t) => t.label).filter(Boolean).join(' + ') || b.outcomeLabel || b.therapyLabel, from: b.startAt, to: end, rooms: [] });
  }

  const adults = Number(b.guests) || 1;
  const kids = Number(b.children) || 0;
  const people = `${adults} ${adults === 1 ? 'adult' : 'adults'}${kids ? ` + ${kids} ${kids === 1 ? 'child' : 'children'}` : ''}`;
  const name = b.contact?.name || 'Guest';
  const mode = b.sessionMode === 'couple' ? 'Couple' : 'Solo';
  const tag = STATUS_TAG[b.status];
  const roomsText = (r) => r.filter(Boolean).join(' + ');

  // The whole visit in every event, so any one of them tells staff everything.
  const description = [
    `Ref: ${b.ref}`,
    `Guest: ${name}${b.contact?.phone ? ` · ${b.contact.phone}` : ''}`,
    ...(b.contact?.email ? [`Email: ${b.contact.email}`] : []),
    `${mode} · ${people}`,
    '',
    ...steps.map((s) => `${istTime(s.from)}–${istTime(s.to)}  ${s.label || therapyName(s.therapySlug, b.therapies)}${roomsText(s.rooms) ? ` · ${roomsText(s.rooms)}` : ''}`),
    '',
    paymentLine(b),
    ...(b.contact?.notes ? ['', `Notes: ${b.contact.notes}`] : []),
    ...(baseUrl ? ['', `${baseUrl}/admin/bookings/${b.id}`] : []),
  ].join('\n');

  return steps.map((s, i) => ({
    id: eventIdFor(b.id, i),
    event: {
      summary: `${tag ? `[${tag}] ` : ''}${s.label || therapyName(s.therapySlug, b.therapies)} - ${mode} for ${name}`,
      description,
      location: LOCATION,
      start: { dateTime: new Date(s.from).toISOString(), timeZone: TZ },
      end: { dateTime: new Date(s.to).toISOString(), timeZone: TZ },
      ...(STATUS_COLOR[b.status] ? { colorId: STATUS_COLOR[b.status] } : {}),
      status: 'confirmed',
      reminders: { useDefault: true },
    },
  }));
}

const hashOf = (evs) => (evs.length ? createHash('sha1').update(JSON.stringify(evs)).digest('hex').slice(0, 16) : 'none');

async function loadState(supabase) {
  const { data } = await supabase.from('app_settings').select('value').eq('key', STATE_KEY).maybeSingle();
  return (data?.value && typeof data.value === 'object') ? data.value : {};
}
async function saveState(supabase, updates) {
  // Re-read just before writing so two syncs at once lose as little as possible.
  const cur = await loadState(supabase);
  const next = { ...cur, ...updates };
  // Forget bookings that ended over 3 days ago.
  const cutoff = Date.now() - 3 * 86400e3;
  for (const [k, v] of Object.entries(next)) if (v?.end && new Date(v.end).getTime() < cutoff) delete next[k];
  await supabase.from('app_settings').upsert({ key: STATE_KEY, value: next, updated_at: new Date().toISOString() }, { onConflict: 'key' });
}

async function roomNames(supabase) {
  const { data } = await supabase.from('resources').select('id, name');
  return Object.fromEntries((data || []).map((r) => [r.id, r.name]));
}

const baseUrl = () => (process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/$/, '');

/**
 * Write a booking's events and remove the ones it no longer has. `prevIds`
 * are the ids sent last time; unknown (state lost) → try every slot.
 */
async function pushEvents(bookingId, evs, prevIds) {
  for (const { id, event } of evs) {
    // PUT also revives an event deleted earlier (Google keeps its id as cancelled).
    let r = await gcal('PUT', `/events/${id}`, event);
    if (r.status === 404) r = await gcal('POST', '/events', { ...event, id });
    if (!r.ok) throw new Error(`gcal_write_${r.status}: ${r.body?.error?.message || ''}`);
  }
  const keep = new Set(evs.map((e) => e.id));
  const stale = (prevIds || Array.from({ length: MAX_STEPS }, (_, i) => eventIdFor(bookingId, i))).filter((id) => !keep.has(id));
  for (const id of stale) {
    const r = await gcal('DELETE', `/events/${id}`);
    if (!r.ok && r.status !== 404 && r.status !== 410) throw new Error(`gcal_delete_${r.status}: ${r.body?.error?.message || ''}`);
  }
}

/**
 * Make the calendar match one booking. Safe to call after any change to a
 * booking; does nothing when it already matches or Calendar isn't set up.
 */
export async function syncBookingToCalendar(bookingId, { force = false } = {}) {
  if (!bookingId || !calendarIsConfigured()) return { skipped: 'not_configured' };
  const supabase = getSupabase();
  const { toBookingFull } = await import('@/lib/db-mappers');
  const { data: row } = await supabase.from('bookings').select('*').eq('id', bookingId).maybeSingle();
  if (!row) return { skipped: 'not_found' };
  if (!inScope(row.created_at)) return { skipped: 'before_start' };
  const b = await toBookingFull(supabase, row);
  const evs = buildEvents(b, await roomNames(supabase), baseUrl());
  const h = hashOf(evs);
  const state = await loadState(supabase);
  const prev = state[bookingId];
  if (!force && prev?.h === h) return { skipped: 'unchanged' };
  if (!evs.length && !prev) return { skipped: 'never_added' };
  await pushEvents(bookingId, evs, force ? null : (prev?.ids || []));
  await saveState(supabase, { [bookingId]: { h, ids: evs.map((e) => e.id), end: evs.at(-1)?.event.end.dateTime || b.startAt || new Date().toISOString() } });
  return { result: evs.length ? `saved ${evs.length}` : 'removed' };
}

/** Fire-and-forget wrapper for route handlers. */
export function syncBookingSoon(bookingId, background) {
  if (!calendarIsConfigured() || !bookingId) return;
  const run = () => syncBookingToCalendar(bookingId).catch((e) => console.error('google calendar sync failed', bookingId, e?.message || e));
  if (typeof background === 'function') background(run); else run();
}

/** Setup check: can we sign in and see the calendar? Returns { ok } or { ok:false, error }. */
export async function checkCalendarAccess() {
  if (!calendarIsConfigured()) return { ok: false, error: 'GOOGLE_SERVICE_ACCOUNT_JSON not set' };
  try {
    const r = await gcal('GET', '/events?maxResults=1');
    if (r.ok) return { ok: true, calendar: calendarId() };
    return { ok: false, calendar: calendarId(), error: `${r.status} ${r.body?.error?.message || ''}`.trim() };
  } catch (e) { return { ok: false, calendar: calendarId(), error: e.message }; }
}

/**
 * Cron safety net (every 30 min): bookings changed recently, plus every
 * upcoming booking the calendar hasn't seen yet (first run = backfill).
 * Only bookings whose event would differ from what was last sent cost an
 * API call. At most `maxWrites` calendar writes per run.
 */
export async function runCalendarSync({ now = new Date(), dryRun = false, maxWrites = 60 } = {}) {
  if (!calendarIsConfigured()) return { configured: false };
  const supabase = getSupabase();
  const access = dryRun ? await checkCalendarAccess() : null;
  const since = new Date(now.getTime() - 2 * 3600e3).toISOString();
  const from = new Date(now.getTime() - 12 * 3600e3).toISOString();
  const to = new Date(now.getTime() + 90 * 86400e3).toISOString();
  const [{ data: changed }, { data: upcoming }] = await Promise.all([
    supabase.from('bookings').select('*').gte('updated_at', since).limit(300),
    supabase.from('bookings').select('*').gte('start_at', from).lte('start_at', to).limit(1000),
  ]);
  const rows = [...new Map([...(changed || []), ...(upcoming || [])].map((r) => [r.id, r])).values()].filter((r) => inScope(r.created_at));
  if (!rows.length) return { configured: true, ...(access ? { access } : {}), checked: 0, written: 0 };

  const ids = rows.map((r) => r.id);
  const [{ data: therapyRows }, { data: schedRows }, rooms, state] = await Promise.all([
    supabase.from('booking_therapies').select('*').in('booking_id', ids).order('position', { ascending: true }),
    supabase.from('booking_schedule_items').select('*').in('booking_id', ids).order('position', { ascending: true }),
    roomNames(supabase),
    loadState(supabase),
  ]);
  const { toBooking } = await import('@/lib/db-mappers');
  const by = (list, id) => (list || []).filter((x) => x.booking_id === id);

  const updates = {};
  const out = { configured: true, ...(access ? { access } : {}), checked: rows.length, written: 0, errors: [] };
  for (const row of rows) {
    const b = toBooking(row);
    b.therapies = by(therapyRows, row.id).map((t) => ({ slug: t.therapy_slug, label: t.label, ...(t.data || {}) }));
    b.schedule = by(schedRows, row.id).map((s) => ({ therapySlug: s.therapy_slug, resourceId: s.resource_id, from: s.starts_at, to: s.ends_at }));
    const evs = buildEvents(b, rooms, baseUrl());
    const h = hashOf(evs);
    const prev = state[row.id];
    if (prev?.h === h) continue;
    if (!evs.length && !prev) continue; // never on the calendar, nothing to remove
    if (out.written >= maxWrites) { out.more = true; break; }
    out.written += 1;
    if (dryRun) continue;
    try {
      // First time this booking is seen: nothing of ours can be there yet, so no stale ids to clear.
      await pushEvents(row.id, evs, prev?.ids || []);
      updates[row.id] = { h, ids: evs.map((e) => e.id), end: evs.at(-1)?.event.end.dateTime || row.start_at };
    } catch (e) { out.errors.push(`${row.ref}: ${e.message}`); }
  }
  if (!dryRun && Object.keys(updates).length) await saveState(supabase, updates);
  return out;
}
