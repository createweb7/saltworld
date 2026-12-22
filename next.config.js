// Old saltworld.in addresses (from its sitemap) that have no page of their own
// here, sent to the closest one.
const OLD_SITE_REDIRECTS = [
  // Blog list: /blog, as on the old site (it was /journal here for a while).
  ['/journal', '/blog'],
  ['/booknow', '/book'],
  // The salt-therapy guide and condition pages (lib/salt-guide) keep their
  // old root addresses; only this nested copy needs sending on.
  ['/salt-therapy/how-salt-therapy-work', '/how-salt-therapy-work'],
  // Broken relative links on old blog posts: /<post>/salt-therapy-hay-fever-allergies
  ['/:post/salt-therapy-hay-fever-allergies', '/salt-therapy-hay-fever-allergies'],
  ['/respiratory', '/outcomes/respiratory-wellness'],
  ['/immunity', '/outcomes/respiratory-wellness'],
  ['/skin', '/outcomes/skin-rejuvenation'],
  ['/endurance', '/outcomes/muscle-recovery'],
  ['/epsom-salt', '/products/therapeutic-epsom-salt'],
  // Already 404 on the old site.
  ['/himalayan-rock-salt', '/products'],
  ['/anti-pollution-mask', '/products'],
  // Page built but hidden for now (lib/salt-guide/guides.js, hidden: true).
  ['/open-salt-cave-salt-therapy-business', '/contact'],
  // Team packages are sold by enquiry, not as gift cards (lib/outcomes.js isGiftable).
  ['/gift/corporate-wellness', '/outcomes/corporate-wellness'],
  // Links used earlier on this site.
  ['/for-teams', '/outcomes/corporate-wellness'],
  ['/legal/terms', '/terms-and-conditions'],
  ['/legal/privacy', '/privacy-policy'],
  ['/legal/refunds', '/refund-policy'],
];

// Redirects for pages that will come back: temporary, so search engines keep the old address.
const TEMPORARY = new Set(['/open-salt-cave-salt-therapy-business', '/gift/corporate-wellness']);

const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: __dirname,
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'avatars.githubusercontent.com', pathname: '/**' },
    ],
  },
  // Renamed from experimental.serverComponentsExternalPackages in Next 15
  serverExternalPackages: ['mongodb'],
  onDemandEntries: {
    maxInactiveAge: 10000,
    pagesBufferLength: 2,
  },
  async redirects() {
    return [
      // Better Sleep + Mental Wellness were merged into one outcome page.
      { source: '/outcomes/better-sleep',   destination: '/outcomes/sleep-mental-clarity', permanent: true },
      { source: '/outcomes/mental-wellness', destination: '/outcomes/sleep-mental-clarity', permanent: true },
      // Old site's standalone gift-card purchase page — the new /gifts
      // page covers the same job (buy a gift card) plus more.
      { source: '/giftcards', destination: '/gifts', permanent: true },
      ...OLD_SITE_REDIRECTS.map(([source, destination]) => ({ source, destination, permanent: !TEMPORARY.has(source) })),
    ];
  },
  // Old press-clipping PDFs (saltworld.in/uploads/media/…) now live in
  // public/press/files, since public/uploads/ is git-ignored.
  async rewrites() {
    return [{ source: '/uploads/media/:file*', destination: '/press/files/:file*' }];
  },
  async headers() {
    const baseHeaders = [
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self';" },
    ];
    // Same-origin calls never need CORS headers. Only set them when an
    // external origin has been explicitly whitelisted via CORS_ORIGINS
    // (comma-separated), e.g. for a separate marketing site or mobile app
    // calling this API from the browser.
    const corsOrigin = process.env.CORS_ORIGINS?.split(',')[0]?.trim();
    const headers = corsOrigin
      ? [
          ...baseHeaders,
          { key: "Access-Control-Allow-Origin", value: corsOrigin },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, PUT, DELETE, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "*" },
        ]
      : baseHeaders;
    const noindex = [{ key: "X-Robots-Tag", value: "noindex" }];
    return [
      { source: "/(.*)", headers },
      // Search engines index saltworld.in only, never the Vercel copy.
      { source: "/(.*)", has: [{ type: "host", value: ".*\\.vercel\\.app" }], headers: noindex },
      // Private or internal pages.
      ...["/account/:path*", "/admin/:path*", "/cart", "/book/confirm/:path*", "/builder/:path*", "/strategy"]
        .map((source) => ({ source, headers: noindex })),
    ];
  },
};

module.exports = nextConfig;
