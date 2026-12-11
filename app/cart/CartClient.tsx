// app/cart/CartClient.tsx
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { formatPrice, isOptimizableImage } from '@/lib/catalog';
import { localePath, type Locale } from '@/lib/i18n';

export default function CartClient({ locale = 'ar' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const lp = (path: string) => localePath(locale, path);
  const { items, updateQuantity, removeItem, clearCart, totalPrice, totalItems } = useCartStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="h-64 animate-pulse rounded-3xl bg-white" aria-hidden="true" />;
  }

  if (!items.length) {
    return (
      <div className="rounded-[2rem] border border-navy-900/10 bg-white px-6 py-16 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-xl font-bold text-navy-900">{isEn ? 'Your cart is empty' : 'سلة التسوق فارغة'}</h2>
        <p className="mt-2 text-sm text-muted">{isEn ? 'Pick the products you need from the shop, then come back to check out.' : 'اختر المنتجات التي تحتاجها من المتجر ثم عد لإتمام الطلب.'}</p>
        <Link href={lp('/products')} className="btn btn-primary mt-6">{isEn ? 'Browse products' : 'تصفح المنتجات'}</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-3">
        {items.map((item) => (
          <article key={item.productId} className="flex gap-4 rounded-2xl border border-navy-900/[0.07] bg-white p-3 sm:p-4">
            <Link href={lp('/products')} className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-water">
              {item.image_url ? (
                <Image
                  src={item.image_url}
                  alt={item.name}
                  fill
                  sizes="80px"
                  className="object-contain p-1"
                  unoptimized={!isOptimizableImage(item.image_url)}
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-primary-600"><ShoppingBag className="h-6 w-6" /></span>
              )}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-3">
                <p className="line-clamp-2 text-sm font-bold text-navy-900">{item.name}</p>
                <button
                  type="button"
                  onClick={() => removeItem(item.productId)}
                  className="text-muted transition hover:text-red-600"
                  aria-label={`${isEn ? 'Remove' : 'حذف'} ${item.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center rounded-full border border-navy-900/10">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-navy-800 hover:bg-water"
                    aria-label={isEn ? 'Decrease quantity' : 'تقليل الكمية'}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-navy-800 hover:bg-water"
                    aria-label={isEn ? 'Increase quantity' : 'زيادة الكمية'}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-sm font-bold text-primary-700">
                  {formatPrice(item.price * item.quantity)} <span className="text-xs font-normal text-muted">{isEn ? 'EGP' : 'ج.م'}</span>
                </p>
              </div>
            </div>
          </article>
        ))}

        <button type="button" onClick={clearCart} className="text-xs font-semibold text-red-600 hover:underline">
          {isEn ? 'Clear the whole cart' : 'تفريغ السلة بالكامل'}
        </button>
      </div>

      <aside className="h-fit rounded-2xl border border-navy-900/[0.07] bg-white p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold text-navy-900">{isEn ? 'Order summary' : 'ملخص الطلب'}</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-muted">
            <dt>{isEn ? 'Items' : 'عدد القطع'}</dt>
            <dd>{totalItems()}</dd>
          </div>
          <div className="flex justify-between border-t border-dashed border-navy-900/10 pt-3 text-base font-bold text-navy-900">
            <dt>{isEn ? 'Estimated total' : 'الإجمالي التقديري'}</dt>
            <dd>{formatPrice(totalPrice())} <span className="text-xs font-normal text-muted">{isEn ? 'EGP' : 'ج.م'}</span></dd>
          </div>
        </dl>
        <p className="mt-3 rounded-xl bg-water p-3 text-xs leading-5 text-muted">
          {isEn
            ? 'Final prices and product availability are re-checked by the shop when the order is confirmed. There is no online payment at this stage.'
            : 'الأسعار النهائية وتوفر المنتجات يُعاد التحقق منها من المتجر عند تأكيد الطلب. لا يوجد دفع إلكتروني في هذه المرحلة.'}
        </p>
        <Link href={lp('/checkout')} className="btn btn-primary mt-4 w-full">{isEn ? 'Continue to checkout' : 'متابعة إتمام الطلب'}</Link>
        <Link href={lp('/products')} className="btn btn-outline mt-2 w-full">{isEn ? 'Continue shopping' : 'مواصلة التسوق'}</Link>
      </aside>
    </div>
  );
}
