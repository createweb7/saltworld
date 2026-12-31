import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { getSupabase } from '@/lib/supabase';
import { cleanBlogHtml, cleanBlogText } from '@/lib/blog-text';
import { siteUrl } from '@/lib/site-url';
import { blogPath, BLOG_INDEX } from '@/lib/blog-url';

export const revalidate = 300; // rebuilt at most every 5 minutes, served from the cache in between
// No paths at build time: each page is built on its first visit, then cached.
export async function generateStaticParams() { return []; }

// Old-site address: /<slug>/<number>. Looked up by the number (the old post
// id); a wrong or outdated slug is sent on to the right address.
async function loadPost(legacyId) {
  if (!/^\d+$/.test(String(legacyId))) return null;
  try {
    const supabase = getSupabase();
    const { data: row } = await supabase.from('blog_posts').select('*').eq('data->>legacyBlogId', String(legacyId)).eq('status', 'published').maybeSingle();
    if (!row) return null;
    return { ...row.data, id: row.id, slug: row.slug, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

// The posts either side of this one, in the blog list's order (newest first):
// "Previous" is the older post, "Next" the newer one.
async function loadNeighbours(post) {
  try {
    const supabase = getSupabase();
    const cols = 'slug, created_at, title:data->>title, coverUrl:data->>coverUrl, legacyBlogId:data->>legacyBlogId';
    // Many migrated posts share a timestamp, so id breaks ties (same order as the list).
    const t = `"${post.createdAt}"`;
    const [{ data: older }, { data: newer }] = await Promise.all([
      supabase.from('blog_posts').select(cols).eq('status', 'published')
        .or(`created_at.lt.${t},and(created_at.eq.${t},id.lt.${post.id})`)
        .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1),
      supabase.from('blog_posts').select(cols).eq('status', 'published')
        .or(`created_at.gt.${t},and(created_at.eq.${t},id.gt.${post.id})`)
        .order('created_at', { ascending: true }).order('id', { ascending: true }).limit(1),
    ]);
    return { prev: older?.[0] || null, next: newer?.[0] || null };
  } catch {
    return { prev: null, next: null };
  }
}

function NeighbourLink({ post, dir }) {
  const isPrev = dir === 'prev';
  return (
    <Link href={blogPath(post)}
      className={`group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 hover:border-foreground/30 transition-colors ${isPrev ? '' : 'sm:flex-row-reverse sm:text-right'}`}>
      {post.coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.coverUrl} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
      )}
      <span className="min-w-0">
        <span className={`flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold ${isPrev ? '' : 'sm:justify-end'}`}>
          {isPrev ? <><ArrowLeft className="h-3 w-3" /> Previous post</> : <>Next post <ArrowRight className="h-3 w-3" /></>}
        </span>
        <span className="mt-1 block text-[15px] font-medium leading-snug line-clamp-2 group-hover:underline underline-offset-4">{post.title}</span>
      </span>
    </Link>
  );
}

export async function generateMetadata({ params }) {
  const { legacyId } = await params;
  const p = await loadPost(legacyId);
  if (!p) return { title: 'Not found' };
  // Old-site SEO tags (copied over during migration) win, word for word, so
  // search listings don't change; posts without them fall back to the title.
  const seo = p.seo || {};
  const tidy = (v) => String(v || '').replace(/\\r|\\n|\r|\n/g, ' ').replace(/\s+/g, ' ').trim();
  const title = tidy(seo.title) || (/salt\s*world/i.test(p.title) ? p.title : `${p.title} | Salt World Blog`);
  const description = tidy(seo.description) || cleanBlogText(p.excerpt) || p.title;
  const keywords = tidy(seo.keywords) || undefined;
  const url = siteUrl(blogPath(p));
  return {
    title: { absolute: title },
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      title, description, url, type: 'article',
      images: p.coverUrl ? [{ url: p.coverUrl, alt: p.title }] : undefined,
    },
  };
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' });
  } catch {
    return '';
  }
}

export default async function BlogPost({ params }) {
  const { legacySlug, legacyId } = await params;
  const post = await loadPost(legacyId);
  if (!post) notFound();
  if (decodeURIComponent(legacySlug) !== post.slug) permanentRedirect(blogPath(post));
  const { prev, next } = await loadNeighbours(post);

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />

      <article className="pt-28 md:pt-36 pb-16 md:pb-24">
        <div className="max-w-[760px] mx-auto px-5 md:px-8">
          <Link href={BLOG_INDEX} className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the blog
          </Link>
          <div className="mt-6 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">
            {post.category || 'Wellness'} · {formatDate(post.publishedAt || post.createdAt)}
          </div>
          <div className="mt-3 font-serif text-[38px] md:text-[54px] leading-[1.05] tracking-tight text-balance"><h1>
            {post.title}
          </h1></div>
          {post.excerpt && (
            <p className="mt-5 text-[17px] md:text-[19px] leading-[1.55] text-muted-foreground">
              {cleanBlogText(post.excerpt)}
            </p>
          )}
          {post.coverUrl && (
            // Covers are designed artwork (text baked in), mostly square, some
            // portrait/landscape — show the whole image at its own shape, never crop.
            <div className="mt-8 md:mt-10 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.coverUrl} alt={post.title} className="block max-w-full h-auto max-h-[85vh] rounded-2xl" />
            </div>
          )}
          <div className="prose prose-lg max-w-none mt-8 md:mt-10 [&_h2]:font-serif [&_h2]:mt-8 [&_h3]:font-serif [&_h3]:mt-6 [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-2 [&_img]:rounded-xl [&_blockquote]:border-l-2 [&_blockquote]:border-brand [&_blockquote]:pl-4 [&_blockquote]:italic [&_table]:w-full [&_table]:border-collapse [&_th]:text-left [&_th]:border [&_th]:border-border [&_th]:p-2 [&_th]:bg-muted/40 [&_td]:border [&_td]:border-border [&_td]:p-2 text-[16.5px] md:text-[17.5px] leading-[1.75] text-foreground/90"
               dangerouslySetInnerHTML={{ __html: cleanBlogHtml(post.body) }} />
          {post.author && (
            <div className="mt-10 pt-8 border-t border-border text-[13px] text-muted-foreground">
              Written by <span className="text-foreground font-medium">{post.author}</span>
            </div>
          )}
          {(prev || next) && (
            <nav aria-label="More posts" className="mt-10 pt-8 border-t border-border grid sm:grid-cols-2 gap-3">
              {prev ? <NeighbourLink post={prev} dir="prev" /> : <span className="hidden sm:block" />}
              {next && <NeighbourLink post={next} dir="next" />}
            </nav>
          )}
        </div>
      </article>

      <section className="border-t border-border py-14 md:py-20 bg-muted/30">
        <div className="max-w-[860px] mx-auto text-center px-5 md:px-8">
          <div className="font-serif text-[28px] md:text-[36px] leading-[1.06] tracking-tight"><h3>
            Ready to feel it, not just read about it?
          </h3></div>
          <div className="mt-6 flex justify-center gap-3 flex-wrap">
            <Link href="/outcomes" className="h-11 px-5 rounded-full border border-border text-[14px] font-medium hover:bg-background transition-colors inline-flex items-center">Browse outcomes</Link>
            <Link href="/book" className="h-11 px-5 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors inline-flex items-center gap-1.5 text-[14px] font-semibold">Book a session <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
