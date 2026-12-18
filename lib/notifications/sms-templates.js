// SMS wording, one per notification event.
//
// `dlt` is the exact text to register on the DLT portal . Each variable carries its
// type, as TRAI requires: {#numeric#} is digits only, {#alphanumeric#} is text;
// up to 30 characters each. After approval, paste the DLT template ID into
// `templateId`: until then that event simply isn't sent by SMS. If the
// operator approves different wording, change `dlt` to match it exactly.
//
// Plain English characters only: ₹, dashes or curly quotes would turn the SMS
// into Unicode and cost more. Hence "Rs.".

import { friendlyDate, friendlyTime, packageName } from '@/lib/notifications/whatsapp-templates';

const VAR_MAX = 30;

// One DLT variable: plain characters, single spaces, at most 30 long.
export function smsVar(v) {
  return String(v ?? '')
    .replace(/[·–—]/g, '-').replace(/[‘’]/g, "'").replace(/₹/g, 'Rs.').replace(/&/g, 'and').replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .normalize('NFKD').replace(/[^\x20-\x7e]/g, '')
    .trim().slice(0, VAR_MAX).trim();
}

const first = (c) => String(c.name || '').trim().split(/\s+/)[0] || 'there';
const session = (c) => c.session || c.outcome || c.therapy || 'your session';
const when = (c) => [friendlyDate(c.date), friendlyTime(c.time)];

const COUPON = {
  dlt: 'Hi {#alphanumeric#}, your Salt World coupon worth Rs.{#numeric#} expires on {#alphanumeric#}. Book before then to use it. - Salt World',
  templateId: '',
  values: (c) => [first(c), Math.round(Number(c.amount) || 0), friendlyDate(c.expiresAt)],
};

export const SMS_TEMPLATES = {
  booking_confirmation: {
    dlt: 'Hi {#alphanumeric#}, your booking {#alphanumeric#} for {#alphanumeric#} is confirmed on {#alphanumeric#} at {#alphanumeric#}. Please arrive 30 minutes early. - Salt World',
    templateId: '',
    values: (c) => [first(c), c.ref, session(c), ...when(c)],
  },
  booking_rescheduled: {
    dlt: 'Hi {#alphanumeric#}, your booking {#alphanumeric#} for {#alphanumeric#} has been moved to {#alphanumeric#} at {#alphanumeric#}. Please arrive 30 minutes early. - Salt World',
    templateId: '',
    values: (c) => [first(c), c.ref, session(c), ...when(c)],
  },
  booking_reminder_12h: {
    dlt: 'Hi {#alphanumeric#}, a reminder of your {#alphanumeric#} session on {#alphanumeric#} at {#alphanumeric#}. Please arrive 30 minutes early. - Salt World',
    templateId: '',
    values: (c) => [first(c), session(c).replace(/^your session$/i, 'Salt World'), ...when(c)],
  },
  // The three coupon reminders share one DLT template.
  wallet_credit_expiry_7d: COUPON,
  wallet_credit_expiry_2d: COUPON,
  wallet_credit_expiry_today: COUPON,
  membership_session_used: {
    dlt: 'Hi {#alphanumeric#}, you have {#numeric#} session(s) left in your {#alphanumeric#}, valid until {#alphanumeric#}. - Salt World',
    templateId: '',
    values: (c) => [first(c), c.remaining ?? 0, packageName(c.plan), friendlyDate(c.expiresAt)],
  },
  membership_unlimited_update: {
    dlt: 'Hi {#alphanumeric#}, you have {#numeric#} day(s) left in your {#alphanumeric#}, valid until {#alphanumeric#}. - Salt World',
    templateId: '',
    values: (c) => [first(c), c.daysLeft, packageName(c.plan), friendlyDate(c.expiresAt)],
  },
};

export function renderSms(event, context = {}) {
  const t = SMS_TEMPLATES[event];
  const vals = t.values(context);
  let i = 0;
  return t.dlt.replace(/\{#\w+#\}/g, () => smsVar(vals[i++]));
}
