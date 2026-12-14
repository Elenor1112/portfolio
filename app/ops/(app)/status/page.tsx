import type { Metadata } from 'next';
import { Board, type BoardProject } from '@/components/ops/board';
import { groupedTools } from '@/lib/catalog';
import { hasDatabase } from '@/lib/db';
import { getHealth } from '@/lib/health/read';
import { listEvents, listStatuses } from '@/lib/status-store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Status board' };

export default async function StatusBoardPage() {
  if (!hasDatabase()) {
    return (
      <main id="main" className="wrap ops">
        <h1>Status board</h1>
        <p className="ops-empty">No database is connected. Set DATABASE_URL and run the migration and the status import.</p>
      </main>
    );
  }

  const [statuses, events, snap] = await Promise.all([listStatuses(), listEvents(300), getHealth()]);

  const projects: BoardProject[] = groupedTools().flatMap((g) =>
    g.tools.map((t) => {
      const h = snap.tools[t.id];
      return {
        id: t.id,
        slug: t.slug,
        title: t.title,
        category: t.category,
        group: g.label,
        url: t.url,
        health: h && h.state !== 'unknown' ? { state: h.state, since: h.incident?.openedAt ?? null } : null,
        status: statuses[t.id] ?? null,
      };
    }),
  );

  return (
    <main id="main" className="wrap ops">
      <Board projects={projects} events={events} />
    </main>
  );
}
