// SMS (MySMSMantra): DLT wording, request shape, and failures the API reports with HTTP 200.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SMS_TEMPLATES, renderSms, smsVar } from '../../lib/notifications/sms-templates.js';
import { sendSms, smsReadyFor, normalizeIndianMobile, _resetSmsCache } from '../../lib/notifications/mysmsmantra.js';

const ctx = { name: 'Asha K', ref: 'SW-2612-ABCD', outcome: 'Sleep Optimization & Mental Clarity', date: '2026-12-29', time: '18:00',
  amount: 1000, expiresAt: '2026-12-29T06:00:00Z', plan: 'Salt Cave · 3 Months', remaining: 3, daysLeft: 11, code: '482913' };

test('sms wording — TRAI rules: at most 2 typed variables, not side by side, each within 40', () => {
  for (const [event, t] of Object.entries(SMS_TEMPLATES)) {
    const vals = t.values(ctx);
    assert.ok((t.dlt.match(/\{#\w+#\}/g) || []).length <= 2, `${event}: max 2 variables`);
    assert.doesNotMatch(t.dlt, /#\}\s*\{#/, `${event}: variables side by side`);
    assert.equal(t.sample.length, vals.length, `${event}: sample values`);
    assert.equal(vals.length, (t.dlt.match(/\{#\w+#\}/g) || []).length, event);
    (t.dlt.match(/\{#\w+#\}/g) || []).forEach((tag, i) => {
      assert.match(tag, /^\{#(num|alp|var)#\}$/, event);
      if (tag === '{#var#}') assert.ok(smsVar(vals[i], 30).length <= 30, `${event}: var within 30`);
      if (tag === '{#num#}') assert.match(smsVar(vals[i]), /^\d+$/, `${event}: numeric variable`);
    });
    for (const v of vals) { const s = smsVar(v); assert.ok(s.length > 0 && s.length <= 40, `${event}: "${s}"`); }
    assert.match(renderSms(event, ctx), /^[\x20-\x7e]+$/, event);
    assert.match(t.dlt, /Salt World$/, event);
    // Empty = registered wording still awaiting DLT approval (not sent yet).
    if (t.templateId) assert.match(t.templateId, /^\d{19}$/, `${event}: DLT template id`);
  }
  assert.equal(renderSms('booking_confirmation', { ...ctx, outcome: 'Salt Therapy' }),
    'Your Salt World booking SW-2612-ABCD is confirmed for Tue 29 Dec 2026 at 6:00 pm. Please arrive 30 minutes early. - Salt World');
  assert.match(renderSms('wallet_credit_expiry_2d', ctx), /worth Rs\.1000 expires on Tue 29 Dec 2026\./);
  assert.equal(renderSms('booking_cancelled', ctx),
    'Your Salt World booking SW-2612-ABCD for Tue 29 Dec 2026 at 6:00 pm has been cancelled. Any refund is added to your Salt World wallet. - Salt World');
  assert.equal(renderSms('gift_card_purchased', { amount: 2500, toName: 'A very long recipient name that goes on' }),
    'Your Salt World gift card worth Rs.2500 for A very long recipient name tha is ready. The code and PIN are in your email. - Salt World');
  assert.equal(renderSms('login_otp', ctx), '482913 is your Salt World login OTP. It is valid for 5 minutes. Do not share it with anyone. - Salt World');
});

test('sms phones — Indian mobiles only', () => {
  for (const p of ['+91 99442 98399', '919944298399', '09944298399', '9944298399']) assert.equal(normalizeIndianMobile(p), '919944298399');
  for (const p of ['', null, '12345', '+1 415 555 0100', '0441234567']) assert.equal(normalizeIndianMobile(p), null);
});

test('sms — sends only with an approved template, and reads ErrorCode not HTTP status', async () => {
  Object.assign(process.env, { MYSMSMANTRA_API_KEY: 'k', MYSMSMANTRA_CLIENT_ID: 'c', MYSMSMANTRA_SENDER_ID: 'SLTWLD', MYSMSMANTRA_DLT_ENTITY_ID: '1101', NEXT_PUBLIC_SUPABASE_URL: '', SUPABASE_SECRET_KEY: '' });
  const t = SMS_TEMPLATES.booking_confirmation;
  const realFetch = globalThis.fetch; const realId = t.templateId;
  const calls = []; let reply;
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); return new Response(reply, { status: 200 }); };
  const send = () => sendSms({ to: '99442 98399', templateKey: 'booking_confirmation', context: ctx });
  try {
    _resetSmsCache();
    t.templateId = '';
    assert.equal(await smsReadyFor('booking_confirmation'), false);
    assert.equal((await send()).error, 'dlt_template_id_missing');
    assert.equal(calls.length, 0);

    t.templateId = '1107';
    assert.equal(await smsReadyFor('booking_confirmation'), true);
    reply = JSON.stringify({ ErrorCode: 0, ErrorDescription: 'Success', Data: [{ MobileNumber: '919944298399', MessageId: 'm1' }] });
    assert.deepEqual(await send(), { queued: true, messageId: 'm1' });
    assert.equal(calls[0].url, 'https://api.mylogin.co.in/api/v2/SendSMS');
    const b = JSON.parse(calls[0].init.body);
    assert.equal(b.MobileNumbers, '919944298399'); assert.equal(b.SenderId, 'SLTWLD');
    assert.equal(b.PrincipleEntityId, '1101'); assert.equal(b.TemplateId, '1107');

    reply = JSON.stringify({ ErrorCode: 7, ErrorDescription: 'Invalid ApiCredentials', Data: null });
    const bad = await send();
    assert.equal(bad.queued, false); assert.match(bad.error, /Invalid ApiCredentials/);
    reply = '<html>down</html>';
    assert.equal((await send()).queued, false);
  } finally { globalThis.fetch = realFetch; t.templateId = realId; _resetSmsCache(); }
});
