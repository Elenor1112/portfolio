import 'server-only';

import { sql } from '@/lib/db';
import { diffStatus, type ProjectStatus, type StatusEvent, type StatusInput } from '@/lib/status';

/* Reading and writing project statuses. Server only: this is private data. */

type Row = {
  project_id: string;
  stage: ProjectStatus['stage'];
  progress: number;
  status: ProjectStatus['status'];
  reason: string;
  next_step: string;
  source: string;
  access_note: string;
  milestones: ProjectStatus['milestones'];
  draft: boolean;
  reviewed_at: string;
  updated_at: string;
};

const toStatus = (r: Row): ProjectStatus => ({
  projectId: r.project_id,
  stage: r.stage,
  progress: r.progress,
  status: r.status,
  reason: r.reason,
  nextStep: r.next_step,
  source: r.source,
  accessNote: r.access_note,
  milestones: r.milestones ?? [],
  draft: r.draft,
  reviewedAt: new Date(r.reviewed_at).toISOString(),
  updatedAt: new Date(r.updated_at).toISOString(),
});

export async function listStatuses(): Promise<Record<string, ProjectStatus>> {
  const rows = (await sql()`SELECT * FROM project_status`) as Row[];
  return Object.fromEntries(rows.map((r) => [r.project_id, toStatus(r)]));
}

export async function listEvents(limit = 200): Promise<StatusEvent[]> {
  const rows = (await sql()`
    SELECT id::text, project_id, at, kind, changes, reason FROM status_events ORDER BY at DESC LIMIT ${limit}
  `) as { id: string; project_id: string; at: string; kind: StatusEvent['kind']; changes: StatusEvent['changes']; reason: string }[];
  return rows.map((r) => ({
    id: r.id,
    projectId: r.project_id,
    at: new Date(r.at).toISOString(),
    kind: r.kind,
    changes: r.changes ?? {},
    reason: r.reason,
  }));
}

/**
 * Save a status and record what changed. Saving also counts as a review,
 * so the stale flag clears. A save that changes nothing records nothing.
 */
export async function saveStatus(projectId: string, input: StatusInput): Promise<{ changed: boolean }> {
  const q = sql();
  const [before] = (await q`SELECT * FROM project_status WHERE project_id = ${projectId}`) as Row[];
  const prev: StatusInput | null = before
    ? (({ projectId: _id, reviewedAt: _r, updatedAt: _u, ...rest }) => rest)(toStatus(before))
    : null;
  const changes = prev ? diffStatus(prev, input) : { status: [null, input.status] as [unknown, unknown] };
  const metaChanged = prev ? prev.source !== input.source || prev.accessNote !== input.accessNote : true;

  await q`
    INSERT INTO project_status
      (project_id, stage, progress, status, reason, next_step, source, access_note, milestones, draft, reviewed_at, updated_at)
    VALUES (${projectId}, ${input.stage}, ${input.progress}, ${input.status}, ${input.reason}, ${input.nextStep},
            ${input.source}, ${input.accessNote}, ${JSON.stringify(input.milestones)}::jsonb, ${input.draft}, now(), now())
    ON CONFLICT (project_id) DO UPDATE SET
      stage = EXCLUDED.stage, progress = EXCLUDED.progress, status = EXCLUDED.status,
      reason = EXCLUDED.reason, next_step = EXCLUDED.next_step, source = EXCLUDED.source,
      access_note = EXCLUDED.access_note, milestones = EXCLUDED.milestones, draft = EXCLUDED.draft,
      reviewed_at = now(),
      updated_at = CASE WHEN ${Object.keys(changes).length > 0 || metaChanged} THEN now() ELSE project_status.updated_at END
  `;
  if (Object.keys(changes).length) {
    await q`
      INSERT INTO status_events (project_id, kind, changes, reason)
      VALUES (${projectId}, 'edited', ${JSON.stringify(changes)}::jsonb, ${input.reason})
    `;
  }
  return { changed: Object.keys(changes).length > 0 || metaChanged };
}

/** "Still accurate": clears the stale flag without changing anything. */
export async function markReviewed(projectId: string) {
  const q = sql();
  const rows = (await q`UPDATE project_status SET reviewed_at = now() WHERE project_id = ${projectId} RETURNING project_id`) as unknown[];
  if (rows.length) {
    await q`INSERT INTO status_events (project_id, kind, reason) VALUES (${projectId}, 'reviewed', 'Confirmed still accurate')`;
  }
}
