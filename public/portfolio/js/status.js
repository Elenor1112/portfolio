// Project status for dashboard.html — the committed source of truth.
//
// Keys match the project ids in js/data.js. Edits made on the dashboard are kept in the browser
// (localStorage) on top of this file; use "Export JSON" there and paste the result back here to
// make them permanent for everyone.
//
// `draft: true` marks entries written from the source folders (git history, progress docs, deploy
// configs) that a person has not confirmed yet. The dashboard shows a "Draft" badge on them until
// they are saved from the editor. Business reasons (client sign-off, payment, priorities) can't be
// read from code, so confirm every reason before relying on it.

export const STAGES = ['Discovery', 'Design', 'Build', 'Testing', 'Deployed', 'Maintenance'];

// Status colours were checked with the dataviz palette validator on the dark surface: CVD and
// normal-vision separation pass and every colour clears 3:1. The amber is the reserved warning
// step and the grey is deliberately neutral, so each pill also carries an icon and a label.
export const STATUSES = {
  live: { label: 'Live', color: '#0aac23', icon: '●' },
  progress: { label: 'In progress', color: '#3d8ef5', icon: '◐' },
  hold: { label: 'On hold', color: '#fbb315', icon: '❚❚' },
  blocked: { label: 'Blocked', color: '#e5484d', icon: '✕' },
  done: { label: 'Completed', color: '#9aa3b2', icon: '✓' },
};

