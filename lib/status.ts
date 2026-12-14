/*
 * The status board's vocabulary and rules. Pure: shared by the server
 * actions, the board's client components and the tests.
 */

export const STAGES = ['Discovery', 'Design', 'Build', 'Testing', 'Deployed', 'Maintenance'] as const;
export type Stage = (typeof STAGES)[number];

export type StatusKey = 'live' | 'progress' | 'hold' | 'blocked' | 'done';

/*
 * Colours were checked with the dataviz palette validator on the dark
 * surface when the first board was built: CVD and normal-vision separation
 * pass, and each clears 3:1. Every pill also carries an icon and a label.
 */
export const STATUSES: Record<StatusKey, { label: string; color: string; icon: string }> = {
  blocked: { label: 'Blocked', color: '#e5484d', icon: '✕' },
  hold: { label: 'On hold', color: '#fbb315', icon: '❚❚' },
  progress: { label: 'In progress', color: '#3d8ef5', icon: '◐' },
  live: { label: 'Live', color: '#0aac23', icon: '●' },
  done: { label: 'Completed', color: '#9aa3b2', icon: '✓' },
};

/** Attention order: what needs a person first. */
export const ATTENTION: StatusKey[] = ['blocked', 'hold', 'progress', 'live', 'done'];

/** Statuses that must say why, and what happens next. */
export const NEEDS_REASON: StatusKey[] = ['hold', 'blocked'];

/** Work still moving that nobody has looked at in this long is flagged. */
export const STALE_DAYS = 14;

export type Milestone = { label: string; done: boolean };

export type ProjectStatus = {
  projectId: string;
  stage: Stage;
  progress: number;
  status: StatusKey;
  reason: string;
  nextStep: string;
  source: string;
  accessNote: string;
  milestones: Milestone[];
  draft: boolean;
  reviewedAt: string;
  updatedAt: string;
};

export type StatusEvent = {
  id: string;
  projectId: string;
  at: string;
  kind: 'imported' | 'edited' | 'reviewed';
  changes: Partial<Record<'status' | 'stage' | 'progress' | 'reason' | 'nextStep' | 'milestones' | 'draft', [unknown, unknown]>>;
  reason: string;
};

/** The editable part of a status. */
export type StatusInput = Pick<ProjectStatus, 'stage' | 'progress' | 'status' | 'reason' | 'nextStep' | 'source' | 'accessNote' | 'milestones' | 'draft'>;

export type FieldErrors = Partial<Record<keyof StatusInput, string>>;

const isStage = (v: unknown): v is Stage => STAGES.includes(v as Stage);
const isStatus = (v: unknown): v is StatusKey => typeof v === 'string' && v in STATUSES;

/** Parse and validate a submitted status. Returns the clean value or the errors to show. */
export function validateStatus(raw: Record<string, unknown>): { ok: true; value: StatusInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const text = (k: string, max: number) => String(raw[k] ?? '').trim().slice(0, max);

  const stage = raw.stage;
  if (!isStage(stage)) errors.stage = 'Choose a stage.';
  const status = raw.status;
  if (!isStatus(status)) errors.status = 'Choose a status.';

  const progress = Number(raw.progress);
  if (!Number.isFinite(progress) || progress < 0 || progress > 100) errors.progress = 'Progress is a number from 0 to 100.';

  const reason = text('reason', 2000);
  const nextStep = text('nextStep', 1000);
  if (isStatus(status) && NEEDS_REASON.includes(status)) {
    if (!reason) errors.reason = `Say why it is ${STATUSES[status].label.toLowerCase()}.`;
    if (!nextStep) errors.nextStep = 'Say what happens next, and who does it.';
  }

  let milestones: Milestone[] = [];
  try {
    const list = typeof raw.milestones === 'string' ? JSON.parse(raw.milestones) : raw.milestones ?? [];
    if (!Array.isArray(list)) throw new Error();
    milestones = list
      .map((m) => ({ label: String(m?.label ?? '').trim().slice(0, 200), done: Boolean(m?.done) }))
      .filter((m) => m.label)
      .slice(0, 40);
  } catch {
    errors.milestones = 'The milestones could not be read. Reload and try again.';
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      stage: stage as Stage,
      status: status as StatusKey,
      progress: Math.round(progress),
      reason,
      nextStep,
      source: text('source', 300),
      accessNote: text('accessNote', 500),
      milestones,
      draft: raw.draft === true || raw.draft === 'true' || raw.draft === 'on',
    },
  };
}

/** What changed between two statuses, for the history. Source and access note are not history-worthy. */
export function diffStatus(before: StatusInput, after: StatusInput): StatusEvent['changes'] {
  const changes: StatusEvent['changes'] = {};
  for (const key of ['status', 'stage', 'progress', 'reason', 'nextStep', 'draft'] as const) {
    if (before[key] !== after[key]) changes[key] = [before[key], after[key]];
  }
  const done = (ms: Milestone[]) => ms.filter((m) => m.done).length;
  // Compare values, not stored JSON: the database returns the keys in its own order.
  const norm = (ms: Milestone[]) => JSON.stringify(ms.map((m) => [m.label, Boolean(m.done)]));
  if (norm(before.milestones) !== norm(after.milestones)) {
    changes.milestones = [`${done(before.milestones)}/${before.milestones.length}`, `${done(after.milestones)}/${after.milestones.length}`];
  }
  return changes;
}

/** Days since a date, whole days, never negative. */
export function daysSince(iso: string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000));
}

export function isStale(s: Pick<ProjectStatus, 'status' | 'reviewedAt'>, now = Date.now()): boolean {
  return ['progress', 'hold', 'blocked'].includes(s.status) && daysSince(s.reviewedAt, now) > STALE_DAYS;
}

/** Sort for the "Needs attention" view: worst status first, then stalest, then least progress. */
export function attentionOrder(a: ProjectStatus, b: ProjectStatus, now = Date.now()): number {
  const rank = ATTENTION.indexOf(a.status) - ATTENTION.indexOf(b.status);
  if (rank) return rank;
  const stale = Number(isStale(b, now)) - Number(isStale(a, now));
  if (stale) return stale;
  return a.progress - b.progress;
}
