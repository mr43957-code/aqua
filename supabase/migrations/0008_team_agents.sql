-- ============================================================
-- 0008_team_agents.sql — فريق العمل الذكي (10 موظفين/وكلاء)
-- يعمل على نفس قاعدة البيانات والموقع والخدمات
-- ============================================================

create extension if not exists "uuid-ossp";

create table if not exists public.team_agents (
  key text primary key,
  name text not null,
  title text not null,
  role_label text not null,
  tool_repo text,
  description text,
  is_active boolean not null default true,
  interval_minutes int not null default 240,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_tasks (
  key text primary key,
  agent_key text not null references public.team_agents(key) on delete cascade,
  title text not null,
  description text,
  is_enabled boolean not null default true,
  last_run_at timestamptz,
  last_status text,
  last_summary text
);

create table if not exists public.team_runs (
  id uuid primary key default uuid_generate_v4(),
  agent_key text not null references public.team_agents(key) on delete cascade,
  task_key text not null references public.team_tasks(key) on delete cascade,
  status text not null default 'success' check (status in ('success', 'warning', 'error')),
  summary text not null,
  findings int not null default 0,
  details jsonb not null default '{}'::jsonb,
  duration_ms int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.team_agents enable row level security;
alter table public.team_tasks enable row level security;
alter table public.team_runs enable row level security;

create policy "admin_read_team_agents" on public.team_agents for select using (public.is_admin());
create policy "admin_write_team_agents" on public.team_agents for all using (public.is_admin()) with check (public.is_admin());
create policy "admin_read_team_tasks" on public.team_tasks for select using (public.is_admin());
create policy "admin_write_team_tasks" on public.team_tasks for all using (public.is_admin()) with check (public.is_admin());
create policy "admin_read_team_runs" on public.team_runs for select using (public.is_admin());
create policy "admin_write_team_runs" on public.team_runs for all using (public.is_admin()) with check (public.is_admin());

create index if not exists idx_team_tasks_agent on public.team_tasks(agent_key);
create index if not exists idx_team_runs_agent_created on public.team_runs(agent_key, created_at desc);
create index if not exists idx_team_runs_created on public.team_runs(created_at desc);

-- ============================================================
-- الموظفون العشرة + مهامهم الفعلية
-- ============================================================

insert into public.team_agents (key, name, title, role_label, tool_repo, description, interval_minutes) values
  ('researcher', 'أحمد الباحث', 'الباحث', 'content_manager', 'Panniantong/Agent-Reach',
   'يجمع مؤشرات المحتوى والزيارات ويعدّ ملخص بحثي للمحتوى الأضعف أداءً.', 360),
  ('designer', 'سارة المصممة', 'المصمم', 'editor', 'nextlevelbuilder/ui-ux-pro-max-skill',
   'تراجع الصفحات المنشورة وتكتشف العناصر الناقصة للصور والأصول البصرية.', 360),
  ('tech_lead', 'محمد المدير الفني', 'المدير الفني', 'admin', 'pbakaus/impeccable',
   'يراجع جودة المحتوى المنشور، الروابط، والبيانات الوصفية ويصدر تقرير جودة.', 240),
  ('marketing', 'نورا التسويق', 'التسويق', 'content_manager', 'coreyhaines31/marketingskills',
   'تفحص جاهزية SEO وإعدادات التواصل والحملات وترفع تنبيهات التحسين.', 240),
  ('operations', 'خالد التشغيل', 'التشغيل', 'admin', 'n8n-io/n8n + czlonkowski/n8n-mcp',
   'يفحص صحة إعدادات النظام والربط مع n8n والقنوات الخارجية.', 120),
  ('accountant', 'مريم المحاسبة', 'المحاسب', 'viewer', 'anthropics/skills',
   'تلخّص الطلبات وعروض الأسعار وتعدّ ملخصًا ماليًا تشغيليًا.', 240),
  ('secretary', 'هبة السكرتارية', 'السكرتير', 'editor', 'openclaw/openclaw',
   'تتابع الرسائل غير المقروءة والطلبات الجديدة وعروض الأسعار المعلقة وتنبّه الفريق.', 60),
  ('memory', 'يوسف إدارة المعرفة', 'الذاكرة', 'content_manager', 'MemPalace/mempalace',
   'يؤرشف نشاط النظام في ملخص معرفة دوري داخل إعدادات الموقع.', 720),
  ('hr', 'ليلى الموارد البشرية', 'الموارد البشرية', 'admin', 'msitarzewski/agency-agents',
   'تراجع حسابات الفريق، الصلاحيات، والنشاط وتنبّه للحسابات غير الفعّالة.', 720),
  ('office3d', 'عمر المكتب التقني', 'المكتب/3D', 'editor', 'mrdoob/three.js',
   'يراجع مكتبة الوسائط والأصول ثلاثية الأبعاد ويكتشف الملفات الناقصة للوصف.', 720)
on conflict (key) do update set
  name = excluded.name,
  title = excluded.title,
  role_label = excluded.role_label,
  tool_repo = excluded.tool_repo,
  description = excluded.description,
  interval_minutes = excluded.interval_minutes,
  updated_at = now();

insert into public.team_tasks (key, agent_key, title, description) values
  ('researcher.market_digest', 'researcher', 'ملخص أداء المحتوى', 'تحليل المشاهدات والأكثر قراءة والمحتوى الذي يحتاج تحسينًا'),
  ('designer.visual_audit', 'designer', 'تدقيق الصور والأصول', 'كشف العناصر المنشورة بدون صورة غلاف أو صورة رئيسية'),
  ('tech_lead.quality_audit', 'tech_lead', 'تدقيق الجودة والبيانات الوصفية', 'فحص الحقول الناقصة وتكرار الروابط في المحتوى المنشور'),
  ('marketing.seo_audit', 'marketing', 'تدقيق SEO والتواصل', 'فحص عناوين SEO وبيانات التواصل وروابط الحملات'),
  ('operations.system_health', 'operations', 'فحص صحة النظام والربط', 'التحقق من الإعدادات الأساسية وservices الخارجية'),
  ('accountant.revenue_summary', 'accountant', 'ملخص الطلبات وعروض الأسعار', 'تجميع قيم الطلبات وحالات العروض المالية'),
  ('secretary.inbox_triage', 'secretary', 'فرز الوارد والمتابعة', 'تجميع الرسائل غير المقروءة والطلبات الجديدة وإرسال تنبيه موحد'),
  ('memory.knowledge_archive', 'memory', 'أرشفة المعرفة', 'تلخيص سجل النشاط في ملخص معرفي دوري'),
  ('hr.team_audit', 'hr', 'تدقيق الفريق', 'مراجعة المستخدمين النشطين وآخر تسجيل دخول والصلاحيات'),
  ('office3d.asset_audit', 'office3d', 'تدقيق مكتبة الأصول', 'تحليل ملفات الوسائط والنصوص البديلة وال مجلدات')
on conflict (key) do update set
  title = excluded.title,
  description = excluded.description;
