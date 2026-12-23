'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Menu, X, Phone, MessageCircle, ArrowRight, MapPin, Instagram, Mail, Clock, Sparkles, ChevronDown, ArrowUpRight,
  User, LogIn, LogOut, CalendarDays, ClipboardList, Package, Gift, Wallet, Users,
} from 'lucide-react';
import { useCustomer } from '@/components/site/customer-context';
import { cn } from '@/components/ss/utils';
import AuthWidget from '@/components/site/auth-widget';
import CartWidget from '@/components/site/cart-widget';
import { GIFT_GUIDES } from '@/lib/gift-guides';
import { BUSINESS } from '@/lib/business';
import { useGallaboxWidget } from '@/components/site/gallabox-widget';

/* ------------------------------------------------------------------ */
/* Announcement Bar — dismissible, persists in localStorage           */
/* ------------------------------------------------------------------ */

export function AnnouncementBar({
  text = 'First session complimentary this month for new members.',
  ctaLabel = 'Book now',
  ctaHref = '/book',
  storageKey = 'sw-announce-2025-06',
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.localStorage.getItem(storageKey) !== 'dismissed') setVisible(true);
  }, [storageKey]);
  const dismiss = () => {
    setVisible(false);
    try { window.localStorage.setItem(storageKey, 'dismissed'); } catch { /* noop */ }
  };
  if (!visible) return null;
  return (
    <div
      className="no-print relative z-[55] w-full text-[12.5px]"
      style={{ background: 'hsl(var(--foreground))', color: 'hsl(var(--background))' }}
    >
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 h-10 flex items-center justify-center gap-3 relative">
        <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'hsl(var(--aurora))' }} />
        <span className="truncate">{text}</span>
        <Link
          href={ctaHref}
          className="font-semibold underline underline-offset-4 decoration-white/40 hover:decoration-white transition-colors"
        >
          {ctaLabel} <ArrowRight className="h-3 w-3 inline -mt-0.5" />
        </Link>
        <button
          aria-label="Dismiss"
          onClick={dismiss}
          className="absolute right-3 md:right-6 h-6 w-6 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sticky WhatsApp FAB — the Gallabox chat widget, with a plain       */
/* WhatsApp link until it loads (or if it is blocked)                 */
/* ------------------------------------------------------------------ */

export function WhatsAppFab({ phone = '917687878793', message = 'Hi! I have a question about Salt World.' }) {
  const widgetReady = useGallaboxWidget();
  const href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  if (widgetReady) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Salt World on WhatsApp"
      className={cn(
        'no-print fixed z-[55] right-4 md:right-6',
        'bottom-24 md:bottom-6', // clear of mobile sticky book bar
        'h-13 md:h-14 w-13 md:w-14 rounded-full',
        'flex items-center justify-center',
        'shadow-2xl ring-1 ring-black/5',
        'transition-transform hover:scale-105 active:scale-95',
      )}
      style={{ background: '#25D366', color: '#ffffff', height: 52, width: 52 }}
    >
      {/* Soft ping */}
      <span
        className="absolute inset-0 rounded-full animate-ping"
        style={{ background: '#25D366', opacity: 0.35 }}
      />
      <MessageCircle className="relative h-5 w-5" strokeWidth={2.4} />
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* Hooks                                                              */
/* ------------------------------------------------------------------ */

export function useScrolled(threshold = 80) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > threshold);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [threshold]);
  return scrolled;
}

/** IntersectionObserver-based reveal for the .rise utility. */
export function useRise(ref) {
  useEffect(() => {
    const el = ref?.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) e.target.setAttribute('data-animate', 'in'); });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    el.querySelectorAll('.rise').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [ref]);
}

/* ------------------------------------------------------------------ */
/* Wordmark  — official Salt World logo (SVG)                         */
/* ------------------------------------------------------------------ */

export function Logomark({ size = 32, inverted = false, className }) {
  // Official icon, always in its original brand colours.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/logo-icon.png" alt="" width={size} height={size} aria-hidden="true"
      className={className}
      style={{ width: size, height: size }}
    />
  );
}

