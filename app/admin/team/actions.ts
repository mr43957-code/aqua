// app/admin/team/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { requireManager } from '@/lib/auth/require-admin';
import { createAdminClient } from '@/lib/supabase/server';
import { runAgent, runAllAgents, runTask } from '@/lib/team/runner';

export async function runAgentAction(agentKey: string) {
  await requireManager();
  const result = await runAgent(agentKey);
  revalidatePath('/admin/team');
  return result;
}

export async function runTaskAction(taskKey: string) {
  await requireManager();
  const result = await runTask(taskKey);
  revalidatePath('/admin/team');
  return result;
}

export async function runAllTeamAction() {
  await requireManager();
  const result = await runAllAgents(true);
  revalidatePath('/admin/team');
  return result;
}

export async function toggleAgentAction(agentKey: string, isActive: boolean) {
  await requireManager();
  const admin = createAdminClient();
  const { error } = await admin.from('team_agents').update({ is_active: isActive, updated_at: new Date().toISOString() }).eq('key', agentKey);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/team');
}

export async function toggleTaskAction(taskKey: string, isEnabled: boolean) {
  await requireManager();
  const admin = createAdminClient();
  const { error } = await admin.from('team_tasks').update({ is_enabled: isEnabled }).eq('key', taskKey);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/team');
}
