// lib/i18n.ts — أساس تعدد اللغات: العربية على / والإنجليزية على /en
export type Locale = 'ar' | 'en';

export const DEFAULT_LOCALE: Locale = 'ar';
export const LOCALES: Locale[] = ['ar', 'en'];
export const LOCALE_COOKIE = 'NEXT_LOCALE';

export function isLocale(value: unknown): value is Locale {
  return value === 'ar' || value === 'en';
}

export function dirFor(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function htmlLangFor(locale: Locale): string {
  return locale === 'ar' ? 'ar' : 'en';
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'ar' ? 'en' : 'ar';
}

/** يضيف بادئة /en للمسار الإنجليزي ويترك العربي كما هو. */
export function localePath(locale: Locale, path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (locale === 'ar') return normalized;
  if (normalized === '/') return '/en';
  return `/en${normalized}`;
}

/** يفصل اللغة عن المسار الحالي. */
export function splitLocalePath(pathname: string): { locale: Locale; path: string } {
  // بعض حالات Next لمسار الجذر تُرجع /index بدلاً من / — نوحّدها هنا.
  const normalized = pathname === '/index' ? '/' : pathname === '/en/index' ? '/en' : pathname;
  if (normalized === '/en' || normalized.startsWith('/en/')) {
    return { locale: 'en', path: normalized.slice(3) || '/' };
  }
  return { locale: 'ar', path: normalized || '/' };
}

/** المسار المكافئ في اللغة الأخرى (بدون بادئة للعربية). */
export function alternateLocalePath(pathname: string): { locale: Locale; href: string } {
  const { locale, path } = splitLocalePath(pathname || '/');
  const target = otherLocale(locale);
  return { locale: target, href: localePath(target, path) };
}

/** روابط hreflang لمسار منطقي واحد (مثل /about). */
export function localeAlternates(path: string): Record<string, string> {
  return {
    'ar-EG': localePath('ar', path),
    en: localePath('en', path),
    'x-default': localePath('ar', path),
  };
}
