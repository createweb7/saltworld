import { siteUrl } from '@/lib/site-url';

// Private pages (account, cart, confirmations…) and the Vercel address are
// kept out of search with an X-Robots-Tag header instead (next.config.js):
// Google has to be able to open a page to see that it must not index it.
export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/admin', '/upgrade/'] },
    sitemap: siteUrl('/sitemap.xml'),
  };
}
