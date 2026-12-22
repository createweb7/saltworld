// Blog posts keep the old site's addresses: /<slug>/<number> (the number is
// the old CodeIgniter post id, stored as data.legacyBlogId; new posts get the
// next free number when created). The list lives at /blog, as before.
export const BLOG_INDEX = '/blog';
export const blogPath = (p) => {
  const id = p?.legacyBlogId ?? p?.data?.legacyBlogId;
  return id ? `/${p.slug}/${id}` : `/journal/${p.slug}`;
};
