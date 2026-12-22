import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEvents, eventIdFor, calendarIsConfigured } from '../../lib/google-calendar.js';

const rooms = { r1: 'Float Tank 1', r2: 'Infrared Sauna Room', r3: 'Float Tank 2' };
const booking = (over = {}) => ({
  id: '207794cc-f10e-40c0-b539-0706bb7db06d', ref: 'SW-2612-74CB', status: 'confirmed',
  sessionMode: 'couple', guests: 2, children: 0, payment: 'online', total: 5420,
  contact: { name: 'Maino', phone: '9999999999', email: 'a@example.com', notes: '' },
  startAt: '2026-12-22T10:00:00Z',
  therapies: [{ slug: 'float-therapy', label: 'Float Therapy', durationMin: 90 }, { slug: 'infrared-sauna', label: 'Infrared Sauna' }],
  schedule: [
    { therapySlug: 'infrared-sauna', resourceId: 'r2', from: '2026-12-22T11:45:00Z', to: '2026-12-22T12:15:00Z' },
    { therapySlug: 'float-therapy', resourceId: 'r1', from: '2026-12-22T10:00:00Z', to: '2026-12-22T11:30:00Z' },
  ],
  ...over,
});

test('google calendar — one event per therapy, titled like the old site ("Salt Cave - Couple for Maino")', () => {
  const evs = buildEvents(booking(), rooms, 'https://saltworld.in');
  assert.equal(evs.length, 2);
  assert.deepEqual(evs.map((e) => e.event.summary), ['Float 90 - Couple for Maino', 'Infrared Sauna - Couple for Maino']);
  assert.equal(evs[0].event.start.dateTime, '2026-12-22T10:00:00.000Z');
  assert.equal(evs[0].event.end.dateTime, '2026-12-22T11:30:00.000Z');
  assert.equal(evs[1].event.start.dateTime, '2026-12-22T11:45:00.000Z');
  assert.equal(evs[0].event.start.timeZone, 'Asia/Kolkata');
  assert.match(evs[0].event.location, /^Salt World, Site #1, 2nd Floor, Sri Chakra building/);
  const d = evs[1].event.description;
  assert.match(d, /Ref: SW-2612-74CB/);
  assert.match(d, /15:30–17:00 {2}Float 90 · Float Tank 1\n17:15–17:45 {2}Infrared Sauna · Infrared Sauna Room/);
  assert.match(d, /Paid online · ₹5,420/);
  assert.match(d, /https:\/\/saltworld\.in\/admin\/bookings\/207794cc/);
});

test('google calendar — same therapy at the same time in two rooms is one event', () => {
  const evs = buildEvents(booking({ therapies: [{ slug: 'float-therapy', durationMin: 60 }], schedule: [
    { therapySlug: 'float-therapy', resourceId: 'r1', from: '2026-12-22T10:00:00Z', to: '2026-12-22T11:00:00Z' },
    { therapySlug: 'float-therapy', resourceId: 'r3', from: '2026-12-22T10:00:00Z', to: '2026-12-22T11:00:00Z' },
  ] }), rooms);
  assert.equal(evs.length, 1);
  assert.match(evs[0].event.description, /Float 60 · Float Tank 1 \+ Float Tank 2/);
});

test('google calendar — unpaid holds and cancelled bookings get no events', () => {
  assert.deepEqual(buildEvents(booking({ status: 'payment_pending' }), rooms), []);
  assert.deepEqual(buildEvents(booking({ status: 'cancelled' }), rooms), []);
  assert.deepEqual(buildEvents(booking({ status: 'expired' }), rooms), []);
});

test('google calendar — status shows in the title and colour after check-in / completion', () => {
  const [done] = buildEvents(booking({ status: 'completed' }), rooms);
  assert.equal(done.event.summary, '[Completed] Float 90 - Couple for Maino');
  assert.equal(done.event.colorId, '8');
  assert.equal(buildEvents(booking(), rooms)[0].event.colorId, undefined);
});

test('google calendar — solo, children, pay at centre; no schedule falls back to start + 1h', () => {
  const evs = buildEvents(booking({ sessionMode: 'single', guests: 1, children: 1, payment: 'at_visit', schedule: [], therapies: [{ slug: 'salt-therapy', label: 'Salt Cave' }] }), rooms);
  assert.equal(evs.length, 1);
  assert.equal(evs[0].event.summary, 'Salt Cave - Solo for Maino');
  assert.match(evs[0].event.description, /Solo · 1 adult \+ 1 child/);
  assert.match(evs[0].event.description, /Pay at centre · ₹5,420/);
  assert.equal(evs[0].event.end.dateTime, '2026-12-22T11:00:00.000Z');
});

test('google calendar — event ids are stable per booking + step and valid for Google (0-9, a-v)', () => {
  const evs = buildEvents(booking(), rooms);
  assert.deepEqual(evs.map((e) => e.id), ['207794ccf10e40c0b5390706bb7db06d00', '207794ccf10e40c0b5390706bb7db06d01']);
  assert.equal(eventIdFor('207794CC-f10e-40c0-b539-0706bb7db06d', 3), '207794ccf10e40c0b5390706bb7db06d03');
  for (const e of evs) assert.match(e.id, /^[0-9a-v]{5,1024}$/);
});

test('google calendar — off until the service account is set', () => {
  const before = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  assert.equal(calendarIsConfigured(), false);
  process.env.GOOGLE_SERVICE_ACCOUNT_JSON = JSON.stringify({ client_email: 'x@y.iam.gserviceaccount.com', private_key: 'k' });
  assert.equal(calendarIsConfigured(), true);
  if (before === undefined) delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON; else process.env.GOOGLE_SERVICE_ACCOUNT_JSON = before;
});
