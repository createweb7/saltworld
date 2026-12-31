import { createHmac, randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { validateEnquiry } from '@/lib/enquiry';

// POST /api/leads: the contact form and the team enquiry form.
// Order matters: cheap checks first, then the captcha, then the database.

const KINDS = { contact: 'contact', 'corporate-band': 'corporate', 'salt-room-business': 'contact', newsletter: 'newsletter' };
const MAX_PER_HOUR = 5;

const fail = (status, error, message, extra) => NextResponse.json({ error, message, ...extra }, { status });

// Google reCAPTCHA v3: 0.0 = bot … 1.0 = human. Google suggests 0.5.
const MIN_SCORE = 0.5;

/** true = passed, false = failed, null = captcha not set up (no secret key). */
export async function captchaPassed(token, ip, source) {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) return null;
  if (!token || typeof token !== 'string' || token.length > 4096) return false;
  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    const j = await res.json();
    const action = String(source).replace(/[^A-Za-z/_]/g, '_');
    const passed = j?.success === true && (j.score ?? 0) >= MIN_SCORE && (!j.action || j.action === action);
    if (!passed) console.warn('recaptcha rejected', { score: j?.score, action: j?.action, codes: j?.['error-codes'] });
    return passed;
  } catch (e) {
    console.error('recaptcha check failed', e);
    return false;
  }
}

export async function createEnquiry(req, background) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return fail(400, 'invalid_request', 'Something went wrong. Please try again.');

  // Hidden field people never see. Bots fill it in: pretend it worked.
  if (body.website) return NextResponse.json({ ok: true });

  const kind = Object.hasOwn(KINDS, body.source) ? KINDS[body.source] : null;
  if (!kind) return fail(400, 'invalid_source', 'Something went wrong. Please try again.');

  const { values, errors } = validateEnquiry(body, kind);
  if (Object.keys(errors).length) return fail(422, 'invalid_fields', 'Please check the highlighted fields.', { errors });

  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '';
  if ((await captchaPassed(body.captchaToken, ip, body.source)) === false) {
    return fail(400, 'captcha_failed', 'We couldn’t confirm you’re not a robot. Please try again, or WhatsApp us instead.');
  }

  // Hourly limit per visitor, kept in the database because serverless
  // instances don't share memory. The address is stored only as a keyed hash.
  const supabase = getSupabase();
  const ipHash = ip ? createHmac('sha256', process.env.SUPABASE_SECRET_KEY || '').update(ip).digest('hex').slice(0, 32) : null;
  if (ipHash) {
    const { count } = await supabase.from('leads').select('id', { count: 'exact', head: true })
      .eq('data->>ipHash', ipHash).gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString());
    if ((count || 0) >= MAX_PER_HOUR) return fail(429, 'too_many', 'You’ve sent several messages already. Please WhatsApp or call us instead.');
  }

  // Newsletter: signing up twice is fine, but keep one row and one alert.
  if (kind === 'newsletter') {
    const { data: dup } = await supabase.from('leads').select('id').eq('source', 'newsletter').eq('email', values.email).limit(1);
    if (dup?.length) return NextResponse.json({ ok: true, already: true });
  }

  const { error } = await supabase.from('leads').insert({
    id: randomUUID(), name: values.name, email: values.email, company: values.company, team_size: values.teamSize,
    notes: values.message, source: body.source, status: 'new', created_at: new Date().toISOString(),
    data: { phone: values.phone, topic: values.topic, ipHash },
  });
  if (error) {
    console.error('enquiry insert failed', error);
    return fail(500, 'insert_failed', 'We couldn’t send your message. Please WhatsApp or call us instead.');
  }

  background(async () => {
    const { sendEmail, adminNotificationEmail } = await import('@/lib/resend');
    const { adminEnquiryAlertEmail } = await import('@/lib/email-templates');
    const to = adminNotificationEmail();
    if (!to) return;
    const { adminNewsletterAlertEmail } = await import('@/lib/email-templates');
    const mail = kind === 'newsletter' ? adminNewsletterAlertEmail(values) : adminEnquiryAlertEmail(values);
    const r = await sendEmail({ to, ...mail, replyTo: values.email });
    if (!r.ok) console.error('enquiry alert email failed', r.error);
  });
  return NextResponse.json({ ok: true });
}
