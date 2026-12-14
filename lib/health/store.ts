import { sql } from '@/lib/db';
import { incidentAction, stateOf, type Probe, type Result, type State } from './check';

/*
 * Writing check results. Used by scripts/check.ts (the schedule) and by
 * the "Check now" action on /ops.
 */

/** Record one check, then open or close the tool's incident if its state changed. */
export async function recordCheck(toolId: string, p: Probe): Promise<State> {
  const q = sql();
  await q`
    INSERT INTO checks (tool_id, result, status_code, ms, final_url, error)
    VALUES (${toolId}, ${p.result}, ${p.statusCode}, ${p.ms}, ${p.finalUrl}, ${p.error})
  `;
  const recent = (await q`
    SELECT result FROM checks WHERE tool_id = ${toolId} ORDER BY checked_at DESC LIMIT 2
  `) as { result: Result }[];
  const state = stateOf(recent.map((r) => r.result));

  const open = (await q`
    SELECT id FROM incidents WHERE tool_id = ${toolId} AND closed_at IS NULL LIMIT 1
  `) as { id: string }[];
  const action = incidentAction(state, open.length > 0);
  if (action === 'open') {
    // The unique partial index makes a concurrent second open a no-op.
    await q`
      INSERT INTO incidents (tool_id, cause) VALUES (${toolId}, ${p.error ?? 'No answer'})
      ON CONFLICT DO NOTHING
    `;
  } else if (action === 'close') {
    await q`UPDATE incidents SET closed_at = now() WHERE id = ${open[0].id}`;
  }
  return state;
}

/**
 * Refresh the daily summaries for the last two Cairo days (a run just after
 * midnight still completes yesterday), then drop raw checks past 92 days.
 */
export async function rollupAndPrune() {
  const q = sql();
  await q`
    INSERT INTO check_days (tool_id, day, total, ok, slow, fail, avg_ms)
    SELECT tool_id,
           (checked_at AT TIME ZONE 'Africa/Cairo')::date AS day,
           count(*),
           count(*) FILTER (WHERE result = 'ok'),
           count(*) FILTER (WHERE result = 'slow'),
           count(*) FILTER (WHERE result = 'fail'),
           round(avg(ms) FILTER (WHERE result <> 'fail'))::int
    FROM checks
    WHERE checked_at >= (date_trunc('day', now() AT TIME ZONE 'Africa/Cairo') - interval '1 day') AT TIME ZONE 'Africa/Cairo'
    GROUP BY 1, 2
    ON CONFLICT (tool_id, day) DO UPDATE SET
      total = EXCLUDED.total, ok = EXCLUDED.ok, slow = EXCLUDED.slow,
      fail = EXCLUDED.fail, avg_ms = EXCLUDED.avg_ms
  `;
  await q`DELETE FROM checks WHERE checked_at < now() - interval '92 days'`;
  await q`DELETE FROM check_days WHERE day < current_date - 400`;
}
