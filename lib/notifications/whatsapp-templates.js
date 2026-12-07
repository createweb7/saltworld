// WhatsApp (Gallabox) templates, one per notification event.
//
// Every WhatsApp business message must use a template that Meta has approved.
// All use the client's existing approved templates (timestart,
// package_reminder, package_reminder_cc); `sample` is each template's wording.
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
  // Client's existing approved 'package_reminder_cc' (UTILITY):
  // "Hi {{name}} , this is Salt World reminding you that your {{variable_2}}
  //  set to expire on {{variable_3}}. You have {{variable_4}}. Feel free to
  //  connect with us by responding to this message for any further clarifications."
  wallet_credit_expiry_7d: {
    templateName: 'package_reminder_cc',
    sample: 'Hi {{name}} , this is Salt World reminding you that your {{variable_2}} set to expire on {{variable_3}}.  You have {{variable_4}}.  Feel free to connect with us by responding to this message for any further clarifications.',
    values: (c) => ({ name: firstName(c), variable_2: `${inr(c.amount)} wallet credit`, variable_3: friendlyDate(c.expiresAt), variable_4: `${inr(c.balance)} in your Salt World wallet. Use it on your next booking before it expires` }),
  },
  wallet_credit_expiry_today: {
    templateName: 'package_reminder_cc',
    sample: 'Hi {{name}} , this is Salt World reminding you that your {{variable_2}} set to expire on {{variable_3}}.  You have {{variable_4}}.  Feel free to connect with us by responding to this message for any further clarifications.',
    values: (c) => ({ name: firstName(c), variable_2: `${inr(c.amount)} wallet credit`, variable_3: `${friendlyDate(c.expiresAt)} (today)`, variable_4: `${inr(c.balance)} in your Salt World wallet. Book today to use it` }),
  },
  // Client's existing approved template (Gallabox, UTILITY):
  // "Hi {{name}} , this is Salt World reminding you that your {{variable_2}} is
  //  set to expire on {{variable_3}}. You have {{variable_4}} sessions remaining.
  //  Please avail the remaining sessions before the package gets expired. ..."
  membership_session_used: {
    templateName: 'package_reminder',
    sample: 'Hi {{name}} , this is Salt World reminding you that your {{variable_2}} is set to expire on {{variable_3}}. You have {{variable_4}} sessions remaining. Please avail the remaining sessions before the package gets expired. Feel free to connect with us by responding to this message for any further clarifications.',
    values: (c) => ({ name: firstName(c), variable_2: `${c.plan || 'Salt World'} membership`, variable_3: friendlyDate(c.expiresAt), variable_4: String(c.remaining ?? '') }),
  },
};
