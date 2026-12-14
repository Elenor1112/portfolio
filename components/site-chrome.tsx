import Link from 'next/link';
import { SearchButton } from './palette';
import { SITE } from '@/lib/catalog';

export function SiteHeader({ current }: { current?: 'tools' | 'status' }) {
  return (
    <header className="header">
      <div className="wrap header__inner">
        <Link href="/" className="brand" aria-label="Elenor tools, home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/portfolio/assets/img/elenor-logo.webp" alt="Elenor" width={191} height={64} />
          <span className="brand__name">Tools</span>
        </Link>
        <nav className="nav" aria-label="Primary">
          <Link href="/" aria-current={current === 'tools' ? 'page' : undefined}>Tools</Link>
          <Link href="/status" aria-current={current === 'status' ? 'page' : undefined}>Status</Link>
          <a href="/portfolio/" className="nav__wide">Portfolio</a>
        </nav>
        <SearchButton />
      </div>
    </header>
  );
}

export function SiteFooter() {
  const whatsapp = SITE.links.find((l) => l.href.startsWith('https://wa.me'));
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <span>© {new Date().getFullYear()} {SITE.name} · {SITE.location}</span>
        <nav aria-label="Footer">
          <a href="/portfolio/">Portfolio</a>
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          {whatsapp && <a href={whatsapp.href} rel="noopener">WhatsApp</a>}
          <Link href="/ops">Team sign-in</Link>
        </nav>
      </div>
    </footer>
  );
}
