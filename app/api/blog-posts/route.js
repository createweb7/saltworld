// GET /api/blog-posts?page=N — one page of published posts for the /blog
// "Load more" button. Cached like the pages (posts change rarely).
import { NextResponse } from 'next/server';
import { loadBlogPage } from '@/lib/blog-list';

export async function GET(req) {
  const page = Math.min(1000, Math.max(1, Number(new URL(req.url).searchParams.get('page')) || 1));
  const { posts, total } = await loadBlogPage(page);
  return NextResponse.json({ posts, total, page }, {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
  });
}
