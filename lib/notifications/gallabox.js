// Salt World — Gallabox WhatsApp adapter.
//
// Docs: https://api-docs.gallabox.com/ (Postman collection)
// Endpoint: POST https://server.gallabox.com/devapi/messages/whatsapp
//   headers: { apiKey, apiSecret, Content-Type: application/json }
//   body: { channelId, channelType:'whatsapp',
//           recipient:{name, phone}, whatsapp:{ type:'template',
//           template:{ templateName, bodyValues:{ varName: value } } } }
//
// Credentials priority: process.env → integrations collection (admin-configured).

import { getSupabase } from '@/lib/supabase';

let _cache = { at: 0, cfg: null };
const CACHE_MS = 30_000;

export async function readGallaboxConfig() {
  const now = Date.now();
  if (now - _cache.at < CACHE_MS && _cache.cfg) return _cache.cfg;
  // Admin-saved settings; env vars win. A DB hiccup must not block sending.
  let cfg = {};
  try {
    const { data: row } = await getSupabase().from('integrations').select('value').eq('key', 'gallabox').maybeSingle();
    cfg = row?.value?.config || {};
  } catch { /* env only */ }
  const merged = {
    apiKey:    process.env.GALLABOX_API_KEY    || cfg.apiKey    || '',
    apiSecret: process.env.GALLABOX_API_SECRET || cfg.apiSecret || '',
    channelId: process.env.GALLABOX_CHANNEL_ID || cfg.channelId || '',
    baseUrl:   process.env.GALLABOX_BASE_URL   || cfg.baseUrl   || 'https://server.gallabox.com/devapi',
    defaultCountryCode: process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '91',
  };
  _cache = { at: now, cfg: merged };
  return merged;
}

export function _resetGallaboxCache() { _cache = { at: 0, cfg: null }; }

export async function gallaboxIsConfigured() {
  const cfg = await readGallaboxConfig();
  return Boolean(cfg.apiKey && cfg.apiSecret && cfg.channelId);
}

function normalizePhone(input, cc = '91') {
  const raw = String(input || '').trim().replace(/[^0-9+]/g, '').replace(/^\+/, '');
  if (!raw) return null;
  if (raw.startsWith(cc) && raw.length >= 11 && raw.length <= 15) return raw;
  if (/^[0-9]{10}$/.test(raw)) return `${cc}${raw}`;
  if (/^[1-9][0-9]{9,14}$/.test(raw)) return raw;
  return null;
}

async function loadTemplate(templateKey) {
  const supabase = getSupabase();
  const { data: row } = await supabase.from('templates').select('data').eq('key', templateKey).eq('channel', 'whatsapp').maybeSingle();
  return row?.data || null;
}

/**
 * Send a Gallabox WhatsApp template message.
 *
 * Request shape per Gallabox's API collection ("Send WhatsApp Template →
 * Message as Notification"):
 *   { channelId, channelType: 'whatsapp', recipient: { name, phone },
 *     context: { type: 'notification' },
 *     whatsapp: { type: 'template', template: { templateName, bodyValues: { varName: value } } } }
 * Response: { id, status: 'ACCEPTED', message }.
 *
 * @param {{to:string, name?:string, templateKey?:string, templateName?:string, bodyValues?:object}} args
 *   templateKey = notification event; its template + values come from
 *   lib/notifications/whatsapp-templates.js (args.context feeds them).
 * @returns {{queued:boolean, messageId?:string, error?:string, details?:any, status?:number}}
 */
export async function sendGallaboxTemplate(args) {
  const cfg = await readGallaboxConfig();
  if (!cfg.apiKey || !cfg.apiSecret || !cfg.channelId) {
    return { queued: false, error: 'gallabox_not_configured' };
  }
  const phone = normalizePhone(args.to, cfg.defaultCountryCode);
  if (!phone) return { queued: false, error: 'invalid_phone' };

  let templateName = args.templateName;
  let bodyValues = args.bodyValues || null;
  if (args.templateKey) {
    const { WHATSAPP_TEMPLATES } = await import('@/lib/notifications/whatsapp-templates');
    const def = WHATSAPP_TEMPLATES[args.templateKey];
    const override = await loadTemplate(args.templateKey).catch(() => null);
    if (!def && !override) return { queued: false, error: 'template_not_found', details: args.templateKey };
    templateName = override?.gallaboxTemplateName || def?.templateName;
    bodyValues = bodyValues || (def ? def.values(args.context || {}) : {});
  }
  if (!templateName) return { queued: false, error: 'template_name_required' };
  const values = Object.fromEntries(Object.entries(bodyValues || {}).map(([k, v]) => [k, String(v ?? '')]));

  const payload = {
    channelId: cfg.channelId,
    channelType: 'whatsapp',
    recipient: { name: args.name || 'Customer', phone },
    context: { type: 'notification' },
    whatsapp: { type: 'template', template: { templateName, bodyValues: values } },
  };

  try {
    const res = await fetch(`${cfg.baseUrl.replace(/\/$/, '')}/messages/whatsapp`, {
      method: 'POST',
      headers: {
        apiKey: cfg.apiKey,
        apiSecret: cfg.apiSecret,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const text = await res.text().catch(() => '');
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* keep raw */ }
    if (!res.ok) {
      return { queued: false, error: 'gallabox_api_error', status: res.status, details: data || text };
    }
    const messageId = data?.id || data?.messageId || null;
    return { queued: true, messageId, apiResponse: data };
  } catch (err) {
    return { queued: false, error: 'network_error', details: String(err?.message || err) };
  }
}
