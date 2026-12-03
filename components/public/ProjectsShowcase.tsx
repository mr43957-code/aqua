import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpLeft, FolderOpen, MapPin, Waves } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';
import EmptyState from './EmptyState';

type Project = {
  id: string;
  title: string;
  slug: string;
  location?: string | null;
  cover_image_url?: string | null;
  tags?: string[] | null;
  service?: { title?: string | null } | null;
};

function ProjectCard({ project, large = false }: { project: Project; large?: boolean }) {
  const tag = project.tags?.[0] || project.service?.title || 'مشروع';

  return (
    <Link
      href={`/projects/${project.slug}`}
      className={`group relative block overflow-hidden rounded-[1.7rem] bg-navy-900 ${large ? 'min-h-[380px] sm:min-h-[470px]' : 'min-h-[300px] sm:min-h-[360px]'}`}
    >
      {project.cover_image_url ? (
        <Image
          src={project.cover_image_url}
          alt={project.title}
          fill
          sizes={large ? '(max-width: 1024px) 100vw, 58vw' : '(max-width: 1024px) 100vw, 42vw'}
          className="object-cover transition duration-[1200ms] ease-out group-hover:scale-[1.045]"
        />
      ) : (
        <div className="absolute inset-0 bg-[linear-gradient(145deg,#0d6570,#06283d_55%,#041b2a)]">
          <div className="absolute inset-0 flex items-center justify-center text-white/10">
            <Waves className="h-24 w-24" />
          </div>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/15 to-transparent" />
      <div className="absolute right-4 top-4 z-10 rounded-full border border-white/20 bg-navy-950/25 px-3 py-1.5 text-[10px] font-semibold text-white/85 backdrop-blur-md">
        {tag}
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className={`font-display font-bold leading-tight text-white ${large ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>{project.title}</h3>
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
      </div>
    </Link>
  );
}

export default function ProjectsShowcase({ projects }: { projects: Project[] }) {
  return (
    <section id="projects" className="section-pad bg-white">
      <div className="shell">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <SectionEyebrow number="04" label="أعمالنا" />
            <h2 className="display-lg mt-6 max-w-[14ch] text-navy-900">
              مشاريع <span className="text-primary-600">نفتخر بها</span>
            </h2>
          </div>
          <Link href="/projects" className="btn btn-outline self-start sm:self-auto">
            كل المشاريع
            <ArrowUpLeft className="h-4 w-4" />
          </Link>
        </div>

        {projects.length > 0 ? (
          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            {projects.slice(0, 3).map((project, i) => (
              <div key={project.id} className={i === 0 ? 'lg:col-span-7' : 'lg:col-span-5'}>
                <ProjectCard project={project} large={i === 0} />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-10">
            <EmptyState
              icon={FolderOpen}
              title="نستعد لمشاركة أعمالنا القادمة"
              description="سيظهر هنا أحدث المشاريع فور نشرها. في هذه الأثناء يمكننا مساعدتك في تصور مشروعك."
              actionLabel="تحدث معنا عن مشروعك"
              actionHref="/quote"
            />
          </div>
        )}
      </div>
    </section>
  );
}
