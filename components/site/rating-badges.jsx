import { Star } from 'lucide-react';

// Google and TripAdvisor rating badges (logo + score + stars), each linking
// to the listing. Ratings as given by the client: Google 4.9, TripAdvisor 5.0.
export const RATINGS = {
  google: { score: '4.9', stars: 4.9, label: 'Google', href: 'https://www.google.com/search?q=Salt+World+HSR+Layout+Bengaluru+reviews' },
  tripadvisor: { score: '5.0', stars: 5, label: 'Tripadvisor', href: 'https://www.tripadvisor.in/Search?q=Salt%20World%20Bengaluru' },
};

export function GoogleG({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.4 30.32 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function TripadvisorMark({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill="#34E0A1" />
      <path d="M11 17.5c3.6-2.4 8-3.6 13-3.6s9.4 1.2 13 3.6h4.5l-2.6 3a7.6 7.6 0 1 1-12.2 8.7L24 33l-2.7-3.8a7.6 7.6 0 1 1-12.2-8.7l-2.6-3H11z" fill="#000" />
      <circle cx="15.3" cy="25.3" r="5" fill="#fff" />
      <circle cx="32.7" cy="25.3" r="5" fill="#fff" />
      <circle cx="15.3" cy="25.3" r="2.3" fill="#000" />
      <circle cx="32.7" cy="25.3" r="2.3" fill="#000" />
    </svg>
  );
}

function Stars({ value, className }) {
  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((k) => {
        const fill = Math.max(0, Math.min(1, value - k));
        return (
          <span key={k} className="relative inline-block">
            <Star className={`${className} text-current opacity-25`} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className={`${className} fill-current text-[#FF9933]`} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Two pills side by side. tone="dark" for dark backgrounds, "light" otherwise. */
export function RatingBadges({ tone = 'dark', className = '' }) {
  const pill = tone === 'dark'
    ? 'border-white/15 bg-white/10 hover:bg-white/15 text-white backdrop-blur'
    : 'border-border bg-card hover:border-foreground/30 text-foreground';
  const sub = tone === 'dark' ? 'text-white/60' : 'text-muted-foreground';
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      {[['google', GoogleG], ['tripadvisor', TripadvisorMark]].map(([key, Logo]) => {
        const r = RATINGS[key];
        return (
          <a key={key} href={r.href} target="_blank" rel="noreferrer"
            aria-label={`Rated ${r.score} out of 5 on ${r.label}`}
            className={`inline-flex items-center gap-2.5 rounded-full border pl-2 pr-4 h-12 transition-colors ${pill}`}>
            <span className="h-8 w-8 rounded-full bg-white inline-flex items-center justify-center shrink-0">
              <Logo className={key === 'google' ? 'h-[18px] w-[18px]' : 'h-8 w-8'} />
            </span>
            <span className="leading-none">
              <span className="flex items-center gap-1.5">
                <span className="text-[15px] font-semibold">{r.score}</span>
                <Stars value={r.stars} className="h-3 w-3" />
              </span>
              <span className={`mt-1 block text-[11px] ${sub}`}>{r.label} reviews</span>
            </span>
          </a>
        );
      })}
    </div>
  );
}
