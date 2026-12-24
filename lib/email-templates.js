// Branded HTML email templates — plain table-based markup (no web fonts,
// no external CSS) so it renders consistently across Gmail/Outlook/Apple
// Mail. One shared layout, per-event content builders for the customer-
// facing confirmation and the shorter internal admin alert.

const BRAND_TEAL = '#0a3838';
const BRAND_TEAL_LIGHT = '#0f4f4a';
const INK = '#1a1a1a';
const MUTED = '#6b6b6b';
const BORDER = '#e5e0d5';
const BG = '#f7f4ee';

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout({ preheader = '', heading, intro = '', bodyHtml, ctaLabel, ctaHref, footerNote = '' }) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(heading)}</title>
</head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${BORDER};">
        <tr>
          <td style="background:${BRAND_TEAL};padding:24px 32px;text-align:center;">
            <img src="${ASSET_URL}/email/logo-white.png" width="160" height="35" alt="Salt World" style="display:block;margin:0 auto;width:160px;height:auto;border:0;" />
          </td>
        </tr>
        <tr>
          <td style="padding:36px 32px 8px 32px;">
            <h1 style="margin:0 0 12px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:${INK};font-weight:400;">${heading}</h1>
            ${intro ? `<p style="margin:0 0 20px 0;font-size:14.5px;line-height:1.6;color:${MUTED};">${intro}</p>` : ''}
          </td>
        </tr>
        <tr><td style="padding:0 32px;">${bodyHtml}</td></tr>
        ${ctaLabel && ctaHref ? `
        <tr>
          <td style="padding:28px 32px 8px 32px;">
            <a href="${esc(ctaHref)}" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;font-size:13.5px;font-weight:600;padding:13px 26px;border-radius:999px;">${esc(ctaLabel)}</a>
          </td>
        </tr>` : ''}
        <tr>
          <td style="padding:32px;">
            ${footerNote ? `<p style="margin:0 0 16px 0;font-size:12px;line-height:1.6;color:${MUTED};">${footerNote}</p>` : ''}
            <div style="border-top:1px solid ${BORDER};padding-top:16px;font-size:11.5px;line-height:1.7;color:${MUTED};">
              Salt World · ${ADDRESS}<br />
              <a href="tel:+917687878793" style="color:${MUTED};text-decoration:none;">+91 76878 78793</a> ·
              <a href="mailto:info@saltworld.in" style="color:${MUTED};text-decoration:none;">info@saltworld.in</a>
            </div>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function row(label, value) {
  if (value === undefined || value === null || value === '') return '';
  return `<tr>
    <td style="padding:9px 0;border-bottom:1px solid ${BORDER};font-size:13px;color:${MUTED};width:40%;">${esc(label)}</td>
    <td style="padding:9px 0;border-bottom:1px solid ${BORDER};font-size:13.5px;color:${INK};font-weight:500;text-align:right;">${value}</td>
  </tr>`;
}

function detailTable(rowsHtml) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:4px;">${rowsHtml}</table>`;
}

import { ADDRESS } from '@/lib/business';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://saltworld.in';
// Images in an email are fetched by the recipient's mail client, so they must
// be publicly reachable — never a localhost URL (local dev sends real emails).
const ASSET_URL = /localhost|127\.0\.0\.1/.test(BASE_URL)
  ? (process.env.EMAIL_ASSET_BASE_URL || 'https://saltworld.vercel.app')
  : BASE_URL;

/* ---------------- Customer-facing templates ---------------- */

export function bookingConfirmationEmail(ctx = {}) {
  const body = detailTable([
    row('Reference', ctx.ref),
    row('Session', ctx.outcome || ctx.therapy),
    row('Date', ctx.date),
    row('Time', ctx.time),
  ].join(''));
  return {
    subject: `Booking confirmed — ${ctx.ref || 'Salt World'}`,
    html: layout({
      preheader: `Your Salt World session is confirmed for ${ctx.date || 'your visit'}.`,
      heading: `See you soon, ${esc(ctx.name || 'there')}.`,
      intro: `Your session is confirmed. Here are the details for your records.`,
      bodyHtml: body,
      ctaLabel: 'View booking',
      ctaHref: `${BASE_URL}/account`,
    }),
  };
}

