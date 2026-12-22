import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { TopNav, SiteFooter, StickyBookingBar } from '@/components/site/shell';
import { getSupabase } from '@/lib/supabase';
import { cleanBlogHtml, cleanBlogText } from '@/lib/blog-text';
import { siteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

async function loadPost(slug) {
  try {
    const supabase = getSupabase();
    const { data: row } = await supabase.from('blog_posts').select('*').eq('slug', slug).eq('status', 'published').maybeSingle();
    if (!row) return null;
    return { ...row.data, id: row.id, slug: row.slug, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await loadPost(slug);
  if (!p) return { title: 'Not found' };
  // Old-site SEO tags (copied over during migration) win, word for word, so
  // search listings don't change; posts without them fall back to the title.
  const seo = p.seo || {};
  const tidy = (v) => String(v || '').replace(/\\r|\\n|\r|\n/g, ' ').replace(/\s+/g, ' ').trim();
  const title = tidy(seo.title) || (/salt\s*world/i.test(p.title) ? p.title : `${p.title} | Salt World Blog`);
  const description = tidy(seo.description) || cleanBlogText(p.excerpt) || p.title;
  const keywords = tidy(seo.keywords) || undefined;
  const url = siteUrl(`/journal/${slug}`);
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
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  } catch {
    return '';
  }
}

export default async function JournalPost({ params }) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) notFound();

  return (
    <div className="min-h-screen bg-background">
      <TopNav transparentHero={false} />

      <article className="pt-28 md:pt-36 pb-16 md:pb-24">
        <div className="max-w-[760px] mx-auto px-5 md:px-8">
          <Link href="/journal" className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the journal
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
        </div>
      </article>

      <section className="border-t border-border py-14 md:py-20 bg-muted/30">
        <div className="max-w-[860px] mx-auto text-center px-5 md:px-8">
          <div className="font-serif text-[28px] md:text-[36px] leading-[1.06] tracking-tight"><h3>
            Ready to feel it, not just read about it?
          </h3></div>
          <div className="mt-6 flex justify-center gap-3 flex-wrap">
            <Link href="/outcomes" className="h-11 px-5 rounded-full border border-border text-[14px] font-medium hover:bg-background transition-colors">Browse outcomes</Link>
            <Link href="/book" className="h-11 px-5 rounded-full bg-cta text-white hover:bg-cta-hover transition-colors inline-flex items-center gap-1.5 text-[14px] font-semibold">Book a session <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <SiteFooter />
      <StickyBookingBar />
    </div>
  );
}
