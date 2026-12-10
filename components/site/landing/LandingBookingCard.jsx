import Link from 'next/link';
import { ArrowRight, Check, Gift } from 'lucide-react';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * Booking card on the therapy landing pages (same look as /couple-float).
 * Shows the therapy's options and prices straight from the catalog (what
 * admin sets), and hands off to the booking system at /book?therapy=…,
 * where the guest picks length, Solo/Couple, guests and any extra therapies.
 */
export default function LandingBookingCard({ title = 'Book a session', therapy, rates, note, link }) {
  const { options = [], perPerson } = rates || {};
  return (
    <div id="book" className="scroll-mt-24 rounded-3xl border border-border bg-card shadow-sm p-6 md:p-7">
      <div className="text-[10.5px] uppercase tracking-[0.2em] font-semibold text-muted-foreground">{title}</div>

      {options.length > 0 && (
        <div className="mt-4 rounded-2xl border border-border overflow-hidden">
          <div className="grid grid-cols-[0.9fr_1fr_1.1fr] bg-muted text-[11px] uppercase tracking-[0.14em] font-semibold text-muted-foreground">
            <div className="px-3 py-2">Session</div><div className="px-3 py-2">Solo</div><div className="px-3 py-2">Couple</div>
          </div>
          {options.map((o) => (
            <div key={o.label} className="grid grid-cols-[0.9fr_1fr_1.1fr] border-t border-border text-[13.5px]">
              <div className="px-3 py-3 font-semibold self-center">{o.label}</div>
              <div className="px-3 py-3 font-serif text-[18px] leading-none self-center">{o.solo ? inr(o.solo) : '—'}</div>
              <div className="px-3 py-3 self-center">
                <span className="font-serif text-[18px] leading-none">{o.couple ? inr(o.couple) : '—'}</span>
                {o.coupleWas > o.couple && <span className="block mt-1 text-[11.5px] text-muted-foreground line-through">{inr(o.coupleWas)}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {perPerson && (
        <div className="mt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-[36px] leading-none tracking-tight">{inr(perPerson.first)}</span>
            <span className="text-[12px] text-muted-foreground">per person · {perPerson.mins} min</span>
          </div>
          {perPerson.extra != null && perPerson.max > 1 && (
            <div className="mt-1.5 text-[12.5px] text-muted-foreground">{inr(perPerson.extra)} for each extra guest · up to {perPerson.max} guests</div>
          )}
        </div>
      )}

      {note && <div className="mt-3 text-[12px] text-muted-foreground">{note}</div>}

      <Link href={`/book?therapy=${therapy}`}
        className="mt-5 h-12 w-full rounded-full bg-foreground text-background text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-foreground/90 transition-colors">
        Choose your time <ArrowRight className="h-4 w-4" />
      </Link>
      <Link href={`/gifts?therapy=${therapy}`}
        className="mt-2 h-11 w-full rounded-full border border-border text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:border-foreground/40 transition-colors">
        <Gift className="h-4 w-4" /> Gift it instead
      </Link>
      {link && (
        <Link href={link.href} className="mt-3 block text-center text-[12.5px] text-muted-foreground underline underline-offset-2 hover:text-foreground">{link.label}</Link>
      )}
      <ul className="mt-4 space-y-1.5 text-[12px] text-muted-foreground">
        <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand" /> Choose your options and add more therapies</li>
        <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand" /> Pick a real time slot and pay online</li>
        <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-brand" /> Instant WhatsApp + email confirmation</li>
      </ul>
    </div>
  );
}