export function Wordmark({ inverted }) {
  return (
    <Link href="/" className="flex items-center" aria-label="Salt World — home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo.png" alt="Salt World" width={488} height={108}
        className="h-[40px] w-auto"
      />
    </Link>
  );
}

// The six experiences, each linking to its landing page (nav dropdown + footer).
export const EXPERIENCE_MENU = [
  { href: '/sensory-deprivation-tank', name: 'Float',               kicker: 'Float therapy',      line: 'Weightless. Quiet. Still.',       img: '/experiences/thumb/float.webp',     pos: 'center 40%' },
  { href: '/salt-therapy',             name: 'Salt Cave',           kicker: 'Salt therapy',       line: 'Breathe easy, naturally.',        img: '/experiences/thumb/salt-cave.webp', pos: '70% center' },
  { href: '/far-infrared-sauna',       name: 'Infrared Sauna',      kicker: 'Far infrared sauna', line: 'Rejuvenate from within.',         img: '/experiences/thumb/sauna.webp',     pos: 'center 45%' },
  { href: '/ice-cold-plunge',          name: 'Ice Cold Plunge',     kicker: 'Cold therapy',       line: 'Ultra-fast recovery.',            img: '/experiences/thumb/ice.webp',       pos: 'center 60%' },
  { href: '/red-light-therapy',        name: 'Red Light',           kicker: 'Light therapy',      line: 'Glow, from the inside out.',      img: '/experiences/thumb/red-light.webp', pos: 'center 30%' },
  { href: '/contrast-therapy',         name: 'Hot & Cold Contrast', kicker: 'Hot & cold',         line: 'Restore, rejuvenate, rebalance.', img: '/experiences/thumb/contrast.webp',  pos: 'center 40%' },
];

