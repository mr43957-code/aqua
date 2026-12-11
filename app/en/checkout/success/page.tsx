// app/en/checkout/success/page.tsx — English checkout success
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import { pageMetadata } from '@/lib/seo';
import { CheckCircle, Package, ArrowLeft } from 'lucide-react';

export const metadata = pageMetadata({
  title: 'Order received',
  description: 'Your order has been received.',
  path: '/checkout/success',
  index: false,
  locale: 'en',
});

export default function EnglishCheckoutSuccessPage() {
  return (
    <PublicLayout locale="en">
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Your order was received successfully!</h1>
        <p className="text-gray-500 mb-8">
          Our team will contact you soon to confirm the order and arrange delivery.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/en/track"
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-xl font-semibold transition">
            <Package className="w-4 h-4" /> Track order
          </Link>
          <Link href="/en/products"
            className="flex items-center gap-2 border-2 border-primary-600 text-primary-600 hover:bg-primary-50 px-6 py-3 rounded-xl font-semibold transition">
            <ArrowLeft className="w-4 h-4" /> Continue shopping
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
