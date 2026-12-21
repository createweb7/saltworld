// WhatsApp (Gallabox) templates, one per notification event.
//
// Every WhatsApp business message must use a template that Meta has approved.
// All use the client's existing approved templates (timestart,
// package_reminder_cc) as mapped in the client's notifications sheet;
// `sample` is each template's wording.
// To switch to a new template, create it in Gallabox (Templates → New) and
// change templateName + values here. Gallabox's API takes the values keyed by variable name:
//   whatsapp.template.bodyValues = { name: 'Asha', date: 'Sat, 28 Nov', ... }
//
// A row in the `templates` table (key = event, channel = 'whatsapp') can
// override the template name without a deploy: data.gallaboxTemplateName.

const IST = 'Asia/Kolkata';

// 'Thu, 10 Dec 2026' (en-IN's own format adds a comma before the year).
export function dateParts(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-IN', { timeZone: IST, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

// '2026-11-28' or an ISO timestamp → 'Sat, 28 Nov 2026'
export function friendlyDate(v) {
  if (!v) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? new Date(`${v}T12:00:00+05:30`) : new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return dateParts(d);
}

// '10:30' or an ISO timestamp → '10:30 am'
export function friendlyTime(v) {
  if (!v) return '';
  const m = String(v).match(/^(\d{1,2}):(\d{2})$/);
  const d = m ? new Date(`2000-01-01T${m[1].padStart(2, '0')}:${m[2]}:00+05:30`) : new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleTimeString('en-IN', { timeZone: IST, hour: 'numeric', minute: '2-digit', hour12: true });
}

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const firstName = (c) => String(c.name || 'there').trim().split(/\s+/)[0] || 'there';

const PACKAGE_REMINDER_CC = 'Hi {{name}} , this is Salt World reminding you that your {{variable_2}} set to expire on {{variable_3}}.  You have {{variable_4}}.  Feel free to connect with us by responding to this message for any further clarifications.';

// 'Float · 4-Session Pack' stays; 'Salt Cave · 3 Months' → 'Salt Cave · 3 Months Package'.
export function packageName(plan) {
  const n = String(plan || 'Salt World').trim();
  return /\b(pack|package)\b/i.test(n) ? n : `${n} Package`;
}

// '2 Coupons of worth ₹500 each. You have the option…' — the ₹500 credits
// expiring that day. Falls back to a total when it isn't whole ₹500s.
export const COUPON_VALUE = 500;
export function couponLine(c) {
  const amount = Number(c.amount) || 0;
  const n = amount > 0 && amount % COUPON_VALUE === 0 ? amount / COUPON_VALUE : 0;
  const what = n ? `${n} Coupon${n === 1 ? '' : 's'} of worth ${inr(COUPON_VALUE)} each` : `coupons worth ${inr(amount)}`;
  return `${what}. You have the option to redeem the coupon before the expiry date and still book the session within a year at your convenience`;
}

export const WHATSAPP_TEMPLATES = {
  // Client's existing approved 'timestart' (same as the 12-hour reminder) —
  // the email carries the full details and booking ref.
  booking_confirmation: {
    templateName: 'timestart',
    sample: 'Hi {{name}}, your session time is at {{variable_2}} Hope you will be available 30 minutes prior to your appointment. Kindly confirm',
    values: (c) => ({ name: firstName(c), variable_2: `${friendlyTime(c.time)} on ${friendlyDate(c.date)} (${c.outcome || c.therapy || 'your session'}).` }),
  },
  // Client's existing approved template (Gallabox, UTILITY):
  // "Hi {{name}}, your session time is at {{variable_2}} Hope you will be
  //  available 30 minutes prior to your appointment. Kindly confirm"
  booking_reminder_12h: {
    templateName: 'timestart',
    sample: 'Hi {{name}}, your session time is at {{variable_2}} Hope you will be available 30 minutes prior to your appointment. Kindly confirm',
    values: (c) => ({ name: firstName(c), variable_2: `${friendlyTime(c.time)} on ${friendlyDate(c.date)} (${c.session || 'your session'}).` }),
  },
  // Same 'timestart' wording as the confirmation, with the new time
  // (client's sheet: "Booking reschedule → timestart").
  booking_rescheduled: {
    templateName: 'timestart',
    sample: 'Hi {{name}}, your session time is at {{variable_2}} Hope you will be available 30 minutes prior to your appointment. Kindly confirm',
    values: (c) => ({ name: firstName(c), variable_2: `${friendlyTime(c.time)} on ${friendlyDate(c.date)} (${c.session || 'your session'}, rescheduled).` }),
  },
  // Client's existing approved 'package_reminder_cc' (UTILITY):
  // "Hi {{name}} , this is Salt World reminding you that your {{variable_2}}
  //  set to expire on {{variable_3}}. You have {{variable_4}}. Feel free to
  //  connect with us by responding to this message for any further clarifications."
  // Wording per the client's notifications sheet.
  //
  // "Coupon" = the ₹500 wallet credit. Sheet example: "…your coupon set to
  // expire on 29-December-2026. You have 2 Coupon of worth 500/- each. You
  // have the option to redeem the coupon before the expiry date and still
  // book the session within a year at your convenience."
  wallet_credit_expiry_7d: {
    templateName: 'package_reminder_cc',
    sample: PACKAGE_REMINDER_CC,
    values: (c) => ({ name: firstName(c), variable_2: 'coupon', variable_3: friendlyDate(c.expiresAt), variable_4: couponLine(c) }),
  },
  wallet_credit_expiry_2d: {
    templateName: 'package_reminder_cc',
    sample: PACKAGE_REMINDER_CC,
    values: (c) => ({ name: firstName(c), variable_2: 'coupon', variable_3: friendlyDate(c.expiresAt), variable_4: couponLine(c) }),
  },
  wallet_credit_expiry_today: {
    templateName: 'package_reminder_cc',
    sample: PACKAGE_REMINDER_CC,
    values: (c) => ({ name: firstName(c), variable_2: 'coupon', variable_3: `${friendlyDate(c.expiresAt)} (today)`, variable_4: couponLine(c) }),
  },
  // Session packs, after each session is used. Sheet example: "…your Solo
  // Float 60 mins - 4 Sessions Package set to expire on 22-Dec-2026. You have
  // 1 Session(s) remaining in your package."
  membership_session_used: {
    templateName: 'package_reminder_cc',
    sample: PACKAGE_REMINDER_CC,
    values: (c) => ({ name: firstName(c), variable_2: packageName(c.plan), variable_3: friendlyDate(c.expiresAt), variable_4: `${c.remaining ?? 0} Session(s) remaining in your package` }),
  },
  // Unlimited Salt Cave, every 15 days from the start date. Sheet example:
  // "…your Unlimited Salt Cave - 4months Package set to expire on
  // 22-Dec-2026. You have 11 days remaining in your package."
  membership_unlimited_update: {
    templateName: 'package_reminder_cc',
    sample: PACKAGE_REMINDER_CC,
    values: (c) => ({ name: firstName(c), variable_2: packageName(c.plan), variable_3: friendlyDate(c.expiresAt), variable_4: `${c.daysLeft} day${Number(c.daysLeft) === 1 ? '' : 's'} remaining in your package` }),
  },
  // Combo upgrade offer, an hour after a single-therapy visit is marked
  // Complete (lib/combo-upgrade.js). Reads: "Hi Asha , this is Salt World
  // reminding you that your combo offer set to expire on Wed, 23 Dec 2026,
  // 6:30 pm. You have the option to add more therapies to
  // your Float at combo prices, from just ₹1,120 more. Upgrade here: <link>.
  // Feel free to connect with us…"
  combo_upgrade_offer: {
    templateName: 'package_reminder_cc',
    sample: PACKAGE_REMINDER_CC,
    values: (c) => ({
      name: firstName(c), variable_2: 'combo offer',
      variable_3: `${friendlyDate(c.deadline)}, ${friendlyTime(c.deadline)}`,
      variable_4: `the option to add more therapies to your ${c.therapy || 'session'} at combo prices, from just ${inr(c.fromInr)} more. Upgrade here: ${c.link}`,
    }),
  },
};
