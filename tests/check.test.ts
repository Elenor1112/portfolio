import { describe, expect, it } from 'vitest';
import {
  TIMEOUT_MS,
  dayStatus,
  incidentAction,
  probe,
  stateOf,
  uptimePercent,
  type Result,
  type State,
} from '@/lib/health/check';

/** A fetch that answers with a given status after a given (fake) delay. */
function fakeFetch(status: number, opts: { body?: string; url?: string; throws?: unknown } = {}) {
  return (async () => {
    if (opts.throws) throw opts.throws;
    return Object.assign(new Response(opts.body ?? 'ok', { status }), {}) as Response;
  }) as unknown as typeof fetch;
}

/** A clock that advances by `ms` between the two reads probe() makes. */
const clock = (ms: number) => {
  let calls = 0;
  return () => (calls++ === 0 ? 0 : ms);
};

describe('probe', () => {
  const check = { url: 'https://tool.example' };

  it('is ok on a quick 200', async () => {
    const p = await probe(check, fakeFetch(200), clock(300));
    expect(p).toMatchObject({ result: 'ok', statusCode: 200, ms: 300, error: null });
  });

  it('is slow, not down, when it answers after the threshold', async () => {
    const p = await probe(check, fakeFetch(200), clock(6000));
    expect(p.result).toBe('slow');
    expect(p.error).toContain('6000');
  });

  it('respects a per-tool slow threshold', async () => {
    const p = await probe({ ...check, slowMs: 8000 }, fakeFetch(200), clock(6000));
    expect(p.result).toBe('ok');
  });

  it('fails on a server error and says which', async () => {
    const p = await probe(check, fakeFetch(500), clock(100));
    expect(p).toMatchObject({ result: 'fail', statusCode: 500, error: 'HTTP 500' });
  });

  it('fails when the page lacks the text it must contain', async () => {
    const p = await probe({ ...check, expect: 'Sign in' }, fakeFetch(200, { body: 'Maintenance' }), clock(100));
    expect(p.result).toBe('fail');
    expect(p.error).toContain('Sign in');
  });

  it('passes when the page contains the text', async () => {
    const p = await probe({ ...check, expect: 'Sign in' }, fakeFetch(200, { body: '<h1>Sign in</h1>' }), clock(100));
    expect(p.result).toBe('ok');
  });

  it('fails with the network cause when the host is unreachable', async () => {
    const err = Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } });
    const p = await probe(check, fakeFetch(0, { throws: err }), clock(50));
    expect(p).toMatchObject({ result: 'fail', statusCode: null, error: 'ENOTFOUND' });
  });

  it('gives up after the timeout', async () => {
    const hang = ((_url: string, init: RequestInit) =>
      new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(new Error('aborted'))))) as unknown as typeof fetch;
    const p = await probe(check, hang);
    expect(p.result).toBe('fail');
    expect(p.error).toContain(`${TIMEOUT_MS / 1000} s`);
  }, TIMEOUT_MS + 2000);
});

describe('state and incidents', () => {
  it('reads one failure as a blip and two as down', () => {
    expect(stateOf([])).toBe('unknown');
    expect(stateOf(['ok', 'fail'])).toBe('up');
    expect(stateOf(['slow'])).toBe('degraded');
    expect(stateOf(['fail', 'ok'])).toBe('degraded');
    expect(stateOf(['fail'])).toBe('degraded');
    expect(stateOf(['fail', 'fail'])).toBe('down');
  });

  it('opens one incident when a tool goes down and closes it when it answers again', () => {
    // A tool returning 500 three times, then recovering: newest result last.
    const history: Result[] = ['ok', 'fail', 'fail', 'fail', 'ok'];
    let open = false;
    const actions: (string | null)[] = [];
    const seen: Result[] = [];
    for (const r of history) {
      seen.unshift(r);
      const state: State = stateOf(seen);
      const action = incidentAction(state, open);
      if (action === 'open') open = true;
      if (action === 'close') open = false;
      actions.push(action);
    }
    expect(actions).toEqual([null, null, 'open', null, 'close']);
    expect(open).toBe(false);
  });
});

describe('uptime', () => {
  it('colours a day by its worst checks', () => {
    expect(dayStatus(undefined)).toBe('none');
    expect(dayStatus({ total: 144, ok: 144, slow: 0, fail: 0 })).toBe('ok');
    expect(dayStatus({ total: 144, ok: 40, slow: 104, fail: 0 })).toBe('slow');
    expect(dayStatus({ total: 144, ok: 140, slow: 0, fail: 4 })).toBe('partial');
    expect(dayStatus({ total: 144, ok: 0, slow: 0, fail: 144 })).toBe('down');
  });

  it('counts slow answers as up and rounds down, never up to 100%', () => {
    expect(uptimePercent([])).toBeNull();
    expect(uptimePercent([{ total: 144, fail: 0 }])).toBe(100);
    expect(uptimePercent([{ total: 10_000, fail: 1 }])).toBe(99.99);
    expect(uptimePercent([{ total: 100_000, fail: 1 }])).toBe(99.99);
  });
});
