import { projects as portfolioProjects, site as portfolioSite } from '@/public/portfolio/js/data.js';
import { GROUPS, TOOL_META, type Access, type GroupId, type HealthCheck, type Launch } from '@/content/tools';

/*
 * The tool catalog: each portfolio project joined to its dashboard metadata.
 * Pure data, safe on the server and in the browser.
 */

export type Shot = {
  name: string;
  /** Absolute paths under /portfolio/, ready for <img src>. */
  src: string;
  srcSmall: string;
  w: number;
  h: number;
  alt: string;
  kind: 'desktop' | 'phone';
};

export type Tool = {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  accent: string;
  features: string[];
  highlights: string[];
  stack: string[];
  group: GroupId;
  launch: Launch;
  access?: Access;
  url?: string;
  urlNote?: string;
  check?: HealthCheck;
  weight: number;
  /** Shown large at the top of /tools. */
  spotlight: boolean;
  /** The image that represents the tool: its lead shot, or its first phone screen. */
  cover: Shot;
  /** Every screenshot, in the portfolio's order: lead, phone screens, gallery. */
  shots: Shot[];
  /** Screenshot names the portfolio featured; the rest stay one click away. */
  featured: string[];
  layout: 'desktop' | 'phones';
};

type RawShot = { name: string; src: string; srcSmall: string; w: number; h: number; alt: string; kind?: string };
type RawProject = {
  id: string;
  url?: string;
  urlNote?: string;
  title: string;
  category: string;
  accent: string;
  summary: string;
  features?: string[];
  highlights?: string[];
  stack?: string[];
  layout?: string;
  featured?: string[];
  lead?: RawShot;
  phones?: RawShot[];
  gallery?: RawShot[];
};

const shot = (s: RawShot): Shot => ({
  name: s.name,
  src: `/portfolio/${s.src}`,
  srcSmall: `/portfolio/${s.srcSmall}`,
  w: s.w,
  h: s.h,
  alt: s.alt,
  kind: s.kind === 'phone' ? 'phone' : 'desktop',
});

function build(): Tool[] {
  return (portfolioProjects as RawProject[]).map((p) => {
    const meta = TOOL_META[p.id];
    if (!meta) throw new Error(`content/tools.ts has no entry for portfolio project "${p.id}"`);
    const shots = [p.lead, ...(p.phones ?? []), ...(p.gallery ?? [])].filter((s): s is RawShot => Boolean(s)).map(shot);
    if (!shots.length) throw new Error(`portfolio project "${p.id}" has no screenshots`);
    return {
      id: p.id,
      slug: meta.slug,
      title: p.title,
      category: p.category,
      summary: p.summary,
      accent: p.accent,
      features: p.features ?? [],
      highlights: p.highlights ?? [],
      stack: p.stack ?? [],
      group: meta.group,
      launch: meta.launch,
      access: meta.access,
      url: meta.launch === 'web' ? p.url : undefined,
      urlNote: p.urlNote,
      check: meta.check,
      weight: meta.weight,
      spotlight: meta.spotlight ?? false,
      cover: shots[0],
      shots,
      featured: p.featured ?? [],
      layout: p.layout === 'phones' ? 'phones' : 'desktop',
    };
  });
}

export const TOOLS: Tool[] = build();

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);
export const toolById = (id: string) => TOOLS.find((t) => t.id === id);

/** Tools in display order: by group, then by weight. */
export function groupedTools(tools: Tool[] = TOOLS) {
  return GROUPS.map((g) => ({
    ...g,
    tools: tools.filter((t) => t.group === g.id).sort((a, b) => b.weight - a.weight),
  })).filter((g) => g.tools.length > 0);
}

/** Tools the monitor checks. */
export const MONITORED = TOOLS.filter((t) => t.launch === 'web' && t.check);

export const SITE = {
  name: portfolioSite.name as string,
  email: portfolioSite.email as string,
  location: portfolioSite.location as string,
  links: portfolioSite.links as { label: string; href: string; text?: string }[],
};
