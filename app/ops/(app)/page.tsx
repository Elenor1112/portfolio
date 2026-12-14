import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckNow } from '@/components/ops/check-now';
import { ExternalIcon } from '@/components/icons';
import { RelativeTime, UptimeStrip } from '@/components/live';
import { STATE_LABEL } from '@/lib/health/labels';
import { LAUNCH_LABEL } from '@/content/tools';
import { MONITORED, groupedTools, toolById } from '@/lib/catalog';
import { hasDatabase } from '@/lib/db';
import { getHealth, tally } from '@/lib/health/read';
import { listStatuses } from '@/lib/status-store';
import { fmtMs, fmtPct } from '@/lib/view';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Monitor' };

const WORKFLOW_URL = 'https://github.com/Elenor1112/portfolio/actions/workflows/health.yml';

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function duration(from: string, to: string | null) {
  const mins = Math.max(1, Math.round(((to ? Date.parse(to) : Date.now()) - Date.parse(from)) / 60000));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  return h < 48 ? `${h} h ${mins % 60} min` : `${Math.round(h / 24)} days`;
}

export default async function MonitorPage() {
  const [snap, statuses] = await Promise.all([
    getHealth(),
    hasDatabase() ? listStatuses().catch(() => ({})) : Promise.resolve({}),
  ]);
  const notes = statuses as Record<string, { accessNote: string }>;
  const t = tally(snap);
  const ids = new Set(MONITORED.map((m) => m.id));
  const all = groupedTools().flatMap((g) => g.tools);
  const web = all.filter((x) => ids.has(x.id));
  const other = all.filter((x) => !ids.has(x.id));

  const summary = !snap.available
    ? 'No database is connected, so there are no checks to show.'
    : t.unknown === t.total
      ? 'Nothing has been checked yet. Run the first check now.'
      : `${t.up} of ${t.total} web tools up${t.degraded ? `, ${t.degraded} slow` : ''}${t.down ? `, ${t.down} down` : ''}.`;

  return (
    <main id="main" className="wrap ops">
      <header className="ops-head">
        <div>
          <h1>Monitor</h1>
          <p className="ops-head__sub">
            {summary}{' '}
            {snap.lastRunAt && <>Last run <RelativeTime iso={snap.lastRunAt} />.</>}
          </p>
          {snap.stale && <p className="notice">The schedule has not run for over 45 minutes. Check the workflow on GitHub.</p>}
        </div>
        {snap.available && <CheckNow total={MONITORED.length} />}
      </header>

      <section aria-labelledby="web-h" className="ops-section">
        <h2 id="web-h" className="visually-hidden">Web tools</h2>
        <table className="mon">
          <thead>
            <tr>
              <th scope="col">Tool</th>
              <th scope="col">State</th>
              <th scope="col" className="num">Response</th>
              <th scope="col" className="num">Code</th>
              <th scope="col">Checked</th>
              <th scope="col" className="num">30 days</th>
              <th scope="col" className="num">90 days</th>
              <th scope="col">Last 30 days</th>
            </tr>
          </thead>
          <tbody>
            {web.map((tool) => {
              const h = snap.tools[tool.id];
              const note = notes[tool.id]?.accessNote;
              return (
                <tr key={tool.id} data-state={h.state}>
                  <th scope="row" className="mon__tool">
                    <a href={tool.url} target="_blank" rel="noreferrer" className="mon__name">
                      {tool.title}<ExternalIcon aria-hidden="true" />
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                    {note && <span className="mon__note">Sign-in: {note}</span>}
                    {h.incident && <span className="mon__incident">Down since {fmtWhen(h.incident.openedAt)}: {h.incident.cause}</span>}
                    {!h.incident && h.error && h.state !== 'up' && <span className="mon__incident is-warn">{h.error}</span>}
                  </th>
                  <td data-label="State">
                    <span className="state"><span className="light" data-state={h.state} aria-hidden="true" /><strong>{STATE_LABEL[h.state]}</strong></span>
                  </td>
                  <td data-label="Response" className="num">{fmtMs(h.ms)}</td>
                  <td data-label="Code" className="num">{h.statusCode ?? '—'}</td>
                  <td data-label="Checked">{h.checkedAt ? <RelativeTime iso={h.checkedAt} /> : '—'}</td>
                  <td data-label="30 days" className="num">{fmtPct(h.uptime30)}</td>
                  <td data-label="90 days" className="num">{fmtPct(h.uptime90)}</td>
                  <td data-label="Last 30 days" className="mon__strip">
                    <UptimeStrip days={h.days.slice(-30)} label={`${tool.title}: ${fmtPct(h.uptime30)} uptime over the last 30 days`} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <div className="ops-cols">
        <section aria-labelledby="inc-h" className="ops-section">
          <h2 id="inc-h">Incidents in the last 90 days</h2>
          {snap.incidents.length === 0 ? (
            <p className="empty">No incidents. A tool that fails two checks in a row opens one here, and it closes itself when the tool answers again.</p>
          ) : (
            <ol className="incidents">
              {snap.incidents.map((i) => (
                <li key={i.id} className={i.closedAt ? '' : 'is-open'}>
                  <span className="light" data-state={i.closedAt ? 'unknown' : 'down'} aria-hidden="true" />
                  <div>
                    <strong>{toolById(i.toolId)?.title ?? i.toolId}</strong>
                    <span>{i.closedAt ? `Down for ${duration(i.openedAt, i.closedAt)}` : `Down for ${duration(i.openedAt, null)} so far`}, from {fmtWhen(i.openedAt)}</span>
                    {i.cause && <span className="incidents__cause">{i.cause}</span>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="other-h" className="ops-section">
          <h2 id="other-h">Not monitored</h2>
          <p className="muted">These run on a desktop, a phone or a laptop, so there is no address to check.</p>
          <ul className="plain-list">
            {other.map((tool) => (
              <li key={tool.id}>
                <Link href={`/tools/${tool.slug}`}>{tool.title}</Link>
                <span>{LAUNCH_LABEL[tool.launch]}</span>
                {notes[tool.id]?.accessNote && <span className="mon__note">Sign-in: {notes[tool.id].accessNote}</span>}
              </li>
            ))}
          </ul>

          <h2 className="ops-h2-gap">How the monitor works</h2>
          <ul className="facts-list">
            <li>A GitHub workflow checks every web tool every 10 minutes, from outside Vercel. GitHub can start a run a few minutes late.</li>
            <li>A check passes when the site answers within 10 seconds; a login page counts. Over 5 seconds counts as slow.</li>
            <li>Two failed checks in a row mark a tool down and open an incident.</li>
            <li>Raw checks are kept 92 days; daily summaries feed the bars.</li>
          </ul>
          <a className="btn btn--sm" href={WORKFLOW_URL} target="_blank" rel="noreferrer">
            Open the workflow on GitHub<ExternalIcon aria-hidden="true" />
          </a>
        </section>
      </div>
    </main>
  );
}
