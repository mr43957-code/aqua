// components/public/ProductGallery.tsx
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { isOptimizableImage } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import ProductVisual from './ProductVisual';

type Props = {
  images: string[];
  alt: string;
  category?: string | null;
  locale?: Locale;
};

export default function ProductGallery({ images, alt, category, locale = 'ar' }: Props) {
  const isEn = locale === 'en';
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const safeImages = images.filter(Boolean);
  const current = safeImages[active];

  const move = (dir: -1 | 1) => {
    if (safeImages.length < 2) return;
    setActive((index) => (index + dir + safeImages.length) % safeImages.length);
  };

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3.2] overflow-hidden rounded-[1.6rem] border border-navy-900/[0.07] bg-white shadow-soft">
        {current ? (
          <Image
            src={current}
            alt={`${alt}${isEn ? ` — image ${active + 1}` : ` — صورة ${active + 1}`}`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-contain p-3"
            unoptimized={!isOptimizableImage(current)}
          />
        ) : (
          <ProductVisual src={null} alt={alt} category={category} sizes="(max-width: 1024px) 100vw, 50vw" />
        )}

        {current && (
          <button
            type="button"
            onClick={() => setZoom(true)}
            className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-navy-800 shadow-sm backdrop-blur transition hover:bg-white"
            aria-label={isEn ? 'Zoom image' : 'تكبير الصورة'}
          >
            <Expand className="h-4 w-4" />
          </button>
        )}

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => move(-1)}
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-navy-800 shadow-sm backdrop-blur transition hover:bg-white"
              aria-label={isEn ? 'Previous image' : 'الصورة السابقة'}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-navy-800 shadow-sm backdrop-blur transition hover:bg-white"
              aria-label={isEn ? 'Next image' : 'الصورة التالية'}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {safeImages.slice(0, 10).map((url, index) => (
            <button
              key={`${url}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={isEn ? `View image ${index + 1}` : `عرض الصورة ${index + 1}`}
              aria-current={index === active}
              className={`relative aspect-square overflow-hidden rounded-xl border bg-white transition ${
                index === active ? 'border-primary-500 ring-2 ring-primary-200' : 'border-navy-900/10 hover:border-primary-300'
              }`}
            >
              <Image
                src={url}
                alt={`${alt}${isEn ? ` thumbnail ${index + 1}` : ` مصغّرة ${index + 1}`}`}
                fill
                sizes="80px"
                className="object-contain p-1"
                unoptimized={!isOptimizableImage(url)}
              />
            </button>
          ))}
        </div>
      )}

      {zoom && current && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-950/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'View full-size image' : 'عرض الصورة بالحجم الكامل'}
          onClick={() => setZoom(false)}
        >
          <button
            type="button"
            onClick={() => setZoom(false)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-navy-900"
            aria-label={isEn ? 'Close' : 'إغلاق'}
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative h-[85vh] w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <Image
              src={current}
              alt={alt}
              fill
              sizes="100vw"
              className="object-contain"
              unoptimized={!isOptimizableImage(current)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
