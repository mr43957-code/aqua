// lib/team/identity.ts — ربط مفاتيح وكلاء الفريق بحسابات Supabase Auth الفعلية
import { TEAM_AGENTS } from '@/lib/team/definitions';

export const TEAM_AGENT_EMAILS: Record<string, string> = {
  researcher: 'researcher@aquavision.local',
  designer: 'designer@aquavision.local',
  tech_lead: 'techlead@aquavision.local',
  marketing: 'marketing@aquavision.local',
  operations: 'operations@aquavision.local',
  accountant: 'accountant@aquavision.local',
  secretary: 'secretary@aquavision.local',
  memory: 'knowledge@aquavision.local',
  hr: 'hr@aquavision.local',
  office3d: 'studio@aquavision.local',
};

export const TEAM_AGENT_NAMES: Record<string, string> = Object.fromEntries(
  TEAM_AGENTS.map((a) => [a.key, a.name])
);

export function agentMention(key: string): string {
  return `@${TEAM_AGENT_NAMES[key] || key}`;
}
