'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { RatingBadges } from '@/components/site/rating-badges';
import { srcSet, smallest } from '@/lib/img';

const STEP_MS = 7000;

/**
 * Home hero: "What brings you in today?" A row of moods; the selected one
 * drives the photo and a short suggestion card (therapy, duration, live
 * price, why).
 * Until the guest picks a mood it cycles through them
 * slowly so every experience gets shown; picking one, hovering or focusing
 * the controls stops that. No auto-advance with reduced motion.
 */
export default function Hero({ moods, facts }) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const auto = !picked && !paused && !reduced;
  useEffect(() => {
    if (!auto) return undefined;
    const t = setTimeout(() => setIdx((i) => (i + 1) % moods.length), STEP_MS);
    return () => clearTimeout(t);
  }, [auto, idx, moods.length]);

  // Phones: keep the highlighted mood visible in the sideways-scrolling row
  // (scrolls only the row, never the page).
  const row = useRef(null);
  useEffect(() => {
    const el = row.current;
    const chip = el?.children[idx];
    if (!el || !chip || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: chip.offsetLeft - 20, behavior: reduced ? 'auto' : 'smooth' });
  }, [idx, reduced]);

  const m = moods[idx];
  const pick = (i) => { setIdx(i); setPicked(true); };
  const hold = { onMouseEnter: () => setPaused(true), onMouseLeave: () => setPaused(false), onFocus: () => setPaused(true), onBlur: () => setPaused(false) };

  return (
    <section className="relative md:min-h-[100svh] md:flex md:flex-col overflow-hidden bg-[#0b1a1f] text-white">
      {/* The photo follows the selected mood. Mobile: a 4:3 block on top.
          Desktop: a soft blurred copy fills the hero and the sharp photo sits
          on the right, clear of the text and the card. */}
      <div className="relative md:hidden aspect-[4/3]">
        {moods.map((x, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={x.key} src={x.mobile || x.img} srcSet={srcSet(x.mobile || x.img)} sizes="100vw" alt={i === idx ? x.alt : ''} aria-hidden={i !== idx}
            loading={i ? 'lazy' : 'eager'} fetchPriority={i ? undefined : 'high'} style={{ objectPosition: x.pos || 'center' }}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === idx ? 'opacity-100' : 'opacity-0'}`} />
        ))}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0b1a1f] to-transparent" />
      </div>
      <div className="hidden md:block absolute inset-0 overflow-hidden" aria-hidden="true">
        {moods.map((x, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={x.key} src={smallest(x.img)} alt="" loading={i ? 'lazy' : 'eager'}
            className={`absolute inset-0 h-full w-full object-cover object-left scale-110 blur-2xl transition-opacity duration-700 ${i === idx ? 'opacity-70' : 'opacity-0'}`} />
        ))}
      </div>
      <div className="hidden md:block absolute inset-y-0 right-0 w-[62%] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_40%)]">
        {moods.map((x, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={x.key} src={x.img} srcSet={srcSet(x.img)} sizes="62vw" alt={i === idx ? x.alt : ''} aria-hidden={i !== idx}
            loading={i ? 'lazy' : 'eager'} fetchPriority={i ? undefined : 'high'} style={{ objectPosition: x.pos || 'center' }}
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-out ${i === idx ? 'opacity-100 scale-100' : 'opacity-0 scale-105'}`} />
        ))}
      </div>
      <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#0b1a1f]/80 via-[#0b1a1f]/35 to-transparent" />
      <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#0b1a1f]/85 via-transparent to-[#0b1a1f]/30" />

      <div className="relative flex-1 flex items-end md:items-center">
        <div className="w-full max-w-[1240px] mx-auto px-5 md:px-8 pt-2 pb-10 md:pt-24 md:pb-10 [@media(min-width:768px)_and_(max-height:820px)]:pt-20 [@media(min-width:768px)_and_(max-height:820px)]:pb-6">
          <div className="min-w-0 max-w-[600px]">
            <div className="font-serif text-[46px] md:text-[68px] [@media(min-width:768px)_and_(max-height:820px)]:text-[54px] leading-[0.98] tracking-tight"><h1>
              Your reset,{' '}in six ways.
            </h1></div>
            <p className="mt-4 text-[15.5px] md:text-[17px] leading-7 text-white/80 max-w-[560px]">
              Tell us how you feel. We&rsquo;ll suggest where to start.
            </p>

            <div className="mt-6" {...hold}>
              <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-white/60">What brings you in today?</p>
              <div ref={row} className="mt-3 -mx-5 px-5 md:mx-0 md:px-0 flex md:flex-wrap gap-2 overflow-x-auto md:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Pick how you feel">
                {moods.map((x, i) => {
                  const on = i === idx;
                  return (
                    <button key={x.key} type="button" onClick={() => pick(i)} aria-pressed={on}
                      className={`relative shrink-0 h-10 px-4 rounded-full text-[13.5px] font-semibold overflow-hidden select-none transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#9fe3dc] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1a1f] ${on ? 'bg-white text-[#0b1a1f]' : 'border border-white/25 bg-white/5 backdrop-blur text-white/90 hover:bg-white/15'}`}>
                      {x.label}
                      {on && auto && (
                        <span key={`p-${idx}`} aria-hidden="true" className="absolute left-0 bottom-0 h-[2px] w-full bg-[#2bb3a6] origin-left anim-hero-progress" style={{ animationDuration: `${STEP_MS}ms` }} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3" {...hold}><Suggestion m={m} /></div>

            <RatingBadges tone="dark" className="mt-5" />
          </div>

        </div>
      </div>

      <div className="relative border-t border-white/10 bg-[#0b1a1f]/60 backdrop-blur-md">
        <dl className="max-w-[1240px] mx-auto px-5 md:px-8 grid grid-cols-2 md:grid-cols-4">
          {facts.map(([k, v], i) => (
            <div key={k} className={`py-4 md:py-5 ${i % 2 ? 'pl-5 md:pl-8 border-l border-white/10' : i ? 'md:pl-8 md:border-l md:border-white/10' : ''} ${i > 1 ? 'border-t border-white/10 md:border-t-0' : ''}`}>
              <dt className="font-serif text-[22px] md:text-[24px] leading-none tracking-tight">{k}</dt>
              <dd className="mt-1.5 text-[12.5px] text-white/60">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Suggestion({ m }) {
  return (
    <div aria-live="polite" className="rounded-[20px] border border-white/15 bg-[#0b1a1f]/55 backdrop-blur-xl px-4 py-3.5 md:px-5 shadow-2xl shadow-black/30">
      <div key={m.key} className="anim-hero-in flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div className="min-w-0 flex-1 basis-[260px]">
          <p className="text-[10.5px] uppercase tracking-[0.18em] font-semibold text-[#9fe3dc]">
            {m.intro}
            <span className="block sm:inline mt-0.5 sm:mt-0 normal-case tracking-normal font-normal text-[12px] text-white/75">
              {m.duration && <><span className="hidden sm:inline"> · </span>{m.duration}</>}{m.price && <> · {m.price}</>}
            </span>
          </p>
          <div className="mt-1 leading-snug">
            <div className="inline font-serif text-[21px] tracking-tight"><h2>{m.name}</h2></div>
            <p className="inline text-[13.5px] text-white/70"> &nbsp;{m.why}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href={m.book} className="h-9 px-4 rounded-full bg-cta text-white text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-cta-hover transition-colors">
            Book <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href={m.more} className="h-9 px-4 rounded-full border border-white/30 text-[13px] font-semibold inline-flex items-center hover:bg-white/10 transition-colors">
            Details
          </Link>
        </div>
      </div>
    </div>
  );
}
