// lib/seo.ts — بناء Metadata موحّد لكل صفحة (canonical + Open Graph + Twitter)
import type { Metadata } from 'next';

export const SITE_NAME = 'أكوا فيجن';

type PageMetadataInput = {
  /** عنوان الصفحة فقط، وسيُضاف إليه اسم الموقع تلقائيًا عبر قالب الجذر. */
  title: string;
  description: string;
  /** المسار النسبي، مثل: /about */
  path: string;
  /** نوع Open Graph، الافتراضي website. */
  type?: 'website' | 'article';
  /** صفحات لا تُفهرَس (سلة، مفضلة، بحث...) تمرّر false. */
  index?: boolean;
};

/**
 * يُنشئ Metadata كاملة للصفحة.
 * - title يُمرَّر كعنوان الصفحة ليُطبَّق عليه قالب `%s | أكوا فيجن` من layout.
 * - openGraph/twitter يُملآن بالكامل لأن Next يستبدل الكائن بالكامل ولا يدمجه.
 * - الصورة تُترك لملف app/opengraph-image.tsx (أولوية أعلى من metadata).
 */
export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  index = true,
}: PageMetadataInput): Metadata {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: index ? undefined : { index: false, follow: true },
    openGraph: {
      type,
      locale: 'ar_EG',
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: path,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
    },
  };
}
