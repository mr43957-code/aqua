// app/contact/page.tsx - Server Component
import type { Metadata } from 'next';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import ContactForm from './ContactForm';
import JsonLd from '@/components/public/JsonLd';
import { getContactPageData } from '@/lib/actions/public-data';
import { PHONE_DISPLAY, whatsappLink } from '@/lib/site-config';
import { WhatsAppIcon } from '@/components/public/icons';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';

export const metadata: Metadata = { alternates: { canonical: '/contact' }, title: 'اتصل بنا', description: 'تواصل مع أكوا فيجن لاستفساراتك — هاتف، واتساب، بريد إلكتروني، ونموذج رسالة، ونحن نرد سريعاً.' };

export default async function ContactPage() {
  let settings: Record<string, string> = {};
  try {
    settings = await getContactPageData();
  } catch {}

  const phone = settings.contact_phone || PHONE_DISPLAY;

  const contactLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'اتصل بنا',
    mainEntity: {
      '@type': 'Organization',
      telephone: phone,
      email: settings.contact_email || undefined,
    },
  };

  return (
    <PublicLayout>
      <JsonLd data={contactLd} />
      <Breadcrumbs crumbs={[{ label: 'اتصل بنا' }]} />
      <PageHero title="اتصل بنا" subtitle="نحن هنا للإجابة عن أسئلتك والمساعدة في مشاريعك" pageKey="contact" />

      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          {/* معلومات التواصل */}
          <div className="lg:col-span-2 space-y-5">
            <h2 className="text-xl font-bold text-gray-900">معلومات التواصل</h2>
            {[
              { icon: Phone, label: 'الهاتف', value: phone, href: `tel:${phone.replace(/\s/g, '')}` },
              { icon: Phone, label: 'هاتف 2', value: settings.contact_phone_2, href: `tel:${settings.contact_phone_2}` },
              { icon: Mail, label: 'البريد الإلكتروني', value: settings.contact_email, href: `mailto:${settings.contact_email}` },
              { icon: MapPin, label: 'العنوان', value: settings.contact_address, href: undefined },
              { icon: Clock, label: 'ساعات العمل', value: 'السبت – الخميس: 9ص – 6م', href: undefined },
            ].filter(f => f.value).map((item, i) => (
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
              href={whatsappLink('مرحباً، أرغب في التواصل مع أكوا فيجن')}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center gap-3 rounded-2xl bg-primary-600 p-4 text-white transition hover:bg-primary-700"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <WhatsAppIcon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-bold">تحدث معنا على واتساب</p>
                <p className="mt-0.5 text-xs text-white/70">رد سريع في نفس اليوم</p>
              </div>
            </a>
          </div>

          {/* نموذج التواصل */}
          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-gray-100 p-7">
            <h2 className="text-xl font-bold text-gray-900 mb-5">أرسل لنا رسالة</h2>
            <ContactForm />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
