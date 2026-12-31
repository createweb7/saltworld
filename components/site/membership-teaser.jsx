import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { srcSet } from '@/lib/img';

// "Make it a habit" memberships teaser: no plans or prices, just how a guest
// unlocks membership (after a first visit). Used on the home page and the
// /pricing Memberships tab. Pass rise to fade items in with useRise/Reveal.
export default function MembershipTeaser({ rise = false }) {
  const r = rise ? 'rise ' : '';
  return (
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <div>
          <div className={`${r}text-[11px] uppercase tracking-[0.22em] font-semibold text-muted-foreground`}>Memberships</div>
          <div className={`${r}mt-3 font-serif text-[38px] md:text-[54px] leading-[1.02] tracking-tight`}><h2>Make it a habit.</h2></div>
          <p className={`${r}mt-5 text-[15px] leading-8 text-muted-foreground max-w-[460px]`}>
            Membership is for guests who already know the feeling. Come in once, find the experience that’s yours, and we’ll open the door to plans of 4, 8 or 12 sessions.
          </p>

          <ol className="mt-9">
            {[
              { t: 'Book your first visit', d: 'Any experience, solo or together.' },
              { t: 'Find your ritual', d: 'Float, salt, heat or cold. Notice what your body enjoys.' },
              { t: 'Unlock membership', d: 'After your first visit, our session plans open up for you.' },
            ].map((s, i) => (
              <li key={s.t} className={`${r}relative flex gap-5 pb-7 last:pb-0`}>
                {i < 2 && <span aria-hidden="true" className="absolute left-[19px] top-10 bottom-0 w-px bg-border" />}
                <span className={`relative z-10 h-10 w-10 shrink-0 rounded-full grid place-items-center text-[13px] font-semibold ${i === 2 ? 'bg-foreground text-background' : 'bg-background border border-border text-foreground'}`}>
                  {i === 2 ? <Sparkles className="h-4 w-4" /> : `0${i + 1}`}
                </span>
                <div className="pt-1.5">
                  <p className="font-serif text-[21px] leading-tight tracking-tight">{s.t}</p>
                  <p className="mt-1 text-[14px] leading-6 text-muted-foreground">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className={`${r}mt-9 flex flex-wrap items-center gap-x-6 gap-y-3`}>
            <Link href="/book" className="h-11 px-5 rounded-full bg-cta text-white text-[14px] font-semibold inline-flex items-center gap-2 hover:bg-cta-hover">
              Book your first visit <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/memberships" className="text-[14px] font-semibold underline underline-offset-4 decoration-border hover:decoration-foreground">
              Been here before? See memberships
            </Link>
          </div>
        </div>

        <div className={`${r}relative`}>
          <div className="relative aspect-[4/5] md:aspect-[5/4] lg:aspect-[4/5] overflow-hidden rounded-[28px]">
            <img src="/home/membership.webp" srcSet={srcSet('/home/membership.webp')} sizes="(min-width: 1024px) 45vw, 100vw" alt="A guest floating alone in the Salt World float pool" loading="lazy"
              className="h-full w-full object-cover object-[78%_center] transition-transform duration-1000 hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b1a1f]/80 via-[#0b1a1f]/10 to-transparent" />
            <div className="absolute left-5 right-5 bottom-5 md:left-7 md:right-auto md:bottom-7 md:max-w-[340px] rounded-[20px] bg-white/12 backdrop-blur-md border border-white/20 p-5 text-white">
              <p className="text-[10.5px] uppercase tracking-[0.2em] font-semibold text-[#9fe3dc]">Members only</p>
              <p className="mt-2 font-serif text-[22px] leading-snug">Your first visit is the key.</p>
              <p className="hidden md:block mt-1.5 text-[13px] leading-6 text-white/75">Once you’ve floated, sat in the salt or braved the plunge, membership is yours to choose.</p>
            </div>
          </div>
        </div>
      </div>
  );
}
