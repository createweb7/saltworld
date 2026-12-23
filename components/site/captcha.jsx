'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

// Cloudflare Turnstile ("I'm not a robot" check). Shows nothing until
// NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
export const CAPTCHA_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let loading;
function loadScript() {
  if (window.turnstile) return Promise.resolve();
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SRC; s.async = true;
    s.onload = resolve;
    s.onerror = () => { loading = null; s.remove(); reject(new Error('captcha_blocked')); };
    document.head.appendChild(s);
  });
  return loading;
}

/** onToken gets the token, or '' when it expires. ref.reset() asks again. */
const Captcha = forwardRef(function Captcha({ onToken, onError, compact = false }, ref) {
  const box = useRef(null);
  const id = useRef(null);
  const handlers = useRef({});
  handlers.current = { onToken, onError };

  useImperativeHandle(ref, () => ({
    reset() {
      handlers.current.onToken('');
      if (id.current != null) window.turnstile?.reset(id.current);
    },
  }), []);

  useEffect(() => {
    if (!CAPTCHA_KEY) return undefined;
    let gone = false;
    loadScript().then(() => {
      if (gone || !box.current) return;
      id.current = window.turnstile.render(box.current, {
        sitekey: CAPTCHA_KEY,
        theme: 'light',
        size: compact ? 'compact' : 'flexible',
        callback: (t) => handlers.current.onToken(t),
        'expired-callback': () => handlers.current.onToken(''),
        'error-callback': () => { handlers.current.onToken(''); handlers.current.onError?.(); },
      });
    }).catch(() => handlers.current.onError?.());
    return () => {
      gone = true;
      if (id.current != null) window.turnstile?.remove(id.current);
      id.current = null;
    };
  }, []);

  return CAPTCHA_KEY ? <div ref={box} className={compact ? 'min-h-[140px] w-[150px]' : 'min-h-[65px] w-full max-w-[400px]'} /> : null;
});

export default Captcha;
