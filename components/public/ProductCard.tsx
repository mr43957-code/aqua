// components/public/ProductCard.tsx
'use client';

import Link from 'next/link';
import { useCartStore } from '@/store/cartStore';
import { MAX_COMPARE, useSavedStore, type SavedProduct } from '@/store/savedStore';
import { useState } from 'react';
import { toast } from 'sonner';
import { Check, Heart, Scale, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types';
import { discountPercent, productUnitPrice, stockInfo } from '@/lib/catalog';
import { localePath, type Locale } from '@/lib/i18n';
import ProductVisual from './ProductVisual';

export function toSavedProduct(product: Product): SavedProduct {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    sale_price: product.sale_price ?? null,
    currency: product.currency,
    image_url: product.image_url ?? null,
    brand: product.brand?.name ?? null,
    category: product.category?.name ?? null,
    sku: product.sku ?? null,
    stock_status: product.stock_status ?? null,
  };
}

export default function ProductCard({ product, locale = 'ar' }: { product: Product; locale?: Locale }) {
  const isEn = locale === 'en';
  const lp = (path: string) => localePath(locale, path);
  const addItem = useCartStore((s) => s.addItem);
  const toggleFavorite = useSavedStore((s) => s.toggleFavorite);
  const toggleCompare = useSavedStore((s) => s.toggleCompare);
  const favorite = useSavedStore((s) => s.favorites.some((p) => p.id === product.id));
  const comparing = useSavedStore((s) => s.compare.some((p) => p.id === product.id));
  const [added, setAdded] = useState(false);

  const price = productUnitPrice(product);
  const discount = discountPercent(product);
  const stock = stockInfo(product.stock_status, locale);
  const unavailable = !stock.available;

  const handleAdd = () => {
    if (unavailable) return;
    addItem({ productId: product.id, name: product.name, price, image_url: product.image_url });
    setAdded(true);
    toast.success(isEn ? 'Added to cart' : 'تمت الإضافة إلى السلة');
    setTimeout(() => setAdded(false), 1500);
  };

  const handleFavorite = () => {
    const nowFavorite = toggleFavorite(toSavedProduct(product));
    toast.success(nowFavorite ? (isEn ? 'Added to favorites' : 'أُضيف إلى المفضلة') : (isEn ? 'Removed from favorites' : 'أُزيل من المفضلة'));
  };

  const handleCompare = () => {
    const result = toggleCompare(toSavedProduct(product));
    if (result === 'full') toast.error(isEn ? `You can compare up to ${MAX_COMPARE} products` : `يمكن مقارنة ${MAX_COMPARE} منتجات كحد أقصى`);
    else toast.success(result === 'added' ? (isEn ? 'Added to comparison' : 'أُضيف إلى المقارنة') : (isEn ? 'Removed from comparison' : 'أُزيل من المقارنة'));
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-navy-900/[0.07] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-float">
      <div className="relative">
        <Link href={lp(`/products/${product.slug}`)} className="relative block aspect-[4/3.4] overflow-hidden bg-white">
          <ProductVisual
            src={product.image_url}
            alt={product.name}
            category={product.category?.name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="transition duration-700 group-hover:scale-105"
          />
        </Link>

        {discount > 0 && (
          <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-sand-200 px-2.5 py-1 text-xs font-bold tracking-wide text-navy-900">
            {isEn ? `${discount}% off` : `خصم ${discount}%`}
          </span>
        )}
        {!stock.available && (
          <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-navy-950/70 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
            {isEn ? 'Out of stock' : 'غير متوفر'}
          </span>
        )}

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={favorite ? (isEn ? 'Remove from favorites' : 'إزالة من المفضلة') : (isEn ? 'Add to favorites' : 'إضافة إلى المفضلة')}
            aria-pressed={favorite}
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur transition ${
              favorite
                ? 'border-red-200 bg-red-500 text-white'
                : 'border-white/60 bg-white/80 text-navy-700 hover:bg-white'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${favorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleCompare}
            aria-label={comparing ? (isEn ? 'Remove from comparison' : 'إزالة من المقارنة') : (isEn ? 'Add to comparison' : 'إضافة إلى المقارنة')}
            aria-pressed={comparing}
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur transition ${
              comparing
                ? 'border-primary-300 bg-primary-600 text-white'
                : 'border-white/60 bg-white/80 text-navy-700 hover:bg-white'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <Link href={lp(`/products/${product.slug}`)}>
          <h3 className="line-clamp-2 min-h-[2.75rem] text-sm font-bold leading-6 text-navy-900 transition hover:text-primary-700">{product.name}</h3>
        </Link>
        {product.short_description && <p className="mt-1 line-clamp-2 text-xs leading-6 text-muted">{product.short_description}</p>}
        <p className="mt-1 text-xs text-muted/70">{product.brand?.name || product.category?.name || (isEn ? 'Pool equipment' : 'معدات مسابح')}</p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="font-display text-base font-bold text-primary-700">{price.toLocaleString('en-US')}</span>
            <span className="text-xs text-muted">{product.currency}</span>
            {discount > 0 && <span className="text-xs text-muted/50 line-through">{Number(product.price).toLocaleString('en-US')}</span>}
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={unavailable}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-navy-900 text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-navy-900/15"
            aria-label={unavailable ? (isEn ? 'Out of stock' : 'غير متوفر') : added ? (isEn ? 'Added' : 'تمت الإضافة') : (isEn ? 'Add to cart' : 'أضف للسلة')}
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}
