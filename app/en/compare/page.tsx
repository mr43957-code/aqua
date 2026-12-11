// app/en/compare/page.tsx — English product comparison
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import CompareClient from '@/app/compare/CompareClient';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Compare products',
  description: 'Compare pool products by price, availability and brand.',
  path: '/compare',
  index: false,
  locale: 'en',
});

export default function EnglishComparePage() {
  return (
    <PublicLayout locale="en">
      <Breadcrumbs locale="en" crumbs={[{ label: 'Compare products' }]} />
      <div className="shell py-10 sm:py-12">
        <div className="mb-7">
          <p className="eyebrow">Shop</p>
          <h1 className="display-md mt-4 text-navy-900">Compare products</h1>
          <p className="lead mt-2 max-w-2xl">Compare up to four products in one table to make an easier decision.</p>
        </div>
        <CompareClient locale="en" />
      </div>
    </PublicLayout>
  );
}
