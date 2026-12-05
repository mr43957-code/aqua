// app/layout.tsx — Root Layout
import type { Metadata } from 'next';
import type { Viewport } from 'next';
import { Alexandria, IBM_Plex_Sans_Arabic } from 'next/font/google';
import './globals.css';
import { Toaster } from 'sonner';
import PageTransition from '@/components/public/PageTransition';
import JsonLd from '@/components/public/JsonLd';
import SwRegister from '@/components/public/SwRegister';
import AnalyticsScripts from '@/components/public/AnalyticsScripts';
import { getPublicSiteSettings, getPageBackgroundByKey } from '@/lib/actions/public-data';
import { resolveSiteUrl } from '@/lib/site-url';

export const viewport: Viewport = {
  themeColor: '#06283D',
  colorScheme: 'light',
};

export async function generateMetadata(): Promise<Metadata> {
  try {
    const [s, bg] = await Promise.all([
      getPublicSiteSettings(),
      getPageBackgroundByKey('global').catch(() => null),
    ]);
    const siteUrl = resolveSiteUrl(s.site_url);
    const siteName = s.site_name || 'أكوا فيجن';
    const description = s.seo_default_description || '';
    const title = {
      default: s.seo_default_title || siteName,
      template: `%s | ${siteName}`,
    };
    const ogBase = {
      type: 'website' as const,
      locale: 'ar_EG',
      url: siteUrl,
      siteName,
      title: s.seo_default_title || siteName,
      description: description || undefined,
    };
    const ogImage = s.site_logo_url || (bg?.file_type === 'image' ? bg.file_path : null) || null;
    return {
      metadataBase: new URL(siteUrl),
      title,
      description,
      icons: {
        icon: [
          ...(s.site_favicon_url ? [{ url: s.site_favicon_url }] : []),
          { url: '/icon.svg', type: 'image/svg+xml' },
          { url: '/favicon.ico', sizes: '32x32' },
        ],
        apple: '/apple-icon.png',
      },
      openGraph: ogImage ? { ...ogBase, images: [{ url: ogImage, alt: siteName }] } : ogBase,
      twitter: {
        card: 'summary_large_image',
        title: s.seo_default_title || siteName,
        description: description || undefined,
        images: ogImage ? [ogImage] : undefined,
      },
    };
  } catch {
    return {
      metadataBase: new URL(resolveSiteUrl()),
      title: 'أكوا فيجن',
      description: 'متخصصون في حمامات السباحة وشبكات المياه',
      icons: {
        icon: [
          { url: '/icon.svg', type: 'image/svg+xml' },
          { url: '/favicon.ico', sizes: '32x32' },
        ],
        apple: '/apple-icon.png',
      },
    };
  }
}

const displayFont = Alexandria({
  subsets: ['arabic', 'latin'],
  variable: '--font-display',
  display: 'swap',
});

const bodyFont = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  // 300 غير مستخدم في الواجهة (لا يوجد font-light) — نستبعد الوزن لتقليل ملفات الخطوط
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let siteName = 'أكوا فيجن';
  let siteDescription = '';
  let siteUrl = resolveSiteUrl();
  let settings: Record<string, string | null> = {};
  try {
    const s = await getPublicSiteSettings();
    settings = s;
    siteName = s.site_name || siteName;
    siteDescription = s.site_description || siteDescription;
    siteUrl = resolveSiteUrl(s.site_url);
  } catch {}

  const organizationLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteName,
    url: siteUrl,
    description: siteDescription,
  };
  const webSiteLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: siteUrl,
    inLanguage: 'ar',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="ar" dir="rtl" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <head>
        <meta name="google-site-verification" content="iT_uaGzQ0CXsmwK9BOG30RXbe4M6xNpOH_lJnBpnoR8" />
        <JsonLd data={organizationLd} />
        <JsonLd data={webSiteLd} />
      </head>
      <body className="min-h-screen bg-water font-sans text-ink antialiased">
        <AnalyticsScripts settings={settings} />
        <PageTransition>{children}</PageTransition>
        <Toaster richColors position="top-center" />
        <SwRegister />
      </body>
    </html>
  );
}