'use client';

import { useActionState } from 'react';
import { checkNow, type CheckState } from '@/app/ops/(app)/actions';
import { RefreshIcon } from '../icons';

/** Runs the monitor now and says what it found. The page refreshes itself with the new results. */
export function CheckNow({ total }: { total: number }) {
  const [state, action, pending] = useActionState<CheckState>(checkNow, {});
  return (
    <form action={action} className="check-now">
      <button type="submit" className="btn btn--primary" disabled={pending} aria-describedby="check-now-result">
        <RefreshIcon className={pending ? 'spin' : undefined} aria-hidden="true" />
        {pending ? `Checking ${total} tools…` : 'Check now'}
      </button>
      <p id="check-now-result" className="check-now__result" role="status" aria-live="polite">
        {state.error
          ? <span className="is-bad">{state.error}</span>
          : state.total != null
            ? `Checked ${state.total}: ${state.up} up${state.degraded ? `, ${state.degraded} slow` : ''}${state.down ? `, ${state.down} down` : ''}.`
            : ''}
      </p>
    </form>
  );
}
