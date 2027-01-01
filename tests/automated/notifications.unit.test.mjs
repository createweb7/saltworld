// WhatsApp/email notifications: Gallabox request shape, template values,
// and when the 12-hour booking reminder / wallet-expiry reminders are due.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WHATSAPP_TEMPLATES, friendlyDate, friendlyTime, couponLine, packageName } from '../../lib/notifications/whatsapp-templates.js';
import { bookingsDueReminder, creditsDueReminder, groupCreditReminders, unlimitedDueUpdate, istDateOf } from '../../lib/reminders.js';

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
    assert.equal(body.whatsapp.template.templateName, 'timestart');
    assert.deepEqual(body.whatsapp.template.bodyValues, { name: 'Deepthi', variable_2: '10:30 am on Sat, 28 Nov 2026 (Infrared Sauna).' });
  } finally { globalThis.fetch = realFetch; }
});

test('whatsapp templates — every variable in the suggested wording gets a value', () => {
  const ctx = { name: 'Asha K', ref: 'SW-2', outcome: 'Salt Therapy', session: 'Salt Therapy', date: '2026-12-10', time: '18:00',
    amount: 500, balance: 800, expiresAt: '2026-12-12T06:00:00Z', plan: 'Float 10', usedLabel: '2 sessions', remaining: 3, daysLeft: 11 };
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
    b({ ref: 'holding-no-notify', start_at: at(6), data: { notifySkipped: true } }),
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
  const ctx = { name: '<b>Asha</b>', ref: 'SW-2', session: 'Salt Therapy', date: '2026-12-10', time: '18:00', amount: 500, balance: 800, expiresAt: '2026-12-17T10:00:00Z', plan: 'Float 10', usedLabel: '1 session', remaining: 3, daysLeft: 11 };
  for (const ev of ['booking_reminder_12h', 'booking_rescheduled', 'wallet_credit_expiry_7d', 'wallet_credit_expiry_2d', 'wallet_credit_expiry_today', 'membership_session_used', 'membership_unlimited_update']) {
    const { subject, html } = EMAIL_TEMPLATES[ev].customer(ctx);
    assert.ok(subject && html.includes('SALT') || html.length > 500, ev);
    assert.ok(!html.includes('<b>Asha</b>'), `${ev} must escape the name`);
  }
  assert.match(EMAIL_TEMPLATES.booking_reminder_12h.customer(ctx).subject, /Thu, 10 Dec 2026 at 6:00 pm/);
  assert.match(EMAIL_TEMPLATES.wallet_credit_expiry_today.customer(ctx).subject, /Last day: your Salt World coupon expires today/);
  assert.match(EMAIL_TEMPLATES.booking_rescheduled.customer(ctx).subject, /Rescheduled: .*Thu, 10 Dec 2026 at 6:00 pm/);
});

test('coupon reminders — 2 days before too, and one message per customer per day', () => {
  const now = new Date('2026-12-10T04:00:00Z'); // 09:30 IST, 10 Dec
  const g = (id, cust, exp, data = {}) => ({ id, customer_id: cust, points: 500, data: { expiresAt: exp, ...data } });
  const grants = [
    g('a1', 'A', '2026-12-12T10:00:00Z'), g('a2', 'A', '2026-12-12T12:00:00Z'), // A: two coupons, 2 days out
    g('a2-sent', 'A', '2026-12-12T10:00:00Z', { expiryReminders: { d2: 'x' } }),
    g('b1', 'B', '2026-12-17T10:00:00Z'),                                     // B: 7 days out
  ];
  const due = creditsDueReminder(grants, now);
  assert.deepEqual(due.map((d) => `${d.grant.id}:${d.kind}`), ['a1:2d', 'a2:2d', 'b1:7d']);
  const groups = groupCreditReminders(due, { A: 1500, B: 200 });
  const byCust = Object.fromEntries(groups.map((x) => [x.customerId, x]));
  assert.equal(groups.length, 2);
  assert.equal(byCust.A.amount, 1000); assert.equal(byCust.A.grants.length, 2);
  assert.equal(byCust.B.amount, 200, 'capped at the wallet balance');
});

test('coupon + package wording follows the client sheet', () => {
  const t = WHATSAPP_TEMPLATES;
  assert.equal(couponLine({ amount: 1000 }), '2 Coupons of worth ₹500 each. You have the option to redeem the coupon before the expiry date and still book the session within a year at your convenience');
  assert.match(couponLine({ amount: 500 }), /^1 Coupon of worth ₹500 each\./);
  assert.match(couponLine({ amount: 300 }), /^coupons worth ₹300\./);
  assert.deepEqual(t.wallet_credit_expiry_2d.values({ name: 'Ankit Rao', amount: 1000, expiresAt: '2026-12-29T06:00:00Z' }).variable_2, 'coupon');
  assert.equal(packageName('Float · 4-Session Pack'), 'Float · 4-Session Pack');
  assert.equal(packageName('Salt Cave · 3 Months'), 'Salt Cave · 3 Months Package');
  const used = t.membership_session_used.values({ name: 'Vamshi', plan: 'Float · 4-Session Pack', expiresAt: '2026-12-22T06:00:00Z', remaining: 1 });
  assert.equal(used.variable_4, '1 Session(s) remaining in your package');
  assert.equal(t.membership_session_used.templateName, 'package_reminder_cc');
  const unl = t.membership_unlimited_update.values({ name: 'Vamshi', plan: 'Salt Cave · 3 Months', expiresAt: '2026-12-22T06:00:00Z', daysLeft: 11 });
  assert.equal(unl.variable_4, '11 days remaining in your package');
  assert.equal(t.booking_rescheduled.templateName, 'timestart');
});

test('unlimited salt cave — update every 15 days from the start date, once each, from 09:00 IST', () => {
  const now = new Date('2026-12-10T04:00:00Z'); // 09:30 IST, 10 Dec
  const sub = (id, start, o = {}) => ({ id, status: 'active', plan_snapshot: { type: 'unlimited' }, starts_at: start, expires_at: '2027-02-01T00:00:00Z', data: {}, ...o });
  const subs = [
    sub('day15', '2026-11-25T05:00:00Z'),
    sub('day14', '2026-11-26T05:00:00Z'),
    sub('day30', '2026-11-10T05:00:00Z'),
    sub('day30-sent', '2026-11-10T05:00:00Z', { data: { unlimitedUpdates: { lastMark: 2 } } }),
    sub('day31-mark2-pending', '2026-11-09T05:00:00Z', { data: { unlimitedUpdates: { lastMark: 1 } } }),
    sub('sessions-plan', '2026-11-25T05:00:00Z', { plan_snapshot: { type: 'sessions' } }),
    sub('frozen', '2026-11-25T05:00:00Z', { status: 'frozen' }),
    sub('expired', '2026-11-25T05:00:00Z', { expires_at: '2026-12-09T00:00:00Z' }),
  ];
  const due = unlimitedDueUpdate(subs, now);
  assert.deepEqual(due.map((d) => `${d.sub.id}:${d.mark}`), ['day15:1', 'day30:2', 'day31-mark2-pending:2']);
  assert.equal(due[0].daysLeft, 53); // 10 Dec → 1 Feb
  assert.deepEqual(unlimitedDueUpdate(subs, new Date('2026-12-10T02:00:00Z')), [], 'nothing before 09:00 IST');
});
