import Link from 'next/link';
import { ArrowRight, Check, Sparkles } from 'lucide-react';

// One Solo/Couple package card, shared by /pricing and the therapy landing
// pages. Popular cards use the old site's orange (#FF9933), as the client asked.
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function PackageCard({ p }) {
  return (
    <div className={`relative rounded-2xl border p-5 flex flex-col ${p.popular ? 'border-[#FF9933] bg-[#FFF6EC]' : 'border-border bg-card'}`}>
      {p.popular && (
        <div className="absolute -top-2.5 left-5 h-5 px-2.5 rounded-full bg-[#FF9933] text-white text-[10px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1">
          <Sparkles className="h-2.5 w-2.5" /> Popular
        </div>
      )}
      <div className="text-[10.5px] uppercase tracking-[0.16em] font-semibold text-muted-foreground">{p.mode === 'couple' ? 'Couple' : 'Solo'}</div>
      <h3 className="mt-1 font-serif text-[21px] leading-tight tracking-tight">{p.name}</h3>
      <div className="mt-3 flex items-baseline flex-wrap gap-x-2 gap-y-1">
        <span className="font-serif text-[30px] leading-none tracking-tight">{inr(p.price)}</span>
        {p.was && <span className="text-[14px] text-muted-foreground line-through">{inr(p.was)}</span>}
        {p.was && <span className="text-[11px] font-semibold text-brand">Save {inr(p.was - p.price)}</span>}
      </div>
      <ul className="mt-4 space-y-1.5 text-[12.5px] leading-5 text-muted-foreground flex-1">
        {p.includes.map((x, i) => (
          <li key={i} className="flex items-start gap-2"><Check className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" /> <span>{x}</span></li>
        ))}
      </ul>
      <Link href={`/book?package=${p.slug}`}
        className={`mt-5 h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${p.popular ? 'bg-[#FF9933] text-white hover:bg-[#F0861F]' : 'bg-foreground text-background hover:bg-foreground/90'}`}>
        Experience Now <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
