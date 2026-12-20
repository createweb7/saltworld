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
    ];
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
