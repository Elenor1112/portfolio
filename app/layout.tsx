import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { PaletteProvider, type PaletteTool } from '@/components/palette';
import { GROUPS } from '@/content/tools';
import { TOOLS } from '@/lib/catalog';
import './globals.css';

const glory = localFont({
  src: [
    { path: '../public/portfolio/assets/fonts/Glory-VariableFont_wght.ttf', weight: '100 800', style: 'normal' },
    { path: '../public/portfolio/assets/fonts/Glory-Italic-VariableFont_wght.ttf', weight: '100 800', style: 'italic' },
  ],
  variable: '--font-glory',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'https://elenor-portfolio.vercel.app'),
  title: { default: 'Elenor tools', template: '%s · Elenor tools' },
  description: 'Every tool the Elenor team has built, in one place: open the ones on the web, see what the rest do, and check that they are up.',
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230b1114'/%3E%3Cpath d='M44 18H20v28h24M20 32h18' stroke='%2367c8d5' stroke-width='6' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E",
  },
  openGraph: { title: 'Elenor tools', description: 'Every tool the Elenor team has built, in one place.', type: 'website' },
};

export const viewport: Viewport = {
  themeColor: '#0b1114',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const groupLabel = Object.fromEntries(GROUPS.map((g) => [g.id, g.label]));
const paletteTools: PaletteTool[] = [...TOOLS]
  .sort((a, b) => b.weight - a.weight)
  .map((t) => ({ slug: t.slug, title: t.title, category: t.category, group: groupLabel[t.group], url: t.url }));

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={glory.variable}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <PaletteProvider tools={paletteTools}>{children}</PaletteProvider>
      </body>
    </html>
  );
}
