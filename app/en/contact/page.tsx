// app/en/contact/page.tsx — English contact page
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import ContactForm from '@/app/contact/ContactForm';
import JsonLd from '@/components/public/JsonLd';
import { getContactPageData } from '@/lib/actions/public-data';
import { PHONE_DISPLAY, whatsappLink } from '@/lib/site-config';
import { WhatsAppIcon } from '@/components/public/icons';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Contact us',
  description:
    'Contact Aqua Vision for enquiries — phone, WhatsApp, email, and a message form. We respond quickly.',
  path: '/contact',
  locale: 'en',
});

export default async function EnglishContactPage() {
  let settings: Record<string, string> = {};
  try {
    settings = await getContactPageData();
  } catch {}

  const phone = settings.contact_phone || PHONE_DISPLAY;

  const contactLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact us',
    mainEntity: {
      '@type': 'Organization',
      telephone: phone,
      email: settings.contact_email || undefined,
    },
  };

  return (
    <PublicLayout locale="en">
      <JsonLd data={contactLd} />
      <Breadcrumbs locale="en" crumbs={[{ label: 'Contact us' }]} />
      <PageHero title="Contact us" subtitle="We are here to answer your questions and help with your projects" pageKey="contact" />

      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2 space-y-5">
            <h2 className="text-xl font-bold text-gray-900">Contact information</h2>
            {[
              { icon: Phone, label: 'Phone', value: phone, href: `tel:${phone.replace(/\s/g, '')}` },
              { icon: Phone, label: 'Phone 2', value: settings.contact_phone_2, href: `tel:${settings.contact_phone_2}` },
              { icon: Mail, label: 'Email', value: settings.contact_email, href: `mailto:${settings.contact_email}` },
              { icon: MapPin, label: 'Address', value: settings.contact_address, href: undefined },
              { icon: Clock, label: 'Working hours', value: 'Saturday – Thursday: 9am – 6pm', href: undefined },
            ].filter((f) => f.value).map((item, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">{item.label}</p>
                  {item.href ? (
                    <a href={item.href} className="font-medium text-gray-800 hover:text-primary-600 transition text-sm">{item.value}</a>
                  ) : (
                    <p className="font-medium text-gray-800 text-sm">{item.value}</p>
                  )}
                </div>
              </div>
            ))}

            <a
              href={whatsappLink('Hello, I would like to contact Aqua Vision')}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center gap-3 rounded-2xl bg-primary-600 p-4 text-white transition hover:bg-primary-700"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <WhatsAppIcon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-bold">Chat with us on WhatsApp</p>
                <p className="mt-0.5 text-xs text-white/70">Fast response the same day</p>
              </div>
            </a>
          </div>

          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-gray-100 p-7">
            <h2 className="text-xl font-bold text-gray-900 mb-5">Send us a message</h2>
            <ContactForm locale="en" />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
