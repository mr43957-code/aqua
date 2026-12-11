// app/compare/CompareClient.tsx
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Scale, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_COMPARE, useSavedStore, type SavedProduct } from '@/store/savedStore';
import { useCartStore } from '@/store/cartStore';
import { formatPrice, isOptimizableImage, productUnitPrice, stockInfo } from '@/lib/catalog';
import { localePath, type Locale } from '@/lib/i18n';

export default function CompareClient({ locale = 'ar' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const lp = (path: string) => localePath(locale, path);
  const rows: Array<{ label: string; render: (p: SavedProduct) => string }> = [
    { label: isEn ? 'Price' : 'السعر', render: (p) => `${formatPrice(productUnitPrice(p))} ${isEn ? 'EGP' : 'ج.م'}` },
    { label: isEn ? 'Price before discount' : 'السعر قبل الخصم', render: (p) => (p.sale_price && p.sale_price < p.price ? `${formatPrice(p.price)} ${isEn ? 'EGP' : 'ج.م'}` : '—') },
    { label: isEn ? 'Availability' : 'التوفر', render: (p) => stockInfo(p.stock_status, locale).label },
    { label: isEn ? 'Brand' : 'الشركة المصنعة', render: (p) => p.brand || '—' },
    { label: isEn ? 'Category' : 'التصنيف', render: (p) => p.category || '—' },
    { label: isEn ? 'Product code' : 'كود المنتج', render: (p) => p.sku || '—' },
  ];
  const compare = useSavedStore((s) => s.compare);
  const removeCompare = useSavedStore((s) => s.removeCompare);
  const clearCompare = useSavedStore((s) => s.clearCompare);
  const addItem = useCartStore((s) => s.addItem);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="h-64 animate-pulse rounded-3xl bg-white" aria-hidden="true" />;

  if (!compare.length) {
    return (
      <div className="rounded-[2rem] border border-navy-900/10 bg-white px-6 py-16 text-center">
        <Scale className="mx-auto h-10 w-10 text-primary-500" />
        <h2 className="mt-4 text-xl font-bold text-navy-900">{isEn ? 'No products to compare' : 'لا توجد منتجات للمقارنة'}</h2>
        <p className="mt-2 text-sm text-muted">{isEn ? `Add up to ${MAX_COMPARE} products from the shop to compare price, availability and brand.` : `أضف حتى ${MAX_COMPARE} منتجات من المتجر لمقارنة السعر والتوفر والشركة.`}</p>
        <Link href={lp('/products')} className="btn btn-primary mt-6">{isEn ? 'Browse products' : 'تصفح المنتجات'}</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{isEn ? `${compare.length} of ${MAX_COMPARE} products` : `${compare.length} من ${MAX_COMPARE} منتجات`}</p>
        <button type="button" onClick={clearCompare} className="text-xs font-semibold text-red-600 hover:underline">{isEn ? 'Clear comparison' : 'مسح المقارنة'}</button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-navy-900/[0.07] bg-white">
        <table className="w-full min-w-[640px] border-collapse text-right text-sm">
          <thead>
            <tr>
              <th className="w-36 border-b border-navy-900/10 bg-water p-3 text-xs font-semibold text-muted">{isEn ? 'Product' : 'المنتج'}</th>
              {compare.map((product) => (
                <th key={product.id} className="border-b border-r border-navy-900/10 p-3 align-top">
                  <div className="space-y-2">
                    <Link href={lp(`/products/${product.slug}`)} className="relative mx-auto block h-24 w-24 overflow-hidden rounded-xl bg-water">
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          fill
                          sizes="96px"
                          className="object-contain p-1"
                          unoptimized={!isOptimizableImage(product.image_url)}
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-primary-500"><ShoppingBag className="h-7 w-7" /></span>
                      )}
                    </Link>
                    <Link href={lp(`/products/${product.slug}`)} className="block line-clamp-2 text-xs font-bold text-navy-900 hover:text-primary-700">
                      {product.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeCompare(product.id)}
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" /> {isEn ? 'Remove' : 'إزالة'}
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th className="border-b border-navy-900/10 bg-water/70 p-3 text-right text-xs font-semibold text-muted">{row.label}</th>
                {compare.map((product) => (
                  <td key={product.id} className="border-b border-r border-navy-900/10 p-3 font-medium text-navy-900">{row.render(product)}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th className="bg-water/70 p-3 text-right text-xs font-semibold text-muted">{isEn ? 'Buy' : 'الشراء'}</th>
              {compare.map((product) => {
                const stock = stockInfo(product.stock_status, locale);
                return (
                  <td key={product.id} className="border-r border-navy-900/10 p-3">
                    <button
                      type="button"
                      disabled={!stock.available}
                      onClick={() => {
                        addItem({ productId: product.id, name: product.name, price: productUnitPrice(product), image_url: product.image_url });
                        toast.success(isEn ? 'Added to cart' : 'تمت الإضافة إلى السلة');
                      }}
                      className="btn btn-primary min-h-0 w-full px-3 py-2 text-xs disabled:opacity-30"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" /> {isEn ? 'Add to cart' : 'أضف للسلة'}
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
