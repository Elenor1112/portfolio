import type { HealthCheck } from '@/content/tools';

/*
 * The health checker's rules. Pure: the network call takes an injectable
 * fetch, and everything else works on plain values, so the rules are
 * unit-tested without a server or a database.
 */

export type Result = 'ok' | 'slow' | 'fail';

/** What one check found. */
export type Probe = {
  result: Result;
  statusCode: number | null;
  ms: number | null;
  finalUrl: string | null;
  error: string | null;
};

/** A tool's state, from its most recent checks. */
export type State = 'up' | 'degraded' | 'down' | 'unknown';

export const DEFAULT_SLOW_MS = 5000;
export const TIMEOUT_MS = 10_000;
/** A check older than this means the monitor itself has stopped. */
export const STALE_AFTER_MS = 45 * 60_000;

/**
 * Check one address.
 *
 * Redirects are followed, so a tool behind a login that sends visitors to
 * its sign-in page is up when that page answers. Time is measured to the
 * response headers: a large page that downloads slowly is not a slow server.
 * The body is read only when the check names text it must contain.
 */
export async function probe(
  check: HealthCheck,
  fetchImpl: typeof fetch = fetch,
  now: () => number = () => performance.now(),
): Promise<Probe> {
  const started = now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(check.url, {
      redirect: 'follow',
      signal: controller.signal,
      cache: 'no-store',
      headers: { 'user-agent': 'ElenorToolsMonitor/1.0 (+health check)' },
    });
    const ms = Math.round(now() - started);
    const base = { statusCode: res.status, ms, finalUrl: res.url || check.url };

    if (res.status < 200 || res.status >= 400) {
      await res.body?.cancel().catch(() => {});
      return { ...base, result: 'fail', error: `HTTP ${res.status}` };
    }
    if (check.expect) {
      const text = await res.text();
      if (!text.includes(check.expect)) {
        return { ...base, result: 'fail', error: `Page did not contain "${check.expect}"` };
      }
    } else {
      await res.body?.cancel().catch(() => {});
    }
    const slow = ms > (check.slowMs ?? DEFAULT_SLOW_MS);
    return { ...base, result: slow ? 'slow' : 'ok', error: slow ? `Answered in ${ms} ms` : null };
  } catch (error) {
    const aborted = controller.signal.aborted;
    return {
      result: 'fail',
      statusCode: null,
      ms: aborted ? TIMEOUT_MS : Math.round(now() - started),
      finalUrl: null,
      error: aborted ? `No answer within ${TIMEOUT_MS / 1000} s` : describe(error),
    };
  } finally {
    clearTimeout(timer);
  }
}

function describe(error: unknown): string {
  if (error instanceof Error) {
    const cause = (error as Error & { cause?: { code?: string; message?: string } }).cause;
    return cause?.code ?? cause?.message ?? error.message;
  }
  return String(error);
}

/**
 * A tool's state from its checks, newest first.
 *
 * One failed check is a blip and reads as degraded; two in a row is down.
 * That stops a single dropped packet from opening an incident.
 */
export function stateOf(recent: Result[]): State {
  const [last, previous] = recent;
  if (!last) return 'unknown';
  if (last === 'ok') return 'up';
  if (last === 'slow') return 'degraded';
  return previous === 'fail' ? 'down' : 'degraded';
}

/** What a new state means for the tool's incident, given whether one is open. */
export function incidentAction(state: State, hasOpenIncident: boolean): 'open' | 'close' | null {
  if (state === 'down' && !hasOpenIncident) return 'open';
  if ((state === 'up' || state === 'degraded') && hasOpenIncident) return 'close';
  return null;
}

/** How a day reads on the uptime bar. */
export type DayStatus = 'ok' | 'slow' | 'partial' | 'down' | 'none';

export function dayStatus(day: { total: number; ok: number; slow: number; fail: number } | undefined): DayStatus {
  if (!day || day.total === 0) return 'none';
  if (day.fail === day.total) return 'down';
  if (day.fail > 0) return 'partial';
  if (day.slow * 2 > day.total) return 'slow';
  return 'ok';
}

/** Share of checks that answered (ok or slow), as a percentage with two decimals. */
export function uptimePercent(days: { total: number; fail: number }[]): number | null {
  const total = days.reduce((n, d) => n + d.total, 0);
  if (total === 0) return null;
  const up = total - days.reduce((n, d) => n + d.fail, 0);
  return Math.floor((up / total) * 10000) / 100;
}
