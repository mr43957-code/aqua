// app/admin/team/page.tsx — لوحة الموظفين العشرة
import TopBar from '@/components/admin/TopBar';
import TeamAgentsClient from '@/components/admin/TeamAgentsClient';
import { createAdminClient } from '@/lib/supabase/server';
import { TEAM_AGENTS, TASK_DEFS } from '@/lib/team/definitions';

export const dynamic = 'force-dynamic';

type Row = Record<string, unknown>;
function str(r: Row, k: string): string {
  return typeof r[k] === 'string' ? (r[k] as string) : '';
}

export default async function AdminTeamPage() {
  const admin = createAdminClient();
  const [agentsRes, tasksRes, runsRes] = await Promise.all([
    admin.from('team_agents').select('*'),
    admin.from('team_tasks').select('*'),
    admin.from('team_runs').select('*').order('created_at', { ascending: false }).limit(30),
  ]);

  const missingTables = Boolean(agentsRes.error || tasksRes.error || runsRes.error);
  const agentRows = (agentsRes.data ?? []) as Row[];
  const taskRows = (tasksRes.data ?? []) as Row[];
  const runRows = (runsRes.data ?? []) as Row[];

  const agents = TEAM_AGENTS.map((def) => {
    const row = agentRows.find((r) => str(r, 'key') === def.key);
    return {
      ...def,
      isActive: row ? row.is_active === true : true,
      intervalMinutes: row ? Number(row.interval_minutes) || def.intervalMinutes : def.intervalMinutes,
      lastRunAt: row ? str(row, 'last_run_at') : null,
    };
  });

  const tasks = TASK_DEFS.map((def) => {
    const row = taskRows.find((r) => str(r, 'key') === def.key);
    return {
      ...def,
      isEnabled: row ? row.is_enabled === true : true,
      lastRunAt: row ? str(row, 'last_run_at') : null,
      lastStatus: row ? str(row, 'last_status') : null,
      lastSummary: row ? str(row, 'last_summary') : null,
    };
  });

  const runs = runRows.map((r) => ({
    id: str(r, 'id'),
    agentKey: str(r, 'agent_key'),
    taskKey: str(r, 'task_key'),
    status: str(r, 'status'),
    summary: str(r, 'summary'),
    findings: Number(r.findings) || 0,
    durationMs: Number(r.duration_ms) || 0,
    createdAt: str(r, 'created_at'),
  }));

  return (
    <>
      <TopBar title="الفريق الذكي (10 موظفين)" />
      <div className="p-6">
        {missingTables ? (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-6 space-y-2">
            <h2 className="font-bold text-lg">يلزم تفعيل جداول الفريق أولًا</h2>
            <p className="text-sm">نفّذ ملف <code className="bg-amber-100 px-1 rounded">supabase/migrations/0008_team_agents.sql</code> في Supabase SQL Editor ثم أعد تحميل الصفحة.</p>
          </div>
        ) : (
          <TeamAgentsClient agents={agents} tasks={tasks} runs={runs} />
        )}
      </div>
    </>
  );
}