// Email-safe rendition of the on-site GiftCardPreview — a gradient "card"
// block built from nested tables so it survives Outlook's Word rendering
// engine (bgcolor fallback alongside the CSS gradient, no flexbox/grid).
function giftCardVisual({ giftTitle, amount, code, toName, fromName }) {
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0a3838"
    style="background:linear-gradient(135deg,#003D3A 0%,#005E58 55%,#00A79A 100%);border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:24px 26px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="color:#F5F1EA;font-size:10px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;opacity:0.85;">Salt World Gift</td>
          </tr>
          <tr><td style="height:14px;line-height:14px;font-size:0;">&nbsp;</td></tr>
          <tr>
            <td style="color:#F5F1EA;font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.3;">${esc(giftTitle)}</td>
          </tr>
          <tr><td style="height:12px;line-height:12px;font-size:0;">&nbsp;</td></tr>
          <tr>
            <td style="color:#F5F1EA;font-size:12px;opacity:0.85;">
              ${toName ? `To — <strong style="color:#ffffff;">${esc(toName)}</strong><br/>` : ''}
              ${fromName ? `From — <strong style="color:#ffffff;">${esc(fromName)}</strong>` : ''}
            </td>
          </tr>
          <tr><td style="height:18px;line-height:18px;font-size:0;">&nbsp;</td></tr>
          <tr>
            <td style="border-top:1px solid rgba(245,241,234,0.25);padding-top:14px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
                <td style="color:#F5F1EA;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;opacity:0.75;">Code</td>
                <td align="right" style="color:#ffffff;font-family:monospace;font-size:13px;font-weight:600;letter-spacing:0.5px;">${esc(code)}</td>
              </tr></table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>`;
}

export function giftCardPurchasedEmail(ctx = {}) {
  const visual = giftCardVisual({ giftTitle: ctx.giftTitle, amount: ctx.amount, code: ctx.code, toName: ctx.toName, fromName: ctx.name });
  const body = detailTable([
    row('Value', fmtINR(ctx.amount)),
    row('PIN', ctx.pin ? `<span style="font-family:monospace;">${esc(ctx.pin)}</span>` : null),
    row('Valid until', ctx.expiresAt),
  ].join(''));
  return {
    subject: `Your Salt World gift is ready — ${ctx.code || ''}`,
    html: layout({
      preheader: `Your gift is ready to view, download or send.`,
      heading: `Your gift is ready, ${esc(ctx.name || 'there')}.`,
      intro: ctx.toName
        ? `Your gift for ${esc(ctx.toName)} has been created. View it below, or open your account to download a printable certificate or share the code directly.`
        : `Your gift has been created. Add a recipient any time from your account — or view it below and download a printable certificate now.`,
      bodyHtml: visual + `<div style="height:20px;"></div>` + body,
      ctaLabel: 'View & download gift card',
      ctaHref: `${BASE_URL}/account/gifts/${ctx.giftId || ''}`,
      footerNote: 'Valid for 12 months from purchase, redeemable toward any Salt World booking. Use the code and PIN above to redeem at checkout, or look it up in your account.',
    }),
  };
}

export function orderConfirmationEmail(ctx = {}) {
  const itemRows = (ctx.items || []).map((it) =>
    row(`${it.name} × ${it.qty}`, fmtINR(it.price * it.qty))
  ).join('');
  const body = detailTable(itemRows + row('Total', `<strong>${fmtINR(ctx.total)}</strong>`));
  return {
    subject: `Order confirmed — ${ctx.ref || 'Salt World'}`,
    html: layout({
      preheader: `Your Salt World order is confirmed.`,
      heading: `Thanks for your order, ${esc(ctx.name || 'there')}.`,
      intro: `We're preparing your order for dispatch. Here's what you ordered.`,
      bodyHtml: body,
      ctaLabel: 'Track your order',
      ctaHref: `${BASE_URL}/account/orders/${ctx.orderId || ''}`,
    }),
  };
}

/* ---------------- Internal admin alert templates ---------------- */

function adminLayout({ heading, bodyHtml, ctaLabel, ctaHref, footerNote = 'Internal notification — sent to the ops inbox only.' }) {
  return layout({
    preheader: heading,
    heading,
    bodyHtml,
    ctaLabel,
    ctaHref,
    footerNote,
  });
}

export function adminBookingAlertEmail(ctx = {}) {
  const body = detailTable([
    row('Reference', ctx.ref),
    row('Customer', ctx.name),
    row('Session', ctx.outcome || ctx.therapy),
    row('Date', ctx.date),
    row('Time', ctx.time),
  ].join(''));
  return {
    subject: `New booking — ${ctx.ref || ''}`,
    html: adminLayout({
      heading: 'New booking received',
      bodyHtml: body,
      ctaLabel: 'Open in admin',
      ctaHref: `${BASE_URL}/admin/bookings`,
    }),
  };
}

export function adminEnquiryAlertEmail(v = {}) {
  const body = detailTable([
    row('Name', esc(v.name)),
    row('Phone', esc(v.phone)),
    row('Email', esc(v.email)),
    row('Topic', esc(v.topic)),
    row('Company', esc(v.company)),
    row('Team size', esc(v.teamSize)),
  ].join('')) + (v.message ? `<p style="margin:18px 0 0 0;font-size:14px;line-height:1.65;color:${INK};white-space:pre-line;">${esc(v.message)}</p>` : '');
  return {
    subject: `New enquiry: ${v.topic} (${v.name})`,
    html: adminLayout({
      heading: 'New website enquiry',
      bodyHtml: body,
      ctaLabel: 'Open in admin',
      ctaHref: `${BASE_URL}/admin/enquiries`,
    }),
  };
}

export function adminNewsletterAlertEmail(v = {}) {
  return {
    subject: `New newsletter subscriber: ${v.email}`,
    html: adminLayout({
      heading: 'New newsletter subscriber',
      bodyHtml: detailTable(row('Email', esc(v.email)) + row('Signed up', esc(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })))),
      ctaLabel: 'See all subscribers',
      ctaHref: `${BASE_URL}/admin/enquiries?view=newsletter`,
    }),
  };
}

export function adminPasswordResetEmail({ token }) {
  return {
    subject: 'Reset your Salt World admin password',
    html: adminLayout({
      heading: 'Reset your password',
      bodyHtml: `<p style="margin:0;font-size:14px;line-height:1.65;color:${INK};">Use the button below to choose a new password. The link works once and expires in 30 minutes. If you didn’t ask for this, you can ignore this email.</p>`,
      ctaLabel: 'Choose a new password',
      ctaHref: `${BASE_URL}/admin/reset/${token}`,
      footerNote: 'Sent because a password reset was requested for this admin account.',
    }),
  };
}

export function adminGiftAlertEmail(ctx = {}) {
  const body = detailTable([
    row('Gift of', ctx.giftTitle),
    row('Value', fmtINR(ctx.amount)),
    row('Code', ctx.code),
    row('From', ctx.name),
    row('To', ctx.toName || '— not set yet'),
  ].join(''));
  return {
    subject: `New gift purchased — ${fmtINR(ctx.amount)}`,
    html: adminLayout({
      heading: 'New gift purchased',
      bodyHtml: body,
      ctaLabel: 'Open in admin',
      ctaHref: `${BASE_URL}/admin/giftcards`,
    }),
  };
}

export function adminOrderAlertEmail(ctx = {}) {
  const itemRows = (ctx.items || []).map((it) => row(`${it.name} × ${it.qty}`, fmtINR(it.price * it.qty))).join('');
  const body = detailTable([row('Reference', ctx.ref), row('Customer', ctx.name)].join('') + itemRows + row('Total', `<strong>${fmtINR(ctx.total)}</strong>`));
  return {
    subject: `New order — ${ctx.ref || ''}`,
    html: adminLayout({
      heading: 'New order received',
      bodyHtml: body,
      ctaLabel: 'Open in admin',
      ctaHref: `${BASE_URL}/admin/orders`,
    }),
  };
}

// ---- Reminders & account updates (no admin copy — these are routine) ----
const rowE = (label, value) => row(label, value === undefined || value === null || value === '' ? value : esc(value));
// Dates arrive as 'YYYY-MM-DD' / ISO and times as 'HH:mm'; shown in IST.
function niceDate(v) {
  if (!v) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? new Date(`${v}T12:00:00+05:30`) : new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}
function niceTime(v) {
  const m = String(v || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return String(v || '');
  const d = new Date(`2000-01-01T${m[1].padStart(2, '0')}:${m[2]}:00+05:30`);
  return d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
}

export function bookingReminderEmail(ctx = {}) {
  return {
    subject: `Reminder: your Salt World session — ${niceDate(ctx.date)} at ${niceTime(ctx.time)}`,
    html: layout({
      preheader: `See you ${niceDate(ctx.date)} at ${niceTime(ctx.time)}.`,
      heading: `See you soon, ${esc(ctx.name || 'there')}.`,
      intro: 'A quick reminder of your upcoming session. Please arrive 10 minutes early.',
      bodyHtml: detailTable([rowE('Reference', ctx.ref), rowE('Session', ctx.session), rowE('Date', niceDate(ctx.date)), rowE('Time', niceTime(ctx.time))].join('')),
      ctaLabel: 'View booking',
      ctaHref: `${BASE_URL}/account`,
    }),
  };
}

// "Coupon" reminders (the ₹500 wallet credits): 7 days, 2 days, and on the day.
function walletExpiryEmail(ctx, daysLeft) {
  const when = niceDate(ctx.expiresAt);
  const lastDay = daysLeft === 0;
  const n = Number(ctx.amount) > 0 && Number(ctx.amount) % 500 === 0 ? Number(ctx.amount) / 500 : 0;
  const what = n ? `${n} coupon${n === 1 ? '' : 's'} worth ${fmtINR(500)} each` : `${fmtINR(ctx.amount)} of coupons`;
  return {
    subject: lastDay ? `Last day: your Salt World coupon${n === 1 ? '' : 's'} expire${n === 1 ? 's' : ''} today` : `Your Salt World coupon${n === 1 ? '' : 's'} expire${n === 1 ? 's' : ''} on ${when}`,
    html: layout({
      preheader: lastDay ? 'Redeem your coupon today before it expires.' : `Redeem your coupon before ${when}.`,
      heading: lastDay ? `Last day, ${esc(ctx.name || 'there')}.` : `Your coupon is waiting, ${esc(ctx.name || 'there')}.`,
      intro: `You have ${what}${lastDay ? ', expiring today' : `, expiring on ${when}`}. Redeem before the expiry date and you can still book the session within a year, at your convenience.`,
      bodyHtml: detailTable([rowE('Coupons', what), rowE('Expires on', when), rowE('Wallet balance', fmtINR(ctx.balance))].join('')),
      ctaLabel: 'Book a session',
      ctaHref: `${BASE_URL}/book`,
    }),
  };
}
export const walletExpiry7dEmail = (ctx = {}) => walletExpiryEmail(ctx, 7);
export const walletExpiry2dEmail = (ctx = {}) => walletExpiryEmail(ctx, 2);
export const walletExpiryTodayEmail = (ctx = {}) => walletExpiryEmail(ctx, 0);

export function bookingRescheduledEmail(ctx = {}) {
  return {
    subject: `Rescheduled: your Salt World session — ${niceDate(ctx.date)} at ${niceTime(ctx.time)}`,
    html: layout({
      preheader: `Your session is now ${niceDate(ctx.date)} at ${niceTime(ctx.time)}.`,
      heading: `You're rescheduled, ${esc(ctx.name || 'there')}.`,
      intro: 'Your session has moved to the new time below. Please arrive 30 minutes early.',
      bodyHtml: detailTable([rowE('Reference', ctx.ref), rowE('Session', ctx.session), rowE('New date', niceDate(ctx.date)), rowE('New time', niceTime(ctx.time))].join('')),
      ctaLabel: 'View booking',
      ctaHref: `${BASE_URL}/account`,
    }),
  };
}

