import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const defaultPassword = process.env.TEAM_DEFAULT_PASSWORD;
const dryRun = process.argv.includes('--dry-run');

if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}
if (!dryRun && !defaultPassword) {
  console.error('Missing TEAM_DEFAULT_PASSWORD (or pass --dry-run)');
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// 10 موظفين (متوافقون مع أدوار النظام الحالية)
const employees = [
  { key: 'researcher', full_name: 'أحمد الباحث', email: 'researcher@aquavision.local', role: 'content_manager', job: 'الباحث - بحث سوق ومنافسين ومصادر' },
  { key: 'designer', full_name: 'سارة المصممة', email: 'designer@aquavision.local', role: 'editor', job: 'المصمم - UI/UX ومحتوى بصري' },
  { key: 'tech_lead', full_name: 'محمد المدير الفني', email: 'techlead@aquavision.local', role: 'admin', job: 'المدير الفني - مراجعة الجودة والموافقات' },
  { key: 'marketing', full_name: 'نورا التسويق', email: 'marketing@aquavision.local', role: 'content_manager', job: 'التسويق - حملات ومحتوى وصفحات هبوط' },
  { key: 'operations', full_name: 'خالد التشغيل', email: 'operations@aquavision.local', role: 'admin', job: 'التشغيل - أتمتة n8n وربط الخدمات' },
  { key: 'accountant', full_name: 'مريم المحاسبة', email: 'accountant@aquavision.local', role: 'viewer', job: 'المحاسب - تقارير ومالية (قراءة)' },
  { key: 'secretary', full_name: 'هبة السكرتارية', email: 'secretary@aquavision.local', role: 'editor', job: 'السكرتير - متابعة الرسائل والطلبات والمواعيد' },
  { key: 'memory', full_name: 'يوسف إدارة المعرفة', email: 'knowledge@aquavision.local', role: 'content_manager', job: 'الذاكرة - تنظيم المعرفة والأرشفة' },
  { key: 'hr', full_name: 'ليلى الموارد البشرية', email: 'hr@aquavision.local', role: 'admin', job: 'HR - إدارة الفريق والصلاحيات' },
  { key: 'office3d', full_name: 'عمر المكتب التقني', email: 'studio@aquavision.local', role: 'editor', job: 'المكتب/3D - عروض وتصميمات ثلاثية الأبعاد' },
];

async function main() {
  console.log(`Aqua Vision team seed (${employees.length} employees)${dryRun ? ' [DRY RUN]' : ''}`);
  const results = [];

  for (const emp of employees) {
    if (dryRun) {
      console.log(`- ${emp.full_name} <${emp.email}> role=${emp.role} job=${emp.job}`);
      continue;
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: emp.email,
      password: defaultPassword,
      email_confirm: true,
      user_metadata: { full_name: emp.full_name, job: emp.job },
    });

    if (createError || !created.user) {
      console.error(`FAILED ${emp.email}: ${createError?.message || 'unknown error'}`);
      results.push({ ...emp, ok: false, error: createError?.message || 'unknown' });
      continue;
    }

    const { error: profileError } = await admin.from('admin_profiles').upsert({
      id: created.user.id,
      full_name: emp.full_name,
      role: emp.role,
      is_active: true,
    }, { onConflict: 'id' });

    if (profileError) {
      console.error(`PROFILE FAILED ${emp.email}: ${profileError.message}`);
      results.push({ ...emp, ok: false, error: profileError.message, user_id: created.user.id });
      continue;
    }

    console.log(`OK ${emp.full_name} <${emp.email}> role=${emp.role}`);
    results.push({ ...emp, ok: true, user_id: created.user.id });
  }

  const ok = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok).length;
  if (!dryRun) console.log(`Done. ok=${ok} failed=${failed}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
