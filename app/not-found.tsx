import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import '@/app/(site)/site.css';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap status-head">
        <h1>There is no page here.</h1>
        <p>The address may be old: tools now live at /tools/&lt;name&gt;, and the portfolio at /portfolio/.</p>
        <p style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link className="btn btn--primary" href="/">See every tool</Link>
          <a className="btn" href="/portfolio/">Open the portfolio</a>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
