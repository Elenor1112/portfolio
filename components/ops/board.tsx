'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { markReviewedAction } from '@/app/ops/(app)/actions';
import type { State } from '@/lib/health/check';
import {
  ATTENTION, STAGES, STATUSES, attentionOrder, daysSince, isStale,
  type ProjectStatus, type StatusEvent, type StatusKey,
} from '@/lib/status';
import { usePaletteCommands, type PaletteCommand } from '../palette';
import { DownloadIcon, SearchIcon } from '../icons';
import { ago } from '../live';
import { Editor } from './editor';

/*
 * The status board. Three views of the same projects:
 *   Needs attention: what a person should look at first.
 *   By stage: the delivery pipeline.
 *   Recent changes: everything that changed, newest first.
 * The view, the category, the filter and the search live in the URL, so any view can be shared.
 */

export type BoardGroup = { id: string; label: string };

export type BoardProject = {
  id: string;
  slug: string;
  title: string;
  category: string;
  group: string;
  groupId: string;
  url?: string;
  health: { state: State; since: string | null } | null;
  status: ProjectStatus | null;
};

type View = 'attention' | 'stage' | 'recent';
type Filter = StatusKey | 'stale' | 'down' | 'draft';

const VIEWS: { id: View; label: string }[] = [
  { id: 'attention', label: 'Needs attention' },
  { id: 'stage', label: 'By stage' },
  { id: 'recent', label: 'Recent changes' },
];

const FLAG_LABEL: Record<'stale' | 'down' | 'draft', string> = { stale: 'Not reviewed', down: 'Site down', draft: 'Draft' };

const siteDown = (p: BoardProject) => p.health?.state === 'down';
const needsLook = (p: BoardProject, now: number) =>
  !p.status ||
  p.status.status === 'blocked' ||
  p.status.status === 'hold' ||
  isStale(p.status, now) ||
  p.status.draft ||
  (siteDown(p) && p.status.status !== 'done');

function matches(p: BoardProject, f: Filter | null, q: string, now: number) {
  if (q) {
    const hay = `${p.title} ${p.category} ${p.group} ${p.status?.reason ?? ''} ${p.status?.nextStep ?? ''}`.toLowerCase();
    if (!hay.includes(q.toLowerCase())) return false;
  }
  if (!f) return true;
  if (f === 'stale') return Boolean(p.status && isStale(p.status, now));
  if (f === 'down') return siteDown(p);
  if (f === 'draft') return Boolean(p.status?.draft);
  return p.status?.status === f;
}

function setUrl(params: Record<string, string | null>) {
  const next = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(params)) {
    if (v) next.set(k, v);
    else next.delete(k);
  }
  const qs = next.toString();
  window.history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
}

