import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';

// One post in the /blog grid. `p` comes from loadBlogPage (lib/blog-list.js).
export default function PostCard({ p }) {
  return (
    <article className="group">
      {p.coverUrl ? (
        // Square card to match the (mostly square) cover artwork;
        // object-contain so portrait/landscape covers aren't cropped.
        <Link href={p.href} tabIndex={-1} aria-hidden="true" className="block aspect-square rounded-2xl overflow-hidden bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.coverUrl} alt={p.title} loading="lazy"
            className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]" />
        </Link>
      ) : (
        <Link href={p.href} tabIndex={-1} aria-hidden="true" className="aspect-square rounded-2xl bg-gradient-to-br from-brand/10 to-muted flex items-center justify-center">
          <BookOpen className="h-8 w-8 text-brand/40" />
        </Link>
      )}
      <div className="mt-5 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">
        {p.category} · {p.date}
      </div>
      <Link href={p.href}
        className="block mt-2 font-serif text-[24px] md:text-[28px] leading-[1.08] tracking-tight hover:underline underline-offset-4 decoration-2 decoration-brand/40">
        <h2>{p.title}</h2>
      </Link>
      {p.excerpt && <p className="mt-3 text-[14px] leading-[1.6] text-muted-foreground line-clamp-3">{p.excerpt}</p>}
      <Link href={p.href} className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium hover:gap-1.5 transition-all">
        Read the essay <ArrowRight className="h-3 w-3" />
      </Link>
    </article>
  );
}
