-- supabase/diagnostics/projects_health.sql
-- تشخيص قراءة فقط لمشكلة ظهور 0 مشروعات في الواجهة العامة.
-- شغّل هذا الملف في Supabase SQL Editor (لا يعدّل أي بيانات).
-- النتائج توضح إن كانت المشكلة في البيانات أم في RLS أم في الاستعلام.

-- 1) هل الجدول موجود وعدد الصفوف؟
select
  count(*) as total_projects,
  count(*) filter (where is_published) as published_projects,
  count(*) filter (where is_published and coalesce(cover_image_url, '') <> '') as published_with_cover,
  count(*) filter (where is_published and slug is null) as published_without_slug
from public.projects;

-- 2) عينة من المشروعات (كل الحالات) — لا تعرض بيانات عملاء حساسة في تقارير عامة
select id, title, slug, is_published, is_featured, service_id, created_at
from public.projects
order by created_at desc
limit 20;

-- 3) هل RLS مفعّل؟
select relname as table_name, relrowsecurity as rls_enabled, relforcerowsecurity as rls_forced
from pg_class
where oid = 'public.projects'::regclass;

-- 4) سياسات RLS الحالية على الجدول
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'projects';

-- 5) هل صلاحية anon (المستخدم العام) تسمح بالقراءة؟ (RLS قد تمنع رغم grant)
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'projects'
order by grantee, privilege_type;

-- 6) فحص سلامة الحقول المطلوبة للعرض
select id, title, slug
from public.projects
where is_published
  and (title is null or btrim(title) = '' or slug is null or btrim(slug) = '')
limit 50;

-- 7) هل توجد مشروعات مرتبطة بخدمات محذوفة؟ (service_id يبقى null عند الحذف)
select count(*) as published_with_missing_service
from public.projects p
left join public.services s on s.id = p.service_id
where p.is_published and p.service_id is not null and s.id is null;

-- ملاحظات المعالجة (بعد قراءة النتائج فقط):
-- • إذا كان published_projects = 0: لا توجد مشروعات منشورة فعلاً. انشر مشروعاً من /admin/projects
--   ولا تنشئ مشروعات وهمية.
-- • إذا كان published_projects > 0 لكن RLS مفعّل بلا سياسة SELECT لـ anon:
--   راجع 0002_rls_policies.sql وتأكد من وجود سياسة public_read_projects.
-- • إذا كانت الصفوف موجودة لكن الواجهة تعرض 0: راجع استعلام getProjectsPageData
--   وفلتر is_published/service/tag، وتحقق من كاش الصفحة (revalidate 30s).
