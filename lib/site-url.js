// The public address search engines should index. Fixed here rather than read
// from NEXT_PUBLIC_BASE_URL, which is the Vercel address on previews and until
// launch, and would tell Google to index that copy instead.
export const SITE_URL = 'https://saltworld.in';
export const siteUrl = (path = '/') => `${SITE_URL}${path}`;
