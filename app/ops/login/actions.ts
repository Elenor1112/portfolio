'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, MAX_AGE_S, makeToken, same } from '@/lib/auth';

export type LoginState = { error?: string };

/** Only same-site paths inside the private area, so the form cannot be used to redirect elsewhere. */
function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === 'string' ? v : '';
  return s.startsWith('/ops') && !s.startsWith('//') && !s.startsWith('/ops/login') ? s : '/ops/status';
}

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const password = process.env.OPS_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  if (!password || !secret) return { error: 'Sign-in is not set up on this server yet.' };

  const given = String(form.get('password') ?? '');
  if (!same(given, password)) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: 'That password does not match. Check it and try again.' };
  }

  (await cookies()).set(COOKIE, await makeToken(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/ops',
    maxAge: MAX_AGE_S,
  });
  redirect(safeNext(form.get('next')));
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: '/ops' });
  redirect('/ops/login');
}
