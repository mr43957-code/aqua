// app/projects/[slug]/page.tsx
import { createPublicClient, createAdminClient } from '@/lib/supabase/server';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import ProjectGallery from '@/components/public/ProjectGallery';
import JsonLd from '@/components/public/JsonLd';
import { formatDateShort } from '@/lib/utils/helpers';
import { projectGallery, isOptimizableImage } from '@/lib/catalog';
import { projectInquiryLink } from '@/lib/public-links';
import { ArrowUpLeft, Calendar, Layers, MapPin, User } from 'lucide-react';
import { StatusBadge } from '@/components/ui/Badge';

type Props = { params: Promise<{ slug: string }> };

const getProject = cache(async (slug: string) => {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('projects')
      .select('*, service:services(id, title, slug)')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();
    return data;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProject(slug);
  if (!p) return {};
  return {
    title: p.meta_title || p.title,
    description: p.meta_description || p.description || undefined,
    alternates: { canonical: `/projects/${p.slug}` },
    openGraph: {
      title: p.meta_title || p.title,
      description: p.meta_description || p.description || undefined,
      url: `/projects/${p.slug}`,
      type: 'article',
      images: p.cover_image_url ? [{ url: p.cover_image_url, alt: p.title }] : [],
    },
    twitter: { card: 'summary_large_image', images: p.cover_image_url ? [p.cover_image_url] : [] },
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  void (async () => {
    try {
      await createAdminClient().from('projects').update({ views_count: (project.views_count ?? 0) + 1 }).eq('id', project.id);
    } catch {}
  })();

  const gallery = projectGallery(project);
  const tags: string[] = Array.isArray(project.tags) ? project.tags.filter((t: unknown): t is string => typeof t === 'string') : [];

  let related: any[] = [];
  try {
    const supabase = createPublicClient();
    let q = supabase
      .from('projects')
      .select('id,title,slug,location,cover_image_url,gallery,service:services(title)')
      .eq('is_published', true)
      .neq('id', project.id);
    if (project.service_id) q = q.eq('service_id', project.service_id);
    const { data } = await q.order('created_at', { ascending: false }).limit(3);
    related = data ?? [];
    if (related.length < 3) {
      const { data: fallback } = await supabase
        .from('projects')
        .select('id,title,slug,location,cover_image_url,gallery,service:services(title)')
        .eq('is_published', true)
        .neq('id', project.id)
        .order('created_at', { ascending: false })
        .limit(3);
      const seen = new Set(related.map((r) => r.id));
      for (const row of fallback ?? []) {
        if (related.length >= 3) break;
        if (!seen.has(row.id)) related.push(row);
      }
    }
  } catch {}

  const projectLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    description: project.description || undefined,
    image: gallery.length ? gallery : undefined,
    url: `/projects/${project.slug}`,
    locationCreated: project.location || undefined,
    dateCreated: project.completion_date || project.start_date || undefined,
    about: project.service?.title || undefined,
    keywords: tags.join(', ') || undefined,
  };

  const facts = [
    { icon: MapPin, label: 'الموقع', value: project.location },
    { icon: Layers, label: 'نوع المشروع', value: project.service?.title },
    { icon: Calendar, label: 'تاريخ الإنجاز', value: project.completion_date ? formatDateShort(project.completion_date) : null },
    { icon: User, label: 'العميل', value: project.client_name },
  ].filter((fact) => fact.value);

  return (
    <PublicLayout>
      <JsonLd data={projectLd} />
      <Breadcrumbs crumbs={[{ label: 'المشاريع', href: '/projects' }, { label: project.title }]} />

      <section className="bg-navy-950 pb-14 pt-10 text-white">
        <div className="shell">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <Link href="/projects" className="rounded-full border border-white/20 px-3 py-1.5 text-white/70 hover:text-white">المشاريع</Link>
            {project.service && (
              <Link href={`/projects?service=${project.service.slug || project.service.id}`} className="rounded-full bg-white/10 px-3 py-1.5 text-white/90 hover:bg-white/15">
                {project.service.title}
              </Link>
            )}
            <StatusBadge status={project.status} />
          </div>

          <h1 className="display-lg mt-5 max-w-4xl text-white">{project.title}</h1>
          {project.description && <p className="mt-4 max-w-3xl text-sm leading-8 text-white/65 sm:text-base">{project.description}</p>}

          {facts.length > 0 && (
            <dl className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                  <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-white/45">
                    <Icon className="h-3.5 w-3.5 text-primary-300" /> {label}
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold text-white">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <section className="section-pad-sm bg-water">
        <div className="shell grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="space-y-8">
            <ProjectGallery
              images={gallery}
              title={project.title}
              before={project.before_image_url}
              after={project.after_image_url}
            />

            {(project.content || project.description) && (
              <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-navy-900">تفاصيل المشروع</h2>
                <div className="mt-4 whitespace-pre-line text-sm leading-8 text-navy-900/75">
                  {project.content || project.description}
                </div>
              </div>
            )}

            {tags.length > 0 && (
              <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6">
                <h2 className="text-lg font-bold text-navy-900">الأنظمة والخدمات المنفذة</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Link key={tag} href={`/projects?tag=${encodeURIComponent(tag)}`} className="rounded-full bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-100">
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {project.video_url && (
              <div className="aspect-video overflow-hidden rounded-2xl bg-navy-950 shadow-float">
                <video src={project.video_url} controls className="h-full w-full" preload="metadata" />
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl bg-primary-600 p-6 text-white">
              <h2 className="text-lg font-bold">لديك مشروع مشابه؟</h2>
              <p className="mt-2 text-sm leading-7 text-primary-50/85">اطلب زيارة أو عرض سعر مبدئي، وسنساعدك في تحديد النطاق والتكلفة.</p>
              <Link href="/quote" className="btn btn-light mt-4 w-full">طلب عرض سعر</Link>
              <a
                href={projectInquiryLink(project.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-light mt-2 w-full"
              >
                واتساب
              </a>
            </div>

            {related.length > 0 && (
              <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-5">
                <h2 className="text-sm font-bold text-navy-900">مشاريع أخرى</h2>
                <div className="mt-3 space-y-3">
                  {related.map((row) => (
                    <Link key={row.id} href={`/projects/${row.slug}`} className="group flex items-center gap-3">
                      <div className="relative h-14 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-navy-950">
                        {row.cover_image_url ? (
                          <Image
                            src={row.cover_image_url}
                            alt={row.title}
                            fill
                            sizes="64px"
                            className="object-cover transition group-hover:scale-105"
                            unoptimized={!isOptimizableImage(row.cover_image_url)}
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-xs font-bold leading-5 text-navy-900 group-hover:text-primary-700">{row.title}</p>
                        {row.location && <p className="mt-0.5 text-[10px] text-muted">{row.location}</p>}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline">
              <ArrowUpLeft className="h-4 w-4" /> العودة للمشاريع
            </Link>
          </aside>
        </div>
      </section>
    </PublicLayout>
  );
}
