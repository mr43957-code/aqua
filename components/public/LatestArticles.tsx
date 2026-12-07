// components/public/LatestArticles.tsx
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpLeft, Clock } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';
import { isOptimizableImage } from '@/lib/catalog';

type Article = {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  cover_image_url?: string | null;
  reading_time?: number | null;
  published_at?: string | null;
  category?: { name?: string | null; slug?: string | null } | null;
};

export default function LatestArticles({ articles }: { articles: Article[] }) {
  if (!articles.length) return null;

  return (
    <section className="section-pad bg-water">
      <div className="shell">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <SectionEyebrow number="11" label="مركز المعرفة" />
            <h2 className="display-lg mt-6 max-w-[14ch] text-navy-900">
              مقالات <span className="text-primary-600">من خبرائنا</span>
            </h2>
          </div>
          <Link href="/blog" className="btn btn-outline self-start sm:self-auto">
            كل المقالات
            <ArrowUpLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {articles.slice(0, 3).map((article) => (
            <article key={article.id} className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-navy-900/[0.07] bg-white transition hover:-translate-y-1 hover:shadow-float">
              <Link href={`/blog/${article.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-water">
                {article.cover_image_url ? (
                  <Image
                    src={article.cover_image_url}
                    alt={article.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                    unoptimized={!isOptimizableImage(article.cover_image_url)}
                  />
                ) : (
                  <div className="absolute inset-0 bg-[linear-gradient(135deg,#effcfd,#e9dcc3)]" />
                )}
                {article.category?.name && (
                  <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold text-navy-900 backdrop-blur">
                    {article.category.name}
                  </span>
                )}
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-3 text-[10px] text-muted">
                  {article.reading_time ? (
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {article.reading_time} دقائق</span>
                  ) : null}
                  {article.published_at && (
                    <span>{new Intl.DateTimeFormat('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(article.published_at))}</span>
                  )}
                </div>
                <Link href={`/blog/${article.slug}`}>
                  <h3 className="mt-2 line-clamp-2 font-display text-lg font-bold leading-7 text-navy-900 transition group-hover:text-primary-700">
                    {article.title}
                  </h3>
                </Link>
                {article.excerpt && <p className="mt-2 line-clamp-3 text-xs leading-6 text-muted">{article.excerpt}</p>}
                <Link href={`/blog/${article.slug}`} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-bold text-primary-700">
                  اقرأ المقال <ArrowUpLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
