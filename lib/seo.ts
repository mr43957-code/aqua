// lib/seo.ts — بناء Metadata موحّد لكل صفحة (canonical + hreflang + Open Graph + Twitter)
import type { Metadata } from 'next';
import { localeAlternates, localePath, type Locale } from '@/lib/i18n';

export const SITE_NAME = 'أكوا فيجن';
export const SITE_NAME_EN = 'Aqua Vision';

type PageMetadataInput = {
  /** عنوان الصفحة فقط، وسيُضاف إليه اسم الموقع تلقائيًا عبر قالب الجذر. */
  title: string;
  description: string;
  /** المسار المنطقي بدون بادئة اللغة، مثل: /about */
  path: string;
  /** نوع Open Graph، الافتراضي website. */
  type?: 'website' | 'article';
  /** صفحات لا تُفهرَس (سلة، مفضلة، بحث...) تمرّر false. */
  index?: boolean;
  /** لغة الصفحة، الافتراضي العربية. */
  locale?: Locale;
};

/**
 * يُنشئ Metadata كاملة للصفحة مع canonical وhreflang بين العربية والإنجليزية.
 * - title يُمرَّر كعنوان الصفحة ليُطبَّق عليه قالب اللغة من layout.
 * - openGraph/twitter يُملآن بالكامل لأن Next يستبدل الكائن بالكامل ولا يدمجه.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  index = true,
  locale = 'ar',
}: PageMetadataInput): Metadata {
  const siteName = locale === 'en' ? SITE_NAME_EN : SITE_NAME;
  const fullTitle = title.includes(siteName) ? title : `${title} | ${siteName}`;
  const canonical = localePath(locale, path);
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: localeAlternates(path),
    },
    robots: index ? undefined : { index: false, follow: true },
    openGraph: {
      type,
      locale: locale === 'en' ? 'en_US' : 'ar_EG',
      siteName,
      title: fullTitle,
      description,
      url: canonical,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
    },
  };
}
