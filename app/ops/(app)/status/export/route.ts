import { NextResponse } from 'next/server';
import { requireOps } from '@/lib/ops-auth';
import { listEvents, listStatuses } from '@/lib/status-store';

export const dynamic = 'force-dynamic';

/** A JSON backup of every project status and its full history. */
export async function GET() {
  try {
    await requireOps();
  } catch {
    return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  }
  const [statuses, events] = await Promise.all([listStatuses(), listEvents(100_000)]);
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), statuses, events }, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="elenor-status-${day}.json"`,
      'cache-control': 'no-store',
    },
  });
}
