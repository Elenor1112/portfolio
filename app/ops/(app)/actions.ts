'use server';

import { revalidatePath } from 'next/cache';
import { TOOLS } from '@/lib/catalog';
import { runChecks } from '@/lib/health/run';
import { requireOps } from '@/lib/ops-auth';
import { validateStatus, type FieldErrors } from '@/lib/status';
import { markReviewed, saveStatus } from '@/lib/status-store';

/* Every action here is private: each one checks the team session first. */

function refreshPublicPages() {
  revalidatePath('/tools');
  revalidatePath('/status');
  revalidatePath('/tools/[slug]', 'page');
}

export type CheckState = { at?: string; up?: number; degraded?: number; down?: number; total?: number; error?: string };

export async function checkNow(_: CheckState): Promise<CheckState> {
  await requireOps();
  try {
    const lines = await runChecks();
    refreshPublicPages();
    revalidatePath('/ops', 'layout');
    const count = (s: string) => lines.filter((l) => l.state === s).length;
    return { at: new Date().toISOString(), up: count('up'), degraded: count('degraded'), down: count('down'), total: lines.length };
  } catch (error) {
    console.error('[ops] check now failed:', error);
    return { error: 'The checks could not be saved. The database may be unreachable; try again in a minute.' };
  }
}

export type SaveState = { ok?: boolean; at?: string; changed?: boolean; errors?: FieldErrors; error?: string };

const knownProject = (id: string) => TOOLS.some((t) => t.id === id);

export async function saveStatusAction(projectId: string, _: SaveState, form: FormData): Promise<SaveState> {
  await requireOps();
  if (!knownProject(projectId)) return { error: 'That project is not in the catalog.' };

  const parsed = validateStatus(Object.fromEntries(form.entries()));
  if (!parsed.ok) return { errors: parsed.errors };
  try {
    const { changed } = await saveStatus(projectId, parsed.value);
    revalidatePath('/ops', 'layout');
    return { ok: true, changed, at: new Date().toISOString() };
  } catch (error) {
    console.error('[ops] save status failed:', error);
    return { error: 'The status could not be saved. Your changes are still in the form; try again.' };
  }
}

export async function markReviewedAction(projectId: string): Promise<void> {
  await requireOps();
  if (!knownProject(projectId)) return;
  await markReviewed(projectId);
  revalidatePath('/ops', 'layout');
}
