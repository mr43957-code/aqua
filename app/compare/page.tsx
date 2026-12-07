// app/compare/page.tsx
import type { Metadata } from 'next';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import CompareClient from './CompareClient';

export const metadata: Metadata = {
  alternates: { canonical: '/compare' },
  title: 'مقارنة المنتجات',
  description: 'قارن بين منتجات حمامات السباحة من حيث السعر والتوفر والشركة المصنعة.',
  robots: { index: false, follow: true },
};

export default function ComparePage() {
  return (
    <PublicLayout>
      <Breadcrumbs crumbs={[{ label: 'مقارنة المنتجات' }]} />
      <div className="shell py-10 sm:py-12">
        <div className="mb-7">
          <p className="eyebrow">المتجر</p>
          <h1 className="display-md mt-4 text-navy-900">مقارنة المنتجات</h1>
          <p className="lead mt-2 max-w-2xl">قارن حتى أربعة منتجات في جدول واحد لاتخاذ قرار أسهل.</p>
        </div>
        <CompareClient />
      </div>
    </PublicLayout>
  );
}
