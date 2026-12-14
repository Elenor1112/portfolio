import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, verifyToken } from '@/lib/auth';

/*
 * Guards the private area. Everything under /ops needs the team session,
 * except the sign-in page itself. The public catalog never reaches here.
 * Server actions under /ops check the session again themselves (lib/ops-auth.ts).
 *
 * It also sends /portfolio to /portfolio/. That redirect cannot live in
 * next.config.ts, whose path matching treats the trailing slash as optional
 * and would redirect /portfolio/ to itself.
 */
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path === '/portfolio') {
    // A plain URL: NextURL would drop the trailing slash again.
    return NextResponse.redirect(new URL(`/portfolio/${req.nextUrl.search}`, req.url), 308);
  }
  if (!path.startsWith('/ops') || path === '/ops/login') return NextResponse.next();
  const ok = await verifyToken(req.cookies.get(COOKIE)?.value, process.env.SESSION_SECRET);
  if (ok) return NextResponse.next();

  const url = req.nextUrl.clone();
  const next = req.nextUrl.pathname + req.nextUrl.search;
  url.pathname = '/ops/login';
  url.search = `?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/portfolio', '/ops', '/ops/:path*'] };
