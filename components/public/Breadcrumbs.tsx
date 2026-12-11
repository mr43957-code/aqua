// components/public/Breadcrumbs.tsx
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Home } from 'lucide-react';
import { getSiteUrl } from '@/lib/site-url';
import { localePath, type Locale } from '@/lib/i18n';

export type Crumb = { label: string; href?: string };

export default async function Breadcrumbs({
  crumbs,
  locale = 'ar',
}: {
  crumbs: Crumb[];
  locale?: Locale;
}) {
  const isEn = locale === 'en';
  const siteUrl = (await getSiteUrl()).replace(/\/$/, '');
  const homeLabel = isEn ? 'Home' : 'الرئيسية';
  const Chevron = isEn ? ChevronRight : ChevronLeft;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: homeLabel, item: `${siteUrl}${localePath(locale, '/')}` },
      ...crumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 2,
        name: c.label,
        ...(c.href ? { item: `${siteUrl}${localePath(locale, c.href)}` } : {}),
      })),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav dir={isEn ? 'ltr' : 'rtl'} className="border-b border-navy-900/[0.06] bg-water" aria-label="breadcrumb">
        <div className="shell flex flex-wrap items-center gap-1.5 py-3 text-xs text-muted/75">
          <Link href={localePath(locale, '/')} className="flex items-center gap-1.5 transition hover:text-primary-700">
            <Home className="h-3.5 w-3.5" /> {homeLabel}
          </Link>
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <Chevron className="h-3.5 w-3.5 text-navy-900/20" />
              {c.href ? (
                <Link href={localePath(locale, c.href)} className="transition hover:text-primary-700">{c.label}</Link>
              ) : (
                <span className="font-semibold text-navy-900/70">{c.label}</span>
              )}
            </span>
          ))}
        </div>
      </nav>
    </>
  );
}
