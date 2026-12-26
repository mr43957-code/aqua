# فريق Aqua Vision (10 موظفين)

النظام يدعم جزأين متكاملين:
1. **10 موظفين ذكيين (AI Agents)** ينفّذون مهامًا فعلية على بيانات الموقع والشركة من لوحة `/admin/team` أو بالجدول.
2. **10 حسابات مستخدمين فعليين** بنفس الأدوار، ليدخل كل موظف/مسؤول على `/admin/login` ويتابع العمل.

---

## أولًا: تفعيل الموظفين الذكيين (الشغل الفعلي)

### 1) نفّذ Migration الجداول
في Supabase SQL Editor نفّذ:
```
supabase/migrations/0008_team_agents.sql
```
ينشئ الجداول: `team_agents`, `team_tasks`, `team_runs` مع RLS للمسؤولين، ويزرع التعريفات العشرة ومهامها.

### 2) افتح لوحة الفريق
`/admin/team` — ستجد بطاقات الموظفين العشرة، حالة كل مهمة، آخر تشغيل، وسجل التنفيذ.
اضغط **«تشغيل الكل الآن»** لبدء الشغل فورًا، أو **«تشغيل الموظف»** لواحد فقط، أو فعّل/عطّل أي مهمة.

### 3) ماذا ينفّذ كل موظف فعليًا

| # | الموظف | الأداة/المشروع | المهمة الفعلية على النظام |
|---|---|---|---|
| 1 | أحمد الباحث | Agent-Reach | ملخص المشاهدات والأكثر قراءة والمحتوى بلا مشاهدات + تنبيه |
| 2 | سارة المصممة | ui-ux-pro-max-skill | **تعبئة `og_image_url` تلقائيًا من الصورة الأساسية** + تدقيق الصور الناقصة + تنبيه |
| 3 | محمد المدير الفني | impeccable | **توليد `meta_title` / `meta_description` الناقصة تلقائيًا** + كشف الروابط المكررة + فحص الواجهة |
| 4 | نورا التسويق | marketingskills | **استكمال عناوين SEO الافتراضية تلقائيًا** + فحص التواصل وروابط السوشيال |
| 5 | خالد التشغيل | n8n + n8n-mcp | فحص صحة Supabase/Site Settings/نقاط الربط + تنبيه |
| 6 | مريم المحاسبة | anthropics/skills | ملخص إجمالي الطلبات وعروض الأسعار المعلقة |
| 7 | هبة السكرتارية | OpenClaw | فرز الرسائل غير المقروءة والطلبات الجديدة وإرسال تنبيه موحد |
| 8 | يوسف إدارة المعرفة | MemPalace | أرشفة سجل النشاط في ملخص معرفة داخل `site_settings` |
| 9 | ليلى الموارد البشرية | agency-agents | تدقيق الحسابات النشطة وغير المسجّلة دخولًا + تنبيه |
| 10 | عمر المكتب التقني | three.js | **توليد النصوص البديلة (Alt) للصور تلقائيًا من اسم الملف والمجلد** + تدقيق المكتبة |

كل تشغيل يُسجَّل في `team_runs` (الحالة، الملخص، عدد الملاحظات، المدة)، وتُحدَّث `last_run_at`.

### التحديثات التلقائية الآمنة والتراجع
- التعديلات التلقائية تقتصر على حقول مشتقة من محتوى موجود فعلًا (لا تخترع صورًا ولا أسعارًا): `og_image_url`، `meta_title`، `meta_description`، `alt_text`، وإعدادات SEO الافتراضية.
- كل تعديل يُسجَّل في `activity_logs` بالقيم القديمة `old_data` والجديدة `new_data` ووسم `_team_auto_fix`، مع `user_name = فريق Aqua الذكي`.
- للتراجع الكامل أو لمهمة بعينها:
  ```powershell
  node scripts/team-rollback.mjs --dry-run
  node scripts/team-rollback.mjs --apply --task=office3d.asset_audit
  ```

### 4) التشغيل التلقائي بالجدول
أضف متغير البيئة `TEAM_CRON_SECRET` (12 حرفًا فأكثر) ثم اربط نقطة النهاية:

```
GET/POST /api/cron/team?force=true
Authorization: Bearer TEAM_CRON_SECRET
```

