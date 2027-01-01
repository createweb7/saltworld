'use client';

// "Load more articles" under the /blog grid: adds the next page of posts in
// place. It is also a plain link to /blog?page=N, so search engines (and
// anyone without JavaScript) still reach every page of older posts.
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import PostCard from '@/components/site/blog/PostCard';

export default function LoadMore({ startPage, totalPages, total, pageSize }) {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(startPage);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const next = page + 1;

  const load = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setFailed(false);
    try {
      const r = await fetch(`/api/blog-posts?page=${next}`);
      if (!r.ok) throw new Error('failed');
      const j = await r.json();
      setPosts((prev) => [...prev, ...(j.posts || [])]);
      setPage(next);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  };

  return (
    <>
      {posts.length > 0 && (
        <div className="mt-8 md:mt-10 grid gap-8 md:gap-10 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => <PostCard key={p.id} p={p} />)}
        </div>
      )}
      {next <= totalPages && (
        <div className="mt-14 md:mt-20 flex flex-col items-center gap-2">
          <a href={`/blog?page=${next}`} onClick={load} aria-busy={busy}
            className="h-11 px-6 rounded-full border border-border text-[14px] font-medium inline-flex items-center gap-2 hover:bg-muted transition-colors">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} {busy ? 'Loading…' : 'Load more articles'}
          </a>
          <span className="text-[12px] text-muted-foreground" aria-live="polite">
            {failed ? 'Could not load more. Please try again.' : `${Math.min(page * pageSize, total)} of ${total} articles`}
          </span>
        </div>
      )}
    </>
  );
}
