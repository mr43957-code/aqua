// lib/team/content.ts — إنشاء محتوى فعلي للسوشيال ميديا وتيك توك ومسوّدات مقالات
// كل المحتوى مشتق من بيانات الموقع الحقيقية (لا اختراع لأسعار أو وعود) ويُحفظ كمسوّدات للمراجعة
import type { createAdminClient } from '@/lib/supabase/server';
import { buildMetaDescription, buildMetaTitle, truncate, type Row } from '@/lib/team/autofix';

type AdminClient = ReturnType<typeof createAdminClient>;

export interface SocialPost {
  platform: 'instagram' | 'facebook' | 'x';
  title: string;
  caption: string;
  hashtags: string[];
  cta: string;
  link: string;
  sourceType: string;
  sourceName: string;
  status: 'draft';
}

export interface TikTokScript {
  title: string;
  durationSec: number;
  hook: string;
  scenes: { sec: string; visual: string; onScreen: string; voiceover: string }[];
  cta: string;
  hashtags: string[];
  link: string;
  sourceType: string;
  sourceName: string;
  status: 'draft';
}

export interface ContentPack {
  generatedAt: string;
  posts: SocialPost[];
  tiktok: TikTokScript[];
  drafts: { slug: string; title: string; sourceService: string }[];
}

function text(row: Row, key: string): string {
  return typeof row[key] === 'string' ? (row[key] as string) : '';
}

function hashtagsFor(title: string): string[] {
  const tags = ['#AquaVision', '#حمامات_السباحة', '#مصر'];
  const lower = title.toLowerCase();
  if (/مضخ|pump|طلمب/.test(lower)) tags.push('#مضخات_سباحة', '#توريد_معدات');
  if (/فلتر|filter|تنقي|معالج/.test(lower)) tags.push('#فلترة_المياه', '#نظافة_المسبح');
  if (/صيان/.test(lower)) tags.push('#صيانة_مسابح');
  if (/تصميم|إنشا|انشا/.test(lower)) tags.push('#تصميم_مسبح', '#تشطيبات');
  if (/إضاء|LED|led/.test(lower)) tags.push('#إضاءة_مسابح');
  if (/فرش|كنس|مكنس/.test(lower)) tags.push('#أدوات_تنظيف');
  return Array.from(new Set(tags)).slice(0, 7);
}

function buildCaption(name: string, desc: string, cta: string): string {
  const clean = truncate(desc, 150);
  return `${name}\n\n${clean || 'حلول متكاملة لمسابح السباحة من التصميم حتى التشغيل.'}\n\n${cta}`;
}

function buildTikTok(name: string, desc: string, link: string, sourceType: string): TikTokScript {
  const short = truncate(desc, 110) || 'حلول احترافية لمسابح السباحة';
  return {
    title: `تيك توك: ${name}`,
    durationSec: 30,
    hook: `هل تبحث عن ${name}؟ شاهد الحل في 30 ثانية 👇`,
    scenes: [
      { sec: '0-3', visual: 'لقطة سريعة للمسبح أو المنتج مع انتقال حاد', onScreen: name, voiceover: `هل تبحث عن ${name}؟` },
      { sec: '3-10', visual: 'عرض التفاصيل/التركيب من زاوية قريبة', onScreen: 'التفاصيل تفرق', voiceover: short },
      { sec: '10-22', visual: 'لقطة قبل/بعد أو تجربة تشغيل فعلية', onScreen: 'تنفيذ احترافي', voiceover: 'نعتني بكل خطوة من المعاينة حتى التسليم والصيانة.' },
      { sec: '22-30', visual: 'شعار Aqua Vision + رقم التواصل', onScreen: 'اطلب عرض سعر الآن', voiceover: 'تواصل معنا لعرض سعر مجاني ومعاينة موقعك.' },
    ],
    cta: 'اطلب عرض سعر من الموقع أو عبر واتساب Aqua Vision',
    hashtags: [...hashtagsFor(name), '#تيك_توك', '#مسابح'],
    link,
    sourceType,
    sourceName: name,
    status: 'draft',
  };
}

