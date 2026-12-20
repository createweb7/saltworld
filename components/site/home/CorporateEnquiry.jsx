'use client';

import { useState } from 'react';
import { ArrowRight, Check, Loader2, MessageCircle } from 'lucide-react';

// Team / corporate enquiry form on the home page. Posts to /api/leads
// (source "corporate-band"), same as before the redesign.
const WHATSAPP = 'https://wa.me/917687878793';
const field = 'h-11 px-4 rounded-full border border-border bg-background text-[13.5px] focus:outline-none focus:ring-2 focus:ring-ring';

export default function CorporateEnquiry() {
  const [form, setForm] = useState({ name: '', email: '', company: '', teamSize: '', notes: '' });
  const [status, setStatus] = useState('idle'); // idle | loading | ok | error
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.name) return;
    setStatus('loading');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, source: 'corporate-band' }),
      });
      if (!res.ok) throw new Error('bad_response');
      setStatus('ok');
    } catch {
      setStatus('error');
    }
  };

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
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="text-[11px] uppercase tracking-[0.18em] font-semibold text-muted-foreground">Tell us about your team</div>
      <div className="grid sm:grid-cols-2 gap-3">
        <input required value={form.name} onChange={set('name')} placeholder="Your name" aria-label="Your name" className={field} />
        <input required type="email" value={form.email} onChange={set('email')} placeholder="Work email" aria-label="Work email" className={field} />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <input value={form.company} onChange={set('company')} placeholder="Company" aria-label="Company" className={field} />
        <select value={form.teamSize} onChange={set('teamSize')} aria-label="Team size" className={field}>
          <option value="">Team size</option>
          <option>1–15</option>
          <option>16–50</option>
          <option>51–150</option>
          <option>150+</option>
        </select>
      </div>
      <textarea value={form.notes} onChange={set('notes')} rows={2} aria-label="Notes about your event" placeholder="Offsite, team day, gifting? (optional)"
        className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-[13.5px] focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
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
      {status === 'error' && <div className="text-[12.5px] text-red-600">Something went wrong. Please try WhatsApp or email info@saltworld.in.</div>}
    </form>
  );
}
