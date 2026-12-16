'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/app/ops/login/actions';
import { SignOutIcon } from '../icons';
import { SearchButton } from '../palette';

export function OpsHeader() {
  const path = usePathname();
  return (
    <header className="header header--ops">
      <div className="wrap header__inner">
        <Link href="/ops" className="brand" aria-label="Elenor operations">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/portfolio/assets/img/elenor-logo.webp" alt="" width={191} height={64} />
          <span className="brand__name">Operations</span>
        </Link>
        <nav className="nav" aria-label="Operations">
          <Link href="/ops" aria-current={path === '/ops' ? 'page' : undefined}>Launcher</Link>
          <Link href="/ops/monitor" aria-current={path === '/ops/monitor' ? 'page' : undefined}>Monitor</Link>
          <Link href="/ops/status" aria-current={path === '/ops/status' ? 'page' : undefined}>
            <span className="nav__long">Status board</span><span className="nav__short" aria-hidden="true">Board</span>
          </Link>
          <Link href="/tools" className="nav__wide">Public site</Link>
        </nav>
        <SearchButton />
        <form action={logout}>
          <button type="submit" className="btn btn--quiet signout" aria-label="Sign out">
            <SignOutIcon aria-hidden="true" /><span>Sign out</span>
          </button>
        </form>
      </div>
    </header>
  );
}
