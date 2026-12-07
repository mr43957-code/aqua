// app/projects/page.tsx
import { getProjectsPageData } from '@/lib/actions/public-data';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import JsonLd from '@/components/public/JsonLd';
import EmptyState from '@/components/public/EmptyState';
import { ArrowUpLeft, FolderOpen, Images, MapPin, Waves } from 'lucide-react';
import { PROJECT_SORTS, collectProjectTags, isOptimizableImage, withQuery } from '@/lib/catalog';

export const metadata: Metadata = {
  alternates: { canonical: '/projects' },
  title: 'مشاريعنا',
  description: 'تصفح أحدث مشاريع أكوا فيجن في إنشاء وتجهيز حمامات السباحة وشبكات المياه للفلل والمنتجعات والمنشآت التجارية.',
};

type ProjectSearchParams = {
  service?: string | string[];
  tag?: string | string[];
  q?: string | string[];
  sort?: string | string[];
  page?: string | string[];
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<ProjectSearchParams> }) {
  const raw = await searchParams;
  const sp = {
    service: first(raw.service),
    tag: first(raw.tag),
    q: first(raw.q),
    sort: first(raw.sort),
    page: first(raw.page),
  };

  let data;
  try {
    data = await getProjectsPageData(sp);
  } catch {
    data = {
      projects: [] as any[],
      services: [] as any[],
      tags: [] as any[],
      total: 0,
      page: 1,
      pageSize: 9,
      totalPages: 1,
    };
  }

  const { projects, services, total, page, totalPages } = data;
  const tags = collectProjectTags(data.tags ?? []);
  const currentService = services.find((s: any) => s.id === sp.service || s.slug === sp.service);
  const hasFilters = Boolean(sp.service || sp.tag || sp.q || (sp.sort && sp.sort !== 'newest'));

  const baseParams = { service: sp.service, tag: sp.tag, q: sp.q, sort: sp.sort };
  const filterHref = (patch: Record<string, string | undefined>) => withQuery('/projects', { ...baseParams, ...patch, page: undefined });
  const pageHref = (p: number) => withQuery('/projects', { ...baseParams, page: p > 1 ? p : undefined });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'معرض مشاريع أكوا فيجن',
    numberOfItems: total,
    itemListElement: projects.map((project: any, index: number) => ({
      '@type': 'ListItem',
      position: (page - 1) * data.pageSize + index + 1,
      name: project.title,
      url: `/projects/${project.slug}`,
    })),
  };

  return (
    <PublicLayout>
      <JsonLd data={jsonLd} />
      <Breadcrumbs crumbs={[{ label: 'المشاريع' }]} />
      <PageHero
        title="معرض مشاريعنا"
        subtitle={total ? `${total} مشروع منشور من أعمالنا` : 'نستعد لمشاركة أعمالنا القادمة'}
        pageKey="projects"
      />

      <section className="section-pad-sm bg-water">
        <div className="shell">
          <div className="mb-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={filterHref({ service: undefined, tag: undefined })}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  !currentService && !sp.tag
                    ? 'bg-navy-900 text-white'
                    : 'border border-navy-900/10 bg-white text-navy-900/65 hover:border-primary-300'
                }`}
              >
                الكل
              </Link>
              {services.map((service: any) => (
                <Link
                  key={service.id}
                  href={filterHref({ service: service.slug || service.id, tag: undefined })}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    currentService?.id === service.id
                      ? 'bg-navy-900 text-white'
                      : 'border border-navy-900/10 bg-white text-navy-900/65 hover:border-primary-300'
                  }`}
                >
                  {service.title}
                </Link>
              ))}
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-muted">الوسوم:</span>
                {tags.slice(0, 12).map(({ tag, count }) => (
                  <Link
                    key={tag}
                    href={filterHref({ tag: sp.tag === tag ? undefined : tag })}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                      sp.tag === tag ? 'bg-primary-600 text-white' : 'bg-white text-navy-900/65 hover:text-primary-700'
                    }`}
                  >
                    {tag} <span className="opacity-60">({count})</span>
                  </Link>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <form action="/projects" method="GET" className="flex flex-1 gap-2" role="search">
                <input
                  name="q"
                  defaultValue={sp.q}
                  placeholder="ابحث باسم المشروع أو الموقع..."
                  className="field"
                  aria-label="البحث في المشاريع"
                />
                {sp.service && <input type="hidden" name="service" value={sp.service} />}
                {sp.tag && <input type="hidden" name="tag" value={sp.tag} />}
                {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
                <button type="submit" className="btn btn-dark min-h-0 px-4 py-2 text-sm">بحث</button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {PROJECT_SORTS.map((option) => (
                  <Link
                    key={option.value}
                    href={filterHref({ sort: option.value === 'newest' ? undefined : option.value })}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                      (sp.sort ?? 'newest') === option.value
                        ? 'bg-navy-900 text-white'
                        : 'border border-navy-900/10 bg-white text-navy-900/65 hover:border-primary-300'
                    }`}
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            </div>

            {hasFilters && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {currentService && <span className="rounded-full bg-navy-900 px-3 py-1.5 font-semibold text-white">{currentService.title}</span>}
                {sp.tag && <span className="rounded-full bg-primary-600 px-3 py-1.5 font-semibold text-white">{sp.tag}</span>}
                {sp.q && <span className="rounded-full bg-white px-3 py-1.5 font-semibold text-navy-900">بحث: {sp.q}</span>}
                <Link href="/projects" className="font-semibold text-red-600 hover:underline">مسح الكل</Link>
              </div>
            )}
          </div>

          <h2 className="sr-only">مشاريعنا</h2>

          {projects.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project: any) => {
                const images = Array.isArray(project.gallery) ? project.gallery.length : 0;
                return (
                  <Link
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    className="group relative block min-h-[350px] overflow-hidden rounded-[1.6rem] bg-navy-900 shadow-soft"
                  >
                    {project.cover_image_url ? (
                      <Image
                        src={project.cover_image_url}
                        alt={project.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition duration-[1100ms] ease-out group-hover:scale-105"
                        unoptimized={!isOptimizableImage(project.cover_image_url)}
                      />
                    ) : (
                      <div className="absolute inset-0 bg-[linear-gradient(145deg,#0d6570,#06283d_55%,#041b2a)]">
                        <div className="absolute inset-0 flex items-center justify-center text-white/10">
                          <Waves className="h-20 w-20" />
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/92 via-navy-950/15 to-transparent" />

                    <div className="absolute right-4 top-4 flex flex-wrap gap-1.5">
                      {[project.tags?.[0] || project.service?.title].filter(Boolean).map((tag: string) => (
                        <span key={tag} className="rounded-full border border-white/20 bg-navy-950/25 px-3 py-1.5 text-[10px] font-semibold text-white/85 backdrop-blur-md">
                          {tag}
                        </span>
                      ))}
                      {project.is_featured && (
                        <span className="rounded-full bg-sand-200 px-3 py-1.5 text-[10px] font-bold text-navy-900">مميز</span>
                      )}
                    </div>

                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5">
                      <div>
                        <h3 className="font-display text-xl font-bold leading-tight text-white">{project.title}</h3>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
                          {project.location && (
                            <span className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-primary-300" />
                              {project.location}
                            </span>
                          )}
                          {images > 0 && (
                            <span className="flex items-center gap-1.5">
                              <Images className="h-3.5 w-3.5 text-primary-300" />
                              {images} صورة
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition group-hover:border-primary-400 group-hover:bg-primary-500">
                        <ArrowUpLeft className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={FolderOpen}
              title="لا توجد مشاريع منشورة بعد"
              description="سيظهر هنا كل مشروع بمجرد نشره من لوحة الإدارة. يمكننا مساعدتك في تصور مشروعك القادم."
              actionLabel="تحدث معنا عن مشروعك"
              actionHref="/quote"
            />
          )}

          {totalPages > 1 && (
            <nav className="mt-9 flex flex-wrap items-center justify-center gap-2" aria-label="صفحات المشاريع">
              <Link
                href={pageHref(page - 1)}
                aria-disabled={page <= 1}
                className={`rounded-full border px-4 py-2 text-xs font-semibold ${
                  page <= 1 ? 'pointer-events-none border-navy-900/5 text-muted/40' : 'border-navy-900/10 bg-white text-navy-900 hover:border-primary-300'
                }`}
              >
                السابق
              </Link>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                .map((p, index, list) => (
                  <span key={p} className="flex items-center gap-2">
                    {index > 0 && p - list[index - 1] > 1 && <span className="text-xs text-muted">…</span>}
                    <Link
                      href={pageHref(p)}
                      aria-current={p === page ? 'page' : undefined}
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                        p === page ? 'bg-primary-600 text-white' : 'border border-navy-900/10 bg-white text-navy-900 hover:border-primary-300'
                      }`}
                    >
                      {p}
                    </Link>
                  </span>
                ))}
              <Link
                href={pageHref(page + 1)}
                aria-disabled={page >= totalPages}
                className={`rounded-full border px-4 py-2 text-xs font-semibold ${
                  page >= totalPages ? 'pointer-events-none border-navy-900/5 text-muted/40' : 'border-navy-900/10 bg-white text-navy-900 hover:border-primary-300'
                }`}
              >
                التالي
              </Link>
            </nav>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
