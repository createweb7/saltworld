import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import SectionLink from '@/components/site/section-link';
import { getSupabase } from '@/lib/supabase';
import { cleanBlogText } from '@/lib/blog-text';
import { blogPath, BLOG_INDEX } from '@/lib/blog-url';

// Home page: the four newest published Salt World blog posts (same order as
// /blog). Server-rendered with the home page; hidden when there are none.
async function latestPosts() {
  try {
    const { data } = await getSupabase().from('blog_posts').select('id, slug, data, created_at')
      .eq('status', 'published')
      .order('created_at', { ascending: false }).order('id', { ascending: false })
      .limit(4);
    return (data || []).map((r) => ({ ...r.data, id: r.id, slug: r.slug, createdAt: r.created_at }));
  } catch {
    return [];
  }
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' });
  } catch { return ''; }
}

export default async function SaltNotes() {
  const posts = await latestPosts();
  if (!posts.length) return null;

  return (
    <section className="py-16 md:py-24 border-t border-border">
      <div className="max-w-[1240px] mx-auto px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">From our blog</div>
            <div className="mt-3 font-serif text-[32px] md:text-[44px] leading-[1.05] tracking-tight"><h2>Read before you visit.</h2></div>
            <p className="mt-3 text-[14.5px] leading-7 text-muted-foreground max-w-[520px]">
              Salt therapy, floating, cold plunge and recovery, explained by the Salt World team.
            </p>
          </div>
          <SectionLink href={BLOG_INDEX}>All articles</SectionLink>
        </div>
        <div className="mt-10 -mx-5 px-5 flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 sm:overflow-visible">
          {posts.map((p) => (
            <Link key={p.id} href={blogPath(p)} className="group w-[78%] shrink-0 snap-start sm:w-auto flex flex-col rounded-3xl border border-border bg-card p-4 hover:border-foreground/30 transition-colors">
              <div className="aspect-square rounded-2xl overflow-hidden bg-muted">
                {p.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverUrl} alt={p.title || ''} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                )}
              </div>
              <div className="mt-4 px-1 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">
                {p.category || 'Wellness'} · {formatDate(p.publishedAt || p.createdAt)}
              </div>
              <div className="mt-2 px-1 font-serif text-[19px] leading-[1.2] tracking-tight line-clamp-3"><h3>{p.title}</h3></div>
              {p.excerpt && <p className="mt-2 px-1 text-[13px] leading-[1.6] text-muted-foreground line-clamp-2">{cleanBlogText(p.excerpt)}</p>}
              <div className="mt-auto pt-4 px-1 inline-flex items-center gap-1 text-[12.5px] font-medium group-hover:gap-1.5 transition-all">
                Read article <ArrowRight className="h-3 w-3" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
