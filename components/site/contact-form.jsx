'use client';

import Link from 'next/link';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import Captcha from '@/components/site/captcha';
import { useEnquiry } from '@/components/site/use-enquiry';
import { ENQUIRY_TOPICS, MESSAGE_MAX } from '@/lib/enquiry';

const control = 'mt-1.5 w-full rounded-xl border bg-background px-4 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring';
const look = (bad) => `${control} ${bad ? 'border-red-600' : 'border-border'}`;

function Row({ label, id, error, errorId, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-[13.5px] font-semibold">{label}</label>
      {children}
      {error && <p id={errorId} className="mt-1.5 text-[13px] leading-5 text-red-700">{error}</p>}
    </div>
  );
}

export default function ContactForm({ source = 'contact', topic = '', messageLabel = 'Message' }) {
  const f = useEnquiry({ source, kind: 'contact', initial: { name: '', phone: '', email: '', topic, message: '' } });
  const row = (k, label) => ({ label, id: `${source}-${k}`, error: f.errors[k], errorId: f.errorId(k) });

  if (f.status === 'ok') {
    return (
      <div role="status" className="py-10 text-center">
        <div className="mx-auto h-12 w-12 rounded-full bg-brand-soft text-brand flex items-center justify-center"><Check className="h-5 w-5" /></div>
        <div className="mt-4 font-serif text-[26px] tracking-tight"><h3>Message sent</h3></div>
        <p className="mt-2 text-[15px] leading-7 text-muted-foreground">Thank you. Our team will reply by phone, WhatsApp or email.</p>
      </div>
    );
  }

  return (
    <form ref={f.formRef} onSubmit={f.submit} noValidate className="relative grid sm:grid-cols-2 gap-5">
      <Row {...row('name', 'Name')}><input {...f.field('name')} type="text" autoComplete="name" maxLength={80} className={`${look(f.errors.name)} h-12`} /></Row>
      <Row {...row('phone', 'Mobile number')}><input {...f.field('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} className={`${look(f.errors.phone)} h-12`} /></Row>
      <Row {...row('email', 'Email')}><input {...f.field('email')} type="email" autoComplete="email" maxLength={254} className={`${look(f.errors.email)} h-12`} /></Row>
      <Row {...row('topic', 'What is it about?')}>
        <select {...f.field('topic')} className={`${look(f.errors.topic)} h-12`}>
          <option value="">Choose a topic</option>
          {ENQUIRY_TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
      </Row>
      <Row {...row('message', messageLabel)} className="sm:col-span-2">
        <textarea {...f.field('message')} rows={5} maxLength={MESSAGE_MAX} className={`${look(f.errors.message)} py-3 leading-7 resize-y`} />
        <p className="mt-1 text-right text-[12px] text-muted-foreground">{f.form.message.length} / {MESSAGE_MAX}</p>
      </Row>
      <input type="text" {...f.trapProps} />
      <div className="sm:col-span-2 space-y-4">
        <Captcha {...f.captchaProps} />
        {f.problem && <p role="alert" className="text-[14px] leading-6 text-red-700">{f.problem}</p>}
        <button type="submit" disabled={f.status === 'loading'}
          className="h-12 px-6 rounded-full bg-cta text-white text-[15px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover transition-colors disabled:opacity-70">
          {f.status === 'loading' ? <>Sending <Loader2 className="h-4 w-4 animate-spin" /></> : <>Send message <ArrowRight className="h-4 w-4" /></>}
        </button>
        <p className="text-[12.5px] leading-5 text-muted-foreground">We use these details only to answer you. See our <Link href="/privacy-policy" className="underline underline-offset-2">privacy policy</Link>.</p>
      </div>
    </form>
  );
}
