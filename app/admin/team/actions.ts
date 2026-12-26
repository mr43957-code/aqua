// app/admin/team/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { requireManager } from '@/lib/auth/require-admin';
import { createAdminClient } from '@/lib/supabase/server';
import { runAgent, runAllAgents, runTask } from '@/lib/team/runner';
import { generateContentPack } from '@/lib/team/content';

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

export async function regenerateContentPackAction() {
  const ctx = await requireManager();
  const admin = createAdminClient();
  const pack = await generateContentPack(admin);
  await admin.from('activity_logs').insert({
    user_id: ctx.userId,
    user_name: 'نورا التسويق',
    action: 'تحديث حزمة محتوى السوشيال والتيك توك',
    entity_type: 'site_settings',
    entity_id: 'team_social_content',
    severity: 'info',
    user_agent: 'aqua-admin/1.0',
  });
  revalidatePath('/admin/team/content');
  return { posts: pack.posts.length, tiktok: pack.tiktok.length, drafts: pack.drafts.length };
}

export async function publishArticleDraftAction(slug: string) {
  const ctx = await requireManager();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('articles')
    .update({ is_published: true, published_at: new Date().toISOString() })
    .eq('slug', slug)
    .select('id, title')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('المسودة غير موجودة');
  await admin.from('activity_logs').insert({
    user_id: ctx.userId,
    action: 'اعتماد ونشر مسودة مقال أعدّها الفريق',
    entity_type: 'articles',
    entity_id: slug,
    entity_label: data.title,
    severity: 'info',
    user_agent: 'aqua-admin/1.0',
  });
  revalidatePath('/admin/team/content');
  revalidatePath('/articles');
  return { slug, title: data.title };
}
