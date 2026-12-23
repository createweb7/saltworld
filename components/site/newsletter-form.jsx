'use client';

import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import Captcha from '@/components/site/captcha';
import { useEnquiry } from '@/components/site/use-enquiry';

// Footer newsletter sign-up. Saved as a lead (source "newsletter"), listed
// under Admin → Enquiries → Newsletter, with an email alert to the team.
// The captcha only appears once someone starts typing, to keep the footer quiet.
export default function NewsletterForm() {
  const f = useEnquiry({ source: 'newsletter', kind: 'newsletter', initial: { email: '' } });
  const [engaged, setEngaged] = useState(false);

  if (f.status === 'ok' || f.status === 'already') {
    return (
      <p role="status" className="mt-3 flex items-start gap-1.5 text-[12.5px] text-foreground">
        <Check className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" />
        {f.status === 'already' ? 'You’re already on the list. Thank you!' : 'Thanks! You’re on the list.'}
      </p>
    );
  }

  const email = f.field('email');
  return (
    <form ref={f.formRef} onSubmit={(e) => { setEngaged(true); f.submit(e); }} noValidate className="relative mt-3">
      <div className="flex gap-1">
        <input {...email} onFocus={() => setEngaged(true)} type="email" autoComplete="email" maxLength={254}
          placeholder="you@example.com" aria-label="Email for the newsletter"
          className="flex-1 min-w-0 h-9 px-3 rounded-full border border-border bg-background text-[13px] focus:outline-none focus:ring-2 focus:ring-ring aria-[invalid=true]:border-red-500" />
        <button type="submit" disabled={f.status === 'loading'}
          className="h-9 px-3 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[12.5px] font-semibold disabled:opacity-70 inline-flex items-center">
          {f.status === 'loading' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-label="Sending" /> : 'Join'}
        </button>
      </div>
      {f.errors.email && <p id={f.errorId('email')} className="mt-1.5 px-3 text-[12px] text-red-700">{f.errors.email}</p>}
      <input type="text" {...f.trapProps} />
      {engaged && <div className="mt-2"><Captcha compact {...f.captchaProps} /></div>}
      {f.problem && <p role="alert" className="mt-1.5 px-3 text-[12px] text-red-700">{f.problem}</p>}
    </form>
  );
}
