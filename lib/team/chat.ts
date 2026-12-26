// lib/team/chat.ts — مشاركة وكلاء الفريق في «غرفة الفريق» داخل الموقع
// يعمل عبر service role ليكتب كل وكيل باسم حسابه الحقيقي في internal_messages
import type { createAdminClient } from '@/lib/supabase/server';
import { TEAM_AGENT_NAMES } from '@/lib/team/identity';

export type AdminClient = ReturnType<typeof createAdminClient>;
export type ChatTurn = { agentKey: string; body: string };

const profileCache = new Map<string, string>();

async function resolveAgentProfileId(admin: AdminClient, agentKey: string): Promise<string | null> {
  const cached = profileCache.get(agentKey);
  if (cached) return cached;
  const name = TEAM_AGENT_NAMES[agentKey];
  if (!name) return null;
  const { data } = await admin.from('admin_profiles').select('id').eq('full_name', name).limit(1);
  const id = typeof data?.[0]?.id === 'string' ? data[0].id : null;
  if (id) profileCache.set(agentKey, id);
  return id;
}

export async function getTeamRoomId(admin: AdminClient): Promise<string | null> {
  const { data } = await admin.from('internal_conversations').select('id').eq('kind', 'team').limit(1);
  if (typeof data?.[0]?.id === 'string') return data[0].id;
  const { data: created, error } = await admin
    .from('internal_conversations')
    .insert({ kind: 'team', title: 'غرفة الفريق' })
    .select('id')
    .maybeSingle();
  if (error || !created?.id) return null;
  return String(created.id);
}

/** يرسل رسالة باسم الموظف إلى غرفة الفريق، مع منع التكرار خلال نافذة زمنية. */
export async function postAgentMessage(
  admin: AdminClient,
  agentKey: string,
  body: string,
  opts: { dedupeMinutes?: number; roomId?: string } = {}
): Promise<{ posted: boolean; messageId?: string; reason?: string }> {
  const clean = body.trim().slice(0, 2000);
  if (!clean) return { posted: false, reason: 'empty' };
  const roomId = opts.roomId || (await getTeamRoomId(admin));
  const senderId = await resolveAgentProfileId(admin, agentKey);
  if (!roomId || !senderId) return { posted: false, reason: 'room_or_profile_missing' };

  const dedupeMinutes = opts.dedupeMinutes ?? 45;
  if (dedupeMinutes > 0) {
    const { data: recent } = await admin
      .from('internal_messages')
      .select('body, created_at')
      .eq('conversation_id', roomId)
      .eq('sender_id', senderId)
      .order('created_at', { ascending: false })
      .limit(5);
    const duplicate = (recent ?? []).find(
      (m) => m.body === clean && Date.now() - new Date(m.created_at).getTime() < dedupeMinutes * 60_000
    );
    if (duplicate) return { posted: false, reason: 'duplicate' };
  }

  const { data: inserted, error } = await admin
    .from('internal_messages')
    .insert({ conversation_id: roomId, sender_id: senderId, body: clean })
    .select('id')
    .maybeSingle();
  if (error || !inserted?.id) return { posted: false, reason: error?.message || 'insert_failed' };

  await admin
    .from('internal_conversations')
    .update({
      last_message_preview: clean.length > 120 ? `${clean.slice(0, 117)}...` : clean,
      last_message_at: new Date().toISOString(),
    })
    .eq('id', roomId);

  return { posted: true, messageId: String(inserted.id) };
}

/** يتبادل عدة موظفين الرسائل بالتتابع داخل غرفة الفريق. */
export async function postAgentDialogue(admin: AdminClient, turns: ChatTurn[]): Promise<number> {
  const roomId = await getTeamRoomId(admin);
  if (!roomId) return 0;
  let posted = 0;
  for (const turn of turns) {
    const res = await postAgentMessage(admin, turn.agentKey, turn.body, { roomId });
    if (res.posted) posted++;
  }
  return posted;
}
