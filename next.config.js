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
      // "Therapies" was renamed "Experiences". The old per-therapy pages go to
      // each experience's landing page; anything else keeps its slug.
      { source: '/therapies', destination: '/experiences', permanent: true },
      ...Object.entries({
        'salt-therapy': '/salt-therapy',
        'kids-salt-therapy': '/salt-therapy',
        'float-therapy': '/sensory-deprivation-tank',
        'infrared-sauna': '/far-infrared-sauna',
        'cold-plunge': '/ice-cold-plunge',
        'red-light-therapy': '/red-light-therapy',
        'hot-cold-contrast': '/contrast-therapy',
      }).flatMap(([slug, destination]) => [
        { source: `/therapies/${slug}`, destination, permanent: true },
        { source: `/experiences/${slug}`, destination, permanent: true },
      ]),
      { source: '/therapies/:slug', destination: '/experiences/:slug', permanent: true },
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
    return [{ source: "/(.*)", headers }];
  },
};

module.exports = nextConfig;
