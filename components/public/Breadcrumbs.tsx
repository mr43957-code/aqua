// components/public/Breadcrumbs.tsx
import Link from 'next/link';
import { ChevronLeft, Home } from 'lucide-react';
import { getSiteUrl } from '@/lib/site-url';

export type Crumb = { label: string; href?: string };

export default async function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  const siteUrl = (await getSiteUrl()).replace(/\/$/, '');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${siteUrl}/` },
      ...crumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 2,
        name: c.label,
        ...(c.href ? { item: `${siteUrl}${c.href}` } : {}),
      })),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav dir="rtl" className="border-b border-navy-900/[0.06] bg-water" aria-label="breadcrumb">
        <div className="shell flex flex-wrap items-center gap-1.5 py-3 text-[11px] text-muted/75">
          <Link href="/" className="flex items-center gap-1.5 transition hover:text-primary-700">
            <Home className="h-3.5 w-3.5" /> الرئيسية
          </Link>
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <ChevronLeft className="h-3.5 w-3.5 text-navy-900/20" />
              {c.href ? (
                <Link href={c.href} className="transition hover:text-primary-700">{c.label}</Link>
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
