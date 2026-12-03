// components/public/ProductCard.tsx
'use client';

import Link from 'next/link';
import { useCartStore } from '@/store/cartStore';
import { useState } from 'react';
import { toast } from 'sonner';
import { Check, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types';
import ProductVisual from './ProductVisual';

export default function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);
  const price = product.sale_price ?? product.price;
  const unavailable = product.stock_status === 'out_of_stock';

  const handleAdd = () => {
    if (unavailable) return;
    addItem({ productId: product.id, name: product.name, price, image_url: product.image_url });
    setAdded(true);
    toast.success('تمت الإضافة إلى السلة');
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-navy-900/[0.07] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-float">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3.4] overflow-hidden bg-white">
        <ProductVisual
          src={product.image_url}
          alt={product.name}
          category={product.category?.name}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="transition duration-700 group-hover:scale-105"
        />
        {product.sale_price && (
          <span className="absolute right-3 top-3 rounded-full bg-sand-200 px-2.5 py-1 text-[9px] font-bold tracking-wide text-navy-900">
            عرض
          </span>
        )}
        {unavailable && (
          <span className="absolute right-3 top-3 rounded-full bg-navy-950/70 px-2.5 py-1 text-[9px] font-bold text-white backdrop-blur">
            غير متوفر
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link href={`/products/${product.slug}`}>
          <h3 className="line-clamp-2 min-h-[2.75rem] text-sm font-bold leading-6 text-navy-900 transition hover:text-primary-700">{product.name}</h3>
        </Link>
        {product.short_description && <p className="mt-1 line-clamp-2 text-xs leading-6 text-muted">{product.short_description}</p>}
        <p className="mt-1 text-[10px] text-muted/70">{product.category?.name || 'معدات مسابح'}</p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="font-display text-base font-bold text-primary-700">{price.toLocaleString('en-US')}</span>
            <span className="text-[10px] text-muted">{product.currency}</span>
            {product.sale_price && <span className="text-[10px] text-muted/50 line-through">{product.price.toLocaleString('en-US')}</span>}
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={unavailable}
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-navy-900 text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-navy-900/15"
            aria-label={unavailable ? 'غير متوفر' : added ? 'تمت الإضافة' : 'أضف للسلة'}
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}
