'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Launch } from '@/content/tools';
import { LAUNCH_LABEL } from '@/content/tools';
import type { State } from '@/lib/health/check';
import { fmtMs } from '@/lib/view';
import { ArrowRightIcon, ExternalIcon, PinIcon, SearchIcon } from '../icons';
import { RelativeTime } from '../live';

/*
 * The team launcher. Type to filter, Enter opens the first match. Pins and
 * the last few tools opened are kept in this browser's localStorage, so
 * each person gets their own.
 */

export type LauncherTool = {
  id: string;
  slug: string;
  title: string;
  category: string;
  group: string;
  accent: string;
  url: string | null;
  launch: Launch;
  runs: string | null;
  thumb: string;
  thumbKind: 'desktop' | 'phone';
  state: State | null;
  ms: number | null;
  note: string | null;
};

const PINS = 'elenor.launcher.pins';
const RECENT = 'elenor.launcher.recent';
const RECENT_MAX = 6;

function readList(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function writeList(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* private mode or full storage: pins just do not persist */
  }
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

export function Launcher({
  tools,
  summary,
  lastRunAt,
}: {
  tools: LauncherTool[];
  summary: { up: number; total: number; down: number } | null;
  lastRunAt: string | null;
}) {
  const [query, setQuery] = useState('');
  const [pins, setPins] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPins(readList(PINS));
    setRecent(readList(RECENT));
    // Ready to type on a desktop; on a phone, opening the keyboard uninvited is a nuisance.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) input.current?.focus();
  }, []);

  const byId = useMemo(() => new Map(tools.map((t) => [t.id, t])), [tools]);

  const togglePin = (id: string) => {
    setPins((p) => {
      const next = p.includes(id) ? p.filter((x) => x !== id) : [...p, id];
      writeList(PINS, next);
      return next;
    });
  };
  const opened = (id: string) => {
    setRecent((r) => {
      const next = [id, ...r.filter((x) => x !== id)].slice(0, RECENT_MAX);
      writeList(RECENT, next);
      return next;
    });
  };

  const q = norm(query.trim());
  const matches = useMemo(
    () => (q ? tools.filter((t) => norm(`${t.title} ${t.category} ${t.group} ${t.slug}`).includes(q)) : tools),
    [tools, q],
  );

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const first = matches.find((t) => t.url);
      if (first?.url) {
        window.open(first.url, '_blank', 'noopener,noreferrer');
        opened(first.id);
      }
    } else if (e.key === 'Escape') {
      setQuery('');
    }
  };

  const pinned = pins.map((id) => byId.get(id)).filter((t): t is LauncherTool => Boolean(t));
  const recents = recent.map((id) => byId.get(id)).filter((t): t is LauncherTool => Boolean(t) && !pins.includes(t!.id));
  const groups = Array.from(new Set(matches.map((t) => t.group)));

  const tile = (t: LauncherTool) => <Tile key={t.id} tool={t} pinned={pins.includes(t.id)} onPin={() => togglePin(t.id)} onOpen={() => opened(t.id)} />;

  return (
    <>
      <header className="ops-head launcher-head">
        <div>
          <h1>Launcher</h1>
          <p className="ops-head__sub">
            {summary
              ? <>{summary.up} of {summary.total} web tools up{summary.down ? <>, <span className="is-bad">{summary.down} down</span></> : null}. </>
              : 'Live checks are not available. '}
            {lastRunAt && <>Checked <RelativeTime iso={lastRunAt} />. </>}
            <Link href="/ops/monitor" className="launcher-head__link">Monitor <ArrowRightIcon /></Link>
          </p>
        </div>
        <label className="launcher-search">
          <SearchIcon />
          <span className="visually-hidden">Filter tools</span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder="Filter tools… Enter opens the first"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
          />
        </label>
      </header>

      {!q && pinned.length > 0 && (
        <section className="launcher-sec" aria-labelledby="l-pinned">
          <h2 id="l-pinned">Pinned</h2>
          <ul className="ltiles">{pinned.map(tile)}</ul>
        </section>
      )}
      {!q && recents.length > 0 && (
        <section className="launcher-sec" aria-labelledby="l-recent">
          <h2 id="l-recent">Opened recently</h2>
          <ul className="ltiles">{recents.map(tile)}</ul>
        </section>
      )}
      {!q && pinned.length === 0 && (
        <p className="launcher-tip"><PinIcon /> Pin the tools you use most and they stay at the top, on this browser.</p>
      )}

      {groups.map((g) => (
        <section key={g} className="launcher-sec" aria-labelledby={`l-${g}`}>
          <h2 id={`l-${g}`}>{g}</h2>
          <ul className="ltiles">{matches.filter((t) => t.group === g).map(tile)}</ul>
        </section>
      ))}
      {matches.length === 0 && (
        <div className="ops-empty">
          <p>No tool matches “{query}”.</p>
          <button type="button" className="btn btn--sm" onClick={() => setQuery('')}>Clear the filter</button>
        </div>
      )}
    </>
  );
}

function Tile({ tool: t, pinned, onPin, onOpen }: { tool: LauncherTool; pinned: boolean; onPin: () => void; onOpen: () => void }) {
  const live = t.state === 'up' || t.state === 'degraded';
  return (
    <li className="ltile" style={{ '--acc': t.accent } as CSSProperties} data-state={t.state ?? 'none'}>
      <div className="ltile__top">
        <span className="ltile__thumb" data-kind={t.thumbKind} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.thumb} alt="" loading="lazy" decoding="async" />
        </span>
        <div className="ltile__text">
          <strong>{t.title}</strong>
          <span>{t.category}</span>
        </div>
        <button
          type="button"
          className="ltile__pin"
          aria-pressed={pinned}
          aria-label={pinned ? `Unpin ${t.title}` : `Pin ${t.title}`}
          title={pinned ? 'Unpin' : 'Pin to the top'}
          onClick={onPin}
        >
          <PinIcon />
        </button>
      </div>

      <p className="ltile__meta">
        {t.state ? (
          <span className="state">
            <span className="light" data-state={t.state} aria-hidden="true" />
            <strong>{t.state === 'down' ? 'Down' : t.state === 'unknown' ? 'Not checked' : live ? fmtMs(t.ms) : ''}</strong>
          </span>
        ) : (
          <span className="ltile__runs">{t.runs ?? LAUNCH_LABEL[t.launch]}</span>
        )}
        {t.note && <span className="ltile__note" title={t.note}>Login: {t.note}</span>}
      </p>

      <div className="ltile__actions">
        {t.url ? (
          <a className="btn btn--primary ltile__open" href={t.url} target="_blank" rel="noopener noreferrer" onClick={onOpen}>
            Open <ExternalIcon />
          </a>
        ) : (
          <span className="ltile__off">{LAUNCH_LABEL[t.launch]}</span>
        )}
        <Link className="btn btn--quiet btn--sm" href={`/tools/${t.slug}`}>Details</Link>
      </div>
    </li>
  );
}
