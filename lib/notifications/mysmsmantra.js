// Salt World — MySMSMantra SMS adapter.
//
// Docs: https://www.mysmsmantra.com/api.html, https://api.mylogin.co.in/swagger/
// Endpoint: POST https://api.mylogin.co.in/api/v2/SendSMS (JSON)
// The API answers HTTP 200 even when it refuses a message: success is
// ErrorCode 0, e.g. { ErrorCode: 7, ErrorDescription: 'Invalid ApiCredentials' }.
//
// Indian SMS must match a DLT-approved template and carry its ID, so only the
// events in sms-templates.js that have a templateId can be sent.
//
// Credentials priority: process.env → integrations table (admin-configured).

import { getSupabase } from '@/lib/supabase';
import { SMS_TEMPLATES, renderSms } from '@/lib/notifications/sms-templates';

let _cache = { at: 0, cfg: null };
const CACHE_MS = 30_000;
const TIMEOUT_MS = 15_000;

export async function readSmsConfig() {
  const now = Date.now();
  if (now - _cache.at < CACHE_MS && _cache.cfg) return _cache.cfg;
  // Admin-saved settings; env vars win. A DB hiccup must not block sending.
  let cfg = {};
  try {
    const { data: row } = await getSupabase().from('integrations').select('value').eq('key', 'mysmsmantra').maybeSingle();
    cfg = row?.value?.config || {};
  } catch { /* env only */ }
  const merged = {
    apiKey:      process.env.MYSMSMANTRA_API_KEY       || cfg.apiKey      || '',
    clientId:    process.env.MYSMSMANTRA_CLIENT_ID     || cfg.clientId    || '',
    senderId:    process.env.MYSMSMANTRA_SENDER_ID     || cfg.senderId    || '',
    dltEntityId: process.env.MYSMSMANTRA_DLT_ENTITY_ID || cfg.dltEntityId || '',
    baseUrl:     process.env.MYSMSMANTRA_BASE_URL      || 'https://api.mylogin.co.in/api/v2',
  };
  _cache = { at: now, cfg: merged };
  return merged;
}

export function _resetSmsCache() { _cache = { at: 0, cfg: null }; }

export async function smsIsConfigured() {
  const c = await readSmsConfig();
  return Boolean(c.apiKey && c.clientId && c.senderId && c.dltEntityId);
}

// Can this event go out by SMS today? (account set up + approved template)
export async function smsReadyFor(event) {
  return Boolean(SMS_TEMPLATES[event]?.templateId) && (await smsIsConfigured());
}

// Indian mobiles only (DLT routes don't deliver abroad) → '919944298399'.
export function normalizeIndianMobile(input) {
  let d = String(input || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `91${d}` : null;
}

/**
 * Send the approved SMS for a notification event.
 * @param {{to:string, templateKey:string, context?:object}} args
 * @returns {{queued:boolean, messageId?:string, error?:string, details?:any}}
 */
export async function sendSms({ to, templateKey, context = {} }) {
  const cfg = await readSmsConfig();
  if (!(await smsIsConfigured())) return { queued: false, error: 'sms_not_configured' };
  const tpl = SMS_TEMPLATES[templateKey];
  if (!tpl) return { queued: false, error: 'template_not_found', details: templateKey };
  if (!tpl.templateId) return { queued: false, error: 'dlt_template_id_missing', details: templateKey };
  const phone = normalizeIndianMobile(to);
  if (!phone) return { queued: false, error: 'invalid_phone' };

  try {
    const res = await fetch(`${cfg.baseUrl.replace(/\/$/, '')}/SendSMS`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ApiKey: cfg.apiKey, ClientId: cfg.clientId, SenderId: cfg.senderId,
        Message: renderSms(templateKey, context), MobileNumbers: phone,
        Is_Unicode: false, Is_Flash: false,
        PrincipleEntityId: cfg.dltEntityId, TemplateId: tpl.templateId, // "Principle" is their spelling
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await res.text().catch(() => '');
    let data = null;
    try { data = JSON.parse(text); } catch { /* not JSON → treated as a failure */ }
    // The manual shows ErrorCode, the API schema errorCode: accept both.
    const code = data?.ErrorCode ?? data?.errorCode;
    const description = data?.ErrorDescription ?? data?.errorDescription;
    if (!res.ok || code === undefined || code === null || Number(code) !== 0) {
      return { queued: false, error: `sms_rejected: ${description || `HTTP ${res.status}`}`, details: code ?? text.slice(0, 300) };
    }
    const list = data.Data ?? data.data;
    const item = Array.isArray(list) ? list[0] : list;
    return { queued: true, messageId: item?.MessageId ?? item?.messageId ?? (typeof item === 'string' ? item : null) };
  } catch (err) {
    return { queued: false, error: 'network_error', details: String(err?.name || err) };
  }
}
