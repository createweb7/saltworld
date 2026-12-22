import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { blogPath } from '@/lib/blog-url';

// /journal/<slug> was this site's address for posts before they went back to
// the old site's /<slug>/<number>. A real 308 so any links shared in the
// meantime pass on to the post's address.
export async function GET(req, { params }) {
  const { slug } = await params;
  const { data: row } = await getSupabase().from('blog_posts').select('slug, data').eq('slug', slug).eq('status', 'published').maybeSingle();
  return NextResponse.redirect(new URL(row ? blogPath(row) : '/blog', req.url), 308);
}
