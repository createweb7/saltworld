import Link from 'next/link';
import { ArrowRight, Lock, MessageCircle, Sparkles } from 'lucide-react';
import { srcSet } from '@/lib/img';

const STEPS = [
  { t: 'Book your first visit', d: 'Any experience, solo or together.' },
  { t: 'Find your ritual', d: 'Float, salt, heat or cold. Notice what your body enjoys.' },
  { t: 'Unlock membership', d: 'Come back here after booking and every plan will be open to you.' },
];

/** Shown on /memberships to signed-in guests who haven't booked yet. */
export function MembershipLocked({ name }) {
  const raw = (name || '').trim().split(/\s+/)[0] || '';
  const first = raw ? raw[0].toUpperCase() + raw.slice(1) : '';
  return (
    <section className="pt-28 md:pt-36 pb-16 md:pb-24">
      <div className="max-w-[1180px] mx-auto px-5 md:px-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div className="relative order-2 lg:order-1">
          <div className="relative aspect-[5/4] lg:aspect-[4/5] overflow-hidden rounded-[28px]">
            <img src="/home/membership.webp" srcSet={srcSet('/home/membership.webp')} sizes="(min-width: 1024px) 45vw, 100vw" alt="A guest floating alone in the Salt World float pool"
              className="h-full w-full object-cover object-[78%_center]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b1a1f]/70 via-transparent to-transparent" />
            <div className="absolute left-5 bottom-5 md:left-7 md:bottom-7 inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-4 h-10 text-white text-[13px] font-medium">
              <Lock className="h-3.5 w-3.5" /> Opens after your first visit
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <div className="text-[11px] uppercase tracking-[0.22em] font-semibold text-muted-foreground">Memberships</div>
          <div className="mt-3 font-serif text-[40px] md:text-[56px] leading-[1.02] tracking-tight text-balance"><h1>
            {first ? <>{first}, your first visit is the key.</> : <>Your first visit is the key.</>}
          </h1></div>
          <p className="mt-5 text-[15px] leading-8 text-muted-foreground max-w-[480px]">
            Memberships are for guests who already know the feeling. We don’t see a booking on your account yet. Book any experience once and plans of 4, 8 or 12 sessions open up for you.
          </p>

          <ol className="mt-8">
            {STEPS.map((s, i) => (
              <li key={s.t} className="relative flex gap-5 pb-6 last:pb-0">
                {i < STEPS.length - 1 && <span aria-hidden="true" className="absolute left-[19px] top-10 bottom-0 w-px bg-border" />}
                <span className={`relative z-10 h-10 w-10 shrink-0 rounded-full grid place-items-center text-[13px] font-semibold ${i === 2 ? 'bg-foreground text-background' : 'bg-background border border-border'}`}>
                  {i === 2 ? <Sparkles className="h-4 w-4" /> : `0${i + 1}`}
                </span>
                <div className="pt-1.5">
                  <p className="font-serif text-[20px] leading-tight tracking-tight">{s.t}</p>
                  <p className="mt-1 text-[14px] leading-6 text-muted-foreground">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/book" className="h-11 px-5 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover">
              Book your first visit <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/outcomes" className="text-[14px] font-semibold underline underline-offset-4 decoration-border hover:decoration-foreground">
              Explore experiences
            </Link>
          </div>

          <p className="mt-8 pt-6 border-t border-border text-[13px] leading-6 text-muted-foreground max-w-[480px]">
            Visited before with a different phone number?{' '}
            <a href="https://wa.me/917687878793?text=Hi%2C%20I%27ve%20visited%20Salt%20World%20before%20and%20would%20like%20to%20see%20memberships."
              target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-foreground underline underline-offset-4">
              <MessageCircle className="h-3.5 w-3.5" /> Message us on WhatsApp
            </a>{' '}and we’ll link it to your account.
          </p>
        </div>
      </div>
    </section>
  );
}
