// lib/team/definitions.ts — تعريف الموظفين العشرة ومهامهم
// يُستخدم في واجهة الإدارة ومنفّذ المهام على حد سواء

export interface TeamTaskDef {
  key: string;
  agentKey: string;
  title: string;
  description: string;
}

export interface TeamAgentDef {
  key: string;
  name: string;
  title: string;
  roleLabel: string;
  toolRepo: string;
  description: string;
  intervalMinutes: number;
  tasks: TeamTaskDef[];
}

export const TEAM_AGENTS: TeamAgentDef[] = [
  {
    key: 'researcher',
    name: 'أحمد الباحث',
    title: 'الباحث',
    roleLabel: 'content_manager',
    toolRepo: 'Panniantong/Agent-Reach',
    description: 'يجمع مؤشرات المحتوى والزيارات ويعدّ ملخصًا بحثيًا للمحتوى الأضعف أداءً.',
    intervalMinutes: 360,
    tasks: [
      { key: 'researcher.market_digest', agentKey: 'researcher', title: 'ملخص أداء المحتوى', description: 'تحليل المشاهدات والأكثر قراءة والمحتوى الذي يحتاج تحسينًا' },
    ],
  },
  {
    key: 'designer',
    name: 'سارة المصممة',
    title: 'المصمم',
    roleLabel: 'editor',
    toolRepo: 'nextlevelbuilder/ui-ux-pro-max-skill',
    description: 'تراجع الصفحات المنشورة وتكتشف العناصر الناقصة للصور والأصول البصرية.',
    intervalMinutes: 360,
    tasks: [
      { key: 'designer.visual_audit', agentKey: 'designer', title: 'تدقيق الصور والأصول', description: 'كشف العناصر المنشورة بدون صورة غلاف أو صورة رئيسية' },
    ],
  },
  {
    key: 'tech_lead',
    name: 'محمد المدير الفني',
    title: 'المدير الفني',
    roleLabel: 'admin',
    toolRepo: 'pbakaus/impeccable',
    description: 'يراجع جودة المحتوى المنشور، الروابط، والبيانات الوصفية ويصدر تقرير جودة.',
    intervalMinutes: 240,
    tasks: [
      { key: 'tech_lead.quality_audit', agentKey: 'tech_lead', title: 'تدقيق الجودة والبيانات الوصفية', description: 'فحص الحقول الناقصة وتكرار الروابط في المحتوى المنشور' },
    ],
  },
  {
    key: 'marketing',
    name: 'نورا التسويق',
    title: 'التسويق',
    roleLabel: 'content_manager',
    toolRepo: 'coreyhaines31/marketingskills',
    description: 'تفحص جاهزية SEO وإعدادات التواصل والحملات وترفع تنبيهات التحسين.',
    intervalMinutes: 240,
    tasks: [
      { key: 'marketing.seo_audit', agentKey: 'marketing', title: 'تدقيق SEO والتواصل', description: 'فحص عناوين SEO وبيانات التواصل وروابط الحملات' },
    ],
  },
  {
    key: 'operations',
    name: 'خالد التشغيل',
    title: 'التشغيل',
    roleLabel: 'admin',
    toolRepo: 'n8n-io/n8n + czlonkowski/n8n-mcp',
    description: 'يفحص صحة إعدادات النظام والربط مع n8n والقنوات الخارجية.',
    intervalMinutes: 120,
    tasks: [
      { key: 'operations.system_health', agentKey: 'operations', title: 'فحص صحة النظام والربط', description: 'التحقق من الإعدادات الأساسية وservices الخارجية' },
    ],
  },
  {
    key: 'accountant',
    name: 'مريم المحاسبة',
    title: 'المحاسب',
    roleLabel: 'viewer',
    toolRepo: 'anthropics/skills',
    description: 'تلخّص الطلبات وعروض الأسعار وتعدّ ملخصًا ماليًا تشغيليًا.',
    intervalMinutes: 240,
    tasks: [
      { key: 'accountant.revenue_summary', agentKey: 'accountant', title: 'ملخص الطلبات وعروض الأسعار', description: 'تجميع قيم الطلبات وحالات العروض المالية' },
    ],
  },
  {
    key: 'secretary',
    name: 'هبة السكرتارية',
    title: 'السكرتير',
    roleLabel: 'editor',
    toolRepo: 'openclaw/openclaw',
    description: 'تتابع الرسائل غير المقروءة والطلبات الجديدة وعروض الأسعار المعلقة وتنبّه الفريق.',
    intervalMinutes: 60,
    tasks: [
      { key: 'secretary.inbox_triage', agentKey: 'secretary', title: 'فرز الوارد والمتابعة', description: 'تجميع الرسائل غير المقروءة والطلبات الجديدة وإرسال تنبيه موحد' },
    ],
  },
  {
    key: 'memory',
    name: 'يوسف إدارة المعرفة',
    title: 'الذاكرة',
    roleLabel: 'content_manager',
    toolRepo: 'MemPalace/mempalace',
    description: 'يؤرشف نشاط النظام في ملخص معرفة دوري داخل إعدادات الموقع.',
    intervalMinutes: 720,
    tasks: [
      { key: 'memory.knowledge_archive', agentKey: 'memory', title: 'أرشفة المعرفة', description: 'تلخيص سجل النشاط في ملخص معرفي دوري' },
    ],
  },
  {
    key: 'hr',
    name: 'ليلى الموارد البشرية',
    title: 'الموارد البشرية',
    roleLabel: 'admin',
    toolRepo: 'msitarzewski/agency-agents',
    description: 'تراجع حسابات الفريق، الصلاحيات، والنشاط وتنبّه للحسابات غير الفعّالة.',
    intervalMinutes: 720,
    tasks: [
      { key: 'hr.team_audit', agentKey: 'hr', title: 'تدقيق الفريق', description: 'مراجعة المستخدمين النشطين وآخر تسجيل دخول والصلاحيات' },
    ],
  },
  {
    key: 'office3d',
    name: 'عمر المكتب التقني',
    title: 'المكتب/3D',
    roleLabel: 'editor',
    toolRepo: 'mrdoob/three.js',
    description: 'يراجع مكتبة الوسائط والأصول ثلاثية الأبعاد ويكتشف الملفات الناقصة للوصف.',
    intervalMinutes: 720,
    tasks: [
      { key: 'office3d.asset_audit', agentKey: 'office3d', title: 'تدقيق مكتبة الأصول', description: 'تحليل ملفات الوسائط والنصوص البديلة والمجلدات' },
    ],
  },
];

export const TASK_DEFS: TeamTaskDef[] = TEAM_AGENTS.flatMap((a) => a.tasks);
