// WhatsApp/email notifications: Gallabox request shape, template values,
// and when the 12-hour booking reminder / wallet-expiry reminders are due.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WHATSAPP_TEMPLATES, friendlyDate, friendlyTime } from '../../lib/notifications/whatsapp-templates.js';
import { bookingsDueReminder, creditsDueReminder, istDateOf } from '../../lib/reminders.js';

const H = 3600e3;

test('gallabox — sends the documented template shape with named bodyValues', async () => {
  Object.assign(process.env, { GALLABOX_API_KEY: 'k', GALLABOX_API_SECRET: 's', GALLABOX_CHANNEL_ID: 'ch1', NEXT_PUBLIC_SUPABASE_URL: '', SUPABASE_SECRET_KEY: '' });
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); return new Response(JSON.stringify({ id: 'm1', status: 'ACCEPTED' }), { status: 200 }); };
  try {
    const { sendGallaboxTemplate, _resetGallaboxCache } = await import('../../lib/notifications/gallabox.js');
    _resetGallaboxCache();
    const r = await sendGallaboxTemplate({
      to: '+91 99442 98399', name: 'Deepthi Babu', templateKey: 'booking_confirmation',
      context: { name: 'Deepthi Babu', ref: 'SW-1', outcome: 'Infrared Sauna', date: '2026-11-28', time: '10:30' },
    });
    assert.equal(r.queued, true); assert.equal(r.messageId, 'm1');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://server.gallabox.com/devapi/messages/whatsapp');
    assert.equal(calls[0].init.headers.apiKey, 'k'); assert.equal(calls[0].init.headers.apiSecret, 's');
    const body = JSON.parse(calls[0].init.body);
    assert.deepEqual(body.recipient, { name: 'Deepthi Babu', phone: '919944298399' });
    assert.equal(body.channelId, 'ch1'); assert.equal(body.channelType, 'whatsapp');
    assert.equal(body.whatsapp.type, 'template');
    assert.equal(body.whatsapp.template.templateName, 'sw_booking_confirmed');
    assert.deepEqual(body.whatsapp.template.bodyValues, { name: 'Deepthi', session: 'Infrared Sauna', date: 'Sat, 28 Nov 2026', time: '10:30 am', ref: 'SW-1' });
  } finally { globalThis.fetch = realFetch; }
});

test('whatsapp templates — every variable in the suggested wording gets a value', () => {
  const ctx = { name: 'Asha K', ref: 'SW-2', outcome: 'Salt Therapy', session: 'Salt Therapy', date: '2026-12-10', time: '18:00',
    amount: 500, balance: 800, expiresAt: '2026-12-12T06:00:00Z', plan: 'Float 10', usedLabel: '2 sessions', remaining: 3 };
  for (const [event, t] of Object.entries(WHATSAPP_TEMPLATES)) {
    const vars = [...t.sample.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
    const vals = t.values(ctx);
    assert.deepEqual(Object.keys(vals).sort(), [...new Set(vars)].sort(), event);
    for (const v of vars) assert.ok(String(vals[v]).length > 0, `${event}.${v} empty`);
    assert.match(t.templateName, /^[a-z0-9_]+$/, event);
  }
  assert.equal(friendlyTime('18:00'), '6:00 pm');
  assert.equal(friendlyDate('2026-12-10'), 'Thu, 10 Dec 2026');
});

test('12-hour reminder — due only inside the window, once per start time, not for late bookings', () => {
  const now = new Date('2026-12-10T00:00:00Z');
  const at = (h) => new Date(now.getTime() + h * H).toISOString();
  const b = (o) => ({ status: 'confirmed', created_at: at(-72), data: {}, ...o });
  const rows = [
    b({ ref: 'in-window', start_at: at(11.5) }),
    b({ ref: 'too-far', start_at: at(12.5) }),
    b({ ref: 'past', start_at: at(-1) }),
    b({ ref: 'cancelled', status: 'cancelled', start_at: at(6) }),
    b({ ref: 'already-sent', start_at: at(6), data: { reminder12h: { forStartAt: at(6) } } }),
    b({ ref: 'rescheduled', start_at: at(8), data: { reminder12h: { forStartAt: at(-30) } } }),
    b({ ref: 'booked-late', start_at: at(5), created_at: at(-2) }),
    b({ ref: 'exactly-12h', start_at: at(12) }),
  ];
  assert.deepEqual(bookingsDueReminder(rows, now).map((r) => r.ref), ['in-window', 'rescheduled', 'exactly-12h']);
});

test('wallet credit — 7 days before and on the expiry day (IST), from 09:00, once each', () => {
  const now = new Date('2026-12-10T04:00:00Z'); // 09:30 IST, 10 Dec
  const g = (id, exp, data = {}) => ({ id, customer_id: 'c', points: 500, data: { expiresAt: exp, ...data } });
  const grants = [
    g('in7', '2026-12-17T10:00:00Z'),
    g('in7-late-ist', '2026-12-17T20:00:00Z'), // 18 Dec 01:30 IST → not 7 days
    g('today', '2026-12-10T15:00:00Z'),
    g('today-sent', '2026-12-10T15:00:00Z', { expiryReminders: { today: 'x' } }),
    g('in7-sent', '2026-12-17T10:00:00Z', { expiryReminders: { d7: 'x' } }),
    g('expired', '2026-12-10T01:00:00Z', { expiredProcessed: true }),
    g('in6', '2026-12-16T10:00:00Z'),
  ];
  assert.deepEqual(creditsDueReminder(grants, now).map((d) => `${d.grant.id}:${d.kind}`), ['in7:7d', 'today:today']);
  assert.deepEqual(creditsDueReminder(grants, new Date('2026-12-10T02:00:00Z')), [], 'nothing before 09:00 IST');
  assert.equal(istDateOf('2026-12-17T20:00:00Z'), '2026-12-18');
});

test('emails — reminder, wallet and membership emails render and escape names', async () => {
  const { EMAIL_TEMPLATES } = await import('../../lib/email-templates.js');
  const ctx = { name: '<b>Asha</b>', ref: 'SW-2', session: 'Salt Therapy', date: '2026-12-10', time: '18:00', amount: 500, balance: 800, expiresAt: '2026-12-17T10:00:00Z', plan: 'Float 10', usedLabel: '1 session', remaining: 3 };
  for (const ev of ['booking_reminder_12h', 'wallet_credit_expiry_7d', 'wallet_credit_expiry_today', 'membership_session_used']) {
    const { subject, html } = EMAIL_TEMPLATES[ev].customer(ctx);
    assert.ok(subject && html.includes('SALT') || html.length > 500, ev);
    assert.ok(!html.includes('<b>Asha</b>'), `${ev} must escape the name`);
  }
  assert.match(EMAIL_TEMPLATES.booking_reminder_12h.customer(ctx).subject, /Thu, 10 Dec 2026 at 6:00 pm/);
  assert.match(EMAIL_TEMPLATES.wallet_credit_expiry_today.customer(ctx).subject, /Last day: ₹500/);
});
