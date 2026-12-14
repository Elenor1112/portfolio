import { MONITORED } from '@/lib/catalog';
import { probe, type Probe, type State } from './check';
import { recordCheck, rollupAndPrune } from './store';

/*
 * One full monitor run: probe every web tool, record each result, refresh
 * the daily summaries. Used by the schedule (scripts/check.ts) and by
 * "Check now" on /ops, so both follow exactly the same rules.
 */

export type RunLine = { toolId: string; title: string; state: State; probe: Probe };

export async function runChecks(concurrency = 5): Promise<RunLine[]> {
  const queue = [...MONITORED];
  const lines: RunLine[] = [];

  async function worker() {
    for (let tool = queue.shift(); tool; tool = queue.shift()) {
      const p = await probe(tool.check!);
      const state = await recordCheck(tool.id, p);
      lines.push({ toolId: tool.id, title: tool.title, state, probe: p });
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  await rollupAndPrune();
  return lines;
}
