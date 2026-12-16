'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import type { GroupId, Launch } from '@/content/tools';
import { ACCESS_LABEL, LAUNCH_LABEL } from '@/content/tools';
import type { ToolCard } from '@/lib/view';
import { ArrowRightIcon, DesktopIcon, ExternalIcon, GlobeIcon, PhoneIcon, SearchIcon, TerminalIcon } from './icons';
import { usePalette } from './palette';

/*
 * The public showcase at /tools: a search field that opens the palette, and
 * every tool as a screenshot card, filterable by group. Cards rise in as they
 * scroll into view (CSS scroll-driven, see site.css) and tilt toward a mouse
 * pointer; on touch they answer a press instead.
 */

type Group = { id: GroupId; label: string; blurb: string };

const LAUNCH_ICON: Record<Launch, typeof GlobeIcon> = {
  web: GlobeIcon,
  desktop: DesktopIcon,
  mobile: PhoneIcon,
  local: TerminalIcon,
  offline: DesktopIcon,
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Tilts the element toward a mouse pointer. Does nothing on touch or with reduced motion. */
function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || reducedMotion()) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const { clientX, clientY } = e;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
        const y = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
        el.style.setProperty('--rx', `${((0.5 - y) * 6).toFixed(2)}deg`);
        el.style.setProperty('--ry', `${((x - 0.5) * 8).toFixed(2)}deg`);
        el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
        el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      });
    };
    const leave = () => {
      cancelAnimationFrame(raf);
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);
  return ref;
}

/** A search field that opens the command palette. */
export function ShowcaseSearch({ count }: { count: number }) {
  const { open } = usePalette();
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);
  return (
    <button type="button" className="sc-search" onClick={open}>
      <SearchIcon />
      <span className="sc-search__text">
        Search {count} tools<span className="sc-search__hint">: try “invoices”, “AI” or “booking”</span>
      </span>
      <kbd>{mac ? '⌘K' : 'Ctrl K'}</kbd>
    </button>
  );
}

export function ToolGrid({ cards, groups }: { cards: ToolCard[]; groups: Group[] }) {
  // The filter lives in the URL (?group=agents) so a filtered view can be shared.
  // It is read after mount, so the server still renders every tool.
  const [group, setGroup] = useState<GroupId | null>(null);
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get('group') as GroupId | null;
    if (g && groups.some((x) => x.id === g)) setGroup(g);
  }, [groups]);

  const ordered = useMemo(() => {
    const rank = Object.fromEntries(groups.map((g, i) => [g.id, i]));
    return [...cards].sort((a, b) => rank[a.group] - rank[b.group] || b.weight - a.weight);
  }, [cards, groups]);
  const counts = useMemo(() => Object.fromEntries(groups.map((g) => [g.id, cards.filter((c) => c.group === g.id).length])), [cards, groups]);
  const label = Object.fromEntries(groups.map((g) => [g.id, g.label])) as Record<GroupId, string>;
  const visible = group ? ordered.filter((c) => c.group === group) : ordered;
  const current = groups.find((g) => g.id === group);

  const select = (next: GroupId | null) => {
    if (next === group) return;
    const apply = () => {
      setGroup(next);
      const q = new URLSearchParams(window.location.search);
      if (next) q.set('group', next);
      else q.delete('group');
      const qs = q.toString();
      window.history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
    };
    // If the bar is stuck below the header, bring the start of the grid back into view.
    const head = top.current;
    if (head && head.getBoundingClientRect().top < 0) head.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });

    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !reducedMotion()) doc.startViewTransition(() => flushSync(apply));
    else apply();
  };

  return (
    <section ref={top} id="all" className="catalog" aria-labelledby="catalog-title">
      <div className="wrap catalog__head">
        <h2 id="catalog-title">{current ? current.label : 'Every tool'}</h2>
        <p>{current ? current.blurb : 'Grouped by what they do. Open the live ones, or read how each one was built.'}</p>
      </div>

      <div className="catalog__bar">
        <div className="wrap">
          <div className="chips catalog__chips" role="toolbar" aria-label="Filter tools by group">
            <button type="button" className="chip" aria-pressed={!group} onClick={() => select(null)}>
              All <span className="chip__n">{cards.length}</span>
            </button>
            {groups.map((g) => (
              <button key={g.id} type="button" className="chip" aria-pressed={group === g.id} onClick={() => select(group === g.id ? null : g.id)}>
                {g.label} <span className="chip__n">{counts[g.id]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <ul className="wrap cards" aria-live="polite">
        {visible.map((c, i) => (
          <Card key={c.slug} card={c} index={i} groupLabel={label[c.group]} />
        ))}
      </ul>
    </section>
  );
}

function Card({ card: c, index, groupLabel }: { card: ToolCard; index: number; groupLabel: string }) {
  const tilt = useTilt<HTMLDivElement>();
  const h = c.health;
  const known = h && h.state !== 'unknown';
  const live = h && (h.state === 'up' || h.state === 'degraded');
  const Launch = LAUNCH_ICON[c.launch];
  const shortName = c.title.split(/[·—]/)[0].trim();

  return (
    <li className="tcard" style={{ '--acc': c.accent, viewTransitionName: `tool-${c.slug}` } as CSSProperties}>
      <div className="tcard__inner" ref={tilt}>
        <div className="tcard__media" data-kind={c.cover.kind}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={c.cover.srcSmall}
            alt=""
            width={c.cover.w}
            height={c.cover.h}
            loading={index < 6 ? 'eager' : 'lazy'}
            fetchPriority={index < 3 ? 'high' : undefined}
            decoding="async"
          />
          <span className="tcard__glare" aria-hidden="true" />
          {known && (
            <span className="tcard__state">
              <span className="light" data-state={h.state} aria-hidden="true" />
              {live ? 'Live' : 'Offline right now'}
            </span>
          )}
        </div>
        <div className="tcard__body">
          <p className="tcard__group">{groupLabel}</p>
          <h3 className="tcard__title">
            <Link href={`/tools/${c.slug}`} className="tcard__link">{c.title}</Link>
          </h3>
          <p className="tcard__cat">{c.category}</p>
          <p className="tcard__sum">{c.summary}</p>
          <div className="tcard__foot">
            <span className="tcard__tag">
              <Launch aria-hidden="true" />
              {LAUNCH_LABEL[c.launch]}
              {c.access && <span className="tcard__access"> · {ACCESS_LABEL[c.access]}</span>}
            </span>
            {c.url ? (
              <a className="btn btn--sm tcard__open" href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${shortName} in a new tab`}>
                Open <ExternalIcon />
              </a>
            ) : (
              <span className="tcard__more" aria-hidden="true">Details <ArrowRightIcon /></span>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
