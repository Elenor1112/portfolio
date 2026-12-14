'use client';

import { useActionState } from 'react';
import { login, type LoginState } from './actions';

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="login__form">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="password">Team password</label>
      <input
        id="password"
        name="password"
        type="password"
        className="field"
        autoComplete="current-password"
        required
        autoFocus
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? 'login-error' : undefined}
      />
      {state.error && <p id="login-error" className="field-error" role="alert">{state.error}</p>}
      <button type="submit" className="btn btn--primary" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