export function membershipUnlimitedUpdateEmail(ctx = {}) {
  return {
    subject: `Membership update — ${ctx.daysLeft} day${Number(ctx.daysLeft) === 1 ? '' : 's'} remaining`,
    html: layout({
      preheader: `Your ${ctx.plan || 'Salt World'} membership is valid until ${niceDate(ctx.expiresAt)}.`,
      heading: `Membership update, ${esc(ctx.name || 'there')}.`,
      intro: `You have ${esc(String(ctx.daysLeft))} day${Number(ctx.daysLeft) === 1 ? '' : 's'} remaining on your ${esc(ctx.plan || 'Salt World')} membership. Make the most of your unlimited sessions.`,
      bodyHtml: detailTable([rowE('Plan', ctx.plan), rowE('Days remaining', ctx.daysLeft), rowE('Valid until', niceDate(ctx.expiresAt))].join('')),
      ctaLabel: 'Book a session',
      ctaHref: `${BASE_URL}/book`,
    }),
  };
}

export function membershipSessionUsedEmail(ctx = {}) {
  return {
    subject: `Membership update — ${ctx.remaining} remaining`,
    html: layout({
      preheader: `${ctx.usedLabel} used for booking ${ctx.ref}.`,
      heading: `Membership update, ${esc(ctx.name || 'there')}.`,
      intro: `${esc(ctx.usedLabel)} of your ${esc(ctx.plan || 'Salt World')} membership was used for booking ${esc(ctx.ref)}.`,
      bodyHtml: detailTable([rowE('Plan', ctx.plan), rowE('Used for', ctx.session), rowE('Sessions remaining', ctx.remainingDetail || ctx.remaining), rowE('Valid until', niceDate(ctx.expiresAt))].join('')),
      ctaLabel: 'View membership',
      ctaHref: `${BASE_URL}/account`,
    }),
  };
}

