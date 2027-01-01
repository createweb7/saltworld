import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { siteUrl } from '@/lib/site-url';
import { withLegacySeo } from '@/lib/legacy-seo';
import { loadBlogPage, BLOG_PAGE_SIZE } from '@/lib/blog-list';
import PostCard from '@/components/site/blog/PostCard';
import LoadMore from '@/components/site/blog/LoadMore';

// Each page of the list is its own address; otherwise Google treats page 2
// onwards as copies of page 1.
export async function generateMetadata({ searchParams }) {
  const page = Math.max(1, Number((await searchParams)?.page) || 1);
  const meta = {
    ...BLOG_META,
    title: page > 1 ? `Blog, page ${page}` : 'Blog',
    alternates: { canonical: siteUrl(page > 1 ? `/blog?page=${page}` : '/blog') },
  };
  // Page 1 carries the old /blog page's tags; later pages keep their own titles.
  return page > 1 ? meta : withLegacySeo('/blog', meta);
}

const BLOG_META = {
  description:
    'Editorial notes on sleep, stress, longevity, floatation, salt therapy and the science of feeling better — from the Salt World team in Bengaluru.',
};

export const dynamic = 'force-dynamic';

export default async function JournalIndex({ searchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp?.page) || 1);
  const { posts, total } = await loadBlogPage(page);
  const totalPages = Math.max(1, Math.ceil(total / BLOG_PAGE_SIZE));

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
            <>
              {page > 1 && (
                <Link href={page > 2 ? `/blog?page=${page - 1}` : '/blog'}
                  className="mb-8 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground">
                  <ArrowLeft className="h-3.5 w-3.5" /> Newer articles
                </Link>
              )}
              <div className="grid gap-8 md:gap-10 md:grid-cols-2 lg:grid-cols-3">
                {posts.map((p) => <PostCard key={p.id} p={p} />)}
              </div>
              <LoadMore key={page} startPage={page} totalPages={totalPages} total={total} pageSize={BLOG_PAGE_SIZE} />
            </>
          )}

        </div>
      </section>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
