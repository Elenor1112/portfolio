import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { RelativeTime } from '@/components/live';
import { ToolExplorer } from '@/components/tool-explorer';
import { GROUPS } from '@/content/tools';
import { MONITORED, TOOLS } from '@/lib/catalog';
import { getHealthCached } from '@/lib/health/cached';
import { tally } from '@/lib/health/read';
import { toCard } from '@/lib/view';

export const revalidate = 60;

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
const word = (n: number) => WORDS[n] ?? String(n);

export default async function Home() {
  const snap = await getHealthCached();
  const t = tally(snap);
  const answering = t.up + t.degraded;
  const down = MONITORED.filter((m) => snap.tools[m.id]?.state === 'down');
  const cards = TOOLS.map((tool) => toCard(tool, snap));
  const offWeb = TOOLS.length - MONITORED.length;

  const headline = snap.available && t.unknown < t.total
    ? `${word(answering)} tools online right now.`
    : 'Every Elenor tool, in one place.';
  const readoutState = !snap.available || t.unknown === t.total ? 'unknown' : down.length ? 'down' : t.degraded ? 'degraded' : 'up';

  return (
    <>
      <SiteHeader current="tools" />
      <main id="main">
        <section className="wrap hero" aria-labelledby="hero-title">
          <h1 id="hero-title" className="hero__title">{headline}</h1>
          <p className="hero__lede">
            {word(TOOLS.length)} products built and run by the Elenor team. Open the web tools straight from here,
            and read about the {word(offWeb).toLowerCase()} that run on desktops and phones instead.
          </p>
          <p className="readout" data-state={readoutState}>
            <span className="light" data-state={readoutState} aria-hidden="true" />
            <span className="readout__text">
              {!snap.available || t.unknown === t.total
                ? 'Live checks start after the first monitor run.'
                : down.length
                  ? `${down.map((d) => d.title).join(', ')} ${down.length === 1 ? 'is' : 'are'} down. ${answering} of ${t.total} web tools answering.`
                  : t.degraded
                    ? `All ${t.total} web tools answering, ${t.degraded} slowly.`
                    : `All ${t.total} web tools answering.`}
            </span>
            {snap.lastRunAt && (
              <span className="readout__meta">
                Checked <RelativeTime iso={snap.lastRunAt} />
                {snap.stale && ' · the monitor is behind'}
              </span>
            )}
            <Link href="/status" className="readout__link">Uptime and incidents</Link>
          </p>
        </section>

        <ToolExplorer cards={cards} groups={GROUPS} />
      </main>
      <SiteFooter />
    </>
  );
}
