// Membership plan card — used on /memberships and the /pricing Subscription Plans tab.
import Link from 'next/link';
import { ArrowRight, Check, Sparkles, Clock, Infinity as InfinityIcon } from 'lucide-react';

function formatCurrency(n) { return `₹${Number(n || 0).toLocaleString('en-IN')}`; }

export function PlanCard({ p, highlight }) {
  const dailyLine =
    p.dailyUsageLimit === 0 && p.type === 'unlimited'
      ? 'Unlimited daily' : p.dailyUsageLimit === 1
      ? '1 session / day' : p.dailyUsageLimit > 1
      ? `${p.dailyUsageLimit} sessions / day` : null;

  return (
    <div className={`relative rounded-2xl border p-6 flex flex-col ${highlight ? 'border-brand bg-brand-soft/40' : 'border-border bg-card'}`}>
      {highlight && (
        <div className="absolute -top-2.5 left-6 h-5 px-2.5 rounded-full bg-brand text-white text-[10px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1">
          <Sparkles className="h-2.5 w-2.5" /> Most popular
        </div>
      )}
      <div className="text-[10.5px] uppercase tracking-[0.16em] font-semibold text-muted-foreground">
        {p.type === 'unlimited' ? 'Unlimited' : 'Session pack'}
      </div>
      <h3 className="mt-1 font-serif text-[22px] leading-tight tracking-tight">{p.name}</h3>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="font-serif text-[32px] leading-none tracking-tight">{formatCurrency(p.price)}</span>
        {p.gstPercent > 0 && <span className="text-[11px] text-muted-foreground">+{p.gstPercent}% GST</span>}
      </div>
      <ul className="mt-4 space-y-1.5 text-[12.5px] leading-6 text-muted-foreground flex-1">
        {p.type === 'sessions' && p.sessionsIncluded > 0 && (
          <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand shrink-0" /> {p.sessionsIncluded} sessions</li>
        )}
        {p.type === 'unlimited' && (
          <li className="flex items-center gap-2"><InfinityIcon className="h-3.5 w-3.5 text-brand shrink-0" /> Unlimited access</li>
        )}
        <li className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-brand shrink-0" /> {p.validityDays}-day validity</li>
        {dailyLine && <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand shrink-0" /> {dailyLine}</li>}
        {p.applicableTherapies.length === 0 && (
          <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand shrink-0" /> Any therapy</li>
        )}
        {p.applicableTherapies.length > 0 && (
          <li className="flex items-start gap-2"><Check className="h-3.5 w-3.5 mt-0.5 text-brand shrink-0" /> <span>Redeemable on {p.applicableTherapies.map((t) => t.replace(/-/g, ' ').replace(/therapy/, '').trim()).join(', ')}</span></li>
        )}
        {p.freezeAllowed && <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand shrink-0" /> Freeze anytime</li>}
        {p.giftable && <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand shrink-0" /> Giftable</li>}
      </ul>
      <Link href={`/memberships/${p.slug}`}
        className={`mt-5 h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${highlight ? 'bg-brand text-white hover:bg-brand/90' : 'bg-foreground text-background hover:bg-foreground/90'}`}>
        Choose plan <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
