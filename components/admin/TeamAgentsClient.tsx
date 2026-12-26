// components/admin/TeamAgentsClient.tsx
'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Play, RefreshCw, Power, Clock, CheckCircle2, AlertTriangle, XCircle, ExternalLink, MessagesSquare, Share2 } from 'lucide-react';
import { runAgentAction, runTaskAction, runAllTeamAction, toggleAgentAction, toggleTaskAction } from '@/app/admin/team/actions';
import { formatDate } from '@/lib/utils/helpers';

interface AgentView {
  key: string;
  name: string;
  title: string;
  roleLabel: string;
  toolRepo: string;
  description: string;
  intervalMinutes: number;
  isActive: boolean;
  lastRunAt: string | null;
  tasks: { key: string; title: string; description: string }[];
}

interface TaskView {
  key: string;
  agentKey: string;
  title: string;
  description: string;
  isEnabled: boolean;
  lastRunAt: string | null;
  lastStatus: string | null;
  lastSummary: string | null;
}

interface RunView {
  id: string;
  agentKey: string;
  taskKey: string;
  status: string;
  summary: string;
  findings: number;
  durationMs: number;
  createdAt: string;
}

const statusIcon = (status: string | null) => {
  if (status === 'success') return <CheckCircle2 className="w-4 h-4 text-green-600" />;
  if (status === 'warning') return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  if (status === 'error') return <XCircle className="w-4 h-4 text-red-500" />;
  return <Clock className="w-4 h-4 text-gray-400" />;
};

export default function TeamAgentsClient({ agents, tasks, runs }: { agents: AgentView[]; tasks: TaskView[]; runs: RunView[] }) {
  const [pending, startTransition] = useTransition();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const execute = (key: string, fn: () => Promise<unknown>, successMsg: string) => {
    setBusyKey(key);
    startTransition(async () => {
      try {
        await fn();
        toast.success(successMsg);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'تعذّر التنفيذ');
      } finally {
        setBusyKey(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-l from-primary-800 to-primary-600 text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">فريق العمل الذكي</h2>
          <p className="text-sm text-primary-100 mt-1">10 موظفين متصلين بنفس الموقع وقاعدة البيانات والخدمات — ينفّذون مهامًا فعلية ويصدرون تقارير وتنبيهات.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/team-chat"
            className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-bold text-sm px-4 py-2.5 rounded-xl transition"
          >
            <MessagesSquare className="w-4 h-4" />
            شات الفريق
          </Link>
          <Link
            href="/admin/team/content"
            className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-bold text-sm px-4 py-2.5 rounded-xl transition"
          >
            <Share2 className="w-4 h-4" />
            محتوى السوشيال والتيك توك
          </Link>
          <button
            type="button"
            disabled={pending}
            onClick={() => execute('all', runAllTeamAction, 'تم تشغيل الفريق بالكامل')}
            className="inline-flex items-center gap-2 bg-white text-primary-800 font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-primary-50 transition disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${pending && busyKey === 'all' ? 'animate-spin' : ''}`} />
            تشغيل الكل الآن
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {agents.map((agent) => {
          const agentTasks = tasks.filter((t) => t.agentKey === agent.key);
          return (
            <div key={agent.key} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-gray-900">{agent.name}</h3>
                  <p className="text-xs text-primary-600 font-semibold mt-0.5">{agent.title}</p>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => execute(`toggle-${agent.key}`, () => toggleAgentAction(agent.key, !agent.isActive), agent.isActive ? 'تم إيقاف الموظف' : 'تم تفعيل الموظف')}
                  className={`inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg font-medium ${agent.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                  title={agent.isActive ? 'إيقاف مؤقت' : 'تفعيل'}
                >
                  <Power className="w-3.5 h-3.5" />
                  {agent.isActive ? 'نشط' : 'متوقف'}
                </button>
              </div>

              <p className="text-xs text-gray-500 leading-relaxed">{agent.description}</p>

              <div className="flex items-center gap-2 text-[11px] text-gray-400 flex-wrap">
                <span className="bg-gray-50 border rounded-md px-2 py-0.5 font-mono">{agent.toolRepo}</span>
                <span>كل {agent.intervalMinutes} دقيقة</span>
              </div>

              <div className="space-y-2 border-t pt-3 mt-auto">
                {agentTasks.map((task) => (
                  <div key={task.key} className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5">
                      {statusIcon(task.lastStatus)}
                      <span className="text-xs text-gray-700 truncate" title={task.lastSummary || task.description}>{task.title}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        disabled={pending || !task.isEnabled}
                        onClick={() => execute(task.key, () => runTaskAction(task.key), 'تم تنفيذ المهمة')}
                        className="text-primary-600 hover:bg-primary-50 p-1.5 rounded-lg disabled:opacity-40"
                        title="تنفيذ المهمة الآن"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => execute(`task-${task.key}`, () => toggleTaskAction(task.key, !task.isEnabled), task.isEnabled ? 'تم تعطيل المهمة' : 'تم تفعيل المهمة')}
                        className={`text-xs px-2 py-1 rounded-md ${task.isEnabled ? 'text-green-700 bg-green-50' : 'text-gray-500 bg-gray-100'}`}
                        title="تفعيل/تعطيل المهمة"
                      >
                        {task.isEnabled ? 'مفعّلة' : 'معطّلة'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] text-gray-400 border-t pt-2">
                <span>آخر تشغيل: {agent.lastRunAt ? formatDate(agent.lastRunAt) : 'لم يبدأ بعد'}</span>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => execute(agent.key, () => runAgentAction(agent.key), `تم تشغيل ${agent.name}`)}
                  className="text-primary-600 font-semibold hover:underline disabled:opacity-50"
                >
                  تشغيل الموظف
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">سجل التنفيذ الفعلي</h3>
          <span className="text-xs text-gray-400">آخر 30 مهمة</span>
        </div>
        <div className="divide-y divide-gray-50 max-h-96 overflow-y-auto">
          {runs.length ? runs.map((run) => (
            <div key={run.id} className="px-6 py-3 flex items-start gap-3">
              <div className="mt-0.5">{statusIcon(run.status)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800">{run.summary}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {run.agentKey} · {run.taskKey} · {formatDate(run.createdAt)} · {run.durationMs}ms
                </p>
              </div>
              {run.findings > 0 && <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">{run.findings} ملاحظة</span>}
            </div>
          )) : (
            <p className="text-center text-gray-400 py-10 text-sm">لم تُنفّذ أي مهمة بعد — اضغط «تشغيل الكل الآن» لبدء الشغل الفعلي.</p>
          )}
        </div>
      </div>

      <div className="text-xs text-gray-500 bg-gray-50 rounded-xl p-4 flex items-start gap-2">
        <ExternalLink className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <p>للتشغيل التلقائي بالجدول: اربط <code className="bg-white px-1 rounded">/api/cron/team</code> مع n8n أو Windows Task Scheduler باستخدام الهيدر <code className="bg-white px-1 rounded">Authorization: Bearer TEAM_CRON_SECRET</code>.</p>
      </div>
    </div>
  );
}
