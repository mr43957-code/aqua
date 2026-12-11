// components/public/AddToCartButton.tsx
'use client';

import { useState } from 'react';
import { Minus, Plus, ShoppingCart } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { toast } from 'sonner';
import { productUnitPrice, stockInfo } from '@/lib/catalog';
import type { Product } from '@/types';
import type { Locale } from '@/lib/i18n';

export default function AddToCartButton({ product, locale = 'ar' }: { product: Product; locale?: Locale }) {
  const isEn = locale === 'en';
  const addItem = useCartStore((s) => s.addItem);
  const [qty, setQty] = useState(1);
  const price = productUnitPrice(product);
  const stock = stockInfo(product.stock_status, locale);
  const maxQty = typeof product.stock_quantity === 'number' && product.stock_quantity > 0 ? product.stock_quantity : undefined;

  const handleAdd = () => {
    addItem({ productId: product.id, name: product.name, price, image_url: product.image_url }, qty);
    toast.success(isEn ? 'Added to cart' : 'تمت الإضافة إلى السلة');
  };

  if (!stock.available) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
        {isEn
          ? `${stock.label} — you can request a quote or contact us about availability.`
          : `${stock.label} — يمكنك طلب عرض سعر أو التواصل للاستفسار عن التوفر.`}
      </div>
    );
  }

  const changeQty = (next: number) => {
    const value = Math.max(1, maxQty ? Math.min(maxQty, next) : next);
    setQty(Number.isFinite(value) ? value : 1);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-xl border border-navy-900/10 bg-white">
          <button
            type="button"
            onClick={() => changeQty(qty - 1)}
            className="flex h-11 w-11 items-center justify-center text-navy-900/60 transition hover:text-primary-700 disabled:opacity-30"
            disabled={qty <= 1}
            aria-label={isEn ? 'Decrease quantity' : 'تقليل الكمية'}
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            type="number"
            min={1}
            max={maxQty}
            value={qty}
            onChange={(e) => changeQty(Number(e.target.value))}
            className="h-11 w-14 border-x border-navy-900/10 text-center text-sm font-bold text-navy-900 focus:outline-none"
            aria-label={isEn ? 'Quantity' : 'الكمية'}
          />
          <button
            type="button"
            onClick={() => changeQty(qty + 1)}
            className="flex h-11 w-11 items-center justify-center text-navy-900/60 transition hover:text-primary-700 disabled:opacity-30"
            disabled={maxQty !== undefined && qty >= maxQty}
            aria-label={isEn ? 'Increase quantity' : 'زيادة الكمية'}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button type="button" onClick={handleAdd} className="btn btn-primary flex-1 min-w-[12rem]">
          <ShoppingCart className="h-4 w-4" />
          {isEn ? 'Add to cart' : 'أضف للسلة'}
        </button>
      </div>
      <p className="text-xs text-muted">
        {stock.label}
        {maxQty !== undefined ? (isEn ? ` — max ${maxQty} units` : ` — الحد الأقصى ${maxQty} قطعة`) : ''}
      </p>
    </div>
  );
}