// Desktop "Experiences" dropdown: opens on hover or click, closes on Escape,
// mouse-out or navigation. The panel hangs off the fixed header.
function ExperiencesMenu({ inverted }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const openedAt = useRef(0);
  const root = useRef(null);
  const pathname = usePathname();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onDown = (e) => { if (root.current && !root.current.contains(e.target)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open]);
  const show = () => { clearTimeout(timer.current); if (!open) openedAt.current = Date.now(); setOpen(true); };
  // A click right after hover-open keeps it open; a later click closes it.
  const toggle = () => {
    if (open && Date.now() - openedAt.current > 400) setOpen(false);
    else { if (!open) openedAt.current = Date.now(); setOpen(true); }
  };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 160); };

  return (
    <div ref={root} onMouseEnter={show} onMouseLeave={hide}>
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={toggle}
        className={cn('h-16 inline-flex items-center gap-1 text-[13.5px] font-medium tracking-tight transition-colors',
          inverted ? 'text-white/90 hover:text-white' : open ? 'text-foreground' : 'text-foreground/70 hover:text-foreground'
        )}>
        Experiences <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-300', open && 'rotate-180')} />
      </button>

      <div className={cn('absolute inset-x-0 top-full pt-2 transition-all duration-300 ease-out',
        open ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-2 pointer-events-none')}>
        <div className="max-w-[1240px] mx-auto px-5 md:px-8">
          <div className="rounded-[26px] bg-background border border-border shadow-[0_30px_80px_-20px_rgba(11,26,31,0.35)] p-3 grid grid-cols-[260px_1fr] gap-3">
            <div className="rounded-[20px] bg-[#0b1a1f] text-white p-6 flex flex-col">
              <div className="text-[10.5px] uppercase tracking-[0.22em] font-semibold text-white/55">Experiences</div>
              <div className="mt-3 font-serif text-[30px] leading-[1.02] tracking-tight">Six ways <em className="italic font-normal text-[#9fe3dc]">to reset.</em></div>
              <p className="mt-3 text-[13px] leading-6 text-white/65">Float, salt, heat, ice and light. Pick one, or pair them for a fuller reset.</p>
              <div className="mt-auto pt-6 space-y-2">
                <Link href="/couple-float" className="flex items-center justify-between h-10 px-4 rounded-full bg-white/10 hover:bg-white/15 text-[13px] font-semibold transition-colors">
                  Couple Float <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link href="/book" className="flex items-center justify-center gap-1.5 h-10 rounded-full bg-cta hover:bg-cta-hover text-white text-[13px] font-semibold transition-colors">
                  Book a session <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <ul className="grid grid-cols-3 gap-3">
              {EXPERIENCE_MENU.map((e, i) => (
                <li key={e.href} className={cn('transition-all duration-500 ease-out', open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2')}
                  style={{ transitionDelay: open ? `${60 + i * 40}ms` : '0ms' }}>
                  <Link href={e.href} className="group block rounded-[20px] p-2 hover:bg-muted transition-colors">
                    <div className="relative h-[118px] rounded-[14px] overflow-hidden bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={e.img} alt="" loading="lazy" style={{ objectPosition: e.pos }}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                      <span className="absolute right-2 top-2 h-8 w-8 rounded-full bg-white/90 text-[#0b1a1f] grid place-items-center opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                      <span className="absolute left-3 bottom-2 text-[10px] uppercase tracking-[0.16em] font-semibold text-white/90">{e.kicker}</span>
                    </div>
                    <div className="px-1.5 pt-2.5 pb-1">
                      <div className="text-[15px] font-semibold tracking-tight text-foreground">{e.name}</div>
                      <div className="text-[12.5px] text-muted-foreground">{e.line}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

const NAV_LINKS = [
  { href: '/outcomes',    label: 'Outcomes' },
  { menu: 'experiences',  label: 'Experiences' },
  { href: '/couple-float', label: 'Couple Float' },
  { href: '/pricing',     label: 'Pricing' },
  { href: '/products',    label: 'Shop' },
  { href: '/blog',        label: 'Blog' },
];

/* ------------------------------------------------------------------ */
/* Top Nav                                                            */
/* ------------------------------------------------------------------ */

export function TopNav({ transparentHero = true }) {
  const scrolled = useScrolled(80);
  const [open, setOpen] = useState(false);
  const [expOpen, setExpOpen] = useState(false);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
  const inverted = transparentHero && !scrolled;
  return (
    <>
      <header className={cn(
        'no-print fixed top-0 inset-x-0 z-50 transition-colors duration-300',
        scrolled || !transparentHero
          ? 'bg-background/85 backdrop-blur-xl border-b border-border'
          : 'bg-transparent'
      )}>
        <div className="max-w-[1240px] mx-auto flex items-center justify-between px-5 md:px-8 h-16">
          <Wordmark inverted={inverted} />
          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((l) => l.menu ? <ExperiencesMenu key={l.menu} inverted={inverted} /> : (
              <Link key={l.href} href={l.href}
                className={cn('text-[13.5px] font-medium tracking-tight transition-colors',
                  inverted ? 'text-white/90 hover:text-white' : 'text-foreground/70 hover:text-foreground'
                )}>{l.label}</Link>
            ))}
          </nav>
          <div className="hidden md:flex items-center gap-3">
            <Link href="/gifts" className={cn('text-[13.5px] font-medium transition-colors',
              inverted ? 'text-white/80 hover:text-white' : 'text-foreground/70 hover:text-foreground'
            )}>Gift</Link>
            <CartWidget inverted={inverted} />
            <AuthWidget inverted={inverted} />
            <Link href="/book" className={cn(
              'inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[13.5px] font-semibold transition-all bg-cta text-white hover:bg-cta-hover'
            )}>
              Book <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {/* Mobile: cart + account stay one tap away, outside the menu. */}
          <div className="md:hidden flex items-center gap-0.5 ml-auto mr-1">
            <CartWidget inverted={inverted} />
            <MobileAccountButton inverted={inverted} />
          </div>
          <button
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className={cn('md:hidden h-9 w-9 rounded-full flex items-center justify-center transition-colors',
              inverted ? 'text-white hover:bg-white/10' : 'text-foreground hover:bg-muted'
            )}>
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className={cn('fixed inset-0 z-[60] md:hidden transition-opacity duration-300',
        open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none')}>
        <div className="absolute inset-0 bg-foreground/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div className={cn('absolute right-0 top-0 bottom-0 w-[86%] max-w-sm bg-background border-l border-border p-6 flex flex-col transition-transform duration-300',
          open ? 'translate-x-0' : 'translate-x-full')}>
          <div className="flex items-center justify-between">
            <Wordmark />
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="h-9 w-9 rounded-full flex items-center justify-center hover:bg-muted">
              <X className="h-4 w-4" />
            </button>
          </div>
          <MobileAccountPanel onNavigate={() => setOpen(false)} />
          <nav className="mt-6 flex flex-col gap-1 overflow-y-auto min-h-0 -mr-2 pr-2">
            {NAV_LINKS.map((l) => l.menu ? (
              <div key={l.menu}>
                <button type="button" aria-expanded={expOpen} onClick={() => setExpOpen((v) => !v)}
                  className="w-full flex items-center justify-between font-serif text-2xl tracking-tight text-foreground py-2">
                  {l.label} <ChevronDown className={cn('h-5 w-5 transition-transform duration-300', expOpen && 'rotate-180')} />
                </button>
                <div className={cn('grid transition-all duration-300 ease-out', expOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                  <ul className="overflow-hidden">
                    {EXPERIENCE_MENU.map((e) => (
                      <li key={e.href}>
                        <Link href={e.href} onClick={() => setOpen(false)} className="flex items-center gap-3 py-2 pr-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={e.img} alt="" loading="lazy" style={{ objectPosition: e.pos }} className="h-12 w-12 rounded-xl object-cover shrink-0" />
                          <span className="min-w-0">
                            <span className="block text-[15px] font-semibold text-foreground">{e.name}</span>
                            <span className="block text-[12.5px] text-muted-foreground truncate">{e.line}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
                className="font-serif text-2xl tracking-tight text-foreground py-2">{l.label}</Link>
            ))}
            <Link href="/gifts" onClick={() => setOpen(false)} className="font-serif text-2xl tracking-tight text-foreground py-2">Gifts</Link>
            <Link href="/outcomes/corporate-wellness" onClick={() => setOpen(false)} className="font-serif text-2xl tracking-tight text-foreground py-2">For teams</Link>
          </nav>
          <div className="mt-auto space-y-2">
            <Link href="/book" onClick={() => setOpen(false)} className="flex items-center justify-center gap-1.5 h-11 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors font-semibold">
              Book a session <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="tel:+917687878793" className="flex items-center justify-center gap-1.5 h-11 rounded-full border border-border text-foreground text-[14px] font-medium">
              <Phone className="h-3.5 w-3.5" /> +91 76878 78793
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

const ACCOUNT_LINKS = [
  { href: '/account',             label: 'My bookings',     icon: CalendarDays },
  { href: '/account/memberships', label: 'Membership',      icon: ClipboardList },
  { href: '/account/wallet',      label: 'Wallet',          icon: Wallet },
  { href: '/account/orders',      label: 'My orders',       icon: Package },
  { href: '/account/gifts',       label: 'Gifts sent',      icon: Gift },
  { href: '/account/referrals',   label: 'Refer friends',   icon: Users },
];

function MobileAccountButton({ inverted }) {
  const customer = useCustomer();
  const initial = customer ? (customer.name || customer.email || customer.phone || 'M').slice(0, 1).toUpperCase() : null;
  return (
    <Link href={customer ? '/account' : '/account/login'} aria-label={customer ? 'My account' : 'Sign in'}
      className={cn('h-9 w-9 rounded-full flex items-center justify-center transition-colors',
        inverted ? 'text-white hover:bg-white/10' : 'text-foreground hover:bg-muted')}>
      {customer?.picture
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={customer.picture} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full object-cover" />
        : customer
          ? <span className={cn('h-7 w-7 rounded-full inline-flex items-center justify-center font-serif text-[13px]', inverted ? 'bg-white/20 text-white' : 'bg-brand/10 text-brand')}>{initial}</span>
          : <User className="h-4 w-4" />}
    </Link>
  );
}

function MobileAccountPanel({ onNavigate }) {
  const customer = useCustomer();
  if (!customer) {
    return (
      <Link href="/account/login" onClick={onNavigate}
        className="mt-6 flex items-center justify-center gap-2 h-11 rounded-full border border-border text-[14px] font-semibold text-foreground hover:bg-muted">
        <LogIn className="h-4 w-4" /> Sign in to see your bookings
      </Link>
    );
  }
  const name = customer.name || (customer.email ? customer.email.split('@')[0] : `+${customer.phone}`);
  const signOut = async () => {
    try { await fetch('/api/customer/auth/logout', { method: 'POST' }); }
    finally { window.location.assign('/'); }
  };
  return (
    <div className="mt-6 rounded-2xl border border-border bg-muted/40 p-3 shrink-0">
      <Link href="/account" onClick={onNavigate} className="flex items-center gap-2.5 px-1">
        {customer.picture
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={customer.picture} alt="" referrerPolicy="no-referrer" className="h-9 w-9 rounded-full object-cover" />
          : <span className="h-9 w-9 rounded-full bg-brand/15 text-brand font-serif text-[15px] flex items-center justify-center">{name.slice(0, 1).toUpperCase()}</span>}
        <span className="min-w-0">
          <span className="block text-[14.5px] font-semibold text-foreground truncate">{name}</span>
          <span className="block text-[12px] text-muted-foreground">My account</span>
        </span>
      </Link>
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {ACCOUNT_LINKS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={onNavigate}
            className="flex items-center gap-2 h-10 px-2.5 rounded-xl bg-background border border-border text-[13px] font-medium text-foreground hover:bg-muted">
            <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> <span className="truncate">{label}</span>
          </Link>
        ))}
      </div>
      <button type="button" onClick={signOut} className="mt-2 w-full flex items-center justify-center gap-1.5 h-9 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
        <LogOut className="h-3.5 w-3.5" /> Sign out
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Footer                                                             */
/* ------------------------------------------------------------------ */

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 py-16 md:py-20 grid grid-cols-2 md:grid-cols-12 gap-8 md:gap-6">
        <div className="col-span-2 md:col-span-4">
          <Wordmark />
          <p className="mt-5 text-[13.5px] leading-6 text-muted-foreground max-w-[280px]">
            Bengaluru&rsquo;s wellness sanctuary. Halotherapy, floatation, infrared, cold plunge, and red-light &mdash;
            designed around the outcome you want.
          </p>
          <address className="not-italic mt-6 text-[13px] text-muted-foreground space-y-2">
            <div className="flex items-start gap-2"><MapPin className="h-3.5 w-3.5 mt-0.5" /><span>{BUSINESS.addressLines.map((l) => <span key={l} className="block">{l}</span>)}</span></div>
            <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /><a href="tel:+917687878793" className="hover:text-foreground">+91 76878 78793</a></div>
            <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /><a href="mailto:info@saltworld.in" className="hover:text-foreground">info@saltworld.in</a></div>
            <div className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" /><span>Mon &ndash; Sun · 8:00 AM &ndash; 8:00 PM</span></div>
          </address>
        </div>
        {[
          { h: 'Outcomes', l: [['Stress Relief','/outcomes/stress-relief'],['Sleep & Clarity','/outcomes/sleep-mental-clarity'],['Performance & Recovery','/outcomes/muscle-recovery'],['Couple Activities','/outcomes/couple-activities'],['Skin & Glow','/outcomes/skin-rejuvenation']] },
          { h: 'Experiences', l: [...EXPERIENCE_MENU.map((e) => [e.name, e.href]), ['Couple Float','/couple-float']] },
          { h: 'Company', l: [['Memberships','/memberships'],['Pricing','/pricing'],['Blog','/blog'],['Shop','/products'],['Gifts','/gifts'],['For teams','/outcomes/corporate-wellness'],['Common questions','/common-questions'],['In the media','/media'],['Contact','/contact']] },
        ].map((col) => (
          <div key={col.h} className="md:col-span-2">
            <div className="text-[11px] uppercase tracking-[0.18em] text-foreground font-semibold"><h3>{col.h}</h3></div>
            <ul className="mt-4 space-y-2.5">{col.l.map(([label, href]) => (
              <li key={href}><Link href={href} className="text-[13px] text-muted-foreground hover:text-foreground transition-colors">{label}</Link></li>
            ))}</ul>
          </div>
        ))}
        <div className="md:col-span-2">
          <div className="text-[11px] uppercase tracking-[0.18em] text-foreground font-semibold"><h3>Newsletter</h3></div>
          <p className="mt-4 text-[12.5px] text-muted-foreground">One editorial letter a month. Never a promo.</p>
          <form className="mt-3 flex gap-1" onSubmit={(e) => e.preventDefault()}>
            <input type="email" required placeholder="you@saltworld.in" className="flex-1 min-w-0 h-9 px-3 rounded-full border border-border bg-background text-[13px] focus:outline-none focus:ring-2 focus:ring-ring" />
            <button type="submit" className="h-9 px-3 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors text-[12.5px] font-semibold">Join</button>
          </form>
          <div className="mt-6 flex items-center gap-2">
            <a href={BUSINESS.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="h-9 w-9 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors"><Instagram className="h-3.5 w-3.5" /></a>
            <a href="https://wa.me/917687878793" aria-label="WhatsApp" className="h-9 w-9 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors"><MessageCircle className="h-3.5 w-3.5" /></a>
          </div>
        </div>
        <div className="col-span-2 md:col-span-12 pt-10 mt-2 border-t border-border">
          <div className="text-[11px] uppercase tracking-[0.18em] text-foreground font-semibold"><h3>Gifting Options</h3></div>
          <ul className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-6 gap-y-2.5">
            {[['Gift Cards','/gifts'], ...GIFT_GUIDES.map((g) => [g.label, `/${g.slug}`])].map(([label, href]) => (
              <li key={href}><Link href={href} className="text-[13px] text-muted-foreground hover:text-foreground transition-colors">{label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8 py-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-[11.5px] text-muted-foreground">
          <div>© {new Date().getFullYear()} {BUSINESS.legalName} · All rights reserved</div>
          <div className="flex items-center gap-5">
            <Link href="/terms-and-conditions" className="hover:text-foreground">Terms</Link>
            <Link href="/privacy-policy" className="hover:text-foreground">Privacy</Link>
            <Link href="/refund-policy" className="hover:text-foreground">Refunds</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Sticky mobile booking bar                                          */
/* ------------------------------------------------------------------ */

export function StickyBookingBar({ threshold = 600 }) {
  const scrolled = useScrolled(threshold);
  return (
    <div className={cn(
      'fixed md:hidden inset-x-0 bottom-0 z-40 px-3 pb-3 pt-2 transition-transform duration-300',
      scrolled ? 'translate-y-0' : 'translate-y-full'
    )}>
      <div className="rounded-full shadow-xl flex items-center gap-1 p-1" style={{ background: 'hsl(var(--foreground))' }}>
        <a href="tel:+917687878793" aria-label="Call Salt World"
          className="h-11 w-11 rounded-full flex items-center justify-center shrink-0" style={{ color: 'hsl(var(--background))' }}>
          <Phone className="h-4 w-4" />
        </a>
        <Link href="/book" className="flex-1 h-11 rounded-full flex items-center justify-center gap-2 font-semibold text-[14px] bg-cta text-white hover:bg-cta-hover transition-colors">
          Book a session <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
