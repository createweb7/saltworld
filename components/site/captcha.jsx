'use client';

// Google reCAPTCHA v3 — invisible: no box to tick. A token is fetched when the
// form is sent and the server checks it with Google (score + action), see
// lib/api/enquiries.js. Does nothing until NEXT_PUBLIC_RECAPTCHA_SITE_KEY is set.
//
// The script is loaded only once someone starts filling a form, so it never
// slows down page loads. Google's floating badge is hidden (globals.css), which
// Google allows when this notice is shown next to the form instead.
export const CAPTCHA_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '';

let loading;
function loadScript() {
  if (window.grecaptcha?.execute) return Promise.resolve();
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(CAPTCHA_KEY)}`;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => { loading = null; s.remove(); reject(new Error('captcha_blocked')); };
    document.head.appendChild(s);
  });
  return loading;
}

/** Start loading early (call on first focus) so sending isn't delayed. */
export function preloadCaptcha() {
  if (CAPTCHA_KEY && typeof window !== 'undefined') loadScript().catch(() => {});
}

/** Fresh token for one submit ('' when captcha isn't set up). Tokens last 2 minutes. */
export async function getCaptchaToken(action) {
  if (!CAPTCHA_KEY) return '';
  await loadScript();
  await new Promise((resolve) => window.grecaptcha.ready(resolve));
  return window.grecaptcha.execute(CAPTCHA_KEY, { action });
}

/** reCAPTCHA action names allow letters, "/" and "_" only. */
export const captchaAction = (source) => String(source || 'form').replace(/[^A-Za-z/_]/g, '_');

/** Required wording when the badge is hidden. */
export default function CaptchaNotice({ className = '' }) {
  if (!CAPTCHA_KEY) return null;
  return (
    <p className={`text-[11px] leading-4 text-muted-foreground ${className}`}>
      Protected by reCAPTCHA. Google&rsquo;s{' '}
      <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="underline underline-offset-2">Privacy Policy</a> and{' '}
      <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer" className="underline underline-offset-2">Terms</a> apply.
    </p>
  );
}
