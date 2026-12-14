'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { GroupId } from '@/content/tools';
import { ACCESS_LABEL, LAUNCH_LABEL } from '@/content/tools';
import { fmtMs, fmtPct, type ToolCard } from '@/lib/view';
import { DesktopIcon, ExternalIcon, PhoneIcon, TerminalIcon, ArrowRightIcon } from './icons';
import { RelativeTime, STATE_LABEL, UptimeStrip } from './live';

/*
 * The launcher: tools grouped by what they do, each as one row with its
 * live state, and on wide screens a "monitor" that shows whichever tool is
 * under the pointer or the keyboard focus.
 */

type Group = { id: GroupId; label: string; blurb: string };

const LAUNCH_ICON = { desktop: DesktopIcon, mobile: PhoneIcon, local: TerminalIcon, offline: DesktopIcon } as const;

export function ToolExplorer({ cards, groups }: { cards: ToolCard[]; groups: Group[] }) {
  // Filters live in the URL (?group=agents&online=1) so a filtered view can be shared.
  // Read after mount rather than with useSearchParams, so the server still renders every tool.
  const [group, setGroup] = useState<GroupId | null>(null);
  const [onlineOnly, setOnlineOnly] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const g = q.get('group') as GroupId | null;
    if (g && groups.some((x) => x.id === g)) setGroup(g);
    setOnlineOnly(q.get('online') === '1');
  }, [groups]);

  const [focused, setFocused] = useState<string>(cards.find((c) => c.launch === 'web')?.slug ?? cards[0].slug);

  const setParam = (key: 'group' | 'online', value: string | null) => {
    if (key === 'group') setGroup(value as GroupId | null);
    else setOnlineOnly(value === '1');
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    window.history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  };

  const visible = useMemo(
    () => cards.filter((c) => (!group || c.group === group) && (!onlineOnly || c.health?.state === 'up' || c.health?.state === 'degraded')),
    [cards, group, onlineOnly],
  );
  const counts = useMemo(() => Object.fromEntries(groups.map((g) => [g.id, cards.filter((c) => c.group === g.id).length])), [cards, groups]);
  const onlineCount = cards.filter((c) => c.health?.state === 'up' || c.health?.state === 'degraded').length;

  const current = cards.find((c) => c.slug === focused) ?? visible[0];

  return (
    <section className="wrap explorer" aria-label="Tools">
      <div className="filters" role="toolbar" aria-label="Filter tools">
        <div className="chips">
          <button type="button" className="chip" aria-pressed={!group} onClick={() => setParam('group', null)}>
            All <span className="chip__n">{cards.length}</span>
          </button>
          {groups.map((g) => (
            <button key={g.id} type="button" className="chip" aria-pressed={group === g.id} onClick={() => setParam('group', group === g.id ? null : g.id)}>
              {g.label} <span className="chip__n">{counts[g.id]}</span>
            </button>
          ))}
        </div>
        <button type="button" className="chip" aria-pressed={onlineOnly} onClick={() => setParam('online', onlineOnly ? null : '1')}>
          <span className="light" data-state="up" aria-hidden="true" /> Online now <span className="chip__n">{onlineCount}</span>
        </button>
      </div>

      <div className="explorer__body">
        <div className="explorer__list">
          {groups.map((g) => {
            const rows = visible.filter((c) => c.group === g.id);
            if (!rows.length) return null;
            return (
              <section key={g.id} className="group" aria-labelledby={`g-${g.id}`}>
                <header className="group__head">
                  <h2 id={`g-${g.id}`}>{g.label}</h2>
                  <p>{g.blurb}</p>
                </header>
                <ul className="rows">
                  {rows.map((c) => (
                    <Row key={c.slug} card={c} active={current?.slug === c.slug} onFocus={() => setFocused(c.slug)} />
                  ))}
                </ul>
              </section>
            );
          })}
          {visible.length === 0 && (
            <div className="empty">
              <p>No tool is online in this group right now.</p>
              <button type="button" className="btn btn--sm" onClick={() => setParam('online', null)}>Show every tool</button>
            </div>
          )}
        </div>

        {current && <Monitor card={current} />}
      </div>
    </section>
  );
}

