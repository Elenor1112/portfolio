'use client';

import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BoardIcon, BookIcon, ExternalIcon, GridIcon, LockIcon, PulseIcon } from './icons';

/*
 * The command palette: the one place to reach any tool, page or action.
 * Ctrl/⌘K toggles it, "/" opens it, Esc closes it. On phones it is a
 * bottom sheet opened from the header's search button.
 *
 * A page can add its own commands (the status board adds "Edit <project>")
 * through usePaletteCommands().
 */

export type PaletteTool = { slug: string; title: string; category: string; group: string; url?: string };
export type PaletteCommand = { id: string; label: string; hint?: string; group: string; keywords?: string[]; run: () => void };

type Ctx = { open: () => void; setExtra: (cmds: PaletteCommand[]) => void };
const PaletteCtx = createContext<Ctx>({ open: () => {}, setExtra: () => {} });

export const usePalette = () => useContext(PaletteCtx);

/** Register commands for as long as the calling component is mounted. */
export function usePaletteCommands(cmds: PaletteCommand[]) {
  const { setExtra } = usePalette();
  useEffect(() => {
    setExtra(cmds);
    return () => setExtra([]);
  }, [cmds, setExtra]);
}

const PAGES = [
  { href: '/tools', label: 'All tools', icon: GridIcon, keywords: ['home', 'showcase'] },
  { href: '/status', label: 'Status and uptime', icon: PulseIcon, keywords: ['health', 'incidents', 'down'] },
  { href: '/', label: 'Portfolio', icon: BookIcon, keywords: ['case studies', 'work', 'home'], hard: true },
  { href: '/ops', label: 'Team launcher', icon: LockIcon, keywords: ['private', 'operations', 'open', 'pinned'], hint: 'Team only' },
  { href: '/ops/monitor', label: 'Monitor', icon: PulseIcon, keywords: ['private', 'check', 'response', 'uptime'], hint: 'Team only' },
  { href: '/ops/status', label: 'Status board', icon: BoardIcon, keywords: ['projects', 'progress', 'blocked'], hint: 'Team only' },
];

export function PaletteProvider({ tools, children }: { tools: PaletteTool[]; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [extra, setExtra] = useState<PaletteCommand[]>([]);
  const router = useRouter();
  const returnFocus = useRef<HTMLElement | null>(null);

  const open = useCallback(() => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    setSearch('');
    requestAnimationFrame(() => returnFocus.current?.focus?.());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (isOpen) close();
        else open();
      } else if (e.key === '/' && !typing && !isOpen) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, open, close]);

  const go = (href: string, hard = false) => {
    close();
    if (hard) window.location.assign(href);
    else router.push(href);
  };
  const launch = (url: string) => {
    close();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const ctx = useMemo(() => ({ open, setExtra }), [open]);
  const extraGroups = Array.from(new Set(extra.map((c) => c.group)));

  return (
    <PaletteCtx.Provider value={ctx}>
      {children}
      <Command.Dialog
        open={isOpen}
        onOpenChange={(v) => (v ? open() : close())}
        label="Search tools and pages"
        overlayClassName="palette-overlay"
        contentClassName="palette"
        loop
      >
        <Command.Input value={search} onValueChange={setSearch} placeholder="Search tools, pages and actions…" />
        <Command.List>
          <Command.Empty>
            Nothing matches “{search}”. Try what a tool does, like “invoices”, “AI” or “booking”.
          </Command.Empty>

          {extraGroups.map((g) => (
            <Command.Group key={g} heading={g}>
              {extra.filter((c) => c.group === g).map((c) => (
                <Command.Item key={c.id} value={`${c.id} ${c.label}`} keywords={c.keywords} onSelect={() => { close(); c.run(); }}>
                  <BoardIcon />
                  <span className="p-title">{c.label}</span>
                  {c.hint && <span className="p-sub">{c.hint}</span>}
                </Command.Item>
              ))}
            </Command.Group>
          ))}

          <Command.Group heading="Tools">
            {tools.map((t) => (
              <Command.Item
                key={t.slug}
                value={`tool ${t.slug} ${t.title}`}
                keywords={[t.category, t.group]}
                onSelect={() => go(`/tools/${t.slug}`)}
              >
                <GridIcon />
                <span className="p-title">{t.title}</span>
                <span className="p-sub">{t.category}</span>
              </Command.Item>
            ))}
          </Command.Group>

          {search && (
            <Command.Group heading="Open the live tool">
              {tools.filter((t) => t.url).map((t) => (
                <Command.Item key={`open-${t.slug}`} value={`open ${t.slug} ${t.title}`} keywords={[t.category]} onSelect={() => launch(t.url!)}>
                  <ExternalIcon />
                  <span className="p-title">Open {t.title}</span>
                  <span className="p-sub">{new URL(t.url!).host}</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          <Command.Group heading="Pages">
            {PAGES.map((p) => (
              <Command.Item key={p.href} value={`page ${p.label}`} keywords={p.keywords} onSelect={() => go(p.href, p.hard)}>
                <p.icon />
                <span className="p-title">{p.label}</span>
                {p.hint && <span className="p-sub">{p.hint}</span>}
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
        <div className="palette__foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd>move</span>
          <span><kbd>↵</kbd>select</span>
          <span><kbd>Esc</kbd>close</span>
          <span>Type a tool’s name to see “Open …” for its live site</span>
        </div>
      </Command.Dialog>
    </PaletteCtx.Provider>
  );
}

export function SearchButton() {
  const { open } = usePalette();
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);
  return (
    <button type="button" className="search-btn" onClick={open} aria-label="Search tools and pages">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" />
      </svg>
      <span>Search</span>
      <kbd>{mac ? '⌘K' : 'Ctrl K'}</kbd>
    </button>
  );
}
