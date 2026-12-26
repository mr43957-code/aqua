// components/admin/TeamContentClient.tsx — عرض واعتماد حزمة المحتوى التي أعدّها الفريق
'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Copy, RefreshCw, CheckCircle2, FileText, Clapperboard, Share2, MessagesSquare, ExternalLink } from 'lucide-react';
import { publishArticleDraftAction, regenerateContentPackAction } from '@/app/admin/team/actions';
import type { ContentPack } from '@/lib/team/content';

const PLATFORM_LABELS: Record<string, string> = {
  instagram: 'إنستغرام',
  facebook: 'فيسبوك',
  x: 'إكس (تويتر)',
};

function copyText(value: string, label: string) {
  navigator.clipboard?.writeText(value).then(
    () => toast.success(`تم نسخ ${label}`),
    () => toast.error('تعذّر النسخ')
  );
}

export default function TeamContentClient({
  pack,
  drafts,
}: {
  pack: ContentPack | null;
  drafts: { slug: string; title: string; isPublished: boolean; createdAt: string }[];
}) {
  const [pending, startTransition] = useTransition();
  const [busySlug, setBusySlug] = useState<string | null>(null);

  const regenerate = () => {
    startTransition(async () => {
      try {
        const res = await regenerateContentPackAction();
        toast.success(`تم تحديث الحزمة: ${res.posts} منشورًا، ${res.tiktok} تيك توك`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'تعذّر التحديث');
      }
    });
  };

  const publish = (slug: string) => {
    setBusySlug(slug);
    startTransition(async () => {
      try {
        await publishArticleDraftAction(slug);
        toast.success('تم اعتماد المسودة ونشرها');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'تعذّر النشر');
      } finally {
        setBusySlug(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-l from-primary-800 to-primary-600 text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">حزمة المحتوى الجاهزة</h2>
          <p className="text-sm text-primary-100 mt-1">
            أعدّها فريق التسويق والباحث من الخدمات والمنتجات والمقالات الحقيقية على الموقع، وراجعها المدير الفني. المسوّدات لا تُنشر إلا باعتمادك.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/team-chat" className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-bold text-sm px-4 py-2.5 rounded-xl">
            <MessagesSquare className="w-4 h-4" /> شات الفريق
          </Link>
          <Link href="/admin/team" className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-bold text-sm px-4 py-2.5 rounded-xl">
            <ExternalLink className="w-4 h-4" /> لوحة الموظفين
          </Link>
          <button type="button" disabled={pending} onClick={regenerate} className="inline-flex items-center gap-2 bg-white text-primary-800 font-bold text-sm px-5 py-2.5 rounded-xl disabled:opacity-60">
            <RefreshCw className={`w-4 h-4 ${pending ? 'animate-spin' : ''}`} /> تحديث الحزمة
          </button>
        </div>
      </div>

      {!pack ? (
        <div className="bg-white rounded-2xl border p-8 text-center text-sm text-gray-500">
          لم تُجهَّز حزمة بعد. شغّل مهمة «نورا التسويق» من لوحة الموظفين أو اضغط «تحديث الحزمة».
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Share2 className="w-5 h-5 text-primary-700" /> منشورات السوشيال ميديا ({pack.posts?.length ?? 0})
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(pack.posts ?? []).map((post, i) => {
                const full = `${post.caption}\n\n${post.hashtags.join(' ')}`;
                return (
                  <article key={`${post.platform}-${i}`} className="bg-white rounded-2xl border p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary-50 text-primary-800">
                          {PLATFORM_LABELS[post.platform] || post.platform}
                        </span>
                        <h4 className="font-bold text-sm mt-2">{post.title}</h4>
                      </div>
                      <button type="button" onClick={() => copyText(full, 'النص')} className="inline-flex items-center gap-1 text-xs border rounded-lg px-3 py-1.5 hover:bg-gray-50">
                        <Copy className="w-3.5 h-3.5" /> نسخ
                      </button>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-line leading-7">{post.caption}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {post.hashtags.map((tag) => (
                        <span key={tag} className="text-xs text-primary-700 bg-primary-50 rounded-md px-2 py-0.5">{tag}</span>
                      ))}
                    </div>
                    <div className="text-xs text-gray-500 flex items-center justify-between pt-2 border-t">
                      <span>المصدر: {post.sourceType} — <Link href={post.link} className="text-primary-700 hover:underline">{post.sourceName}</Link></span>
                      <span className="rounded bg-amber-50 text-amber-800 px-2 py-0.5">مسودة</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Clapperboard className="w-5 h-5 text-primary-700" /> سيناريوهات تيك توك ({pack.tiktok?.length ?? 0})
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(pack.tiktok ?? []).map((clip, i) => (
                <article key={`${clip.title}-${i}`} className="bg-white rounded-2xl border p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm">{clip.title}</h4>
                      <p className="text-xs text-gray-500">مدة {clip.durationSec} ثانية • المصدر: {clip.sourceType}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`${clip.hook}\n\n${clip.scenes.map((s) => `[${s.sec}] ${s.onScreen} — ${s.voiceover}`).join('\n')}\n\n${clip.cta}\n\n${clip.hashtags.join(' ')}`, 'السيناريو')}
                      className="inline-flex items-center gap-1 text-xs border rounded-lg px-3 py-1.5 hover:bg-gray-50"
                    >
                      <Copy className="w-3.5 h-3.5" /> نسخ
                    </button>
                  </div>
                  <div className="rounded-xl bg-primary-50/70 p-3 text-sm font-semibold text-primary-900">{clip.hook}</div>
                  <div className="space-y-2">
                    {clip.scenes.map((scene) => (
                      <div key={scene.sec} className="grid grid-cols-[55px_1fr] gap-2 text-xs border-b pb-2 last:border-0">
                        <span className="font-bold text-primary-700">{scene.sec}ث</span>
                        <div>
                          <div className="font-semibold">{scene.onScreen}</div>
                          <div className="text-gray-600">{scene.voiceover}</div>
                          <div className="text-gray-400">مشهد: {scene.visual}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-gray-600">دعوة للإجراء: {clip.cta}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {clip.hashtags.map((tag) => (
                      <span key={tag} className="text-xs text-primary-700 bg-primary-50 rounded-md px-2 py-0.5">{tag}</span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <FileText className="w-5 h-5 text-primary-700" /> مسوّدات المقالات ({drafts.length})
        </h3>
        {drafts.length === 0 ? (
          <div className="bg-white rounded-2xl border p-6 text-sm text-gray-500">لا توجد مسوّدات بعد.</div>
        ) : (
          <div className="bg-white rounded-2xl border divide-y">
            {drafts.map((d) => (
              <div key={d.slug} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm">{d.title}</div>
                  <div className="text-xs text-gray-500" dir="ltr">{d.slug}</div>
                </div>
                {d.isPublished ? (
                  <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 rounded-lg px-3 py-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> منشور
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => publish(d.slug)}
                    className="text-xs font-bold text-white bg-primary-700 hover:bg-primary-800 rounded-lg px-4 py-2 disabled:opacity-60"
                  >
                    {busySlug === d.slug ? 'جارٍ النشر...' : 'اعتماد ونشر'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