export function bookingCancelledEmail(ctx = {}) {
  const note = ctx.heldReturned
    ? `The ${esc(ctx.session || 'session')} ${ctx.heldCount > 1 ? 'sessions are' : 'session is'} back in your account, already paid for. Book ${ctx.heldCount > 1 ? 'them' : 'it'} again any time before ${niceDate(ctx.heldUntil)} from My account.`
    : Number(ctx.refundInr) > 0
      ? `${fmtINR(ctx.refundInr)} has been added to your Salt World wallet. You can use it on your next booking.`
      : '';
  return {
    subject: `Booking cancelled — ${ctx.ref || 'Salt World'}`,
    html: layout({
      preheader: `Your Salt World booking ${ctx.ref || ''} on ${niceDate(ctx.date)} is cancelled.`,
      heading: `Your booking is cancelled, ${esc(ctx.name || 'there')}.`,
      intro: `We've cancelled the booking below.${note ? ` ${note}` : ''}`,
      bodyHtml: detailTable([rowE('Reference', ctx.ref), rowE('Session', ctx.session), rowE('Date', niceDate(ctx.date)), rowE('Time', niceTime(ctx.time))].join('')),
      ctaLabel: ctx.heldReturned ? 'Book your session' : 'Book again',
      ctaHref: ctx.heldReturned ? `${BASE_URL}/account` : `${BASE_URL}/book`,
      footerNote: 'Didn\u2019t ask for this? Reply to this email or call +91 76878 78793.',
    }),
  };
}

