'use client';

import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { saveStatusAction, type SaveState } from '@/app/ops/(app)/actions';
import { NEEDS_REASON, STAGES, STATUSES, ATTENTION, type Milestone, type StatusEvent, type StatusKey } from '@/lib/status';
import { CloseIcon, ExternalIcon, PlusIcon } from '../icons';
import type { BoardProject } from './board';
import { EventText } from './board';

/*
 * The edit sheet: a modal dialog on wide screens, a bottom sheet on phones.
 * "On hold" and "Blocked" cannot be saved without a reason and a next step;
 * the server checks the same rule.
 */

const TIME_FMT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function Editor({
  project: p,
  history,
  onClose,
  onSaved,
}: {
  project: BoardProject;
  history: StatusEvent[];
  onClose: () => void;
  onSaved: (changed: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const s = p.status;
  const [status, setStatus] = useState<StatusKey>(s?.status ?? 'progress');
  const [progress, setProgress] = useState(s?.progress ?? 0);
  const [milestones, setMilestones] = useState<Milestone[]>(s?.milestones ?? []);
  const [state, action, pending] = useActionState<SaveState, FormData>(saveStatusAction.bind(null, p.id), {});
  const needsReason = NEEDS_REASON.includes(status);
  const errors = state.errors ?? {};

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    d.showModal();
    const lock = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = lock; };
  }, []);

  useEffect(() => {
    if (state.ok) {
      ref.current?.close();
      onSaved(Boolean(state.changed));
    }
    // onSaved changes identity on each render of the board; only a new result matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.at]);

  const setMilestone = (i: number, m: Partial<Milestone>) => setMilestones((list) => list.map((x, j) => (j === i ? { ...x, ...m } : x)));

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}
    >
      <form
        className="sheet__form"
        onSubmit={(e) => {
          // Submit without React's automatic form reset, so a refused save keeps what was typed.
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
      >
        <header className="sheet__head">
          <div>
            <h2 id="sheet-title">{p.title}</h2>
            <p>
              {p.category}
              {p.url && <> · <a href={p.url} target="_blank" rel="noreferrer">Open the site<ExternalIcon aria-hidden="true" /></a></>}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={() => ref.current?.close()} aria-label="Close without saving">
            <CloseIcon aria-hidden="true" />
          </button>
        </header>

        <div className="sheet__body">
          {state.error && <p className="form-error" role="alert">{state.error}</p>}

          <fieldset className="field-group">
            <legend>Status</legend>
            <div className="seg-radio">
              {ATTENTION.map((k) => (
                <label key={k} style={{ ['--c' as string]: STATUSES[k].color }}>
                  <input type="radio" name="status" value={k} checked={status === k} onChange={() => setStatus(k)} />
                  <span><span className="pill-icon" aria-hidden="true">{STATUSES[k].icon}</span>{STATUSES[k].label}</span>
                </label>
              ))}
            </div>
            {errors.status && <p className="field-error">{errors.status}</p>}
          </fieldset>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="f-stage">Stage</label>
              <select id="f-stage" name="stage" className="field" defaultValue={s?.stage ?? 'Build'}>
                {STAGES.map((st) => <option key={st}>{st}</option>)}
              </select>
              {errors.stage && <p className="field-error">{errors.stage}</p>}
            </div>
            <div className="field-group">
              <label htmlFor="f-progress">Progress <output htmlFor="f-progress f-progress-n" className="muted">{progress}%</output></label>
              <div className="range-row">
                <input id="f-progress" type="range" min={0} max={100} step={5} value={progress} onChange={(e) => setProgress(Number(e.target.value))} aria-describedby="f-progress-n" />
                <input id="f-progress-n" name="progress" type="number" min={0} max={100} className="field field--num" value={progress} onChange={(e) => setProgress(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} aria-label="Progress in percent" />
              </div>
              {errors.progress && <p className="field-error">{errors.progress}</p>}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="f-reason">Why {needsReason ? <span className="req">required</span> : <span className="muted">optional</span>}</label>
            <textarea id="f-reason" name="reason" className="field" rows={3} defaultValue={s?.reason ?? ''} required={needsReason}
              placeholder={needsReason ? 'What is stopping it?' : 'Context worth keeping'} aria-invalid={errors.reason ? true : undefined} aria-describedby={errors.reason ? 'e-reason' : undefined} />
            {errors.reason && <p id="e-reason" className="field-error">{errors.reason}</p>}
          </div>

          <div className="field-group">
            <label htmlFor="f-next">Next step {needsReason ? <span className="req">required</span> : <span className="muted">optional</span>}</label>
            <textarea id="f-next" name="nextStep" className="field" rows={2} defaultValue={s?.nextStep ?? ''} required={needsReason}
              placeholder="What happens next, and who does it" aria-invalid={errors.nextStep ? true : undefined} aria-describedby={errors.nextStep ? 'e-next' : undefined} />
            {errors.nextStep && <p id="e-next" className="field-error">{errors.nextStep}</p>}
          </div>

          <fieldset className="field-group">
            <legend>Milestones <span className="muted">{milestones.filter((m) => m.done).length} of {milestones.length} done</span></legend>
            <input type="hidden" name="milestones" value={JSON.stringify(milestones.filter((m) => m.label.trim()))} />
            <ul className="ms">
              {milestones.map((m, i) => (
                <li key={i}>
                  <label className="ms__check">
                    <input type="checkbox" checked={m.done} onChange={(e) => setMilestone(i, { done: e.target.checked })} />
                    <span className="visually-hidden">Done: {m.label || `milestone ${i + 1}`}</span>
                  </label>
                  <input
                    className="field"
                    value={m.label}
                    onChange={(e) => setMilestone(i, { label: e.target.value })}
                    aria-label={`Milestone ${i + 1}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); setMilestones((l) => [...l.slice(0, i + 1), { label: '', done: false }, ...l.slice(i + 1)]); }
                    }}
                    autoFocus={i === milestones.length - 1 && !m.label}
                  />
                  <button type="button" className="icon-btn" onClick={() => setMilestones((l) => l.filter((_, j) => j !== i))} aria-label={`Remove ${m.label || `milestone ${i + 1}`}`}>
                    <CloseIcon aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="btn btn--quiet btn--sm" onClick={() => setMilestones((l) => [...l, { label: '', done: false }])}>
              <PlusIcon aria-hidden="true" />Add a milestone
            </button>
            {errors.milestones && <p className="field-error">{errors.milestones}</p>}
          </fieldset>

          <div className="field-group">
            <label htmlFor="f-access">Where the sign-in is kept</label>
            <input id="f-access" name="accessNote" className="field" defaultValue={s?.accessNote ?? ''} aria-describedby="h-access" />
            <p id="h-access" className="hint">A file path or the name of a variable. Never the password itself.</p>
          </div>

          <div className="field-group">
            <label htmlFor="f-source">Source</label>
            <input id="f-source" name="source" className="field" defaultValue={s?.source ?? ''} placeholder="Repository, folder or brief" />
          </div>

          <label className="check-line">
            <input type="checkbox" name="draft" value="true" defaultChecked={s?.draft ?? false} />
            <span>Draft: not yet confirmed by a person</span>
          </label>

          <section className="sheet__history" aria-labelledby="hist-h">
            <h3 id="hist-h">History</h3>
            {history.length === 0 ? <p className="muted">No changes recorded yet.</p> : (
              <ol className="timeline timeline--tight">
                {history.map((e) => (
                  <li key={e.id} data-kind={e.kind}>
                    <time dateTime={e.at}>{TIME_FMT.format(new Date(e.at))}</time>
                    <div><EventText event={e} /></div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <footer className="sheet__foot">
          <button type="button" className="btn btn--quiet" onClick={() => ref.current?.close()}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button>
        </footer>
      </form>
    </dialog>
  );
}
