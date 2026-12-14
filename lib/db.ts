import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

/*
 * One Neon HTTP client for the app and the scripts. No `server-only` import
 * here: scripts/check.ts runs this under plain Node in GitHub Actions. Only
 * server code imports it, and DATABASE_URL is never exposed to the browser.
 */

let client: NeonQueryFunction<false, false> | null = null;

export function sql() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set.');
    client = neon(url);
  }
  return client;
}

/** Whether a database is configured, so pages can render without one during a first deploy. */
export const hasDatabase = () => Boolean(process.env.DATABASE_URL);
