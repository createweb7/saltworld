'use client';

import { useRef, useState } from 'react';
import { validateEnquiry } from '@/lib/enquiry';
import { CAPTCHA_KEY, getCaptchaToken, preloadCaptcha, captchaAction } from '@/components/site/captcha';

const CAPTCHA_BLOCKED = 'The security check didn’t load. Refresh the page, or WhatsApp us instead.';

/** State, validation and sending for the enquiry forms. */
export function useEnquiry({ source, kind, initial }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | loading | ok
  const [problem, setProblem] = useState('');
  const [website, setWebsite] = useState('');
  const formRef = useRef(null);

  const set = (k) => (e) => {
    const next = { ...form, [k]: e.target.value };
    setForm(next);
    // Once a field is marked wrong, clear the mark as soon as it's right.
    if (errors[k]) setErrors({ ...errors, [k]: validateEnquiry(next, kind).errors[k] });
  };
  const check = (k) => () => {
    if (String(form[k] || '').trim()) setErrors((cur) => ({ ...cur, [k]: validateEnquiry(form, kind).errors[k] }));
  };
  const showErrors = (errs) => {
    setErrors(errs);
    const first = Object.keys(initial).find((k) => errs[k]);
    if (first) formRef.current?.elements.namedItem(first)?.focus();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'loading') return;
    setProblem('');
    const result = validateEnquiry(form, kind);
    if (Object.keys(result.errors).length) { showErrors(result.errors); return; }
    setErrors({});
    setStatus('loading');
    let captchaToken = '';
    if (CAPTCHA_KEY) {
      try { captchaToken = await getCaptchaToken(captchaAction(source)); }
      catch { setProblem(CAPTCHA_BLOCKED); setStatus('idle'); return; }
    }
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, source, website, captchaToken }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { setStatus(j.already ? 'already' : 'ok'); return; }
      if (j.errors) showErrors(j.errors);
      setProblem(j.message || 'We couldn’t send your message. Please try again.');
    } catch {
      setProblem('No connection. Please check your internet and try again.');
    }
    setStatus('idle');
  };

  return {
    form, errors, status, problem, submit, formRef,
    field: (k) => ({
      name: k, id: `${source}-${k}`, value: form[k], onChange: set(k), onBlur: check(k), onFocus: preloadCaptcha,
      'aria-invalid': errors[k] ? true : undefined,
      'aria-describedby': errors[k] ? `${source}-${k}-error` : undefined,
    }),
    errorId: (k) => `${source}-${k}-error`,
    trapProps: { name: 'website', value: website, onChange: (e) => setWebsite(e.target.value), tabIndex: -1, autoComplete: 'off', 'aria-hidden': true, className: 'absolute -left-[9999px] h-px w-px opacity-0' },
  };
}
