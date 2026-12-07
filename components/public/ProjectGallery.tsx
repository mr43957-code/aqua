// components/public/ProjectGallery.tsx
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, MoveHorizontal, X } from 'lucide-react';
import { isOptimizableImage } from '@/lib/catalog';

type Props = {
  images: string[];
  title: string;
  before?: string | null;
  after?: string | null;
};

export default function ProjectGallery({ images, title, before, after }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const [ratio, setRatio] = useState(50);
  const hasCompare = Boolean(before && after);

  const close = () => setActive(null);
  const move = (dir: -1 | 1) => {
    if (active === null) return;
    setActive((active + dir + images.length) % images.length);
  };

  return (
    <div className="space-y-6">
      {hasCompare && (
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy-900">
            <MoveHorizontal className="h-4 w-4 text-primary-600" />
            قبل / بعد — اسحب للمقارنة
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.6rem] border border-navy-900/10 bg-navy-950">
            <Image
              src={after!}
              alt={`${title} — بعد التنفيذ`}
              fill
              sizes="(max-width: 1024px) 100vw, 70vw"
              className="object-cover"
              unoptimized={!isOptimizableImage(after!)}
            />
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${ratio}%` }}>
              <Image
                src={before!}
                alt={`${title} — قبل التنفيذ`}
                fill
                sizes="(max-width: 1024px) 100vw, 70vw"
                className="object-cover"
                unoptimized={!isOptimizableImage(before!)}
              />
              <span className="absolute right-3 top-3 rounded-full bg-navy-950/70 px-3 py-1 text-[10px] font-bold text-white backdrop-blur">قبل</span>
            </div>
            <span className="absolute left-3 top-3 rounded-full bg-primary-600/90 px-3 py-1 text-[10px] font-bold text-white backdrop-blur">بعد</span>
            <div className="absolute inset-y-0 w-0.5 bg-white/90 shadow" style={{ left: `${ratio}%` }} aria-hidden="true" />
            <input
              type="range"
              min={0}
              max={100}
              value={ratio}
              onChange={(e) => setRatio(Number(e.target.value))}
              aria-label="نسبة المقارنة بين قبل وبعد"
              className="absolute inset-x-0 bottom-3 mx-auto w-4/5 cursor-ew-resize accent-primary-500"
            />
          </div>
        </div>
      )}

      {images.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-bold text-navy-900">معرض المشروع</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((url, index) => (
              <button
                key={`${url}-${index}`}
                type="button"
                onClick={() => setActive(index)}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-navy-900/10 bg-navy-950"
                aria-label={`عرض صورة المشروع ${index + 1}`}
              >
                <Image
                  src={url}
                  alt={`${title} — صورة ${index + 1}`}
                  fill
                  sizes="(max-width: 640px) 50vw, 33vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                  unoptimized={!isOptimizableImage(url)}
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {active !== null && images[active] && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-950/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="عرض صورة المشروع"
          onClick={close}
        >
          <button
            type="button"
            onClick={close}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-navy-900"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); move(-1); }}
                className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur hover:bg-white/30"
                aria-label="الصورة السابقة"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); move(1); }}
                className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur hover:bg-white/30"
                aria-label="الصورة التالية"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </>
          )}
          <div className="relative h-[85vh] w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            <Image
              src={images[active]}
              alt={`${title} — صورة ${active + 1}`}
              fill
              sizes="100vw"
              className="object-contain"
              unoptimized={!isOptimizableImage(images[active])}
            />
          </div>
        </div>
      )}
    </div>
  );
}
