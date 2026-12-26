// lib/team/auth.ts — تسجيل دخول فعلي لكل وكيل عبر Supabase Auth قبل تنفيذ مهامه
import { createClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/server';
import { TEAM_AGENT_EMAILS, TEAM_AGENT_NAMES } from '@/lib/team/identity';

export interface AgentLoginResult {
  ok: boolean;
  reason?: string;
  userId?: string;
}

/** يسجّل حساب الموظف دخولًا حقيقيًا إلى Supabase Auth ويحدّث last_login_at في ملفه. */
export async function agentSignIn(agentKey: string): Promise<AgentLoginResult> {
  const email = TEAM_AGENT_EMAILS[agentKey];
  const password = process.env.TEAM_DEFAULT_PASSWORD;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!email || !password || !url || !anon) {
    return { ok: false, reason: 'missing_credentials' };
  }

  const authClient = createClient(url, anon, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await authClient.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { ok: false, reason: error?.message || 'sign_in_failed' };
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: profile } = await admin
    .from('admin_profiles')
    .select('id, is_active')
    .eq('id', data.user.id)
    .maybeSingle();
  if (!profile || profile.is_active === false) {
    return { ok: false, reason: 'inactive_profile' };
  }
  await admin.from('admin_profiles').update({ last_login_at: now }).eq('id', data.user.id);
  await admin.from('activity_logs').insert({
    user_id: data.user.id,
    user_name: TEAM_AGENT_NAMES[agentKey] || agentKey,
    action: 'تسجيل دخول وكيل الفريق',
    entity_type: 'auth',
    entity_id: data.user.id,
    severity: 'info',
    user_agent: 'aqua-team-agent/1.0',
  });
  return { ok: true, userId: data.user.id };
}
