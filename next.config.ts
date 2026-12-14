import type { NextConfig } from 'next';

/*
 * The legacy portfolio is a plain static site served from public/portfolio/.
 * Its pages use relative URLs (css/styles.css, assets/img/...), which only
 * resolve correctly when the address ends in a slash: /portfolio/ and not
 * /portfolio. Next normally strips trailing slashes, so that redirect is
 * switched off and handled here instead, for every other path. proxy.ts
 * sends /portfolio to /portfolio/.
 */
const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  async redirects() {
    return [
      // The old status page lived here; it is now the private status board.
      { source: '/dashboard.html', destination: '/ops/status', permanent: false },
      { source: '/portfolio/dashboard.html', destination: '/ops/status', permanent: false },
      // Everywhere outside the portfolio keeps Next's usual no-trailing-slash URLs.
      { source: '/:path((?!portfolio/).+)/', destination: '/:path', permanent: true },
    ];
  },
  async rewrites() {
    return [{ source: '/portfolio/', destination: '/portfolio/index.html' }];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        // The private area is never indexed.
        source: '/ops/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
};

export default nextConfig;
