// app/en/search/page.tsx — English site search
import { getSearchPageData } from '@/lib/actions/public-data';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Wrench, Package, FolderOpen, FileText } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Search',
  description: 'Search Aqua Vision services, products, projects and articles — results in one place.',
  path: '/search',
  index: false,
  locale: 'en',
});

export default async function EnglishSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  let services: any[] = [], products: any[] = [], projects: any[] = [], articles: any[] = [];

  if (q.length >= 2) {
    try {
      const results = await getSearchPageData(q);
      services = results.services; products = results.products;
      projects = results.projects; articles = results.articles;
    } catch {}
  }

  const total = services.length + products.length + projects.length + articles.length;

  return (
    <PublicLayout locale="en">
      <Breadcrumbs locale="en" crumbs={[{ label: 'Search' }]} />
      <div dir="ltr" className="max-w-5xl mx-auto w-full px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Search the site</h1>
        <form action="/en/search" method="GET" className="flex gap-2 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" aria-hidden="true" />
            <label htmlFor="site-search-input" className="sr-only">Search the site</label>
            <input id="site-search-input" name="q" type="search" defaultValue={q} placeholder="Search services, products, projects and articles..."
              className="w-full border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" autoFocus />
          </div>
          <button type="submit" className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-xl font-semibold transition">Search</button>
        </form>

        {q.length >= 2 && (
          <p className="text-sm text-gray-500 mb-6">
            Searching for &quot;<strong>{q}</strong>&quot; — <span className="text-primary-600 font-semibold">{total} results</span>
          </p>
        )}

        {q.length >= 2 && total === 0 && (
          <div className="text-center py-16">
            <Search className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500">No matching results found.</p>
            <p className="text-sm text-gray-400 mt-1">Try different search terms</p>
          </div>
        )}

        {services.length > 0 && (
          <section className="mb-10">
            <h2 className="flex items-center gap-2 font-bold text-gray-800 mb-4 text-lg">
              <Wrench className="w-5 h-5 text-primary-600" /> Services
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {services.map((s) => (
                <Link key={s.id} href={`/en/services/${s.slug}`}
                  className="flex gap-3 bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md transition">
                  {s.cover_image_url && (
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                      <Image src={s.cover_image_url} alt={s.title} fill sizes="64px" className="object-cover" />
                    </div>
                  )}
                  <div><p className="font-semibold text-gray-900 text-sm">{s.title}</p><p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{s.description}</p></div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {products.length > 0 && (
          <section className="mb-10">
            <h2 className="flex items-center gap-2 font-bold text-gray-800 mb-4 text-lg">
              <Package className="w-5 h-5 text-primary-600" /> Products
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {products.map((p) => (
                <Link key={p.id} href={`/en/products/${p.slug}`}
                  className="bg-white rounded-xl border border-gray-100 p-3 hover:shadow-md transition">
                  {p.image_url && (
                    <div className="relative h-28 rounded-lg overflow-hidden mb-2">
                      <Image src={p.image_url} alt={p.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover" />
                    </div>
                  )}
                  <p className="font-semibold text-sm truncate">{p.name}</p>
                  <p className="text-primary-700 font-bold text-sm">{p.price} {p.currency || 'EGP'}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {projects.length > 0 && (
          <section className="mb-10">
            <h2 className="flex items-center gap-2 font-bold text-gray-800 mb-4 text-lg">
              <FolderOpen className="w-5 h-5 text-primary-600" /> Projects
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {projects.map((p) => (
                <Link key={p.id} href={`/en/projects/${p.slug}`}
                  className="flex gap-3 bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md transition">
                  {p.cover_image_url && (
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                      <Image src={p.cover_image_url} alt={p.title} fill sizes="64px" className="object-cover" />
                    </div>
                  )}
                  <div><p className="font-semibold text-sm">{p.title}</p><p className="text-xs text-gray-400">{p.location}</p></div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {articles.length > 0 && (
          <section>
            <h2 className="flex items-center gap-2 font-bold text-gray-800 mb-4 text-lg">
              <FileText className="w-5 h-5 text-primary-600" /> Articles
            </h2>
            <div className="space-y-3">
              {articles.map((a) => (
                <Link key={a.id} href={`/en/blog/${a.slug}`}
                  className="flex gap-3 bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md transition">
                  {a.cover_image_url && (
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                      <Image src={a.cover_image_url} alt={a.title} fill sizes="64px" className="object-cover" />
                    </div>
                  )}
                  <div><p className="font-semibold text-sm">{a.title}</p><p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{a.excerpt}</p></div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {!q && (
          <div className="text-center py-16 text-gray-300">
            <Search className="w-12 h-12 mx-auto mb-3" />
            <p className="text-gray-400">Type what you are looking for in the field above</p>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