/** يولّد حزمة محتوى سوشيال/تيكتوك ويحفظها في site_settings، وينشئ مسوّدات مقالات من الخدمات. */
export async function generateContentPack(admin: AdminClient): Promise<ContentPack> {
  const [servicesRes, productsRes, articlesRes] = await Promise.all([
    admin.from('services').select('id, title, slug, description, content, cover_image_url').eq('is_published', true),
    admin.from('products').select('id, name, slug, short_description, description, image_url').eq('is_published', true),
    admin.from('articles').select('id, title, slug, excerpt, cover_image_url').eq('is_published', true),
  ]);
  const services = (servicesRes.data ?? []) as Row[];
  const products = (productsRes.data ?? []) as Row[];
  const articles = (articlesRes.data ?? []) as Row[];

  const sources: { name: string; desc: string; link: string; type: string }[] = [
    ...services.map((r) => ({ name: text(r, 'title'), desc: text(r, 'description'), link: `/services/${text(r, 'slug')}`, type: 'خدمة' })),
    ...products.map((r) => ({ name: text(r, 'name'), desc: text(r, 'short_description') || text(r, 'description'), link: `/products/${text(r, 'slug')}`, type: 'منتج' })),
    ...articles.map((r) => ({ name: text(r, 'title'), desc: text(r, 'excerpt'), link: `/articles/${text(r, 'slug')}`, type: 'مقال' })),
  ].filter((s) => s.name);

  const platforms: SocialPost['platform'][] = ['instagram', 'facebook', 'x', 'instagram'];
  const posts: SocialPost[] = sources.slice(0, 4).map((s, i) => ({
    platform: platforms[i] || 'instagram',
    title: `منشور ${s.type}: ${s.name}`,
    caption: buildCaption(s.name, s.desc, 'اطلب عرض سعر الآن ← aqua-vision.com'),
    hashtags: hashtagsFor(s.name),
    cta: 'اطلب عرض سعر الآن ← aqua-vision.com',
    link: s.link,
    sourceType: s.type,
    sourceName: s.name,
    status: 'draft',
  }));

  const tiktokSources = [
    sources.find((s) => s.type === 'خدمة'),
    sources.find((s) => s.type === 'منتج'),
    sources.find((s) => s.type === 'مقال'),
  ].filter(Boolean) as typeof sources;
  const tiktok: TikTokScript[] = tiktokSources.slice(0, 2).map((s) => buildTikTok(s.name, s.desc, s.link, s.type));

  // مسوّدات مقالات من محتوى الخدمات الغني (غير منشورة تلقائيًا — تنتظر مراجعة المدير الفني)
  const drafts: ContentPack['drafts'] = [];
  const { data: marketingProfile } = await admin
    .from('admin_profiles')
    .select('id')
    .eq('full_name', 'نورا التسويق')
    .limit(1)
    .maybeSingle();
  const authorId = typeof marketingProfile?.id === 'string' ? marketingProfile.id : null;

  const existing = await admin.from('articles').select('slug');
  const slugs = new Set((existing.data ?? []).map((r) => text(r as Row, 'slug')));

  for (const service of services.slice(0, 2)) {
    const body = text(service, 'content');
    if (body.length < 300) continue;
    const title = `دليل عملي: ${text(service, 'title')}`;
    const slug = `aqua-draft-${text(service, 'slug')}`;
    if (slugs.has(slug)) continue;
    const excerpt = truncate(text(service, 'description'), 180);
    const { error } = await admin.from('articles').insert({
      title,
      slug,
      content: `<h2>${text(service, 'title')}</h2>\n${body}`,
      excerpt,
      cover_image_url: text(service, 'cover_image_url') || null,
      author_id: authorId,
      meta_title: buildMetaTitle(title),
      meta_description: buildMetaDescription(text(service, 'description'), body),
      is_published: false,
    });
    if (!error) {
      drafts.push({ slug, title, sourceService: text(service, 'title') });
      slugs.add(slug);
      await admin.from('activity_logs').insert({
        user_id: authorId,
        user_name: 'نورا التسويق',
        action: 'إنشاء مسودة مقال من محتوى الخدمة',
        entity_type: 'articles',
        entity_id: slug,
        entity_label: title,
        old_data: null,
        new_data: { slug, is_published: false, source_service: text(service, 'title') },
        severity: 'info',
        user_agent: 'aqua-team-content/1.0',
      });
    }
  }

  const pack: ContentPack = { generatedAt: new Date().toISOString(), posts, tiktok, drafts };
  await admin.from('site_settings').upsert({
    key: 'team_social_content',
    value: JSON.stringify(pack),
    value_json: pack,
    category: 'advanced',
    label: 'حزمة محتوى السوشيال وتيك توك',
    type: 'json',
  }, { onConflict: 'key' });

  return pack;
}

/** يراجع حزمة المحتوى ويعيد قائمة ملاحظات الجودة. */
export function reviewContentPack(pack: ContentPack): { checked: number; issues: string[] } {
  const issues: string[] = [];
  let checked = 0;
  for (const post of pack.posts) {
    checked++;
    if (!post.caption || post.caption.length < 60) issues.push(`منشور قصير: ${post.title}`);
    if (!post.hashtags.length) issues.push(`منشور بلا وسوم: ${post.title}`);
    if (!post.cta) issues.push(`منشور بلا دعوة لاتخاذ إجراء: ${post.title}`);
  }
  for (const clip of pack.tiktok) {
    checked++;
    if (!clip.hook || !clip.scenes.length) issues.push(`سيناريو تيك توك ناقص: ${clip.title}`);
    if (clip.durationSec !== 30) issues.push(`مدة غير قياسية: ${clip.title}`);
  }
  return { checked, issues };
}
