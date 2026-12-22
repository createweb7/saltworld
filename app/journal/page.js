import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { getSupabase } from '@/lib/supabase';
import { cleanBlogText } from '@/lib/blog-text';
import { siteUrl } from '@/lib/site-url';
import { withLegacySeo } from '@/lib/legacy-seo';

// Each page of the list is its own address; otherwise Google treats page 2
// onwards as copies of page 1.
export async function generateMetadata({ searchParams }) {
  const page = Math.max(1, Number((await searchParams)?.page) || 1);
  const meta = {
    ...BLOG_META,
    title: page > 1 ? `Blog, page ${page}` : 'Blog',
    alternates: { canonical: siteUrl(page > 1 ? `/journal?page=${page}` : '/journal') },
  };
  // Page 1 carries the old /blog page's tags; later pages keep their own titles.
  return page > 1 ? meta : withLegacySeo('/journal', meta);
}

const BLOG_META = {
  description:
    'Editorial notes on sleep, stress, longevity, floatation, salt therapy and the science of feeling better — from the Salt World team in Bengaluru.',
};

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 15;

async function loadPublishedPosts(page = 1) {
  try {
    const supabase = getSupabase();
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data: rows, count } = await supabase.from('blog_posts').select('*', { count: 'exact' }).eq('status', 'published').order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to);
    return {
      posts: (rows || []).map((r) => ({ ...r.data, id: r.id, slug: r.slug, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at })),
      total: count || 0,
    };
  } catch {
    return { posts: [], total: 0 };
  }
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' });
  } catch {
    return '';
  }
}

export default async function JournalIndex({ searchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp?.page) || 1);
  const { posts, total } = await loadPublishedPosts(page);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />

      <section className="pt-32 md:pt-40 pb-14 md:pb-16 border-b border-border">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8">
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">The Salt World Blog</div>
          <div className="mt-3 font-serif text-[44px] md:text-[76px] leading-[1.02] tracking-tight text-balance max-w-[880px]"><h1>
            Notes on sleep, stress, and feeling human again.
          </h1></div>
          <p className="mt-5 text-[16px] md:text-[18px] leading-[1.55] text-muted-foreground max-w-[640px]">
            Editorial writing from the team — protocols, science, and stories from the sanctuary.
            One thoughtful piece a month, never a promo.
          </p>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8">
          {posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 md:p-14 text-center">
              <BookOpen className="h-10 w-10 mx-auto text-muted-foreground/50" />
              <div className="mt-5 font-serif text-[28px] md:text-[34px] leading-[1.05] tracking-tight"><h3>
                First issue coming soon.
              </h3></div>
              <p className="mt-3 text-[14.5px] leading-[1.6] text-muted-foreground max-w-[520px] mx-auto">
                We’re working on the launch of the Salt World Blog — essays on floatation, halotherapy,
                circadian rhythm, and the science of stress.
              </p>
            </div>
          ) : (
            <div className="grid gap-8 md:gap-10 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <article key={p.id} className="group">
                  {p.coverUrl ? (
                    // Square card to match the (mostly square) cover artwork;
                    // object-contain so portrait/landscape covers aren't cropped.
                    <Link href={`/journal/${p.slug}`} tabIndex={-1} aria-hidden="true" className="block aspect-square rounded-2xl overflow-hidden bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.coverUrl}
                        alt={p.title}
                        className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </Link>
                  ) : (
                    <Link href={`/journal/${p.slug}`} tabIndex={-1} aria-hidden="true" className="aspect-square rounded-2xl bg-gradient-to-br from-brand/10 to-muted flex items-center justify-center">
                      <BookOpen className="h-8 w-8 text-brand/40" />
                    </Link>
                  )}
                  <div className="mt-5 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">
                    {p.category || 'Wellness'} · {formatDate(p.publishedAt || p.createdAt)}
                  </div>
                  <Link
                    href={`/journal/${p.slug}`}
                    className="block mt-2 font-serif text-[24px] md:text-[28px] leading-[1.08] tracking-tight hover:underline underline-offset-4 decoration-2 decoration-brand/40"
                  >
                    <h2>{p.title}</h2>
                  </Link>
                  {p.excerpt && (
                    <p className="mt-3 text-[14px] leading-[1.6] text-muted-foreground line-clamp-3">
                      {cleanBlogText(p.excerpt)}
                    </p>
                  )}
                  <Link
                    href={`/journal/${p.slug}`}
                    className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium hover:gap-1.5 transition-all"
                  >
                    Read the essay <ArrowRight className="h-3 w-3" />
                  </Link>
                </article>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-14 md:mt-20 flex items-center justify-center gap-2" aria-label="Blog pagination">
              <Link
                href={page > 1 ? `/journal?page=${page - 1}` : '#'}
                aria-disabled={page <= 1}
                className={`h-9 px-4 rounded-full border border-border text-[13px] font-medium inline-flex items-center gap-1 transition-colors ${page <= 1 ? 'pointer-events-none opacity-40' : 'hover:bg-muted'}`}
              >
                Previous
              </Link>
              <span className="text-[12.5px] text-muted-foreground px-2">Page {page} of {totalPages}</span>
              <Link
                href={page < totalPages ? `/journal?page=${page + 1}` : '#'}
                aria-disabled={page >= totalPages}
                className={`h-9 px-4 rounded-full border border-border text-[13px] font-medium inline-flex items-center gap-1 transition-colors ${page >= totalPages ? 'pointer-events-none opacity-40' : 'hover:bg-muted'}`}
              >
                Next
              </Link>
            </nav>
          )}
        </div>
      </section>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
