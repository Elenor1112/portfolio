import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Gallery } from '@/components/gallery';
import { ArrowLeftIcon, DesktopIcon, ExternalIcon, PhoneIcon, TerminalIcon } from '@/components/icons';
import { RelativeTime, UptimeStrip } from '@/components/live';
import { STATE_LABEL } from '@/lib/health/labels';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { ACCESS_LABEL, GROUPS, LAUNCH_LABEL } from '@/content/tools';
import { TOOLS, groupedTools, toolBySlug } from '@/lib/catalog';
import { getHealthCached } from '@/lib/health/cached';
import { fmtMs, fmtPct } from '@/lib/view';

export const revalidate = 60;
export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  if (!tool) return {};
  return {
    title: tool.title,
    description: tool.summary,
    openGraph: { title: tool.title, description: tool.summary, images: [{ url: tool.cover.src }] },
  };
}

const LAUNCH_ICON = { desktop: DesktopIcon, mobile: PhoneIcon, local: TerminalIcon, offline: DesktopIcon, web: ExternalIcon } as const;

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const tool = toolBySlug((await params).slug);
  if (!tool) notFound();

  const snap = await getHealthCached();
  const h = snap.tools[tool.id];
  const group = GROUPS.find((g) => g.id === tool.group)!;
  const order = groupedTools().flatMap((g) => g.tools);
  const at = order.findIndex((t) => t.slug === tool.slug);
  const prev = order[(at - 1 + order.length) % order.length];
  const next = order[(at + 1) % order.length];
  const Launch = LAUNCH_ICON[tool.launch];
  const shortName = tool.title.split(/[·—]/)[0].trim();

  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap">
        <Link href={`/?group=${tool.group}`} className="crumb"><ArrowLeftIcon /> All tools</Link>

        <header className="tool-head">
          <div>
            <p className="tool-head__group">{group.label}</p>
            <h1>{tool.title}</h1>
            <p className="tool-head__cat">{tool.category}</p>
            <p className="tool-head__summary">{tool.summary}</p>
          </div>
          <div className="launch">
            {tool.url ? (
              <>
                <a className="btn btn--primary" href={tool.url} target="_blank" rel="noopener noreferrer">
                  Open {shortName} <ExternalIcon />
                </a>
                <span className="launch__note">
                  {tool.access ? ACCESS_LABEL[tool.access] : ''}{tool.access ? ' · ' : ''}{new URL(tool.url).host}
                </span>
              </>
            ) : (
              <span className="launch__kind"><Launch /> {tool.urlNote ?? LAUNCH_LABEL[tool.launch]}</span>
            )}
          </div>
        </header>

        {h && (
          <section className="vitals" aria-label="Live status">
            <div className="vitals__top">
              <span className="vitals__state"><span className="light" data-state={h.state} aria-hidden="true" /> {STATE_LABEL[h.state]}</span>
              {h.state !== 'down' && h.ms != null && <span className="vitals__fact">Answered in <strong>{fmtMs(h.ms)}</strong></span>}
              <span className="vitals__fact">Checked <strong><RelativeTime iso={h.checkedAt} /></strong></span>
              <span className="vitals__fact"><strong>{fmtPct(h.uptime30)}</strong> up over 30 days</span>
              <span className="vitals__fact"><strong>{fmtPct(h.uptime90)}</strong> over 90 days</span>
            </div>
            {h.incident && (
              <p className="vitals__incident">
                Down since <RelativeTime iso={h.incident.openedAt} />: {h.incident.cause}
              </p>
            )}
            <div className="vitals__scroll">
              <UptimeStrip days={h.days} label={`${tool.title}: ${fmtPct(h.uptime90)} uptime over the last 90 days`} intro />
              <div className="vitals__scale" aria-hidden="true"><span>90 days ago</span><span>Today</span></div>
            </div>
          </section>
        )}

        <Gallery title={tool.title} shots={tool.shots} />

        <section className="facts">
          {tool.features.length > 0 && (
            <div>
              <h2>What it does</h2>
              <ul className="features">{tool.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          )}
          <div className="facts__side">
            {tool.highlights.length > 0 && (
              <div>
                <h2>Highlights</h2>
                <ul className="tags">{tool.highlights.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            )}
            {tool.stack.length > 0 && (
              <div>
                <h2>Built with</h2>
                <ul className="tags">{tool.stack.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            )}
          </div>
        </section>

        <nav className="pager" aria-label="More tools">
          <Link href={`/tools/${prev.slug}`}><span>Previous</span><strong>{prev.title}</strong></Link>
          <Link href={`/tools/${next.slug}`}><span>Next</span><strong>{next.title}</strong></Link>
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
