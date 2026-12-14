// One-time import of the old js/status.js into the project_status table.
// Existing rows are left alone, so it is safe to rerun; pass --force to overwrite them.
// Usage: npm run db:seed-status [-- --force]
import { neon } from '@neondatabase/serverless';
import { status } from '../public/portfolio/js/status.js';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (put it in .env.local).');
  process.exit(1);
}
const sql = neon(url);
const force = process.argv.includes('--force');

let inserted = 0;
for (const [id, s] of Object.entries(status)) {
  const reviewed = s.updated ? new Date(`${s.updated}T12:00:00Z`) : new Date();
  const rows = await sql.query(
    `INSERT INTO project_status
       (project_id, stage, progress, status, reason, next_step, source, milestones, draft, reviewed_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $10)
     ON CONFLICT (project_id) DO ${force ? `UPDATE SET
       stage = EXCLUDED.stage, progress = EXCLUDED.progress, status = EXCLUDED.status,
       reason = EXCLUDED.reason, next_step = EXCLUDED.next_step, source = EXCLUDED.source,
       milestones = EXCLUDED.milestones, draft = EXCLUDED.draft,
       reviewed_at = EXCLUDED.reviewed_at, updated_at = EXCLUDED.updated_at` : 'NOTHING'}
     RETURNING project_id`,
    [
      id,
      s.stage,
      s.progress ?? 0,
      s.status,
      s.reason ?? '',
      s.nextStep ?? '',
      s.source ?? '',
      JSON.stringify(s.milestones ?? []),
      Boolean(s.draft),
      reviewed,
    ],
  );
  if (rows.length) {
    inserted++;
    await sql.query(
      `INSERT INTO status_events (project_id, at, kind, changes, reason) VALUES ($1, $2, 'imported', $3::jsonb, $4)`,
      [id, reviewed, JSON.stringify({ status: [null, s.status], stage: [null, s.stage], progress: [null, s.progress ?? 0] }), 'Imported from the old status page'],
    );
  }
}
// Where each login is kept: file paths only, never a password. Fills empty notes only.
const ACCESS_NOTES = {
  'agent-x': 'Password: DASHBOARD_PASSWORD in Desktop/Agent X/web/.env.local',
  'geo-audit': 'Password: PROD_DASHBOARD_PASSWORD in D:/AI GEO Analysis/.env.local',
  mutism: 'Demo accounts demo-mina (deaf user) and demo-abouna (priest): DEMO_DEAF_PASSWORD and DEMO_PRIEST_PASSWORD in Desktop/Mutism/.env.local',
  'ERP-erp': 'Admin: SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in D:/GTS System/.env',
  qafila: 'Demo mode: any password is accepted',
};
for (const [id, note] of Object.entries(ACCESS_NOTES)) {
  await sql.query(`UPDATE project_status SET access_note = $2 WHERE project_id = $1 AND access_note = ''`, [id, note]);
}

console.log(`${inserted} of ${Object.keys(status).length} projects ${force ? 'written' : 'imported (existing rows kept)'}.`);
