import { hasDatabase, sql } from '@/lib/db';
import { MONITORED } from '@/lib/catalog';
import { STALE_AFTER_MS, dayStatus, stateOf, uptimePercent, type DayStatus, type Result, type State } from './check';

/*
 * Reading health for the pages. One round of queries serves every tool, so
 * the home page, a tool page and /status all cost the same three queries.
 */

export type Day = { date: string; status: DayStatus; total: number; fail: number; avgMs: number | null };

export type ToolHealth = {
  toolId: string;
  state: State;
  checkedAt: string | null;
  ms: number | null;
  statusCode: number | null;
  error: string | null;
  /** Oldest first, one entry per Cairo day, always `DAYS` long. */
  days: Day[];
  uptime30: number | null;
  uptime90: number | null;
  incident: { openedAt: string; cause: string } | null;
};

export type Incident = { id: string; toolId: string; openedAt: string; closedAt: string | null; cause: string };

export type HealthSnapshot = {
  tools: Record<string, ToolHealth>;
  /** When the monitor last ran, or null before its first run. */
  lastRunAt: string | null;
  /** The monitor has not run for a while, so states may be out of date. */
  stale: boolean;
  incidents: Incident[];
  /** False when no database is configured: pages show the catalog without live data. */
  available: boolean;
};

export const DAYS = 90;

/** The last `n` Cairo calendar dates, oldest first, as YYYY-MM-DD. */
export function cairoDates(n: number, now = new Date()): string[] {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' });
  const today = fmt.format(now);
  const base = Date.parse(`${today}T12:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(base - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

const empty = (toolId: string, dates: string[]): ToolHealth => ({
  toolId,
  state: 'unknown',
  checkedAt: null,
  ms: null,
  statusCode: null,
  error: null,
  days: dates.map((date) => ({ date, status: 'none', total: 0, fail: 0, avgMs: null })),
  uptime30: null,
  uptime90: null,
  incident: null,
});

export async function getHealth(): Promise<HealthSnapshot> {
  const dates = cairoDates(DAYS);
  const tools: Record<string, ToolHealth> = Object.fromEntries(MONITORED.map((t) => [t.id, empty(t.id, dates)]));
  if (!hasDatabase()) return { tools, lastRunAt: null, stale: false, incidents: [], available: false };

  const q = sql();
  try {
    const [latest, days, incidents] = await Promise.all([
      q`
        SELECT tool_id, result, checked_at, ms, status_code, error, rn FROM (
          SELECT *, row_number() OVER (PARTITION BY tool_id ORDER BY checked_at DESC) AS rn
          FROM checks WHERE checked_at > now() - interval '7 days'
        ) c WHERE rn <= 2
      `,
      q`SELECT tool_id, day::text AS day, total, ok, slow, fail, avg_ms FROM check_days WHERE day >= ${dates[0]}::date`,
      q`
        SELECT id::text, tool_id, opened_at, closed_at, cause FROM incidents
        WHERE closed_at IS NULL OR opened_at > now() - interval '90 days'
        ORDER BY opened_at DESC LIMIT 50
      `,
    ]);

    let lastRun = 0;
    const recent: Record<string, Result[]> = {};
    for (const row of latest as { tool_id: string; result: Result; checked_at: string; ms: number | null; status_code: number | null; error: string | null; rn: number }[]) {
      const h = tools[row.tool_id];
      if (!h) continue;
      (recent[row.tool_id] ??= [])[Number(row.rn) - 1] = row.result;
      if (Number(row.rn) === 1) {
        h.checkedAt = new Date(row.checked_at).toISOString();
        h.ms = row.ms;
        h.statusCode = row.status_code;
        h.error = row.error;
        lastRun = Math.max(lastRun, Date.parse(h.checkedAt));
      }
    }
    for (const [id, results] of Object.entries(recent)) tools[id].state = stateOf(results.filter(Boolean));

    const byTool: Record<string, Map<string, { total: number; ok: number; slow: number; fail: number; avg_ms: number | null }>> = {};
    for (const d of days as { tool_id: string; day: string; total: number; ok: number; slow: number; fail: number; avg_ms: number | null }[]) {
      (byTool[d.tool_id] ??= new Map()).set(d.day, d);
    }
    for (const h of Object.values(tools)) {
      const map = byTool[h.toolId];
      if (!map) continue;
      h.days = dates.map((date) => {
        const d = map.get(date);
        return { date, status: dayStatus(d), total: d?.total ?? 0, fail: d?.fail ?? 0, avgMs: d?.avg_ms ?? null };
      });
      h.uptime90 = uptimePercent(h.days);
      h.uptime30 = uptimePercent(h.days.slice(-30));
    }

    const list: Incident[] = (incidents as { id: string; tool_id: string; opened_at: string; closed_at: string | null; cause: string }[]).map((i) => ({
      id: i.id,
      toolId: i.tool_id,
      openedAt: new Date(i.opened_at).toISOString(),
      closedAt: i.closed_at ? new Date(i.closed_at).toISOString() : null,
      cause: i.cause,
    }));
    for (const i of list) {
      if (!i.closedAt && tools[i.toolId]) tools[i.toolId].incident = { openedAt: i.openedAt, cause: i.cause };
    }

    const lastRunAt = lastRun ? new Date(lastRun).toISOString() : null;
    return {
      tools,
      lastRunAt,
      stale: lastRunAt ? Date.now() - lastRun > STALE_AFTER_MS : false,
      incidents: list,
      available: true,
    };
  } catch (error) {
    console.error('[health] could not read health data:', error);
    return { tools, lastRunAt: null, stale: false, incidents: [], available: false };
  }
}

/** How many monitored tools are in each state. */
export function tally(snapshot: HealthSnapshot) {
  const counts = { up: 0, degraded: 0, down: 0, unknown: 0 };
  for (const h of Object.values(snapshot.tools)) counts[h.state]++;
  return { ...counts, total: Object.keys(snapshot.tools).length };
}
