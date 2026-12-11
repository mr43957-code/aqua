// app/en/checkout/page.tsx — English checkout
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import CheckoutClient from '@/app/checkout/CheckoutClient';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Checkout',
  description: 'Complete your order from the Aqua Vision shop: delivery details, payment method and order confirmation in simple steps.',
  path: '/checkout',
  index: false,
  locale: 'en',
});

export default function EnglishCheckoutPage() {
  return (
    <PublicLayout locale="en">
      <Breadcrumbs locale="en" crumbs={[{ label: 'Checkout' }]} />
      <div className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>
        <CheckoutClient locale="en" />
      </div>
    </PublicLayout>
  );
}
