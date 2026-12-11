// app/en/blog/page.tsx — English blog listing
import { getBlogPageData } from '@/lib/actions/public-data';
import Link from 'next/link';
import Image from 'next/image';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import JsonLd from '@/components/public/JsonLd';
import { Clock, Tag } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Blog',
  description:
    'Articles and tips on pool maintenance, water treatment, and choosing modern equipment from the Aqua Vision team.',
  path: '/blog',
  locale: 'en',
});

export default async function EnglishBlogPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const sp = await searchParams;
  let articles: any[] = [];
  let categories: any[] = [];
  try {
    const data = await getBlogPageData(sp.category);
    articles = data.articles;
    categories = data.categories;
  } catch {}

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Aqua Vision blog',
    blogPost: articles.map((a) => ({
      '@type': 'BlogPosting',
      headline: a.title,
      url: `/en/blog/${a.slug}`,
    })),
  };

  return (
    <PublicLayout locale="en">
      <JsonLd data={jsonLd} />
      <Breadcrumbs locale="en" crumbs={[{ label: 'Blog' }]} />
      <PageHero title="Blog" subtitle="Articles and tips on swimming pools and water systems" pageKey="blog" />

      <div className="max-w-5xl mx-auto px-4 py-12">
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <Link href="/en/blog" className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${!sp.category ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              All
            </Link>
            {categories.map((c) => (
              <Link key={c.id} href={`/en/blog?category=${c.id}`}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${sp.category === c.id ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {c.name}
              </Link>
            ))}
          </div>
        )}

        {articles[0] && (
          <Link href={`/en/blog/${articles[0].slug}`}
            className="group flex flex-col lg:flex-row gap-6 bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100 hover:shadow-lg transition mb-8">
            {articles[0].cover_image_url && (
              <div className="relative lg:w-80 h-56 lg:h-auto flex-shrink-0 overflow-hidden">
                <Image src={articles[0].cover_image_url} alt={articles[0].title} fill sizes="(max-width: 1024px) 100vw, 320px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
            )}
            <div className="p-6 flex flex-col justify-center">
              {articles[0].category && (
                <span className="inline-flex items-center gap-1 text-xs text-primary-600 font-semibold bg-primary-50 px-2.5 py-1 rounded-full mb-3 w-fit">
                  <Tag className="w-3 h-3" /> {articles[0].category.name}
                </span>
              )}
              <h2 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-primary-700 transition">{articles[0].title}</h2>
              <p className="text-gray-500 text-sm line-clamp-3">{articles[0].excerpt}</p>
              {articles[0].reading_time && (
                <p className="text-xs text-gray-400 mt-3 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {articles[0].reading_time} min read
                </p>
              )}
            </div>
          </Link>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {articles.slice(1).map((a) => (
            <Link key={a.id} href={`/en/blog/${a.slug}`}
              className="group bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100 hover:shadow-md transition">
              {a.cover_image_url && (
                <div className="relative h-44 overflow-hidden">
                  <Image src={a.cover_image_url} alt={a.title} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
              )}
              <div className="p-5">
                {a.category && (
                  <span className="text-xs text-primary-600 font-semibold mb-2 block">{a.category.name}</span>
                )}
                <h3 className="font-bold text-gray-900 mb-1 group-hover:text-primary-700 transition">{a.title}</h3>
                <p className="text-xs text-gray-500 line-clamp-2">{a.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>

        {!articles.length && <p className="text-center text-gray-400 py-10">No articles published yet.</p>}
      </div>
    </PublicLayout>
  );
}
