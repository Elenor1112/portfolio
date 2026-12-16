/*
 * What the tools dashboard knows about each tool beyond its portfolio entry.
 *
 * Descriptions, screenshots and stacks stay in public/portfolio/js/data.js,
 * the one place they are written. This file only adds what the dashboard and the
 * monitor need: where a tool sits, how it is opened, and how to tell
 * whether it is up. Keys are the portfolio project ids.
 */

export type GroupId = 'operations' | 'agents' | 'sites' | 'apps';

export const GROUPS: { id: GroupId; label: string; blurb: string }[] = [
  { id: 'operations', label: 'Business systems', blurb: 'Platforms a company runs on: accounts, stock, people, trade.' },
  { id: 'agents', label: 'AI agents', blurb: 'Agents that watch, audit, write and answer on their own.' },
  { id: 'sites', label: 'Websites & stores', blurb: 'Client-facing sites, booking and commerce.' },
  { id: 'apps', label: 'Apps', blurb: 'Mobile and specialist apps.' },
];

/** How a tool is reached. Only `web` tools get an Open button and a health check. */
export type Launch = 'web' | 'desktop' | 'mobile' | 'local' | 'offline';

/** What a visitor meets on opening it. */
export type Access = 'open' | 'sign-in' | 'demo';

export type HealthCheck = {
  /** The address checked. Redirects are followed; a login page counts as up. */
  url: string;
  /** Text the final page must contain, when a plain 200 would not prove much. */
  expect?: string;
  /** Slower than this (to the first byte of headers) counts as degraded. */
  slowMs?: number;
};

export type ToolMeta = {
  slug: string;
  group: GroupId;
  launch: Launch;
  access?: Access;
  check?: HealthCheck;
  /** Higher sorts first within its group: the tools worth seeing first. */
  weight: number;
  /** Shown large at the top of /tools. Keep it to three. */
  spotlight?: boolean;
};

export const TOOL_META: Record<string, ToolMeta> = {
  // Business systems
  'ERP-erp': {
    slug: 'erp', group: 'operations', launch: 'web', access: 'sign-in', weight: 100, spotlight: true,
    check: { url: 'https://gts-system.vercel.app' },
  },
  'elenor-os': {
    slug: 'elenor-os', group: 'operations', launch: 'web', access: 'sign-in', weight: 90,
    check: { url: 'https://opreatingsystem.elenor-host.com' },
  },
  qafila: {
    slug: 'qafila', group: 'operations', launch: 'web', access: 'demo', weight: 80,
    check: { url: 'https://qafila-platform.vercel.app' },
  },
  'nfc-card': {
    slug: 'nfc-cards', group: 'operations', launch: 'web', access: 'open', weight: 60,
    check: { url: 'https://id.elenor-host.com' },
  },

  // AI agents
  'agent-x': {
    slug: 'agent-x', group: 'agents', launch: 'web', access: 'sign-in', weight: 100, spotlight: true,
    check: { url: 'https://agent-x-watch.vercel.app' },
  },
  'geo-audit': {
    slug: 'geo-audit', group: 'agents', launch: 'web', access: 'sign-in', weight: 95,
    check: { url: 'https://elenor-geo-audit.vercel.app' },
  },
  atlas: {
    slug: 'atlas', group: 'agents', launch: 'web', access: 'sign-in', weight: 90,
    check: { url: 'https://elenor-atlas.vercel.app' },
  },
  'meta-bot': {
    slug: 'meta-bot', group: 'agents', launch: 'web', access: 'sign-in', weight: 85,
    check: { url: 'https://bot.elenor-marketing.com/inbox' },
  },
  'ai-caller': { slug: 'elenor-caller', group: 'agents', launch: 'desktop', weight: 70 },
  adlens: { slug: 'adlens', group: 'agents', launch: 'local', weight: 60 },

  // Websites & stores
  'elenor-website': {
    slug: 'elenor-website', group: 'sites', launch: 'web', access: 'open', weight: 100, spotlight: true,
    check: { url: 'https://www.elenor-marketing.com' },
  },
  bombon: {
    slug: 'bombon', group: 'sites', launch: 'web', access: 'open', weight: 80,
    check: { url: 'https://bombon-seven.vercel.app' },
  },
  bybike: {
    slug: 'bybike', group: 'sites', launch: 'web', access: 'open', weight: 70,
    check: { url: 'https://bybike-pitch.vercel.app' },
  },
  'off-script': {
    slug: 'off-script', group: 'sites', launch: 'web', access: 'open', weight: 75,
    check: { url: 'https://offscript-drab-eight.vercel.app' },
  },

  // Apps
  mutism: {
    slug: 'wassel', group: 'apps', launch: 'web', access: 'sign-in', weight: 100,
    check: { url: 'https://elenor-wassel.vercel.app' },
  },
  'church-app': { slug: 'church-app', group: 'apps', launch: 'mobile', weight: 80 },
  'herts-quest': {
    slug: 'herts-quest', group: 'apps', launch: 'web', access: 'open', weight: 50,
    check: { url: 'https://games-bundle.vercel.app', expect: 'Herts Quest' },
  },
};

export const LAUNCH_LABEL: Record<Launch, string> = {
  web: 'Web app',
  desktop: 'Desktop app',
  mobile: 'Mobile app',
  local: 'Runs locally',
  offline: 'Not online',
};

export const ACCESS_LABEL: Record<Access, string> = {
  open: 'Open to everyone',
  'sign-in': 'Sign-in required',
  demo: 'Demo, any password',
};
