// app/favorites/FavoritesClient.tsx
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useSavedStore } from '@/store/savedStore';
import { useCartStore } from '@/store/cartStore';
import { formatPrice, isOptimizableImage, productUnitPrice, stockInfo } from '@/lib/catalog';
import { localePath, type Locale } from '@/lib/i18n';

export default function FavoritesClient({ locale = 'ar' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const lp = (path: string) => localePath(locale, path);
  const favorites = useSavedStore((s) => s.favorites);
  const removeFavorite = useSavedStore((s) => s.removeFavorite);
  const addItem = useCartStore((s) => s.addItem);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="h-64 animate-pulse rounded-3xl bg-white" aria-hidden="true" />;

  if (!favorites.length) {
    return (
      <div className="rounded-[2rem] border border-navy-900/10 bg-white px-6 py-16 text-center">
        <Heart className="mx-auto h-10 w-10 text-primary-500" />
        <h2 className="mt-4 text-xl font-bold text-navy-900">{isEn ? 'Your favorites list is empty' : 'قائمة المفضلة فارغة'}</h2>
        <p className="mt-2 text-sm text-muted">{isEn ? 'Tap the heart icon on any product to save it here.' : 'اضغط على أيقونة القلب في أي منتج لتحفظه هنا.'}</p>
        <Link href={lp('/products')} className="btn btn-primary mt-6">{isEn ? 'Browse products' : 'تصفح المنتجات'}</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {favorites.map((product) => {
        const price = productUnitPrice(product);
        const stock = stockInfo(product.stock_status, locale);
        return (
          <article key={product.id} className="flex flex-col overflow-hidden rounded-2xl border border-navy-900/[0.07] bg-white">
            <Link href={lp(`/products/${product.slug}`)} className="relative aspect-[4/3] bg-water">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-contain p-2"
                  unoptimized={!isOptimizableImage(product.image_url)}
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-primary-500"><ShoppingBag className="h-8 w-8" /></span>
              )}
            </Link>
            <div className="flex flex-1 flex-col p-4">
              <Link href={lp(`/products/${product.slug}`)} className="line-clamp-2 text-sm font-bold text-navy-900 hover:text-primary-700">
                {product.name}
              </Link>
              <p className="mt-1 text-xs text-muted">{product.brand || product.category || (isEn ? 'Pool equipment' : 'معدات مسابح')}</p>
              <p className={`mt-1 text-xs font-semibold ${stock.available ? 'text-emerald-600' : 'text-red-600'}`}>{stock.label}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                <p className="text-sm font-bold text-primary-700">{formatPrice(price)} <span className="text-xs font-normal text-muted">{isEn ? 'EGP' : 'ج.م'}</span></p>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={!stock.available}
                    onClick={() => {
                      addItem({ productId: product.id, name: product.name, price, image_url: product.image_url });
                      toast.success(isEn ? 'Added to cart' : 'تمت الإضافة إلى السلة');
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-900 text-white hover:bg-primary-600 disabled:opacity-30"
                    aria-label={isEn ? 'Add to cart' : 'أضف للسلة'}
                  >
                    <ShoppingBag className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { removeFavorite(product.id); toast.success(isEn ? 'Removed from favorites' : 'أُزيل من المفضلة'); }}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-navy-900/10 text-muted hover:text-red-600"
                    aria-label={isEn ? 'Remove from favorites' : 'إزالة من المفضلة'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
