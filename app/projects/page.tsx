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
import { ArrowUpLeft, FolderOpen, MapPin, Waves } from 'lucide-react';

export const metadata: Metadata = {
  alternates: { canonical: '/projects' },
  title: 'مشاريعنا',
  description: 'تصفح أحدث مشاريع أكوا فيجن في إنشاء وتجهيز حمامات السباحة وشبكات المياه للفلل والمنتجعات والمنشآت التجارية.',
};

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const sp = await searchParams;
  let projects: any[] = [];
  let services: any[] = [];
  try {
    const data = await getProjectsPageData(sp.service);
    projects = data.projects;
    services = data.services;
  } catch {}

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'معرض مشاريعنا',
    itemListElement: projects.map((project, index) => ({
      '@type': 'ListItem',
      position: index + 1,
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
        subtitle={projects.length ? `${projects.length} مشروع منشور من أعمالنا` : 'نستعد لمشاركة أعمالنا القادمة'}
        pageKey="projects"
      />

      <section className="section-pad-sm bg-water">
        <div className="shell">
          {services.length > 1 && (
            <div className="mb-10 flex flex-wrap gap-2">
              <Link
                href="/projects"
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  !sp.service
                    ? 'bg-navy-900 text-white'
                    : 'border border-navy-900/10 bg-white text-navy-900/65 hover:border-primary-300 hover:text-primary-700'
                }`}
              >
                الكل
              </Link>
              {services.map((service) => (
                <Link
                  key={service.id}
                  href={`/projects?service=${service.id}`}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    sp.service === service.id
                      ? 'bg-navy-900 text-white'
                      : 'border border-navy-900/10 bg-white text-navy-900/65 hover:border-primary-300 hover:text-primary-700'
                  }`}
                >
                  {service.title}
                </Link>
              ))}
            </div>
          )}

          <h2 className="sr-only">مشاريعنا</h2>

          {projects.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  className="group relative block min-h-[330px] overflow-hidden rounded-[1.6rem] bg-navy-900 shadow-soft"
                >
                  {project.cover_image_url ? (
                    <Image
                      src={project.cover_image_url}
                      alt={project.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-[1100ms] ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-[linear-gradient(145deg,#0d6570,#06283d_55%,#041b2a)]">
                      <div className="absolute inset-0 flex items-center justify-center text-white/10">
                        <Waves className="h-20 w-20" />
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/10 to-transparent" />
                  {project.tags?.[0] && (
                    <span className="absolute right-4 top-4 rounded-full border border-white/20 bg-navy-950/25 px-3 py-1.5 text-[10px] font-semibold text-white/85 backdrop-blur-md">
                      {project.tags[0]}
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5">
                    <div>
                      <h3 className="font-display text-xl font-bold leading-tight text-white">{project.title}</h3>
                      {project.location && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-white/60">
                          <MapPin className="h-3.5 w-3.5 text-primary-300" />
                          {project.location}
                        </p>
                      )}
                    </div>
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition group-hover:border-primary-400 group-hover:bg-primary-500">
                      <ArrowUpLeft className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FolderOpen}
              title="مساحة المشاريع جاهزة"
              description="سيظهر هنا أحدث المشاريع فور نشرها. في هذه الأثناء يمكننا مساعدتك في تصور مشروعك القادم."
              actionLabel="تحدث معنا عن مشروعك"
              actionHref="/quote"
            />
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
