// app/en/terms/page.tsx — Terms of use (English)
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import JsonLd from '@/components/public/JsonLd';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Terms of use',
  description:
    'Aqua Vision terms of use: rules for using the site and services, intellectual property rights, and responsibilities.',
  path: '/terms',
  locale: 'en',
});

const sections = [
  {
    title: 'Acceptance of terms',
    body: 'By using the Aqua Vision website you agree to these terms. If you do not agree, please do not use the site. We may update these terms from time to time, and continued use of the site constitutes acceptance of any changes.',
  },
  {
    title: 'Use of the site',
    body: 'The site may be used for lawful purposes only, in line with applicable laws. You may not use the site in any way that could damage it, the services provided, or interfere with other users.',
  },
  {
    title: 'Content and intellectual property',
    body: 'All content, text, images and knowledge on the site are owned by Aqua Vision or its licensors, and may not be republished or used commercially without prior written permission.',
  },
  {
    title: 'Prices and orders',
    body: 'Prices are shown for guidance and may change without notice. Quotes are issued after assessing the site or project, and order acceptance depends on product and service availability and a final written agreement.',
  },
  {
    title: 'Liability',
    body: 'Information on the site is provided for general information purposes. We do not guarantee that the site is error-free or continuously available, and our liability is limited to the extent permitted by law.',
  },
  {
    title: 'Governing law',
    body: 'These terms and the relationship between you and Aqua Vision are governed by the laws of the Arab Republic of Egypt, and any dispute shall be referred to the competent courts.',
  },
];

export default function EnglishTermsPage() {
  return (
    <PublicLayout locale="en">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Terms of use', inLanguage: 'en' }} />
      <Breadcrumbs locale="en" crumbs={[{ label: 'Terms of use' }]} />
      <PageHero title="Terms of use" subtitle="The terms governing use of the site and our services" pageKey="terms" />

      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-7 space-y-6">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-lg font-bold text-gray-900 mb-2">{s.title}</h2>
              <p className="text-sm text-gray-600 leading-relaxed">{s.body}</p>
            </section>
          ))}
          <p className="text-sm text-gray-500 pt-4 border-t border-gray-100">
            Last updated: {new Date().toLocaleDateString('en-GB')} — see also{' '}
            <Link href="/en/privacy" className="text-primary-600 hover:underline">Privacy policy</Link>.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
