// components/public/Header.tsx
import { getPublicSiteSettings, getMenuItems } from '@/lib/actions/public-data';
import { PHONE_DISPLAY, SITE_NAME } from '@/lib/site-config';
import { localePath, type Locale } from '@/lib/i18n';
import HeaderClient from './HeaderClient';

const EN_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/services', label: 'Services' },
  { href: '/projects', label: 'Projects' },
  { href: '/products', label: 'Shop' },
  { href: '/quote', label: 'Get a Quote' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
];

export default async function Header({ locale = 'ar' }: { locale?: Locale }) {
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

  let links: { href: string; label: string }[];

  if (locale === 'en') {
    // النسخة الإنجليزية تستخدم تنقلًا ثابتًا واضحًا بدل قائمة لوحة التحكم العربية.
    links = EN_LINKS.map((link) => ({ href: localePath('en', link.href), label: link.label }));
  } else {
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

    // استوديو التصميم أصبح داخل لوحة التحكم للمشرفين فقط — لا يُعرض في التنقل العام
    const isDesignLink = (href: string) => {
      const path = href.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/\/+$/, '');
      return path === '/design' || path.startsWith('/design/');
    };
    const publicLinks = baseLinks.filter((link) => !isDesignLink(link.href));

    // مسارات لا يجوز أن تختفي من التنقل حتى لو لم تُضف إلى قائمة لوحة التحكم
    const requiredLinks = [{ href: '/quote', label: 'الحاسبة التفصيلية' }];
    links = [
      ...publicLinks,
      ...requiredLinks.filter((required) => !publicLinks.some((link) => link.href === required.href)),
    ];
  }

  const siteName = locale === 'en' ? 'Aqua Vision' : settings.site_name ?? SITE_NAME;
  const logoUrl = settings.site_logo_url ?? null;
  const phone = settings.contact_phone ?? PHONE_DISPLAY;
  const announcement =
    locale === 'ar' && settings.header_announcement_active === 'true' && settings.header_announcement
      ? settings.header_announcement
      : null;

  return (
    <HeaderClient
      links={links}
      siteName={siteName}
      logoUrl={logoUrl}
      phone={phone}
      announcement={announcement}
      locale={locale}
    />
  );
}
