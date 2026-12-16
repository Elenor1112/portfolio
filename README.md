# Elenor portfolio and Elenor Tools

The Elenor team's site: the scroll-driven 3D portfolio as the home page, Elenor Tools (a showcase of every product the team has built) next to it, and a password-protected area where the team opens and watches its tools.

| Address | What it is | Who can see it |
|---|---|---|
| `/` | The scroll-driven 3D portfolio. Links to Elenor Tools from its nav, hero, Work section and footer | everyone |
| `/tools` | Elenor Tools: every product as a screenshot card, filters by group (`?group=`), ⌘K / Ctrl+K palette | everyone |
| `/tools/<slug>` | One tool: what it does, screenshots, a live/offline pill, Open button | everyone |
| `/status` | Public uptime page: 90 daily bars per tool and current incidents | everyone |
| `/ops` | Launcher: every tool one click away with where its login is kept; pins and recent tools per browser | team password |
| `/ops/monitor` | Monitor: response times, incidents, "Check now" | team password |
| `/ops/status` | Status board: stage, status, reason, next step, milestones and history per project | team password |

`/portfolio` and `/portfolio/` (the portfolio's old address) redirect to `/`. `/dashboard.html` and `/portfolio/dashboard.html` (the old status page) redirect to `/ops/status`.

## Stack

Next.js 16 (App Router) with React 19 and TypeScript, plain CSS with design tokens, `cmdk` for the palette, and Neon Postgres through `@neondatabase/serverless`. Deployed on Vercel from the `main` branch; every other branch gets a preview.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3300
```

It needs a `.env.local` (never committed) with:

- `DATABASE_URL`: the Neon connection string.
- `OPS_PASSWORD`: the team password for `/ops`.
- `SESSION_SECRET`: a long random string that signs the sign-in cookie.

Without `DATABASE_URL` the public pages still show the catalog, just without live status. Without the other two, `/ops` says sign-in is not set up.

Other scripts: `npm test` (vitest), `npm run typecheck`, `npm run build`, `npm run db:migrate` (creates or updates the tables in `db/schema.sql`; safe to run more than once) and `npm run check` (runs one round of health checks against the database).

## Where things live

```
app/(site)/              public pages: tools (showcase), tools/[slug], status
app/ops/                 sign-in, monitor, status board and its JSON export
components/              palette, showcase grid, live status pieces, ops launcher, board and editor
content/tools.ts         per-tool extras: group, launch type, access, health-check URL
lib/catalog.ts           joins content/tools.ts with the portfolio's project data
lib/health/              the checker, its storage, and the up/degraded/down rules
lib/status*.ts           status board rules (validation, history diffs) and storage
proxy.ts                 guards /ops/* and redirects /portfolio to /
db/schema.sql            tables: checks, check_days, incidents, project_status, status_events
scripts/                 migrate.mjs, check.ts
public/portfolio/        the portfolio (plain HTML, CSS and JS, no build step), served at / by rewrites in next.config.ts
tools/optimize_images.py regenerates public/portfolio/assets/img from the original project folders
```

## Content

Descriptions and screenshots come from `public/portfolio/js/data.js`, so the portfolio and the dashboard never disagree. Edit text, links and screenshots there. What the portfolio doesn't know, such as each tool's group, whether it opens on the web, the desktop or a phone, and the URL to check, lives in `content/tools.ts`.

To add screenshots, drop numbered files (`1.png`, `2.jpeg`, …) into the project's source folder and run `python tools/optimize_images.py` (needs Pillow). Then reference them from `data.js` using the sizes in `public/portfolio/assets/img/manifest.json`.

## Health checks

`.github/workflows/health.yml` runs `npm run check` every 10 minutes from GitHub's network, and on demand from the Actions tab. It uses the repository secret `DATABASE_URL`.

- Each web tool gets a GET with a 10-second timeout. A redirect to its own sign-in page counts as up.
- One failed or slow check (over 5 seconds) marks a tool degraded; two failures in a row mark it down and open an incident, which closes when it recovers.
- Raw checks are kept 92 days and rolled up into daily summaries (Cairo time) for the uptime bars.
- GitHub can start scheduled runs a few minutes late, so every page shows when the last check actually ran.

"Check now" on `/ops` runs the same checks immediately.

## Status board

Edits are saved to the database, so they show on every device. "On hold" and "Blocked" need a reason and a next step. Every change is kept in the project's history. Projects not reviewed in 14 days are flagged, and so is a Live project whose site is down. "Download backup" on the board exports everything as JSON.

Access notes on the board are file paths or variable names only. This repository is public: never put a password or key in it.
