import { AlertTriangle, Check, Lock, Shirt, Sparkles, Utensils } from 'lucide-react';
import { FLOAT_PREP as P } from '@/lib/float-prep';

// "How to prepare for your float": shared by /sensory-deprivation-tank and /couple-float.
// headingTag: pages that keep the old site's heading outline pass 'div' so no new h2/h3 is added.
export default function FloatPrep({ headingTag = 'h2', className = '' }) {
  const H = headingTag;
  const Sub = headingTag === 'div' ? 'div' : 'h3';
  return (
    <section id="before-you-float" className={`py-14 md:py-20 scroll-mt-24 ${className}`}>
      <div className="max-w-[1180px] mx-auto px-5 md:px-8">
        <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Before you book</div>
        <div className="mt-3 font-serif text-[32px] md:text-[42px] leading-[1.05] tracking-tight max-w-[760px]"><H>How to prepare for your float.</H></div>

        <div className="mt-8 grid md:grid-cols-2 gap-4">
          {[[Utensils, P.food], [Sparkles, P.makeup]].map(([Icon, g]) => (
            <div key={g.title} className="rounded-2xl border border-border bg-card p-5 md:p-6">
              <div className="flex items-center gap-2.5"><Icon className="h-5 w-5 text-brand" /><Sub className="text-[16px] font-semibold">{g.title}</Sub></div>
              <ul className="mt-4 space-y-2.5">
                {g.items.map((x) => <li key={x} className="flex gap-2.5 text-[14px] leading-6"><Check className="h-4 w-4 mt-1 shrink-0 text-brand" /> {x}</li>)}
              </ul>
              {g.note && <p className="mt-4 text-[13px] leading-6 text-muted-foreground">{g.note}</p>}
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-border bg-card p-5 md:p-6">
          <div className="flex items-center gap-2.5"><AlertTriangle className="h-5 w-5 text-[#FF9933]" /><Sub className="text-[16px] font-semibold">{P.avoid.title}</Sub></div>
          <ol className="mt-4 grid md:grid-cols-2 gap-x-8 gap-y-3">
            {P.avoid.items.map((a, i) => (
              <li key={a.t} className="flex gap-3 text-[14px] leading-6">
                <span className="h-6 w-6 shrink-0 rounded-full bg-[#FF9933]/15 text-[#c26a12] text-[12px] font-semibold inline-flex items-center justify-center">{i + 1}</span>
                <span><span className="font-semibold">{a.t}</span> <span className="text-muted-foreground">{a.b}</span></span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-4 rounded-2xl border border-border bg-card p-5 md:p-6 grid lg:grid-cols-[1fr_2fr] gap-6">
          <div>
            <div className="flex items-center gap-2.5"><Shirt className="h-5 w-5 text-brand" /><Sub className="text-[16px] font-semibold">{P.attire.title}</Sub></div>
            <p className="mt-4 flex gap-2.5 text-[14px] leading-6"><Lock className="h-4 w-4 mt-1 shrink-0 text-brand" /> {P.attire.privacy}</p>
            <p className="mt-3 text-[13px] leading-6 text-muted-foreground">{P.attire.fallback}</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {P.attire.reasons.map((r) => (
              <div key={r.t} className="rounded-xl border border-border bg-background p-4">
                <div className="text-[14px] font-semibold">{r.t}</div>
                <p className="mt-1.5 text-[13px] leading-6 text-muted-foreground">{r.b}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
