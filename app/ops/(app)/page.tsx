import type { Metadata } from 'next';
import { Launcher, type LauncherTool } from '@/components/ops/launcher';
import { GROUPS } from '@/content/tools';
import { groupedTools } from '@/lib/catalog';
import { hasDatabase } from '@/lib/db';
import { getHealth, tally } from '@/lib/health/read';
import { listStatuses } from '@/lib/status-store';

/*
 * The team's start page: every tool one click away, with where its login is
 * kept. Pins and recently opened tools are kept in the browser.
 * The full monitor moved to /ops/monitor.
 */

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Launcher' };

export default async function LauncherPage() {
  const [snap, statuses] = await Promise.all([
    getHealth(),
    hasDatabase() ? listStatuses().catch(() => ({})) : Promise.resolve({}),
  ]);
  const notes = statuses as Record<string, { accessNote?: string }>;
  const groupLabel = Object.fromEntries(GROUPS.map((g) => [g.id, g.label]));

  const tools: LauncherTool[] = groupedTools()
    .flatMap((g) => g.tools)
    .map((t) => {
      const h = snap.tools[t.id];
      return {
        id: t.id,
        slug: t.slug,
        title: t.title,
        category: t.category,
        group: groupLabel[t.group],
        accent: t.accent,
        url: t.url ?? null,
        launch: t.launch,
        runs: t.urlNote ?? null,
        thumb: t.cover.srcSmall,
        thumbKind: t.cover.kind,
        state: h ? h.state : null,
        ms: h ? h.ms : null,
        note: notes[t.id]?.accessNote?.trim() || null,
      };
    });

  const t = tally(snap);
  return (
    <main id="main" className="wrap ops">
      <Launcher
        tools={tools}
        summary={snap.available && t.unknown < t.total ? { up: t.up + t.degraded, total: t.total, down: t.down } : null}
        lastRunAt={snap.lastRunAt}
      />
    </main>
  );
}
