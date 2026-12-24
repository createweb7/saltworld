// SMS wording, one per notification event.
//
// `dlt` is the exact text to register on the DLT portal. TRAI rules (direction
// of 18 Nov 2025): each variable pre-tagged with its type — {#numeric#} digits
// only, {#alphanumeric#} text up to 40 characters — and at most two variables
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
export function smsVar(v) {
  return String(v ?? '')
    .replace(/[·–—]/g, '-').replace(/[‘’]/g, "'").replace(/₹/g, 'Rs.').replace(/&/g, 'and').replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .normalize('NFKD').replace(/[^\x20-\x7e]/g, '')
    .trim().slice(0, VAR_MAX).trim();
}

// "Tue 29 Dec 2026 at 6:00 pm"
const when = (c) => [friendlyDate(c.date), friendlyTime(c.time)].filter(Boolean).join(' at ');

const COUPON = {
  dlt: 'Your Salt World coupon worth Rs.{#numeric#} expires on {#alphanumeric#}. Book before then to use it. - Salt World',
  templateId: '',
  sample: ['500', 'Tue 29 Dec 2026'],
  values: (c) => [Math.round(Number(c.amount) || 0), friendlyDate(c.expiresAt)],
};

export const SMS_TEMPLATES = {
  // Sign-in code (lib/customer-auth.js issueOtp: 6 digits, valid 5 minutes).
  login_otp: {
    name: 'Login OTP',
    dlt: '{#numeric#} is your Salt World login OTP. It is valid for 5 minutes. Do not share it with anyone. - Salt World',
    templateId: '',
    sample: ['482913'],
    values: (c) => [c.code],
  },
  booking_confirmation: {
    name: 'Booking confirmed',
    dlt: 'Your Salt World booking {#alphanumeric#} is confirmed for {#alphanumeric#}. Please arrive 30 minutes early. - Salt World',
    templateId: '',
    sample: ['SW-2612-ABCD', 'Tue 29 Dec 2026 at 6:00 pm'],
    values: (c) => [c.ref, when(c)],
  },
  booking_rescheduled: {
    name: 'Booking rescheduled',
    dlt: 'Your Salt World booking {#alphanumeric#} has been moved to {#alphanumeric#}. Please arrive 30 minutes early. - Salt World',
    templateId: '',
    sample: ['SW-2612-ABCD', 'Tue 29 Dec 2026 at 6:00 pm'],
    values: (c) => [c.ref, when(c)],
  },
  booking_reminder_12h: {
    name: 'Booking reminder',
    dlt: 'Reminder: your Salt World booking {#alphanumeric#} is on {#alphanumeric#}. Please arrive 30 minutes early. - Salt World',
    templateId: '',
    sample: ['SW-2612-ABCD', 'Tue 29 Dec 2026 at 6:00 pm'],
    values: (c) => [c.ref, when(c)],
  },
  // The three coupon (wallet credit) reminders share one DLT template.
  wallet_credit_expiry_7d: { name: 'Coupon expiring', ...COUPON },
  wallet_credit_expiry_2d: { name: 'Coupon expiring', ...COUPON },
  wallet_credit_expiry_today: { name: 'Coupon expiring', ...COUPON },
  membership_session_used: {
    name: 'Membership sessions left',
    dlt: 'You have {#numeric#} session(s) left in your Salt World membership, valid until {#alphanumeric#}. - Salt World',
    templateId: '',
    sample: ['3', 'Tue 29 Dec 2026'],
    values: (c) => [c.remaining ?? 0, friendlyDate(c.expiresAt)],
  },
  membership_unlimited_update: {
    name: 'Membership days left',
    dlt: 'You have {#numeric#} day(s) left in your Salt World membership, valid until {#alphanumeric#}. - Salt World',
    templateId: '',
    sample: ['11', 'Tue 29 Dec 2026'],
    values: (c) => [c.daysLeft ?? 0, friendlyDate(c.expiresAt)],
  },
};

export function renderSms(event, context = {}) {
  const t = SMS_TEMPLATES[event];
  const vals = t.values(context);
  let i = 0;
  return t.dlt.replace(/\{#\w+#\}/g, () => smsVar(vals[i++]));
}
