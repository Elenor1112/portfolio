import type { Metadata } from 'next';
import Link from 'next/link';
import { RelativeTime, UptimeStrip } from '@/components/live';
import { STATE_LABEL } from '@/lib/health/labels';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { MONITORED, groupedTools, toolById } from '@/lib/catalog';
import { getHealthCached } from '@/lib/health/cached';
import { tally } from '@/lib/health/read';
import { fmtPct } from '@/lib/view';

export const revalidate = 60;
export const metadata: Metadata = {
  title: 'Status',
  description: 'Live state and 90-day uptime of every Elenor web tool, measured every 10 minutes.',
};

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function duration(from: string, to: string | null) {
  const mins = Math.max(1, Math.round(((to ? Date.parse(to) : Date.now()) - Date.parse(from)) / 60000));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  return h < 48 ? `${h} h ${mins % 60} min` : `${Math.round(h / 24)} days`;
}

export default async function StatusPage() {
  const snap = await getHealthCached();
  const t = tally(snap);
  const monitoredIds = new Set(MONITORED.map((m) => m.id));
  const rows = groupedTools().flatMap((g) => g.tools).filter((tool) => monitoredIds.has(tool.id));
  const down = rows.filter((r) => snap.tools[r.id]?.state === 'down');

  const headline = !snap.available || t.unknown === t.total
    ? 'Live checks start after the first monitor run.'
    : down.length
      ? `${down.length === 1 ? down[0].title + ' is' : down.length + ' tools are'} down.`
      : t.degraded
        ? 'Everything is answering, some of it slowly.'
        : 'Every web tool is answering.';

  return (
    <>
      <SiteHeader current="status" />
      <main id="main" className="wrap">
        <header className="status-head">
          <h1>{headline}</h1>
          <p>
            Each of the {t.total} web tools is checked every 10 minutes from outside its host.
            {snap.lastRunAt && <> Last checked <RelativeTime iso={snap.lastRunAt} />.</>}
          </p>
          {snap.stale && (
            <p className="notice">The monitor has not run for a while, so these states may be out of date.</p>
          )}
        </header>

        <ul className="legend" aria-label="What the bars mean">
          <li><span className="strip"><span className="strip__bar" data-s="ok" /></span> All checks answered</li>
          <li><span className="strip"><span className="strip__bar" data-s="slow" /></span> Answered slowly</li>
          <li><span className="strip"><span className="strip__bar" data-s="partial" /></span> Some checks failed</li>
          <li><span className="strip"><span className="strip__bar" data-s="down" /></span> Down all day</li>
          <li><span className="strip"><span className="strip__bar" data-s="none" /></span> Not checked</li>
        </ul>

        <ul className="uptime" aria-label="Uptime per tool">
          {rows.map((tool) => {
            const h = snap.tools[tool.id];
            return (
              <li key={tool.id} className="uptime__row">
                <div className="uptime__top">
                  <Link href={`/tools/${tool.slug}`} className="uptime__name">
                    <span className="light" data-state={h.state} aria-hidden="true" />
                    {tool.title}
                  </Link>
                  <span className="uptime__state">{STATE_LABEL[h.state]}</span>
                  <span className="uptime__pct"><strong>{fmtPct(h.uptime90)}</strong> over 90 days</span>
                </div>
                <div className="uptime__bars">
                  <UptimeStrip days={h.days} label={`${tool.title}: ${fmtPct(h.uptime90)} uptime over the last 90 days`} />
                  <div className="uptime__axis" aria-hidden="true"><span>90 days ago</span><span>Today</span></div>
                </div>
              </li>
            );
          })}
        </ul>

        <section className="incidents" aria-labelledby="inc-title">
          <h2 id="inc-title">Incidents, last 90 days</h2>
          {snap.incidents.length === 0 ? (
            <p className="none">No incidents. A tool counts as down after two failed checks in a row.</p>
          ) : (
            <ul>
              {snap.incidents.map((i) => (
                <li key={i.id}>
                  <time dateTime={i.openedAt}>{fmtWhen(i.openedAt)} Cairo</time>
                  <span><strong>{toolById(i.toolId)?.title ?? i.toolId}</strong> was unreachable: {i.cause}</span>
                  {i.closedAt
                    ? <span className="dur">Back after {duration(i.openedAt, i.closedAt)}</span>
                    : <span className="dur ongoing">Ongoing, {duration(i.openedAt, null)}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
