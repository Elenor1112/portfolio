import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { ShowcaseSearch, ToolGrid } from '@/components/showcase';
import { ArrowRightIcon, MailIcon } from '@/components/icons';
import { GROUPS } from '@/content/tools';
import { MONITORED, SITE, TOOLS } from '@/lib/catalog';
import { getHealthCached } from '@/lib/health/cached';
import { tally } from '@/lib/health/read';
import { toCard } from '@/lib/view';

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: 'Elenor Tools: every product the Elenor team has built' },
  description: 'Business systems, AI agents, websites and apps built and run by the Elenor team in Cairo. Open the live ones and see how each one works.',
};

export default async function ToolsPage() {
  const snap = await getHealthCached();
  const t = tally(snap);
  const cards = TOOLS.map((tool) => toCard(tool, snap));
  const featured = cards.filter((c) => c.spotlight).slice(0, 3);
  const checked = snap.available && t.unknown < t.total;
  const live = checked ? t.up + t.degraded : MONITORED.length;
  const whatsapp = SITE.links.find((l) => l.href.startsWith('https://wa.me'));

  return (
    <>
      <SiteHeader current="tools" />
      <main id="main" className="showcase">
        <section className="sc-hero" aria-labelledby="hero-title">
          <div className="sc-hero__bg" aria-hidden="true" />
          <div className="wrap sc-hero__grid">
            <div className="sc-hero__copy">
              <p className="sc-eyebrow"><span className="sc-eyebrow__dot" aria-hidden="true" /> Elenor Tools</p>
              <h1 id="hero-title" className="sc-hero__title">
                Everything we’ve built, <em>ready to open.</em>
              </h1>
              <p className="sc-hero__lede">
                Business systems, AI agents, websites and apps, all built and run by the Elenor team in Cairo.
                Open the live ones in a click, or see how each one works.
              </p>
              <ShowcaseSearch count={cards.length} />
              <dl className="sc-stats">
                <div><dt>Products</dt><dd>{cards.length}</dd></div>
                <div><dt>{checked ? 'Live right now' : 'On the web'}</dt><dd><span className="light" data-state={checked ? 'up' : 'unknown'} aria-hidden="true" />{live}</dd></div>
                <div><dt>Categories</dt><dd>{GROUPS.length}</dd></div>
              </dl>
            </div>

            <ul className="stack" aria-label="Featured tools">
              {featured.map((c, i) => (
                <li key={c.slug} className="stack__card" style={{ '--i': i, '--acc': c.accent } as CSSProperties}>
                  <Link href={`/tools/${c.slug}`} className="stack__link">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.cover.src} alt="" width={c.cover.w} height={c.cover.h} fetchPriority={i === 0 ? 'high' : 'auto'} decoding="async" />
                    <span className="stack__label">
                      <strong>{c.title}</strong>
                      <span>{c.category}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <ToolGrid cards={cards} groups={GROUPS} />

        <section className="wrap sc-cta" aria-labelledby="cta-title">
          <div className="sc-cta__card">
            <div>
              <h2 id="cta-title">Want a tool like these for your business?</h2>
              <p>We build them end to end, from the database to the screen your team uses every day. Tell us what slows you down.</p>
            </div>
            <div className="sc-cta__actions">
              <a className="btn btn--primary" href={`mailto:${SITE.email}`}><MailIcon /> Email us</a>
              {whatsapp && <a className="btn" href={whatsapp.href} rel="noopener">WhatsApp</a>}
              <a className="btn btn--quiet" href="/">See the portfolio <ArrowRightIcon /></a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
