// app/en/layout.tsx — جذر النسخة الإنجليزية
import type { Metadata } from 'next';
import HtmlLang from '@/components/public/HtmlLang';

export const metadata: Metadata = {
  title: {
    default: 'Aqua Vision — Pool Engineering & Water Systems in Egypt',
    template: '%s | Aqua Vision',
  },
  description:
    'Aqua Vision designs, builds and maintains swimming pools and water systems across Egypt — engineering-led design, quality construction, and reliable maintenance.',
  alternates: {
    canonical: '/en',
    languages: { 'ar-EG': '/', en: '/en', 'x-default': '/' },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'Aqua Vision',
    title: 'Aqua Vision — Pool Engineering & Water Systems in Egypt',
    description:
      'Aqua Vision designs, builds and maintains swimming pools and water systems across Egypt.',
    url: '/en',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aqua Vision — Pool Engineering & Water Systems in Egypt',
    description:
      'Aqua Vision designs, builds and maintains swimming pools and water systems across Egypt.',
  },
};

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return (
    <div lang="en" dir="ltr" className="flex min-h-screen flex-col">
      <HtmlLang locale="en" />
      {children}
    </div>
  );
}