أمثلة:
- **n8n**: Schedule Trigger → HTTP Request إلى الرابط أعلاه (كل ساعة أو حسب الحاجة).
- **Windows Task Scheduler (مُفعّل الآن)**: المهمة `AquaVision Team Hourly` تشغّل `scripts/team-schedule.ps1` كل ساعة؛ تتكفل بتشغيل خادم الإنتاج إن لم يكن يعمل، ثم تستدعي `/api/cron/team` وتسجّل النتيجة في `.team-tools/team-cron.log` مع قفل يمنع التداخل.
- **Vercel Cron / أي Cron خارجي**: نفس الرابط والهيدر.

بدون `force=true` يعمل الموظف فقط إذا مرّت `interval_minutes` الخاصة به.

---

## ثانيًا: إنشاء 10 حسابات مستخدمين فعليين

الحسابات تُإنشاء عبر Supabase Auth Admin API (نفس آلية `/admin/users`) لأن `admin_profiles` مرتبط بـ `auth.users`.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
$env:TEAM_DEFAULT_PASSWORD="StrongPassword123!"
node scripts/create-team.mjs
```

معاينة قبل الإنشاء: `node scripts/create-team.mjs --dry-run`

| # | الدور | البريد | Role |
|---|---|---|---|
| 1 | الباحث | researcher@aquavision.local | content_manager |
| 2 | المصمم | designer@aquavision.local | editor |
| 3 | المدير الفني | techlead@aquavision.local | admin |
| 4 | التسويق | marketing@aquavision.local | content_manager |
| 5 | التشغيل | operations@aquavision.local | admin |
| 6 | المحاسب | accountant@aquavision.local | viewer |
| 7 | السكرتير | secretary@aquavision.local | editor |
| 8 | الذاكرة/المعرفة | knowledge@aquavision.local | content_manager |
| 9 | HR | hr@aquavision.local | admin |
| 10 | المكتب/3D | studio@aquavision.local | editor |

> **ملاحظة مهمة:** `@aquavision.local` بريد افتراضي للتنظيم فقط. إذا أردت تسجيل دخول فعلي لهؤلاء الأشخاص استخدم بريدًا حقيقيًا وكلمة مرور قوية خاصة بكل حساب، وعدّل القائمة في `scripts/create-team.mjs`.

---

## حالة التفعيل الحالية (على مشروع Aqua الحقيقي)
- ✅ `0008_team_agents.sql` نُفّذ في Supabase Dashboard: 10 موظفين + 10 مهام + سجل تشغيل.
- ✅ أُنشئت 10 حسابات دخول فعلية في Supabase Auth + `admin_profiles` (مع حساب المدير الأصلي: 11 ملفًا).
- ✅ شُغّلت المهام العشر على البيانات الحقيقية وسُجّلت النتائج في `team_runs` وأنشأت تنبيهات في `notifications`.
- ✅ **تحديثات فعلية مطبّقة على الموقع**: 21 بيانات وصفية (Meta)، 11 صورة مشاركة (OG)، 16 نصًا بديلًا (Alt)، وملخص أداء المحتوى.
- ✅ **جدولة تلقائية ساعية**: المهمة `AquaVision Team Hourly` مسجّلة في Windows وتعمل (`LastTaskResult=0`).
- ✅ الأدوات المحلية مرتبطة وتعمل: Agent-Reach، Impeccable، MemPalace، three.js، n8n-mcp.
- ⏳ متبقٍ للربط الخارجي: `N8N_WEBHOOK_URL` و`OPENCLAW_GATEWAY_URL`، وتغيير كلمة مرور حسابات الموظفين بعد أول دخول.

## ما الذي يلزم لتكون «الشغل الفعلي» كاملًا؟
- رفع 18 منتجًا منشورًا بلا صورة (تحتاج صورًا حقيقية؛ لا يخترع الفريق صورًا) و3 منتجات بلا وصف لاستكمال `meta_description`.
- تثبيت خادم `n8n` وربط Webhook، وتفعيل بوابة OpenClaw عند توفر قنوات التواصل.
- توسيع الصلاحيات الدقيقة لكل قسم داخل RBAC واستبدال `@aquavision.local` ببريد فعلي لكل موظف.