export function Board({ projects, groups, events }: { projects: BoardProject[]; groups: BoardGroup[]; events: StatusEvent[] }) {
  const [now] = useState(() => Date.now());
  const [view, setView] = useState<View>('attention');
  const [cat, setCat] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter | null>(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const v = p.get('view') as View | null;
    if (v && VIEWS.some((x) => x.id === v)) setView(v);
    const f = p.get('show') as Filter | null;
    if (f && (f in STATUSES || f in FLAG_LABEL)) setFilter(f);
    const c = p.get('cat');
    if (c && groups.some((g) => g.id === c)) setCat(c);
    setQ(p.get('q') ?? '');
    const e = p.get('edit');
    if (e && projects.some((x) => x.id === e)) setEditing(e);
  }, [projects, groups]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const chooseView = useCallback((v: View) => { setView(v); setUrl({ view: v === 'attention' ? null : v }); }, []);
  const chooseCat = useCallback((c: string | null) => { setCat(c); setUrl({ cat: c }); }, []);
  const chooseFilter = (f: Filter | null) => { setFilter(f); setUrl({ show: f }); };
  const search = (v: string) => { setQ(v); setUrl({ q: v.trim() || null }); };

  const inCat = useMemo(() => (cat ? projects.filter((p) => p.groupId === cat) : projects), [projects, cat]);
  const visible = useMemo(() => inCat.filter((p) => matches(p, filter, q.trim(), now)), [inCat, filter, q, now]);
  const byId = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);

  // Each category counts what the status filter and search would leave in it.
  const catCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of projects) if (matches(p, filter, q.trim(), now)) c[p.groupId] = (c[p.groupId] ?? 0) + 1;
    return c;
  }, [projects, filter, q, now]);
  const catTotal = Object.values(catCounts).reduce((a, b) => a + b, 0);

  // The status chips count within the chosen category.
  const counts = useMemo(() => {
    const c = { blocked: 0, hold: 0, progress: 0, live: 0, done: 0, stale: 0, down: 0, draft: 0 } as Record<Filter, number>;
    for (const p of inCat) {
      if (p.status) c[p.status.status]++;
      if (p.status && isStale(p.status, now)) c.stale++;
      if (siteDown(p)) c.down++;
      if (p.status?.draft) c.draft++;
    }
    return c;
  }, [inCat, now]);
  const attention = projects.filter((p) => needsLook(p, now)).length;
  const catLabel = groups.find((g) => g.id === cat)?.label;

  // ⌘K: jump to any project's editor, or switch view.
  const commands = useMemo<PaletteCommand[]>(() => [
    ...projects.map((p) => ({
      id: `edit-${p.id}`,
      label: `Edit ${p.title}`,
      hint: p.status ? STATUSES[p.status.status].label : 'No status',
      group: 'Status board',
      keywords: [p.category, p.group],
      run: () => setEditing(p.id),
    })),
    ...VIEWS.map((v) => ({ id: `view-${v.id}`, label: `Show ${v.label.toLowerCase()}`, group: 'Status board', run: () => chooseView(v.id) })),
    ...groups.map((g) => ({ id: `cat-${g.id}`, label: `Show only ${g.label}`, group: 'Status board', keywords: ['category'], run: () => chooseCat(g.id) })),
  ], [projects, groups, chooseView, chooseCat]);
  usePaletteCommands(commands);

  const editingProject = editing ? byId[editing] : null;

  return (
    <>
      <header className="ops-head">
        <div>
          <h1>Status board</h1>
          <p className="ops-head__sub">
            {projects.length} projects.{' '}
            {attention === 0 ? 'Nothing needs attention.' : `${attention} need${attention === 1 ? 's' : ''} attention.`}
          </p>
        </div>
        <a className="btn btn--sm" href="/ops/status/export" download>
          <DownloadIcon aria-hidden="true" />Download backup
        </a>
      </header>

      <div className="board-cats" role="group" aria-label="Category">
        <button type="button" aria-pressed={!cat} onClick={() => chooseCat(null)}>
          All categories <span className="chip__n">{catTotal}</span>
        </button>
        {groups.map((g) => (
          <button key={g.id} type="button" aria-pressed={cat === g.id} onClick={() => chooseCat(cat === g.id ? null : g.id)}>
            {g.label} <span className="chip__n">{catCounts[g.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="board-bar">
        <div className="chips" role="group" aria-label="Show only">
          <button type="button" className="chip" aria-pressed={!filter} onClick={() => chooseFilter(null)}>
            All <span className="chip__n">{inCat.length}</span>
          </button>
          {ATTENTION.map((k) => (counts[k] > 0 || filter === k) && (
            <button key={k} type="button" className="chip chip--status" aria-pressed={filter === k} onClick={() => chooseFilter(filter === k ? null : k)} style={{ ['--c' as string]: STATUSES[k].color }}>
              <span className="pill-icon" aria-hidden="true">{STATUSES[k].icon}</span>{STATUSES[k].label} <span className="chip__n">{counts[k]}</span>
            </button>
          ))}
          {(['down', 'stale', 'draft'] as const).map((k) => (counts[k] > 0 || filter === k) && (
            <button key={k} type="button" className="chip chip--flag" data-flag={k} aria-pressed={filter === k} onClick={() => chooseFilter(filter === k ? null : k)}>
              {FLAG_LABEL[k]} <span className="chip__n">{counts[k]}</span>
            </button>
          ))}
        </div>
        <label className="board-search">
          <SearchIcon aria-hidden="true" />
          <span className="visually-hidden">Search projects</span>
          <input type="search" className="field" placeholder="Search projects" value={q} onChange={(e) => search(e.target.value)} />
        </label>
      </div>

      <nav className="seg" aria-label="Board views">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => chooseView(v.id)}>{v.label}</button>
        ))}
      </nav>

      {visible.length === 0 && view !== 'recent' ? (
        <div className="ops-empty">
          <p>No project {catLabel ? `in ${catLabel} ` : ''}matches {q ? `“${q.trim()}”` : 'this filter'}.</p>
          <button type="button" className="btn btn--sm" onClick={() => { chooseCat(null); chooseFilter(null); search(''); }}>Show every project</button>
        </div>
      ) : view === 'attention' ? (
        <AttentionView projects={visible} now={now} onEdit={setEditing} />
      ) : view === 'stage' ? (
        <StageView projects={visible} now={now} onEdit={setEditing} />
      ) : (
        <RecentView events={events.filter((e) => visible.some((p) => p.id === e.projectId))} byId={byId} onEdit={setEditing} />
      )}

      {editingProject && (
        <Editor
          key={editingProject.id}
          project={editingProject}
          history={events.filter((e) => e.projectId === editingProject.id)}
          onClose={() => setEditing(null)}
          onSaved={(changed) => {
            setEditing(null);
            setToast(changed ? `Saved ${editingProject.title}.` : `Nothing changed in ${editingProject.title}; marked as reviewed.`);
          }}
        />
      )}

      <div className="toast" role="status" aria-live="polite">{toast && <span>{toast}</span>}</div>
    </>
  );
}

