import type { NextConfig } from 'next';

/*
 * The portfolio is a plain static site kept in public/portfolio/ and served
 * as the home page. Its pages use relative URLs (css/styles.css, js/main.js,
 * assets/img/...), so at "/" they resolve to /css, /js and /assets; those
 * are rewritten into public/portfolio/. Its old address, /portfolio/, now
 * redirects home. proxy.ts handles /portfolio without the slash, which
 * next.config.ts path matching cannot tell apart from /portfolio/.
 *
 * The tools showcase lives at /tools, the team area at /ops.
 */
const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  async redirects() {
    return [
      // The old status page lived here; it is now the private status board.
      { source: '/dashboard.html', destination: '/ops/status', permanent: false },
      { source: '/portfolio/dashboard.html', destination: '/ops/status', permanent: false },
      { source: '/portfolio/index.html', destination: '/', permanent: true },
      // Next's usual no-trailing-slash URLs, outside the portfolio's asset folders.
      { source: '/:path((?!portfolio/).+)/', destination: '/:path', permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: '/', destination: '/portfolio/index.html' },
      { source: '/css/:path*', destination: '/portfolio/css/:path*' },
      { source: '/js/:path*', destination: '/portfolio/js/:path*' },
      { source: '/assets/:path*', destination: '/portfolio/assets/:path*' },
    ];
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
