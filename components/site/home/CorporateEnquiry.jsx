'use client';

import { ArrowRight, Check, Loader2, MessageCircle } from 'lucide-react';
import Captcha from '@/components/site/captcha';
import { useEnquiry } from '@/components/site/use-enquiry';
import { TEAM_SIZES } from '@/lib/enquiry';

// Team / corporate enquiry form on the home page. Posts to /api/leads
// (source "corporate-band"), same as before the redesign.
const WHATSAPP = 'https://wa.me/917687878793';
const field = 'w-full h-11 px-4 rounded-full border border-border bg-background text-[13.5px] focus:outline-none focus:ring-2 focus:ring-ring aria-[invalid=true]:border-red-500';

// Error shown right under its own field.
function Err({ f, k }) {
  return f.errors[k] ? <p id={f.errorId(k)} className="mt-1.5 px-4 text-[12px] text-red-700">{f.errors[k]}</p> : null;
}

export default function CorporateEnquiry() {
  const f = useEnquiry({ source: 'corporate-band', kind: 'corporate', initial: { name: '', email: '', company: '', teamSize: '', message: '' } });
  const { status } = f;

  if (status === 'ok') {
    return (
      <div className="py-6 text-center">
        <div className="mx-auto h-12 w-12 rounded-full bg-brand-soft text-brand flex items-center justify-center"><Check className="h-5 w-5" /></div>
        <div className="mt-4 font-serif text-[24px] tracking-tight">Thanks, we&rsquo;ll be in touch.</div>
        <p className="mt-2 text-[13.5px] text-muted-foreground">Our team will reply within one working day.</p>
        <a href={WHATSAPP} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[13px] font-medium">
          <MessageCircle className="h-3.5 w-3.5" /> Or message us on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form ref={f.formRef} onSubmit={f.submit} noValidate className="relative space-y-3">
      <div className="text-[11px] uppercase tracking-[0.18em] font-semibold text-muted-foreground">Tell us about your team</div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><input {...f.field('name')} autoComplete="name" maxLength={80} placeholder="Your name" aria-label="Your name" className={field} /><Err f={f} k="name" /></div>
        <div><input {...f.field('email')} type="email" autoComplete="email" maxLength={254} placeholder="Work email" aria-label="Work email" className={field} /><Err f={f} k="email" /></div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><input {...f.field('company')} autoComplete="organization" maxLength={120} placeholder="Company" aria-label="Company" className={field} /><Err f={f} k="company" /></div>
        <div>
          <select {...f.field('teamSize')} aria-label="Team size" className={field}>
            <option value="">Team size</option>
            {TEAM_SIZES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <Err f={f} k="teamSize" />
        </div>
      </div>
      <textarea {...f.field('message')} maxLength={1000} rows={2} aria-label="Notes about your event" placeholder="Offsite, team day, gifting? (optional)"
        className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-[13.5px] focus:outline-none focus:ring-2 focus:ring-ring resize-none aria-[invalid=true]:border-red-500" />
      <Err f={f} k="message" />
      <input type="text" {...f.trapProps} />
      <Captcha {...f.captchaProps} />
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" disabled={status === 'loading'}
          className="inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-cta text-white text-[14px] font-semibold hover:bg-cta-hover transition-colors disabled:opacity-70">
          {status === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
          {status === 'loading' ? 'Sending' : 'Send enquiry'}
        </button>
        <a href={`${WHATSAPP}?text=${encodeURIComponent('Hi! We’d like to plan a wellness session for our team.')}`} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1.5 h-11 px-4 rounded-full border border-border text-[13.5px] font-medium hover:bg-muted transition-colors">
          <MessageCircle className="h-4 w-4" /> WhatsApp us
        </a>
      </div>
      {f.problem && <p role="alert" className="text-[12.5px] text-red-700">{f.problem}</p>}
    </form>
  );
}
