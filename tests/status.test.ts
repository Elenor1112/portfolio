import { describe, expect, it } from 'vitest';
import { attentionOrder, diffStatus, isStale, validateStatus, type ProjectStatus, type StatusInput } from '@/lib/status';

const base: StatusInput = {
  stage: 'Build', progress: 40, status: 'progress', reason: '', nextStep: '', source: '', accessNote: '', milestones: [], draft: false,
};
const form = (o: Record<string, unknown>) => ({ ...base, milestones: '[]', progress: '40', ...o });

const DAY = 86_400_000;
const now = Date.parse('2026-12-14T12:00:00Z');
const ps = (o: Partial<ProjectStatus>): ProjectStatus => ({
  projectId: 'x', ...base, reviewedAt: new Date(now).toISOString(), updatedAt: new Date(now).toISOString(), ...o,
});

describe('validateStatus', () => {
  it('accepts a plain in-progress status', () => {
    const r = validateStatus(form({}));
    expect(r.ok).toBe(true);
  });

  it('refuses Blocked without a reason and a next step', () => {
    const r = validateStatus(form({ status: 'blocked' }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.reason).toMatch(/blocked/);
      expect(r.errors.nextStep).toBeTruthy();
    }
  });

  it('refuses On hold with only whitespace', () => {
    const r = validateStatus(form({ status: 'hold', reason: '   ', nextStep: 'Call the client' }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(['reason']);
  });

  it('accepts Blocked with both, trimmed', () => {
    const r = validateStatus(form({ status: 'blocked', reason: ' Waiting for API keys ', nextStep: 'Client sends keys' }));
    expect(r.ok && r.value.reason).toBe('Waiting for API keys');
  });

  it('rejects unknown stages, statuses and out-of-range progress', () => {
    const r = validateStatus(form({ stage: 'Launch', status: 'maybe', progress: '120' }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['progress', 'stage', 'status']);
  });

  it('parses milestones, drops empty ones, and reads the draft checkbox', () => {
    const r = validateStatus(form({ milestones: JSON.stringify([{ label: 'Design', done: true }, { label: '  ', done: false }]), draft: 'true' }));
    expect(r.ok && r.value.milestones).toEqual([{ label: 'Design', done: true }]);
    expect(r.ok && r.value.draft).toBe(true);
  });

  it('reports unreadable milestones instead of losing them silently', () => {
    const r = validateStatus(form({ milestones: '{not json' }));
    expect(r.ok).toBe(false);
  });
});

describe('diffStatus', () => {
  it('records nothing when nothing changed', () => {
    expect(diffStatus(base, { ...base })).toEqual({});
  });

  it('records status, progress and milestone counts', () => {
    const d = diffStatus(base, { ...base, status: 'live', progress: 100, milestones: [{ label: 'Ship', done: true }] });
    expect(d).toEqual({ status: ['progress', 'live'], progress: [40, 100], milestones: ['0/0', '1/1'] });
  });

  it('sees no milestone change when only the key order differs', () => {
    const before = { ...base, milestones: [{ label: 'Ship', done: true }] };
    const fromDb = { ...base, milestones: [JSON.parse('{"done": true, "label": "Ship"}')] };
    expect(diffStatus(fromDb, before)).toEqual({});
  });

  it('ignores the access note and the source', () => {
    expect(diffStatus(base, { ...base, accessNote: 'D:/x/.env', source: 'repo' })).toEqual({});
  });
});

describe('stale and attention order', () => {
  it('flags work in progress not reviewed for over 14 days, but never live or completed work', () => {
    const old = new Date(now - 15 * DAY).toISOString();
    expect(isStale({ status: 'progress', reviewedAt: old }, now)).toBe(true);
    expect(isStale({ status: 'live', reviewedAt: old }, now)).toBe(false);
    expect(isStale({ status: 'progress', reviewedAt: new Date(now - 13 * DAY).toISOString() }, now)).toBe(false);
  });

  it('puts blocked first, then stale before fresh, then least progress', () => {
    const list = [
      ps({ projectId: 'live', status: 'live', progress: 100 }),
      ps({ projectId: 'fresh', progress: 20 }),
      ps({ projectId: 'stale', progress: 80, reviewedAt: new Date(now - 30 * DAY).toISOString() }),
      ps({ projectId: 'blocked', status: 'blocked', progress: 90 }),
      ps({ projectId: 'fresh-low', progress: 5 }),
    ];
    expect(list.sort((a, b) => attentionOrder(a, b, now)).map((p) => p.projectId)).toEqual(['blocked', 'stale', 'fresh-low', 'fresh', 'live']);
  });
});
