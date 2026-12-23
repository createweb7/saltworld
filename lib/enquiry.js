// Website enquiries: field rules shared by the forms and the API, so both
// always agree on what is valid.
import { isValidEmail, EMAIL_INVALID_MESSAGE } from '@/lib/email-validation';

export const ENQUIRY_TOPICS = ['Booking help', 'Prices and packages', 'Memberships', 'Gift cards', 'Shop order', 'Team or corporate event', 'Open a salt room', 'Feedback', 'Something else'];
export const TEAM_SIZES = ['1–15', '16–50', '51–150', '150+'];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'closed', 'spam'];
export const MESSAGE_MAX = 1000;

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim().slice(0, max);
const oneLine = (v, max) => clean(v, max).replace(/\s+/g, ' ');
const LINK = /(https?:\/\/|www\.)/gi;

/** "+919876543210" for a valid number, otherwise null. Indian mobiles may be
 *  typed with or without 0 / 91; other countries need a leading +. */
export function normalizePhone(input) {
  const raw = String(input || '').trim();
  if (!/^\+?[\d\s().-]+$/.test(raw)) return null;
  const digits = raw.replace(/\D/g, '');
  const indian = digits.replace(/^(0|91)(?=\d{10}$)/, '');
  if (/^[6-9]\d{9}$/.test(indian) && (!raw.startsWith('+') || digits.startsWith('91'))) return `+91${indian}`;
  if (raw.startsWith('+') && !digits.startsWith('91') && /^[1-9]\d{7,14}$/.test(digits)) return `+${digits}`;
  return null;
}

/** kind: 'contact' | 'corporate' | 'newsletter'. Returns { values, errors }, errors keyed by field. */
export function validateEnquiry(body = {}, kind = 'contact') {
  if (kind === 'newsletter') {
    // Footer sign-up: email only.
    const email = oneLine(body.email, 255).toLowerCase();
    const errors = {};
    if (!email) errors.email = 'Please enter your email.';
    else if (!isValidEmail(email)) errors.email = EMAIL_INVALID_MESSAGE;
    return { values: { name: '', email, phone: '', topic: 'Newsletter', message: '', company: '', teamSize: '' }, errors };
  }
  const contact = kind === 'contact';
  const values = {
    name: oneLine(body.name, 81),
    email: oneLine(body.email, 255).toLowerCase(),
    phone: oneLine(body.phone, 25),
    topic: contact ? oneLine(body.topic, 60) : 'Team or corporate event',
    message: clean(body.message, MESSAGE_MAX + 1),
    company: contact ? '' : oneLine(body.company, 120),
    teamSize: contact ? '' : oneLine(body.teamSize, 20),
  };
  const errors = {};

  if (!values.name) errors.name = 'Please enter your name.';
  else if (values.name.length < 2 || !/\p{L}/u.test(values.name)) errors.name = 'Please enter your full name.';
  else if (values.name.length > 80) errors.name = 'Please use 80 characters or fewer.';
  else if (/[<>]|https?:|www\./i.test(values.name)) errors.name = 'Please enter a name without links or symbols.';

  if (!values.email) errors.email = 'Please enter your email.';
  else if (!isValidEmail(values.email)) errors.email = EMAIL_INVALID_MESSAGE;

  if (values.phone) {
    const phone = normalizePhone(values.phone);
    if (phone) values.phone = phone;
    else errors.phone = 'Please enter a valid 10-digit mobile number, or start with + for other countries.';
  } else if (contact) errors.phone = 'Please enter your mobile number.';

  if (contact && !ENQUIRY_TOPICS.includes(values.topic)) errors.topic = 'Please choose a topic.';
  if (values.teamSize && !TEAM_SIZES.includes(values.teamSize)) errors.teamSize = 'Please choose a team size.';

  if (contact && values.message.length < 10) errors.message = values.message ? 'Please add a little more detail (at least 10 characters).' : 'Please write your message.';
  else if (values.message.length > MESSAGE_MAX) errors.message = `Please keep it under ${MESSAGE_MAX} characters.`;
  else if ((values.message.match(LINK) || []).length > 2) errors.message = 'Please include no more than two links.';

  return { values, errors };
}