/* ---------- Views ---------- */

type CardProps = { project: BoardProject; now: number; onEdit: (id: string) => void; compact?: boolean };

function AttentionView({ projects, now, onEdit }: { projects: BoardProject[]; now: number; onEdit: (id: string) => void }) {
  const sorted = [...projects].sort((a, b) => {
    if (!a.status || !b.status) return a.status ? 1 : b.status ? -1 : 0;
    return attentionOrder(a.status, b.status, now);
  });
  const sections = [
    { id: 'look', label: 'Needs a look', blurb: 'Blocked, on hold, not reviewed in two weeks, still a draft, or live with the site down.', list: sorted.filter((p) => needsLook(p, now)) },
    { id: 'moving', label: 'Moving', blurb: 'In progress and recently reviewed.', list: sorted.filter((p) => !needsLook(p, now) && p.status?.status === 'progress') },
    { id: 'live', label: 'Live', blurb: 'Running for clients.', list: sorted.filter((p) => !needsLook(p, now) && p.status?.status === 'live') },
    { id: 'done', label: 'Completed', blurb: 'Delivered and closed.', list: sorted.filter((p) => !needsLook(p, now) && p.status?.status === 'done') },
  ].filter((s) => s.list.length);

  return (
    <div className="att">
      {sections.map((s) => (
        <section key={s.id} className="att__section" aria-labelledby={`att-${s.id}`}>
          <header className="att__head">
            <h2 id={`att-${s.id}`}>{s.label} <span className="att__n">{s.list.length}</span></h2>
            <p>{s.blurb}</p>
          </header>
          <ul className="cards">
            {s.list.map((p) => <li key={p.id}><ProjectCard project={p} now={now} onEdit={onEdit} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function StageView({ projects, now, onEdit }: { projects: BoardProject[]; now: number; onEdit: (id: string) => void }) {
  return (
    <div className="stages">
      {STAGES.map((stage, i) => {
        const list = projects.filter((p) => p.status?.stage === stage).sort((a, b) => attentionOrder(a.status!, b.status!, now));
        const heading = <h2 id={`stage-${i}`}><span className="stage__step" aria-hidden="true">{i + 1}</span>{stage} <span className="att__n">{list.length}</span></h2>;
        if (!list.length) {
          return (
            <section key={stage} className="stage stage--empty" aria-labelledby={`stage-${i}`}>
              {heading}<p className="stage__empty">Nothing at this stage.</p>
            </section>
          );
        }
        return (
          <section key={stage} className="stage" aria-labelledby={`stage-${i}`}>
            {heading}
            <ul className="cards cards--compact">
              {list.map((p) => <li key={p.id}><ProjectCard project={p} now={now} onEdit={onEdit} compact /></li>)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

const DAY_FMT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long' });
const TIME_FMT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' });

function RecentView({ events, byId, onEdit }: { events: StatusEvent[]; byId: Record<string, BoardProject>; onEdit: (id: string) => void }) {
  if (!events.length) return <p className="ops-empty">No changes yet. Edits, reviews and imports appear here as they happen.</p>;
  const days: { day: string; list: StatusEvent[] }[] = [];
  for (const e of events) {
    const day = DAY_FMT.format(new Date(e.at));
    if (days.at(-1)?.day !== day) days.push({ day, list: [] });
    days.at(-1)!.list.push(e);
  }
  return (
    <div className="recent">
      {days.map((d) => (
        <section key={d.day} aria-label={d.day}>
          <h2 className="recent__day">{d.day}</h2>
          <ol className="timeline">
            {d.list.map((e) => {
              const p = byId[e.projectId];
              return (
                <li key={e.id} data-kind={e.kind}>
                  <time dateTime={e.at}>{TIME_FMT.format(new Date(e.at))}</time>
                  <div>
                    <button type="button" className="link-btn" onClick={() => onEdit(e.projectId)}>{p?.title ?? e.projectId}</button>
                    <EventText event={e} />
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

/* ---------- Pieces ---------- */

const label = (k: unknown) => (typeof k === 'string' && k in STATUSES ? STATUSES[k as StatusKey].label : String(k));

/** One history entry in words. */
export function EventText({ event: e }: { event: StatusEvent }) {
  if (e.kind === 'imported') return <p className="ev">Imported from the old board.</p>;
  if (e.kind === 'reviewed') return <p className="ev">Confirmed still accurate.</p>;
  const c = e.changes;
  const lines: string[] = [];
  if (c.status) lines.push(c.status[0] == null ? `Added as ${label(c.status[1])}` : `${label(c.status[0])} → ${label(c.status[1])}`);
  if (c.stage) lines.push(`Stage ${c.stage[0]} → ${c.stage[1]}`);
  if (c.progress) lines.push(`Progress ${c.progress[0]}% → ${c.progress[1]}%`);
  if (c.milestones) lines.push(c.milestones[0] === c.milestones[1] ? 'Milestones edited' : `Milestones ${c.milestones[0]} → ${c.milestones[1]}`);
  if (c.nextStep) lines.push('Next step updated');
  if (c.reason && !c.status) lines.push('Reason updated');
  if (c.draft) lines.push(c.draft[1] ? 'Marked as a draft' : 'Confirmed, no longer a draft');
  return (
    <>
      <p className="ev">{lines.join('. ') || 'Saved'}.</p>
      {e.reason && (c.reason || c.status) && <p className="ev__reason">{e.reason}</p>}
    </>
  );
}

export function StatusPill({ status }: { status: StatusKey }) {
  const s = STATUSES[status];
  return (
    <span className="pill" style={{ ['--c' as string]: s.color }}>
      <span className="pill-icon" aria-hidden="true">{s.icon}</span>{s.label}
    </span>
  );
}

function ProjectCard({ project: p, now, onEdit, compact = false }: CardProps) {
  const s = p.status;
  const stale = s ? isStale(s, now) : false;
  const done = s?.milestones.filter((m) => m.done).length ?? 0;
  const down = siteDown(p) && s?.status !== 'done';

  return (
    <article className={`card ${compact ? 'card--compact' : ''}`} data-status={s?.status ?? 'none'}>
      <div className="card__top">
        {s ? <StatusPill status={s.status} /> : <span className="pill">No status</span>}
        <span className="card__flags">
          {down && <span className="flag flag--down">Site down</span>}
          {stale && <span className="flag flag--stale">Not reviewed in {daysSince(s!.reviewedAt, now)} days</span>}
          {s?.draft && <span className="flag">Draft</span>}
        </span>
      </div>

      <h3 className="card__title">
        <button type="button" onClick={() => onEdit(p.id)} aria-label={`Edit ${p.title}`}>{p.title}</button>
      </h3>
      {!compact && <p className="card__cat">{p.category}</p>}

      {s && (
        <div className="card__progress">
          <span>{compact ? `${s.progress}%` : `${s.stage}, ${s.progress}%`}</span>
          <span className="bar" aria-hidden="true"><span style={{ width: `${s.progress}%`, background: STATUSES[s.status].color }} /></span>
        </div>
      )}

      {s?.reason && !compact && <p className="card__line"><strong>Why</strong> {s.reason}</p>}
      {s?.nextStep && (!compact || s.status === 'blocked' || s.status === 'hold') && <p className="card__line"><strong>Next</strong> {s.nextStep}</p>}

      <footer className="card__foot">
        <span className="card__meta">
          {p.health && (
            <span className="state">
              <span className="light" data-state={p.health.state} aria-hidden="true" />
              {p.health.state === 'up' ? 'Site up' : p.health.state === 'down' ? 'Site down' : 'Site slow'}
            </span>
          )}
          {s && s.milestones.length > 0 && !compact && <span>{done} of {s.milestones.length} milestones</span>}
          {s && <span suppressHydrationWarning>Changed {ago(s.updatedAt, now)}</span>}
        </span>
        {stale && (
          <form action={markReviewedAction.bind(null, p.id)}>
            <button type="submit" className="btn btn--quiet btn--sm">Still accurate</button>
          </form>
        )}
      </footer>
    </article>
  );
}
