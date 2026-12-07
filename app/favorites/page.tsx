// app/favorites/page.tsx
import type { Metadata } from 'next';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import FavoritesClient from './FavoritesClient';

export const metadata: Metadata = {
  alternates: { canonical: '/favorites' },
  title: 'المفضلة',
  description: 'المنتجات التي حفظتها من متجر أكوا فيجن.',
  robots: { index: false, follow: true },
};

export default function FavoritesPage() {
  return (
    <PublicLayout>
      <Breadcrumbs crumbs={[{ label: 'المفضلة' }]} />
      <div className="shell py-10 sm:py-12">
        <div className="mb-7">
          <p className="eyebrow">حسابك</p>
          <h1 className="display-md mt-4 text-navy-900">المفضلة</h1>
          <p className="lead mt-2 max-w-2xl">المنتجات التي أعجبتك محفوظة على هذا الجهاز.</p>
        </div>
        <FavoritesClient />
      </div>
    </PublicLayout>
  );
}
