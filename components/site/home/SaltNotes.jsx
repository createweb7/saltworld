'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

// Short notes managed in admin (/api/mini-blogs). Hidden when there are none.
export default function SaltNotes() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/mini-blogs')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => { if (!cancelled) setItems(Array.isArray(d) ? d : []); })
      .catch(() => { if (!cancelled) setItems([]); });
    return () => { cancelled = true; };
  }, []);
  if (!items?.length) return null;

  return (
    <section className="py-16 md:py-24 border-t border-border">
      <div className="max-w-[1240px] mx-auto px-5 md:px-8">
        <div className="flex items-end justify-between gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Salt notes</div>
            <h2 className="mt-3 font-serif text-[32px] md:text-[44px] leading-[1.05] tracking-tight">Small reads. <em className="italic font-normal">A minute each.</em></h2>
          </div>
          <Link href="/journal" className="hidden md:inline-flex items-center gap-1.5 text-[13.5px] font-medium hover:gap-2 transition-all">
            The journal <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {items.slice(0, 4).map((n) => {
            const Wrapper = n.linkHref ? Link : 'div';
            return (
              <Wrapper key={n.id} {...(n.linkHref ? { href: n.linkHref } : {})} className="group block rounded-3xl border border-border bg-card p-5 hover:border-foreground/30 transition-colors">
                {n.imageUrl && (
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-muted mb-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={n.imageUrl} alt={n.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  </div>
                )}
                {n.tag && <div className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">{n.tag}</div>}
                <div className="mt-2 font-serif text-[20px] leading-[1.15] tracking-tight">{n.title}</div>
                {n.body && <p className="mt-2 text-[13px] leading-[1.6] text-muted-foreground line-clamp-3">{n.body}</p>}
                {n.linkHref && <div className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-medium group-hover:gap-1.5 transition-all">{n.linkLabel || 'Read'} <ArrowRight className="h-3 w-3" /></div>}
              </Wrapper>
            );
          })}
        </div>
      </div>
    </section>
  );
}
