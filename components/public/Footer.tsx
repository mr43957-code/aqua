// components/public/Footer.tsx
import Link from 'next/link';
import Image from 'next/image';
import { getPublicSiteSettings, getFooterColumns } from '@/lib/actions/public-data';
import { ArrowUpLeft, Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Twitter, Youtube } from 'lucide-react';
import { PHONE_DISPLAY, SITE_NAME, whatsappLink } from '@/lib/site-config';
import { localePath, type Locale } from '@/lib/i18n';
import { WaveMark, WhatsAppIcon } from './icons';

const EN_QUICK_LINKS = [
  { href: '/about', label: 'About us' },
  { href: '/services', label: 'Services' },
  { href: '/projects', label: 'Projects' },
  { href: '/products', label: 'Shop' },
  { href: '/quote', label: 'Get a Quote' },
  { href: '/blog', label: 'Blog' },
  { href: '/faq', label: 'FAQ' },
];

const EN_SERVICES = [
  'Pool construction',
  'Pool maintenance',
  'Water networks',
  'Water filtration',
  'Underwater lighting',
];

export default async function Footer({ locale = 'ar' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const lp = (path: string) => localePath(locale, path);

  let settings: Record<string, string | null> = {};
  let columns: any[] = [];
  try {
    [settings, columns] = await Promise.all([getPublicSiteSettings(), getFooterColumns()]);
  } catch {}

  const siteName = isEn ? 'Aqua Vision' : settings.site_name ?? SITE_NAME;
  const logoUrl = settings.site_logo_url;
  const aboutText = isEn
    ? 'Aqua Vision designs, builds and maintains swimming pools and water systems across Egypt — engineering-led, detail-driven, and built to last.'
    : settings.footer_about_text ?? settings.site_description ?? '';
  const copyright = isEn
    ? `© ${new Date().getFullYear()} ${siteName}. All rights reserved.`
    : settings.footer_copyright ?? `© ${new Date().getFullYear()} ${siteName}. جميع الحقوق محفوظة.`;
  const phone = settings.contact_phone ?? PHONE_DISPLAY;
  const phone2 = settings.contact_phone_2;

  const t = isEn
    ? {
        contact: 'Contact us',
        quickLinks: 'Quick links',
        services: 'Our services',
        noLinks: 'No links',
        whatsapp: 'WhatsApp now',
        whatsappMessage: 'Hello, I would like to contact Aqua Vision',
        search: 'Search',
        track: 'Track order',
        privacy: 'Privacy policy',
        terms: 'Terms of use',
        social: { facebook: 'Facebook', instagram: 'Instagram', youtube: 'YouTube', twitter: 'X (Twitter)', linkedin: 'LinkedIn' },
      }
    : {
        contact: 'تواصل معنا',
        quickLinks: 'روابط سريعة',
        services: 'خدماتنا',
        noLinks: 'لا توجد روابط',
        whatsapp: 'واتساب الآن',
        whatsappMessage: 'مرحباً، أرغب في التواصل مع أكوا فيجن',
        search: 'البحث',
        track: 'تتبع طلبي',
        privacy: 'سياسة الخصوصية',
        terms: 'شروط الاستخدام',
        social: { facebook: 'فيسبوك', instagram: 'إنستغرام', youtube: 'يوتيوب', twitter: 'تويتر', linkedin: 'لينكدإن' },
      };

  const socialLinks = [
    { url: settings.social_facebook, icon: Facebook, label: t.social.facebook },
    { url: settings.social_instagram, icon: Instagram, label: t.social.instagram },
    { url: settings.social_youtube, icon: Youtube, label: t.social.youtube },
    { url: settings.social_twitter, icon: Twitter, label: t.social.twitter },
    { url: settings.social_linkedin, icon: Linkedin, label: t.social.linkedin },
  ].filter((s): s is { url: string; icon: typeof Facebook; label: string } => Boolean(s.url));

  const brand = (
    <div>
      <Link href={lp('/')} className="inline-flex items-center gap-3" aria-label={`${siteName} WATER SYSTEMS`}>
        {logoUrl ? (
          <span className="relative h-12 w-12 overflow-hidden rounded-2xl border border-white/10 bg-white/10 p-1">
            <Image src={logoUrl} alt={siteName} fill sizes="48px" className="object-contain" />
          </span>
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary-400/25 bg-primary-500/10 text-primary-300">
            <WaveMark className="h-9 w-9" />
          </span>
        )}
        <span>
          <span className="block font-display text-xl font-bold text-white">{siteName}</span>
          <span className="mt-1 block text-xs tracking-[0.2em] text-white/60">WATER SYSTEMS</span>
        </span>
      </Link>
      {aboutText && <p className="mt-5 max-w-sm text-sm leading-8 text-white/60">{aboutText}</p>}
      <Link href={lp('/#quote')} className="btn btn-primary mt-6 !min-h-11 !px-5 !text-xs">
        {isEn ? 'Get a quote' : 'اطلب عرض سعر'}
        <ArrowUpLeft className="h-4 w-4" />
      </Link>
      {socialLinks.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {socialLinks.map((social) => (
            <a
              key={social.label}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition hover:border-primary-400/40 hover:bg-primary-500/10 hover:text-primary-300"
              aria-label={social.label}
            >
              <social.icon className="h-4 w-4" />
            </a>
          ))}
        </div>
      )}
    </div>
  );

  const contact = (
    <div>
      <h2 className="text-sm font-bold text-white">{t.contact}</h2>
      <div className="mt-5 space-y-3 text-sm">
        {phone && (
          <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-3 text-white/70 transition hover:text-white">
            <Phone className="h-4 w-4 flex-shrink-0 text-primary-400" />
            <span dir="ltr">{phone}</span>
          </a>
        )}
        {phone2 && (
          <a href={`tel:${phone2.replace(/\s/g, '')}`} className="flex items-center gap-3 text-white/70 transition hover:text-white">
            <Phone className="h-4 w-4 flex-shrink-0 text-primary-400" />
            <span dir="ltr">{phone2}</span>
          </a>
        )}
        {settings.contact_email && (
          <a href={`mailto:${settings.contact_email}`} className="flex items-center gap-3 text-white/70 transition hover:text-white">
            <Mail className="h-4 w-4 flex-shrink-0 text-primary-400" />
            <span dir="ltr">{settings.contact_email}</span>
          </a>
        )}
        {settings.contact_address && (
          <p className="flex items-start gap-3 text-white/70">
            <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-400" />
            <span className="leading-7">{settings.contact_address}</span>
          </p>
        )}
      </div>
      <a
        href={whatsappLink(t.whatsappMessage)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary-500 px-4 py-2.5 text-xs font-bold text-navy-950 transition hover:bg-primary-400"
      >
        <WhatsAppIcon className="h-4 w-4" />
        {t.whatsapp}
      </a>
    </div>
  );

  const dbColumns = columns.filter((col) => col.col_type !== 'about' && col.col_type !== 'contact');

  // استوديو التصميم أصبح داخل لوحة التحكم — إخفاء أي رابط قديم له حتى لو بقي في قاعدة البيانات
  const isDesignStudioLink = (url?: string | null) => {
    if (!url) return false;
    const path = url.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/\/+$/, '');
    return path === '/design' || path.startsWith('/design/');
  };

  return (
    <footer dir={isEn ? 'ltr' : 'rtl'} className="relative overflow-hidden bg-navy-950 text-white">
      <div className="absolute inset-x-0 top-0 h-24 text-primary-500/10" aria-hidden="true">
        <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="h-full w-full">
          <path d="M0 58c178-65 318-65 498 0s320 65 500 0 266-42 442-16v58H0Z" fill="currentColor" />
        </svg>
      </div>

      <div className="shell relative pt-20">
        <div className="grid gap-10 border-b border-white/10 pb-12 sm:grid-cols-2 lg:grid-cols-4">
          {brand}

          {!isEn && dbColumns.length > 0 ? (
            dbColumns.map((col) => {
              const colLinks = (col.footer_links ?? [])
                .filter((link: any) => !isDesignStudioLink(link.url))
                .slice(0, 12);
              return (
                <div key={col.id}>
                  <h2 className="text-sm font-bold text-white">{col.title}</h2>
                  {colLinks.length > 0 ? (
                    <ul className="mt-5 space-y-2.5">
                      {colLinks.map((link: any) => (
                        <li key={link.id}>
                          <Link href={link.url} className="group inline-flex items-center gap-2 text-sm text-white/65 transition hover:text-white">
                            <span className="h-1 w-1 rounded-full bg-primary-500/60 transition group-hover:bg-primary-400" />
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-5 text-xs text-white/55">{t.noLinks}</p>
                  )}
                </div>
              );
            })
          ) : (
            <>
              <div>
                <h2 className="text-sm font-bold text-white">{t.quickLinks}</h2>
                <ul className="mt-5 space-y-2.5">
                  {(isEn
                    ? EN_QUICK_LINKS
                    : [
                        { href: '/about', label: 'من نحن' },
                        { href: '/services', label: 'الخدمات' },
                        { href: '/projects', label: 'المشاريع' },
                        { href: '/products', label: 'المتجر' },
                        { href: '/quote', label: 'الحاسبة التفصيلية' },
                        { href: '/blog', label: 'المدونة' },
                        { href: '/faq', label: 'الأسئلة الشائعة' },
                      ]
                  ).map((link) => (
                    <li key={link.href}>
                      <Link href={lp(link.href)} className="group inline-flex items-center gap-2 text-sm text-white/65 transition hover:text-white">
                        <span className="h-1 w-1 rounded-full bg-primary-500/60 transition group-hover:bg-primary-400" />
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">{t.services}</h2>
                <ul className="mt-5 space-y-2.5 text-sm text-white/65">
                  {(isEn
                    ? EN_SERVICES
                    : ['إنشاء حمامات السباحة', 'صيانة حمامات السباحة', 'شبكات المياه', 'فلترة المياه', 'الإضاءة المائية']
                  ).map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-primary-500/60" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {contact}
        </div>

        <div className="flex flex-col items-center justify-between gap-4 py-6 text-center sm:flex-row sm:text-start">
          <p className="text-xs text-white/60">{copyright}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-white/60">
            <Link href={lp('/search')} className="transition hover:text-white">{t.search}</Link>
            <Link href={lp('/track')} className="transition hover:text-white">{t.track}</Link>
            <Link href={lp('/privacy')} className="transition hover:text-white">{t.privacy}</Link>
            <Link href={lp('/terms')} className="transition hover:text-white">{t.terms}</Link>
            <Link href="/sitemap.xml" className="transition hover:text-white">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
