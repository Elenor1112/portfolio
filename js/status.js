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
    stage: 'Testing',
    progress: 75,
    status: 'hold',
    reason:
      'No commits since 7 Oct 2026. Phase 4 (the UI surface) was mid-way: the leave service, account summaries and PDF generation are still marked pending. The Neon credential in .env must be rotated before any deploy.',
    nextStep: 'Decide whether to resume. If yes, finish the leave service and PDFs, then rotate the database credential.',
    updated: '2026-10-07',
    draft: true,
    source: 'D:/GTS System (PROGRESS.md)',
    milestones: [
      { label: 'Phase 1: foundation, inventory ledger (25/25 tests)', done: true },
      { label: 'Phase 2: bills, VAT, withholding (33/33 tests)', done: true },
      { label: 'Phase 3: geofenced attendance (26/26 tests)', done: true },
      { label: 'Phase 4: UI surface (79 E2E passing)', done: false },
      { label: 'Leave service, account summaries, PDFs', done: false },
      { label: 'Rotate credentials and deploy', done: false },
    ],
  },
  'geo-audit': {
    stage: 'Testing',
    progress: 80,
    status: 'hold',
    reason:
      'Feature-complete by its README (crawl, classify, score, export), but committed only on 1 Nov with no changes since and no hosting configured, so it runs only locally.',
    nextStep: 'Pick a host for the app and its Playwright worker, then run audits for real clients.',
    updated: '2026-11-01',
    draft: true,
    source: 'D:/AI GEO Analysis',
    milestones: [
      { label: 'Playwright crawler', done: true },
      { label: 'Page classification and entity extraction', done: true },
      { label: 'Fact-consistency engine', done: true },
      { label: '10-category scoring and PDF / DOCX export', done: true },
      { label: 'Hosted deployment', done: false },
    ],
  },
  'agent-x': {
    stage: 'Testing',
    progress: 80,
    status: 'hold',
    reason:
      'The pipeline is built and tested, but it needs an always-on host to run its cron schedule, and none is set up. The last digest previews in logs/ are from 24 Sep, and the code was committed on 2 Nov.',
    nextStep: 'Set up a small VM (or an always-on Windows machine) and install the crontab from docs/deployment.md.',
    updated: '2026-11-02',
    draft: true,
    source: 'Desktop/Agent X',
    milestones: [
      { label: 'Fetch → verify → fingerprint → detect pipeline', done: true },
      { label: 'Scoring and validated LLM interpretation', done: true },
      { label: 'Daily and weekly email digests', done: true },
      { label: 'Scheduled production runs', done: false },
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
      'Version 1.0.11 shipped as a Windows installer on 12 Nov and is being used on real calls (v1.0.10 fixed bugs found in live calls). 28 files changed since then aren’t committed.',
    nextStep: 'Commit the open changes and cut v1.0.12.',
    updated: '2026-11-23',
    draft: true,
    source: 'D:/ai-sales-caller',
    milestones: [
      { label: 'Two-way Arabic / English voice agent', done: true },
      { label: 'Excel call campaigns with retries', done: true },
      { label: 'Post-call briefs', done: true },
      { label: 'Windows installer (v1.0.11)', done: true },
      { label: 'Commit post-1.0.11 changes', done: false },
    ],
  },
  'meta-bot': {
    stage: 'Testing',
    progress: 75,
    status: 'progress',
    reason:
      'Built and tested locally (Vitest, evals) with a restyled staff panel (7–8 Dec), but not deployed. It needs a production database, a public webhook URL and Meta app access. Whether Messenger needs App Review is still unconfirmed.',
    nextStep: 'Deploy to staging in “shadow” mode, check that real messages arrive, then switch channels on.',
    updated: '2026-12-08',
    draft: true,
    source: 'Desktop/Meta Bot',
    milestones: [
      { label: 'WhatsApp, Messenger, Instagram webhooks', done: true },
      { label: 'Approved-knowledge answers and handoff', done: true },
      { label: 'Staff inbox and emergency stop', done: true },
      { label: 'Staging deploy in shadow mode', done: false },
      { label: 'Meta access / App Review confirmed', done: false },
    ],
  },
  mutism: {
    stage: 'Testing',
    progress: 65,
    status: 'hold',
    reason:
      'Working prototype, including the confession flow, but the sign model was trained on a single signer, so other people depend on Teach mode. No commits since 1 Nov and no deployment.',
    nextStep: 'Collect takes from more signers and retrain, then pilot with one church.',
    updated: '2026-11-09',
    draft: true,
    source: 'Desktop/Mutism',
    milestones: [
      { label: 'On-device sign recognition', done: true },
      { label: 'Sign dictionary and Teach mode', done: true },
      { label: 'Live confession between two devices', done: true },
      { label: 'Multi-signer training data', done: false },
      { label: 'Pilot deployment', done: false },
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
};
