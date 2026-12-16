import type { Tool } from '@/lib/catalog';
import type { HealthSnapshot } from '@/lib/health/read';
import type { State } from '@/lib/health/check';
import type { Day } from '@/lib/health/read';

/* The slice of a tool and its health that client components receive. */

export type ToolCard = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  accent: string;
  spotlight: boolean;
  weight: number;
  group: Tool['group'];
  launch: Tool['launch'];
  access?: Tool['access'];
  url?: string;
  urlNote?: string;
  cover: { src: string; srcSmall: string; w: number; h: number; alt: string; kind: 'desktop' | 'phone' };
  health: {
    state: State;
    ms: number | null;
    checkedAt: string | null;
    uptime30: number | null;
    days30: Day[];
    incident: { openedAt: string; cause: string } | null;
  } | null;
};

export function toCard(t: Tool, snap: HealthSnapshot): ToolCard {
  const h = snap.tools[t.id];
  return {
    slug: t.slug,
    title: t.title,
    category: t.category,
    summary: t.summary,
    accent: t.accent,
    spotlight: t.spotlight,
    weight: t.weight,
    group: t.group,
    launch: t.launch,
    access: t.access,
    url: t.url,
    urlNote: t.urlNote,
    cover: t.cover,
    health: h
      ? { state: h.state, ms: h.ms, checkedAt: h.checkedAt, uptime30: h.uptime30, days30: h.days.slice(-30), incident: h.incident }
      : null,
  };
}

export const fmtMs = (ms: number | null) => (ms == null ? '—' : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
export const fmtPct = (p: number | null) => (p == null ? '—' : `${p % 1 === 0 ? p.toFixed(0) : p.toFixed(2)}%`);
