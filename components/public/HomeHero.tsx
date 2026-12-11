'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowUpLeft, ChevronLeft, ChevronRight, Phone } from 'lucide-react';
import type { Slider, SliderItem } from '@/types';
import { PHONE_DISPLAY, whatsappLink } from '@/lib/site-config';
import { WhatsAppIcon } from './icons';

type ServiceLink = { id: string; title: string; slug: string };

type Props = {
  slider: Slider | null;
  items: SliderItem[];
  services: ServiceLink[];
  fallbackTitle: string;
  phone?: string;
};

function HighlightedTitle({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  const last = words.pop() ?? text;
  return (
    <>
      {words.length > 0 && <>{words.join(' ')} </>}
      <span className="relative inline-block text-primary-300">
        {last}
        <svg
          viewBox="0 0 220 18"
          preserveAspectRatio="none"
          className="absolute -bottom-2 right-0 h-2.5 w-full text-primary-400/70"
          aria-hidden="true"
        >
          <path d="M2 12c44-10 84-10 128 0 30 7 56 3 88-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </span>
    </>
  );
}

export default function HomeHero({ slider, items, services, fallbackTitle, phone }: Props) {
  const activeItems = items.filter((i) => i.is_active);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  // حماية من خروج الفهرس عن النطاق إذا تغيّر عدد الشرائح بعد إعادة الجلب
  const safeIndex = activeItems.length ? Math.min(index, activeItems.length - 1) : 0;
  const current = activeItems[safeIndex];
  const poster = activeItems.find((i) => i.media_type === 'image' && i.media_url)?.media_url ?? undefined;

  useEffect(() => {
    setIndex((i) => (activeItems.length ? Math.min(i, activeItems.length - 1) : 0));
  }, [activeItems.length]);

  const next = useCallback(() => {
    setIndex((i) => (activeItems.length ? (i + 1) % activeItems.length : 0));
  }, [activeItems.length]);

  const prev = () => {
    setIndex((i) => (activeItems.length ? (i - 1 + activeItems.length) % activeItems.length : 0));
  };

  useEffect(() => {
    if (!slider?.autoplay || activeItems.length < 2 || reduced || paused) return;
    const timer = setInterval(next, slider.autoplay_speed || 6500);
    return () => clearInterval(timer);
  }, [slider?.autoplay, slider?.autoplay_speed, activeItems.length, next, reduced, paused]);

  if (!activeItems.length) {
    return (
      <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-navy-950 pb-20 pt-36 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(20,184,196,.22),transparent_38%),linear-gradient(120deg,#041b2a,#06283d_55%,#0d6570)]" />
        <div className="hero-ripple absolute inset-0 opacity-60" />
        <div className="shell relative z-10">
          <p className="eyebrow eyebrow-dark">01 / خبرة المياه</p>
          <h1 className="display-xl mt-6 max-w-4xl text-balance">
            {fallbackTitle}
            <span className="sr-only"> — إنشاء وصيانة حمامات السباحة وشبكات المياه في مصر</span>
          </h1>
          <p className="lead mt-6 max-w-2xl !text-white/60">حلول متكاملة لحمامات السباحة وشبكات المياه، من التصميم حتى التشغيل والصيانة.</p>
        </div>
      </section>
    );
  }

  const title = current.title || fallbackTitle;
  const primaryHref = current.button_url || '/#quote';
  const primaryLabel = current.button_text || 'صمّم مسبحك الآن';
  const secondaryHref = current.button_secondary_url || '/services';
  const secondaryLabel = current.button_secondary_text || 'استكشف الخدمات';

  return (
    <section
      className="relative flex min-h-[100svh] items-end overflow-hidden bg-navy-950 text-white"
      aria-roledescription="carousel"
      aria-label="أبرز مشاريع وخدمات أكوا فيجن"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      {activeItems.map((item, i) =>
        item.media_url && item.media_type === 'image' ? (
          <div
            key={item.id}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{ opacity: i === safeIndex ? 1 : 0 }}
            aria-hidden={i !== safeIndex}
          >
            <Image
              src={item.media_url}
              alt={item.title ?? ''}
              fill
              priority={i === 0}
              sizes="100vw"
              className="object-cover"
            />
          </div>
        ) : null
      )}

      {current.media_type === 'video' && current.media_url && (
        <video
          key={current.id}
          src={current.media_url}
          poster={poster}
          autoPlay={!reduced}
          muted
          loop
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,26,41,.96)_0%,rgba(3,26,41,.82)_38%,rgba(3,26,41,.35)_72%,rgba(3,26,41,.5)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(3,26,41,.92)_0%,transparent_46%)]" />
      <div className="hero-ripple pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />

      <div className="shell relative z-20 flex w-full flex-col justify-end pb-6 pt-32 sm:pt-36">
        <div className="flex items-start justify-between gap-4">
          <div className="max-w-4xl">
            {current.subtitle && (
              <motion.p
                key={`${current.id}-sub`}
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="eyebrow eyebrow-dark"
              >
                {current.subtitle}
              </motion.p>
            )}

            <AnimatePresence mode="wait">
              <motion.h1
                key={`${current.id}-title`}
                initial={reduced ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="display-xl mt-6 max-w-[16ch] text-balance"
              >
                <HighlightedTitle text={title} />
                <span className="sr-only"> — إنشاء وصيانة حمامات السباحة وشبكات المياه في مصر</span>
              </motion.h1>
            </AnimatePresence>

            {current.description && (
              <motion.p
                key={`${current.id}-desc`}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6 max-w-2xl text-base leading-8 text-white/68 sm:text-lg"
              >
                {current.description}
              </motion.p>
            )}

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link href={primaryHref} className="btn btn-primary">
                {primaryLabel}
                <ArrowUpLeft className="h-4 w-4" />
              </Link>
              <Link href={secondaryHref} className="btn btn-outline-light">
                {secondaryLabel}
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </motion.div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/55">
              <a href={`tel:${(phone || PHONE_DISPLAY).replace(/\s/g, '')}`} className="inline-flex items-center gap-2 transition hover:text-white">
                <Phone className="h-4 w-4 text-primary-300" />
                <span dir="ltr">{phone || PHONE_DISPLAY}</span>
              </a>
              <a href={whatsappLink('مرحباً، أرغب في الاستفسار عن إنشاء أو صيانة مسبح')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition hover:text-white">
                <WhatsAppIcon className="h-4 w-4 text-primary-300" />
                تواصل مباشر
              </a>
            </div>
          </div>

          {activeItems.length > 1 && (
            <div className="hidden items-center gap-2 sm:flex">
              <button type="button" onClick={prev} aria-label="الشريحة السابقة" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/70 transition hover:bg-white/15 hover:text-white">
                <ChevronRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={next} aria-label="الشريحة التالية" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/70 transition hover:bg-white/15 hover:text-white">
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div className="mt-12 flex items-center justify-between gap-4 border-t border-white/15 pt-5">
          <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto">
            {services.slice(0, 6).map((service, i) => (
              <Link
                key={service.id}
                href={`/services/${service.slug}`}
                className="group flex flex-shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-medium text-white/55 transition hover:bg-white/10 hover:text-white sm:text-xs"
              >
                <span className="font-mono text-xs tracking-wider text-primary-300/80">{String(i + 1).padStart(2, '0')}</span>
                <span>{service.title}</span>
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeItems.length > 1 && (
              <div className="hidden items-center gap-1.5 sm:flex">
                {activeItems.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    className={`h-1.5 rounded-full transition-all ${i === safeIndex ? 'w-6 bg-primary-400' : 'w-1.5 bg-white/30 hover:bg-white/60'}`}
                    aria-label={`الشريحة ${i + 1}`}
                    aria-current={i === safeIndex ? 'true' : undefined}
                  />
                ))}
              </div>
            )}
            <span className="hidden text-xs tracking-[0.18em] text-white/55 md:inline">SCROLL</span>
            <span className="relative flex h-8 w-5 items-start justify-center rounded-full border border-white/25">
              <span className="mt-1.5 h-1.5 w-1 rounded-full bg-primary-300 animate-scroll-cue" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