function adminBookingCancelledEmail(ctx = {}) {
  return {
    subject: `Booking cancelled — ${ctx.ref || ''} (${ctx.name || 'guest'})`,
    html: adminLayout({
      heading: `Booking cancelled by ${esc(ctx.cancelledBy || 'staff')}`,
      bodyHtml: detailTable([rowE('Reference', ctx.ref), rowE('Guest', ctx.name), rowE('Session', ctx.session), rowE('Date', niceDate(ctx.date)), rowE('Time', niceTime(ctx.time)),
        ...(ctx.heldReturned ? [rowE('Held sessions', 'Returned to the original booking')] : []),
        ...(Number(ctx.refundInr) > 0 ? [rowE('Wallet refund', fmtINR(ctx.refundInr))] : [])].join('')),
    }),
  };
}

export const EMAIL_TEMPLATES = {
  booking_cancelled:    { customer: bookingCancelledEmail, admin: adminBookingCancelledEmail },
  booking_confirmation: { customer: bookingConfirmationEmail, admin: adminBookingAlertEmail },
  booking_reminder_12h: { customer: bookingReminderEmail },
  booking_rescheduled:  { customer: bookingRescheduledEmail },
  wallet_credit_expiry_7d:    { customer: walletExpiry7dEmail },
  wallet_credit_expiry_2d:    { customer: walletExpiry2dEmail },
  wallet_credit_expiry_today: { customer: walletExpiryTodayEmail },
  membership_session_used:    { customer: membershipSessionUsedEmail },
  membership_unlimited_update: { customer: membershipUnlimitedUpdateEmail },
  gift_card_purchased:  { customer: giftCardPurchasedEmail,   admin: adminGiftAlertEmail },
  order_confirmation:   { customer: orderConfirmationEmail,   admin: adminOrderAlertEmail },
};
