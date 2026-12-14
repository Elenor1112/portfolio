import 'server-only';

import { cookies } from 'next/headers';
import { COOKIE, verifyToken } from '@/lib/auth';

/** Throws unless the request carries a valid team session. Every /ops server action calls this first. */
export async function requireOps() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!(await verifyToken(token, process.env.SESSION_SECRET))) {
    throw new Error('Not signed in.');
  }
}
