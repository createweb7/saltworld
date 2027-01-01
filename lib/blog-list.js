// Published posts for the /blog list, newest first, PAGE_SIZE a page. Used by
// the page itself (server) and by /api/blog-posts for "Load more".
import { getSupabase } from '@/lib/supabase';
import { cleanBlogText } from '@/lib/blog-text';
import { blogPath } from '@/lib/blog-url';

export const BLOG_PAGE_SIZE = 15;

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' });
  } catch { return ''; }
}

// Just what a card shows, so "Load more" sends little over the wire.
function toCard(r) {
  const p = { ...r.data, id: r.id, slug: r.slug };
  return {
    id: r.id, href: blogPath(p), title: p.title || '', coverUrl: p.coverUrl || null,
    category: p.category || 'Wellness', date: formatDate(p.publishedAt || r.created_at),
    excerpt: p.excerpt ? cleanBlogText(p.excerpt) : '',
  };
}

export async function loadBlogPage(page = 1) {
  try {
    const from = (page - 1) * BLOG_PAGE_SIZE;
    const { data: rows, count } = await getSupabase().from('blog_posts').select('*', { count: 'exact' })
      .eq('status', 'published').order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(from, from + BLOG_PAGE_SIZE - 1);
    return { posts: (rows || []).map(toCard), total: count || 0 };
  } catch {
    return { posts: [], total: 0 };
  }
}
