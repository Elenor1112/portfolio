import type { State } from './check';

/* Words for health states. Plain data, usable on the server and in the browser. */

export const STATE_LABEL: Record<State, string> = {
  up: 'Up',
  degraded: 'Slow or flaky',
  down: 'Down',
  unknown: 'Not checked yet',
};

export const DAY_LABEL = { ok: 'All checks answered', slow: 'Answered, but slowly', partial: 'Some checks failed', down: 'Down all day', none: 'No checks' } as const;

export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 36) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

