// app/en/cart/page.tsx — English cart
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import CartClient from '@/app/cart/CartClient';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Shopping cart',
  description: 'Review the products in your cart, adjust quantities, then continue to checkout at the Aqua Vision shop.',
  path: '/cart',
  index: false,
  locale: 'en',
});

export default function EnglishCartPage() {
  return (
    <PublicLayout locale="en">
      <Breadcrumbs locale="en" crumbs={[{ label: 'Shopping cart' }]} />
      <div className="shell py-10 sm:py-12">
        <div className="mb-7">
          <p className="eyebrow">Shop</p>
          <h1 className="display-md mt-4 text-navy-900">Shopping cart</h1>
          <p className="lead mt-2 max-w-2xl">Adjust quantities or remove items before checking out.</p>
        </div>
        <CartClient locale="en" />
      </div>
    </PublicLayout>
  );
}