function Row({ card: c, active, onFocus }: { card: ToolCard; active: boolean; onFocus: () => void }) {
  const h = c.health;
  const Launch = c.launch !== 'web' ? LAUNCH_ICON[c.launch] : null;
  return (
    <li className="row" data-active={active || undefined} onPointerEnter={onFocus} onFocusCapture={onFocus}>
      <div className="row__thumb" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.cover.srcSmall} alt="" width={c.cover.w} height={c.cover.h} loading="lazy" decoding="async" data-kind={c.cover.kind} />
      </div>
      <span className="light" data-state={h ? h.state : 'none'} aria-hidden="true" />
      <div className="row__main">
        <h3 className="row__title">
          <Link href={`/tools/${c.slug}`} className="row__link">{c.title}</Link>
        </h3>
        <p className="row__cat">{c.category}</p>
      </div>
      <div className="row__signal">
        {h ? (
          <>
            <UptimeStrip days={h.days30} label={`${c.title}: ${fmtPct(h.uptime30)} uptime over 30 days`} intro />
            <span className="row__pct" title="Uptime over the last 30 days">{fmtPct(h.uptime30)}</span>
          </>
        ) : (
          Launch && (
            <span className="row__launch">
              <Launch /> {LAUNCH_LABEL[c.launch]}
            </span>
          )
        )}
      </div>
      <div className="row__state">
        {h ? (
          <span className="state">
            <span className="visually-hidden">{STATE_LABEL[h.state]}, </span>
            <strong>{h.state === 'down' ? 'Down' : fmtMs(h.ms)}</strong>
          </span>
        ) : null}
      </div>
      <div className="row__act">
        {c.url ? (
          <a className="btn btn--sm" href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${c.title} in a new tab`}>
            Open <ExternalIcon />
          </a>
        ) : (
          <Link className="btn btn--sm btn--quiet" href={`/tools/${c.slug}`} aria-label={`About ${c.title}`} tabIndex={-1}>
            About <ArrowRightIcon />
          </Link>
        )}
      </div>
    </li>
  );
}

function Monitor({ card: c }: { card: ToolCard }) {
  const h = c.health;
  return (
    <aside className="monitor" aria-label={`Preview of ${c.title}`}>
      <div className="monitor__screen" key={c.slug}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.cover.src} alt={c.cover.alt} data-kind={c.cover.kind} />
        <span className="monitor__badge" data-state={h?.state ?? 'none'}>
          <span className="light" data-state={h?.state ?? 'none'} aria-hidden="true" />
          {h ? `${STATE_LABEL[h.state]}${h.state !== 'down' && h.ms != null ? ` · ${fmtMs(h.ms)}` : ''}` : LAUNCH_LABEL[c.launch]}
        </span>
      </div>
      <div className="monitor__body" key={`${c.slug}-body`}>
        <h2 className="monitor__title">{c.title}</h2>
        <p className="monitor__summary">{c.summary}</p>
        <dl className="monitor__meta">
          {c.access && (<><dt>Access</dt><dd>{ACCESS_LABEL[c.access]}</dd></>)}
          {!c.url && c.urlNote && (<><dt>Runs</dt><dd>{c.urlNote}</dd></>)}
          {h?.checkedAt && (<><dt>Checked</dt><dd><RelativeTime iso={h.checkedAt} /></dd></>)}
          {h?.incident && (<><dt>Incident</dt><dd className="is-bad">Down since <RelativeTime iso={h.incident.openedAt} /></dd></>)}
        </dl>
        <div className="monitor__actions">
          {c.url && (
            <a className="btn btn--primary" href={c.url} target="_blank" rel="noopener noreferrer">
              Open {c.title.split(/[·—]/)[0].trim()} <ExternalIcon />
            </a>
          )}
          <Link className="btn" href={`/tools/${c.slug}`}>Details</Link>
        </div>
      </div>
    </aside>
  );
}
