import { getSupabase } from '@/lib/supabase';
import { OUTCOMES, GIFTABLE_OUTCOMES } from '@/lib/outcomes';
import { siteUrl } from '@/lib/site-url';
import { blogPath } from '@/lib/blog-url';
import { SALT_GUIDE_PAGES } from '@/lib/salt-guide';

// Built from the live content, so new blog posts, products and CMS pages are
// listed within the hour. Memberships are left out: they need a sign-in.
export const revalidate = 3600;

const STATIC_PATHS = [
  '/', '/outcomes', '/couple-float', '/sensory-deprivation-tank', '/salt-therapy', '/far-infrared-sauna',
  '/ice-cold-plunge', '/red-light-therapy', '/contrast-therapy', '/pricing', '/book', '/gifts', '/products', '/blog',
  '/contact', '/common-questions', '/terms-and-conditions', '/privacy-policy', '/refund-policy',
];

const BATCH = 1000; // Supabase returns at most 1000 rows per request

async function rows(table, columns, filter) {
  const out = [];
  for (let from = 0; ; from += BATCH) {
    const { data, error } = await filter(getSupabase().from(table).select(columns)).order('id').range(from, from + BATCH - 1);
    // Fail rather than publish a half-empty list: the last good one stays up.
    if (error) throw new Error(`sitemap: ${table}: ${error.message}`);
    out.push(...data);
    if (data.length < BATCH) return out;
  }
}

export default async function sitemap() {
  const published = (q) => q.eq('status', 'published');
  const [posts, pages, products] = await Promise.all([
    rows('blog_posts', 'id, slug, updated_at, legacyBlogId:data->>legacyBlogId', published),
    rows('pages', 'id, slug, updated_at', published),
    rows('products', 'id, updated_at, slug:data->>slug', (q) => q.eq('active', true)),
  ]);
  const entry = (path, updatedAt) => ({ url: siteUrl(path), ...(updatedAt ? { lastModified: new Date(updatedAt) } : {}) });

  return [
    ...STATIC_PATHS.map((p) => entry(p)),
    ...SALT_GUIDE_PAGES.map((p) => entry(`/${p.slug}`)),
    ...OUTCOMES.map((o) => entry(`/outcomes/${o.slug}`)),
    ...GIFTABLE_OUTCOMES.map((o) => entry(`/gift/${o.slug}`)),
    // "-2-2-2" slugs are leftover copies made in the page editor.
    ...pages.filter((p) => !/(-2){2,}$/.test(p.slug)).map((p) => entry(`/${p.slug}`, p.updated_at)),
    ...products.map((p) => entry(`/products/${p.slug || p.id}`, p.updated_at)),
    ...posts.map((p) => entry(blogPath(p), p.updated_at)),
  ];
}
