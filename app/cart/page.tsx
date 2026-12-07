// app/cart/page.tsx
import type { Metadata } from 'next';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import CartClient from './CartClient';

export const metadata: Metadata = {
  alternates: { canonical: '/cart' },
  title: 'سلة المشتريات',
  description: 'راجع منتجات سلة التسوق، عدّل الكميات، ثم تابع إتمام الطلب من متجر أكوا فيجن.',
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <PublicLayout>
      <Breadcrumbs crumbs={[{ label: 'سلة المشتريات' }]} />
      <div className="shell py-10 sm:py-12">
        <div className="mb-7">
          <p className="eyebrow">المتجر</p>
          <h1 className="display-md mt-4 text-navy-900">سلة المشتريات</h1>
          <p className="lead mt-2 max-w-2xl">عدّل الكميات أو احذف ما لا تحتاجه قبل إتمام الطلب.</p>
        </div>
        <CartClient />
      </div>
    </PublicLayout>
  );
}
