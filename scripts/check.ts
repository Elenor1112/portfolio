// Checks every monitored tool once, records the results, then refreshes the
// daily summaries. Run by .github/workflows/health.yml every 10 minutes, from
// GitHub's network rather than Vercel's, so a Vercel-wide problem is still seen.
// Usage: npm run check
import { runChecks } from '@/lib/health/run';

async function main() {
  const lines = await runChecks();
  console.log(
    lines
      .map(({ state, probe: p, title }) =>
        `${state.padEnd(9)} ${String(p.ms ?? '-').padStart(6)} ms  ${p.statusCode ?? '---'}  ${title}${p.error ? `  (${p.error})` : ''}`)
      .sort()
      .join('\n'),
  );
  console.log(`\nChecked ${lines.length} tools.`);
}

main().catch((error) => {
  // A tool being down is a result, not a failure of this job. Only a
  // problem reaching the database fails the run, so GitHub reports it.
  console.error(error);
  process.exit(1);
});
