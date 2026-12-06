'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';

type GalleryItem = { src: string; alt: string };

export default function GalleryGrid({ images }: { images: GalleryItem[] }) {
  const [active, setActive] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  const close = useCallback(() => setActive(null), []);
  const next = useCallback(() => setActive((i) => (i === null ? null : (i + 1) % images.length)), [images.length]);
  const prev = useCallback(() => setActive((i) => (i === null ? null : (i - 1 + images.length) % images.length)), [images.length]);
  // حماية من فهرس قديم إذا تغيّر عدد الصور بعد إعادة الجلب
  const activeImage =
    active !== null && images.length ? images[Math.min(active, images.length - 1)] : null;

  useEffect(() => {
    if (active === null) return;
    closeRef.current?.focus();
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') next();
      if (e.key === 'ArrowRight') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [active, close, next, prev]);

  if (!images.length) return null;

  return (
    <section id="gallery" className="section-pad bg-white">
      <div className="shell">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <SectionEyebrow number="07" label="المعرض" />
            <h2 className="display-lg mt-6 max-w-[13ch] text-navy-900">
              لقطات من <span className="text-primary-600">عالمنا المائي</span>
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-6 text-muted">اضغط على أي صورة لعرضها بالحجم الكامل.</p>
        </div>

        <div className="mt-10 grid auto-rows-[160px] grid-cols-2 gap-3 sm:auto-rows-[210px] lg:grid-cols-4">
          {images.slice(0, 8).map((image, i) => (
            <button
              key={`${image.src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              className={`group relative overflow-hidden rounded-[1.2rem] bg-navy-900/5 text-right ${
                i === 0 ? 'col-span-2 row-span-2' : ''
              } ${i === 3 ? 'lg:col-span-2' : ''}`}
              aria-label={`تكبير: ${image.alt}`}
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes={i === 0 ? '(max-width: 1024px) 100vw, 50vw' : '(max-width: 1024px) 50vw, 25vw'}
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-navy-950/0 transition group-hover:bg-navy-950/25" />
              <span className="absolute bottom-3 left-3 flex h-8 w-8 translate-y-1 items-center justify-center rounded-full border border-white/30 bg-navy-950/25 text-white opacity-0 backdrop-blur transition group-hover:translate-y-0 group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {activeImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-950/95 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="عرض الصورة"
            onClick={close}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
              aria-label="إغلاق"
            >
              <X className="h-5 w-5" />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); next(); }}
                  className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
                  aria-label="الصورة التالية"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); prev(); }}
                  className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
                  aria-label="الصورة السابقة"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            <motion.div
              key={activeImage.src}
              initial={reduced ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-[72svh] w-full max-w-5xl overflow-hidden rounded-[1.5rem]"
              onClick={(e) => e.stopPropagation()}
            >
              <Image src={activeImage.src} alt={activeImage.alt} fill sizes="90vw" className="object-contain" priority />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
