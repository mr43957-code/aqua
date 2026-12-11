// components/public/Header.tsx
import { getPublicSiteSettings, getMenuItems } from '@/lib/actions/public-data';
import { PHONE_DISPLAY, SITE_NAME } from '@/lib/site-config';
import HeaderClient from './HeaderClient';

export default async function Header() {
  let settings: Record<string, string | null> = {};
  let menuItems: Array<{ url: string; label: string }> = [];

  try {
    [settings, menuItems] = await Promise.all([
      getPublicSiteSettings(),
      getMenuItems('header'),
    ]);
  } catch {
    // الواجهة تعمل بالقيم الافتراضية حتى لو تعذر الاتصال
  }

  const baseLinks = (menuItems as any[]).length
    ? (menuItems as any[]).map((m) => ({ href: m.url, label: m.label }))
    : [
        { href: '/', label: 'الرئيسية' },
        { href: '/about', label: 'من نحن' },
        { href: '/services', label: 'الخدمات' },
        { href: '/projects', label: 'المشاريع' },
        { href: '/products', label: 'المتجر' },
        { href: '/blog', label: 'المدونة' },
        { href: '/contact', label: 'اتصل بنا' },
      ];

  // مسارات لا يجوز أن تختفي من التنقل حتى لو لم تُضف إلى قائمة لوحة التحكم
  const requiredLinks = [
    { href: '/design', label: 'استوديو التصميم' },
    { href: '/quote', label: 'الحاسبة التفصيلية' },
  ];
  const links = [
    ...baseLinks,
    ...requiredLinks.filter((required) => !baseLinks.some((link) => link.href === required.href)),
  ];

  const siteName = settings.site_name ?? SITE_NAME;
  const logoUrl = settings.site_logo_url ?? null;
  const phone = settings.contact_phone ?? PHONE_DISPLAY;
  const announcement =
    settings.header_announcement_active === 'true' && settings.header_announcement
      ? settings.header_announcement
      : null;

  return (
    <HeaderClient
      links={links}
      siteName={siteName}
      logoUrl={logoUrl}
      phone={phone}
      announcement={announcement}
    />
  );
}
