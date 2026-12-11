// app/en/services/page.tsx — English services listing
import { getServicesPageData } from '@/lib/actions/public-data';
import Link from 'next/link';
import Image from 'next/image';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import JsonLd from '@/components/public/JsonLd';
import { Wrench } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Our services',
  description:
    'Swimming pool design and construction, scheduled maintenance, water filtration and disinfection, water networks, and underwater lighting in Egypt.',
  path: '/services',
  locale: 'en',
});

export default async function EnglishServicesPage() {
  let services: any[] = [];
  try {
    services = await getServicesPageData();
  } catch {}

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Aqua Vision services',
    itemListElement: services.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: s.title,
      url: `/en/services/${s.slug}`,
    })),
  };

  return (
    <PublicLayout locale="en">
      <JsonLd data={jsonLd} />
      <Breadcrumbs locale="en" crumbs={[{ label: 'Services' }]} />
      <PageHero
        title="Our services"
        subtitle="Integrated solutions for swimming pools and water systems"
        pageKey="services"
      />

      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s) => (
            <Link
              key={s.id}
              href={`/en/services/${s.slug}`}
              className="group bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 hover:border-primary-200 hover:-translate-y-1"
            >
              <div className="relative h-52 bg-primary-50 overflow-hidden">
                {s.cover_image_url ? (
                  <Image
                    src={s.cover_image_url}
                    alt={s.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Wrench className="w-16 h-16 text-primary-200" />
                  </div>
                )}
              </div>
              <div className="p-5">
                <h2 className="font-bold text-lg text-gray-900 group-hover:text-primary-700 transition mb-2">{s.title}</h2>
                <p className="text-sm text-gray-500 line-clamp-3">{s.description}</p>
              </div>
            </Link>
          ))}
          {!services.length && <p className="text-gray-400 col-span-full text-center py-10">No services published yet.</p>}
        </div>
      </div>
    </PublicLayout>
  );
}
