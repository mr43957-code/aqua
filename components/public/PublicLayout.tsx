// components/public/PublicLayout.tsx
// Wrapper مشترك لكل صفحات الموقع العام — يضمن الترتيب الصحيح واتجاه اللغة
import Header from './Header';
import Footer from './Footer';
import FloatingButtons from './FloatingButtons';
import { getPublicSiteSettings } from '@/lib/actions/public-data';
import { type Locale } from '@/lib/i18n';

export default async function PublicLayout({
  children,
  locale = 'ar',
}: {
  children: React.ReactNode;
  locale?: Locale;
}) {
  let phone = '';
  try {
    const settings = await getPublicSiteSettings();
    phone = settings.contact_phone ?? '';
  } catch {}

  return (
    <div className="flex min-h-screen flex-col">
      <Header locale={locale} />
      <main id="main-content" lang={locale} dir={locale === 'en' ? 'ltr' : 'rtl'} className="flex-1">
        {children}
      </main>
      <Footer locale={locale} />
      <FloatingButtons phone={phone} locale={locale} />
    </div>
  );
}
