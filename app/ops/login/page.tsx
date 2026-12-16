import type { Metadata } from 'next';
import Link from 'next/link';
import { LockIcon } from '@/components/icons';
import { LoginForm } from './form';

export const metadata: Metadata = { title: 'Team sign-in' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main id="main" className="login">
      <div className="login__card">
        <span className="login__icon"><LockIcon /></span>
        <h1>Team sign-in</h1>
        <p>Operations and the status board are for the Elenor team. The tools and their uptime are public.</p>
        <LoginForm next={next ?? '/ops/status'} />
        <Link href="/tools" className="login__back">Back to the tools</Link>
      </div>
    </main>
  );
}
