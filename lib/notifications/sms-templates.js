// SMS wording, one per notification event.
//
// `dlt` is the exact text registered on the DLT portal (Airtel stores the
// variable tags as {#num#} / {#alp#}; all 7 approved 24-Dec-2026, header SLTWRD). TRAI rules (direction
// of 18 Nov 2025): each variable pre-tagged with its type — {#num#} digits
// only, {#alp#} text up to 40 characters — and at most two variables
// per template, never side by side. Hence date and time travel as one
// variable ("Tue 29 Dec 2026 at 6:00 pm"). After approval, paste the DLT
// template ID into `templateId`: until then that event simply isn't sent by
// SMS. If the operator approves different wording, change `dlt` to match it
// exactly.
//
// Plain English characters only: Rupee signs, long dashes or curly quotes would
// turn the SMS into Unicode and cost more. Hence "Rs.".

import { friendlyDate, friendlyTime } from '@/lib/notifications/whatsapp-templates';

const VAR_MAX = 40;

// One DLT variable: plain characters, single spaces, at most 40 long.
export function smsVar(v, max = VAR_MAX) {
  return String(v ?? '')
    .replace(/[·–—]/g, '-').replace(/[‘’]/g, "'").replace(/₹/g, 'Rs.').replace(/&/g, 'and').replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .normalize('NFKD').replace(/[^\x20-\x7e]/g, '')
    .trim().slice(0, max).trim();
}

// "Tue 29 Dec 2026 at 6:00 pm"
const when = (c) => [friendlyDate(c.date), friendlyTime(c.time)].filter(Boolean).join(' at ');

const COUPON = {
  dlt: 'Your Salt World coupon worth Rs.{#num#} expires on {#alp#}. Book before then to use it. - Salt World',
  templateId: '1077527890032636980',
  sample: ['500', 'Tue 29 Dec 2026'],
  values: (c) => [Math.round(Number(c.amount) || 0), friendlyDate(c.expiresAt)],
};

export const SMS_TEMPLATES = {
  // Sign-in code (lib/customer-auth.js issueOtp: 6 digits, valid 5 minutes).
  login_otp: {
    name: 'Login OTP',
    dlt: '{#num#} is your Salt World login OTP. It is valid for 5 minutes. Do not share it with anyone. - Salt World',
    templateId: '1077470090033658197',
    sample: ['482913'],
    values: (c) => [c.code],
  },
  booking_confirmation: {
    name: 'Booking confirmed',
    dlt: 'Your Salt World booking {#alp#} is confirmed for {#alp#}. Please arrive 30 minutes early. - Salt World',
    templateId: '1077563250030273789',
    sample: ['SW-2612-ABCD', 'Tue 29 Dec 2026 at 6:00 pm'],
    values: (c) => [c.ref, when(c)],
  },
  booking_rescheduled: {
    name: 'Booking rescheduled',
    dlt: 'Your Salt World booking {#alp#} has been moved to {#alp#}. Please arrive 30 minutes early. - Salt World',
    templateId: '1077551730032672023',
    sample: ['SW-2612-ABCD', 'Tue 29 Dec 2026 at 6:00 pm'],
    values: (c) => [c.ref, when(c)],
  },
  booking_reminder_12h: {
    name: 'Booking reminder',
    dlt: 'Reminder: your Salt World booking {#alp#} is on {#alp#}. Please arrive 30 minutes early. - Salt World',
    templateId: '1077540140032656658',
    sample: ['SW-2612-ABCD', 'Tue 29 Dec 2026 at 6:00 pm'],
    values: (c) => [c.ref, when(c)],
  },
  // The three coupon (wallet credit) reminders share one DLT template.
  wallet_credit_expiry_7d: { name: 'Coupon expiring', ...COUPON },
  wallet_credit_expiry_2d: { name: 'Coupon expiring', ...COUPON },
  wallet_credit_expiry_today: { name: 'Coupon expiring', ...COUPON },
  membership_session_used: {
    name: 'Membership sessions left',
    dlt: 'You have {#num#} session(s) left in your Salt World membership, valid until {#alp#}. - Salt World',
    templateId: '1077514150030258381',
    sample: ['3', 'Tue 29 Dec 2026'],
    values: (c) => [c.remaining ?? 0, friendlyDate(c.expiresAt)],
  },
  membership_unlimited_update: {
    name: 'Membership days left',
    dlt: 'You have {#num#} day(s) left in your Salt World membership, valid until {#alp#}. - Salt World',
    templateId: '1077493830032616971',
    sample: ['11', 'Tue 29 Dec 2026'],
    values: (c) => [c.daysLeft ?? 0, friendlyDate(c.expiresAt)],
  },
  // Approved 31-Dec-2026. These three were registered with plain {#var#}
  // tags (any characters, up to 30), so their values are cut at 30.
  booking_cancelled: {
    name: 'Booking cancelled',
    dlt: 'Your Salt World booking {#var#} for {#var#} has been cancelled. Any refund is added to your Salt World wallet. - Salt World',
    templateId: '1077459550075637281',
    sample: ['SW-2612-ABCD', 'Tue 29 Dec 2026 at 6:00 pm'],
    values: (c) => [c.ref, when(c)],
  },
  order_confirmation: {
    name: 'Order confirmed',
    dlt: 'Thank you for your Salt World order of Rs.{#var#}. Your order number is {#var#}. - Salt World',
    templateId: '1077222920076426275',
    sample: ['1499', 'SW-ORD-ABCD'],
    values: (c) => [Math.round(Number(c.total) || 0), c.ref],
  },
  gift_card_purchased: {
    name: 'Gift card bought',
    dlt: 'Your Salt World gift card worth Rs.{#var#} for {#var#} is ready. The code and PIN are in your email. - Salt World',
    templateId: '1077189010078413580',
    sample: ['2500', 'Asha'],
    values: (c) => [Math.round(Number(c.amount) || 0), c.toName || 'your friend'],
  },
};

export function renderSms(event, context = {}) {
  const t = SMS_TEMPLATES[event];
  const vals = t.values(context);
  let i = 0;
  return t.dlt.replace(/\{#(\w+)#\}/g, (_, type) => smsVar(vals[i++], type === 'var' ? 30 : VAR_MAX));
}
