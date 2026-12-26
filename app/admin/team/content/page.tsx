// app/admin/team/content/page.tsx — حزمة السوشيال ميديا وتيك توك التي أعدّها الفريق
import TopBar from '@/components/admin/TopBar';
import TeamContentClient from '@/components/admin/TeamContentClient';
import { createAdminClient } from '@/lib/supabase/server';
import type { ContentPack } from '@/lib/team/content';

export const dynamic = 'force-dynamic';

export default async function AdminTeamContentPage() {
  const admin = createAdminClient();
  const [settingsRes, articlesRes] = await Promise.all([
    admin.from('site_settings').select('value_json').eq('key', 'team_social_content').maybeSingle(),
    admin.from('articles').select('slug, title, is_published, created_at').like('slug', 'aqua-draft-%').order('created_at', { ascending: false }),
  ]);
  const pack = (settingsRes.data?.value_json as ContentPack | null) ?? null;
  const drafts = (articlesRes.data ?? []).map((a) => ({
    slug: String(a.slug),
    title: String(a.title),
    isPublished: a.is_published === true,
    createdAt: String(a.created_at ?? ''),
  }));

  return (
    <>
      <TopBar title="محتوى السوشيال والتيك توك" />
      <div className="p-6">
        <TeamContentClient pack={pack} drafts={drafts} />
      </div>
    </>
  );
}