export const status = {
  'elenor-website': {
    stage: 'Deployed',
    progress: 100,
    status: 'live',
    reason:
      'Presented as the agency’s production site with its CMS. Unconfirmed: no git repository was found locally (D:/elenor-website, D:/Elenor CMS 2nd), so the live URL and the final source copy need checking.',
    nextStep: 'Confirm the live URL and which folder is the final source.',
    updated: '2026-09-27',
    draft: true,
    source: 'D:/elenor-website · D:/Elenor CMS 2nd (unconfirmed)',
    milestones: [
      { label: '3D scroll-driven front end', done: true },
      { label: 'Custom CMS with roles and live editing', done: true },
      { label: 'SEO / GEO / AEO: JSON-LD, sitemap, llms.txt', done: true },
      { label: 'AI chat assistant', done: true },
      { label: 'Confirm production URL and hosting', done: false },
    ],
  },
  'elenor-os': {
    stage: 'Deployed',
    progress: 85,
    status: 'progress',
    reason:
      'Running behind a VPS proxy (redirect fix, 22 Nov) and still gaining features: the Sales-wide date filter landed on 13 Dec, and 11 changed files aren’t committed. The production hardening checklist is still open.',
    nextStep: 'Commit the open changes, then work through hardening: rotate JWT secrets, rate-limit login, add CSP, set up file storage.',
    updated: '2026-12-13',
    draft: true,
    source: 'D:/Tasks System la finalizma (62 commits)',
    milestones: [
      { label: 'Tasks: Kanban, list, table, calendar', done: true },
      { label: 'RBAC with per-user overrides', done: true },
      { label: 'HR: leave, permission and resignation approvals', done: true },
      { label: 'Sales pipeline, CRM and reports', done: true },
      { label: 'Deployed on VPS', done: true },
      { label: 'Production hardening checklist', done: false },
      { label: 'Real-time updates and file uploads (roadmap)', done: false },
    ],
  },
  'ERP-erp': {
    stage: 'Deployed',
    progress: 90,
    status: 'live',
    reason:
      'Live at gts-system.vercel.app (auto-deploys from GitHub main). Redesigned on 14 Dec 2026, keeping the earlier layout: the dashboard now opens on the net position, with a metric band and an attention list. Also added: 44px touch targets and pinned table columns on phones, and an upgrade to Next.js 16.5.1. Server tests: 184 of 185 pass. Browser tests: 52 pass, 15 fail, and those failures were already there because the tests were not updated after earlier UI changes. The live site still runs on the dev/seed database, so test data is visible.',
    nextStep: 'Rotate the Neon credential, move production to its own clean database, and update the outdated browser tests (client code field, Warehouses heading, reports markup).',
    updated: '2026-12-14',
    draft: true,
    source: 'D:/GTS System → github.com/Elenor1112/GTS-System',
    milestones: [
      { label: 'Phase 1: foundation, inventory ledger (25/25 tests)', done: true },
      { label: 'Phase 2: bills, VAT, withholding (33/33 tests)', done: true },
      { label: 'Phase 3: geofenced attendance (26/26 tests)', done: true },
      { label: 'Live on Vercel', done: true },
      { label: 'Premium refinement pass + Next.js 16.5.1', done: true },
      { label: 'Update stale browser tests', done: false },
      { label: 'Leave service, account summaries, PDFs', done: false },
      { label: 'Rotate the database credential; clean production database', done: false },
    ],
  },
  'geo-audit': {
    stage: 'Deployed',
    progress: 95,
    status: 'live',
    reason:
      'Live since 14 Dec at elenor-geo-audit.vercel.app (team password). Redesigned, upgraded to Next.js 16 and adapted to Vercel: plain-HTTP crawling of up to 20 pages, runs in the background after the request, reports rebuilt on demand. A full audit takes about 100 seconds. Its own OpenRouter key was dead ("User not found"), so production uses the Agent X key with a free model.',
    nextStep: 'Add a dedicated OpenRouter key for GEO Audit. Free models allow about 50 requests a day, shared with Agent X; an audit uses about 12.',
    updated: '2026-12-14',
    draft: true,
    source: 'D:/AI GEO Analysis',
    milestones: [
      { label: 'Crawler, classifier and fact extraction', done: true },
      { label: 'Scoring and AI-written fixes', done: true },
      { label: 'PDF, Word, Markdown and JSON reports', done: true },
      { label: 'Premium redesign, mobile-ready', done: true },
      { label: 'Deployed on Vercel', done: true },
    ],
  },

  'agent-x': {
    stage: 'Deployed',
    progress: 95,
    status: 'live',
    reason:
      'Live since 14 Dec. The dashboard runs on Vercel (agent-x-watch.vercel.app, team password) and reads the Neon database through a read-only role. The pipeline runs every morning on GitHub Actions and emails the daily digest. The first scheduled run fetched 46 sources and found 3 changes, which are waiting to be confirmed.',
    nextStep: 'Remove the guessed pages that return 404 (pricing, products, services) from competitors.yaml, and decide on the 16 suggested rivals.',
    updated: '2026-12-14',
    draft: true,
    source: 'Desktop/Agent X',
    milestones: [
      { label: 'Fetch → verify → fingerprint → detect pipeline', done: true },
      { label: 'Scoring and validated LLM interpretation', done: true },
      { label: 'Daily and weekly email digests', done: true },
      { label: 'Scheduled production runs (GitHub Actions)', done: true },
      { label: 'Dashboard deployed on Vercel', done: true },
    ],
  },
  adlens: {
    stage: 'Deployed',
    progress: 100,
    status: 'done',
    reason:
      'Works as a local MCP server inside Claude Desktop and Claude Code, which is all it needs. It isn’t published as a package and has no git repository. The last change was on 27 Sep.',
    nextStep: 'None, unless it should be published (npm) or shared with the team.',
    updated: '2026-09-27',
    draft: true,
    source: 'D:/Ad Lens 3rd',
    milestones: [
      { label: 'Meta Ads Library scraping', done: true },
      { label: 'Swipe file as an MCP resource', done: true },
      { label: 'Brand-DNA analysis and hook generation', done: true },
      { label: 'Version control / packaging', done: false },
    ],
  },
  'church-app': {
    stage: 'Deployed',
    progress: 100,
    status: 'done',
    reason:
      'Unconfirmed: the screenshots come from the app running on a phone with real data, but no repository was found and the newest source is from 28 Jun 2026 (D:/Church, ChurchFinal.zip). Store publication isn’t verified.',
    nextStep: 'Confirm whether it shipped to the App Store / Google Play or is sideloaded.',
    updated: '2026-06-28',
    draft: true,
    source: 'D:/Church · Desktop/Church App (unconfirmed)',
    milestones: [
      { label: 'Member QR codes and admin scanner', done: true },
      { label: 'Role-based apps', done: true },
      { label: 'Arabic / RTL and dark mode', done: true },
      { label: 'Store release confirmed', done: false },
    ],
  },
  'herts-quest': {
    stage: 'Deployed',
    progress: 100,
    status: 'done',
    reason:
      'Shipped to Netlify for the campus event (netlify.toml, May 2026). The only later commit, on 27 Sep, cleaned up merge-conflict markers. It’s an event game, so no further work is planned.',
    nextStep: 'None. Reuse it for the next event if asked.',
    updated: '2026-09-27',
    draft: true,
    source: 'D:/herts-quest',
    milestones: [
      { label: 'QR quests, trivia and photo puzzles', done: true },
      { label: 'Live leaderboard', done: true },
      { label: 'Admin control centre', done: true },
      { label: 'Netlify deployment', done: true },
    ],
  },
  'off-script': {
    stage: 'Deployed',
    progress: 80,
    status: 'progress',
    reason:
      'Deployed on Vercel (project “offscript”) and under active polish: the studio, mug print sizes and homepage cards changed on 3 Dec, after the mobile and performance passes on 23 Nov.',
    nextStep: 'Agree the remaining scope (real checkout and fulfilment?) before calling it launched.',
    updated: '2026-12-03',
    draft: true,
    source: 'D:/OFF-Script',
    milestones: [
      { label: 'Animated creative-workshop site', done: true },
      { label: '3D studio and design canvas', done: true },
      { label: 'Mobile-first and performance pass', done: true },
      { label: 'Vercel deployment', done: true },
      { label: 'Real payments and order fulfilment', done: false },
    ],
  },
  'ai-caller': {
    stage: 'Maintenance',
    progress: 95,
    status: 'live',
    reason:
      'Version 2.0.0 (23 Nov) turned the sales caller into a customer-service agent that answers calls, opens tickets and books callbacks. It ships as a Windows installer and is still being tuned (files changed up to 13 Dec). 55 changed files aren’t committed.',
    nextStep: 'Commit the open work and build the next installer.',
    updated: '2026-12-13',
    draft: true,
    source: 'D:/AI-Customer Service (final; D:/ai-sales-caller is v1)',
    milestones: [
      { label: 'v1: outbound sales caller (v1.0.12)', done: true },
      { label: 'v2.0.0: customer-service agent', done: true },
      { label: 'Tickets, callbacks and customer memory', done: true },
      { label: 'Weak-internet guard', done: true },
      { label: 'Commit post-2.0.0 changes and ship an installer', done: false },
    ],
  },
  'meta-bot': {
    stage: 'Deployed',
    progress: 90,
    status: 'live',
    reason:
      'Live since 4 Nov on the HostGator VPS at bot.elenor-marketing.com, with the Messenger webhook registered and the staff inbox signed in. The admin panel was restyled on 7–8 Dec; check that this version is the one deployed.',
    nextStep: 'Deploy the restyled admin panel to the VPS if it isn’t there yet.',
    updated: '2026-12-08',
    draft: true,
    source: 'Desktop/Meta Bot',
    milestones: [
      { label: 'WhatsApp, Messenger, Instagram webhooks', done: true },
      { label: 'Approved-knowledge answers and handoff', done: true },
      { label: 'Staff inbox and emergency stop', done: true },
      { label: 'Live on the VPS', done: true },
      { label: 'Restyled admin panel deployed', done: false },
    ],
  },
  mutism: {
    stage: 'Deployed',
    progress: 85,
    status: 'live',
    reason:
      'Redesigned (“sanctuary at night”: lapis, gold leaf, arched panels, a path of lamps for the steps) and live on Vercel since 14 Dec, on its Neon database. The whole confession flow was tested end to end on the live site, including the live chat between the two sides. The sign model was still trained on a single signer, so other people depend on Teach mode.',
    nextStep: 'Record signs from more signers and retrain; have the church review the prayers and the sin list before a pilot.',
    updated: '2026-12-14',
    draft: true,
    source: 'Desktop/Mutism',
    milestones: [
      { label: 'On-device sign recognition', done: true },
      { label: 'Sign dictionary and Teach mode', done: true },
      { label: 'Live confession between two devices', done: true },
      { label: 'Multi-signer training data', done: false },
      { label: 'Premium redesign', done: true },
      { label: 'Deployed to Vercel', done: true },
      { label: 'Pilot with the church', done: false },
    ],
  },
  'nfc-card': {
    stage: 'Maintenance',
    progress: 100,
    status: 'live',
    reason:
      'Live on Vercel, serving the Elenor team cards (/elenor) and AG Solutions’ cards. People’s details were updated on 10 Dec, and adding someone takes one entry in people.js.',
    nextStep: 'Add new team members as they join.',
    updated: '2026-12-10',
    draft: true,
    source: 'Desktop/NFC final (20 commits)',
    milestones: [
      { label: 'Card template with save-contact', done: true },
      { label: 'Multi-person routing', done: true },
      { label: 'AG Solutions Arabic variant', done: true },
      { label: 'Elenor team cards', done: true },
    ],
  },
  bombon: {
    stage: 'Deployed',
    progress: 90,
    status: 'live',
    reason:
      'Live on Vercel; the deployment had been paused and was resumed on 14 Dec. Some prices and durations in js/data.js are still marked as placeholders until the real price list arrives.',
    nextStep: 'Replace the placeholder prices with the spa’s real price list.',
    updated: '2026-12-14',
    draft: true,
    source: 'D:/BomBon → github.com/Elenor1112/BomBon',
    milestones: [
      { label: 'Editorial site, menu and Ritual Collection', done: true },
      { label: 'Online booking with WhatsApp handoff', done: true },
      { label: 'Live on Vercel', done: true },
      { label: 'Real prices instead of placeholders', done: false },
    ],
  },
  bybike: {
    stage: 'Deployed',
    progress: 100,
    status: 'done',
    reason:
      'Pitch site finished and live on Vercel (last change 7 Dec). It was built as a concept for byBike, so going further depends on the client’s answer.',
    nextStep: 'Follow up with byBike on the pitch.',
    updated: '2026-12-07',
    draft: true,
    source: 'D:/bybike mockup/site → github.com/Elenor1112/bybike-site',
    milestones: [
      { label: 'Bilingual animated one-page story', done: true },
      { label: 'Menu and five-step booking wizard', done: true },
      { label: 'Live on Vercel', done: true },
      { label: 'Client decision on the pitch', done: false },
    ],
  },
  qafila: {
    stage: 'Deployed',
    progress: 70,
    status: 'progress',
    reason:
      'Every flow works end to end on Vercel, but in demo mode: data lives in the browser, with no database, real sign-in or payment gateway yet (last change 7 Dec).',
    nextStep: 'Agree the next phase with the client: database, real accounts and a payment gateway.',
    updated: '2026-12-07',
    draft: true,
    source: 'D:/import&export → github.com/Elenor1112/qafila-platform',
    milestones: [
      { label: 'Corporate site, catalogue, RFQ and sourcing', done: true },
      { label: 'Landed-cost calculator and tracking', done: true },
      { label: 'Customer dashboard and admin console', done: true },
      { label: 'Live demo on Vercel', done: true },
      { label: 'Database, real auth and payments', done: false },
    ],
  },
  atlas: {
    stage: 'Deployed',
    progress: 85,
    status: 'progress',
    reason:
      'Live on Vercel behind a sign-in and in active development (source changed on 13 Dec). Direct publishing to Meta waits for the Meta app to be approved; until then plans are exported.',
    nextStep: 'Get the Meta app approved to switch on direct publishing.',
    updated: '2026-12-13',
    draft: true,
    source: 'D:/Strategist & Content Creator/atlas (Vercel project elenor-atlas)',
    milestones: [
      { label: 'Agent pipeline with critic scoring', done: true },
      { label: 'Studio and multi-format export', done: true },
      { label: 'Local social collector', done: true },
      { label: 'Live on Vercel', done: true },
      { label: 'Direct publishing to Meta', done: false },
    ],
  },
};
