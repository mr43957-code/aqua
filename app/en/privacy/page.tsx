// app/en/privacy/page.tsx — Privacy policy (English)
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import JsonLd from '@/components/public/JsonLd';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Privacy policy',
  description:
    'Aqua Vision privacy policy: how we collect, use and protect your data, and your rights to access and correct your information.',
  path: '/privacy',
  locale: 'en',
});

const sections = [
  {
    title: 'Introduction',
    body: 'Aqua Vision is committed to protecting the privacy of our visitors and users. This policy explains how your data is collected, used and protected when you browse the site or use our contact and quote request forms.',
  },
  {
    title: 'Data we collect',
    body: 'We may collect information you voluntarily provide through site forms, such as your name, phone number, email address, and project or order details. We may also automatically collect technical usage data such as referring page and browser type to improve performance.',
  },
  {
    title: 'How we use data',
    body: 'We use your data to respond to enquiries, prepare quotes, follow up on orders, and improve the site and its services. We do not sell or share your personal data with third parties for marketing purposes.',
  },
  {
    title: 'Storage and security',
    body: 'Data is stored in protected systems using modern security standards, and is only accessible to authorised staff who need it to deliver the service. We take reasonable measures to prevent unauthorised access, alteration or disclosure.',
  },
  {
    title: 'Cookies',
    body: 'The site may use cookies to improve your browsing experience and remember your preferences. You can disable them in your browser settings without affecting basic access to the content.',
  },
  {
    title: 'Contact',
    body: 'For any question about this privacy policy or the data we hold about you, please contact us through the contact page.',
  },
];

export default function EnglishPrivacyPage() {
  return (
    <PublicLayout locale="en">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Privacy policy', inLanguage: 'en' }} />
      <Breadcrumbs locale="en" crumbs={[{ label: 'Privacy policy' }]} />
      <PageHero title="Privacy policy" subtitle="How we protect and use your data" pageKey="privacy" />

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
            <Link href="/en/terms" className="text-primary-600 hover:underline">Terms of use</Link>.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
