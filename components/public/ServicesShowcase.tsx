'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpLeft, Wrench } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';

type Service = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  cover_image_url?: string | null;
};

export default function ServicesShowcase({ services }: { services: Service[] }) {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const current = services[active] ?? services[0];

  if (!services.length) return null;

  return (
    <section id="services" className="section-pad relative overflow-hidden bg-water">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-navy-900/10 to-transparent" />
      <div className="shell">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <SectionEyebrow number="03" label="الخدمات" />
            <h2 className="display-lg mt-6 max-w-[14ch] text-navy-900">
              خدمات متكاملة <span className="text-primary-600">تحت سقف واحد</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-8 text-muted">
            من الفكرة والتصميم إلى التشغيل والصيانة، نرافقك في كل خطوة بخبرة هندسية وفريق ميداني.
          </p>
        </div>

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="hidden lg:block">
            <div className="relative aspect-[4/3.4] overflow-hidden rounded-[2rem] bg-navy-900/5 shadow-float">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={reduced ? false : { opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? undefined : { opacity: 0, scale: 1.01 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0"
                >
                  {current.cover_image_url ? (
                    <Image src={current.cover_image_url} alt={current.title} fill sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover" />
                  ) : (
                    <div className="absolute inset-0 bg-[linear-gradient(145deg,#e9f7f8,#f7fbfc_60%,#e9dcc3)]">
                      <div className="absolute inset-0 flex items-center justify-center text-primary-600/60">
                        <Wrench className="h-16 w-16" />
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/10 to-transparent" />
                </motion.div>
              </AnimatePresence>
              <div className="absolute inset-x-0 bottom-0 z-10 p-6">
                <p className="text-[10px] tracking-[0.18em] text-primary-300">0{active + 1} / SERVICE</p>
                <p className="mt-2 font-display text-xl font-bold text-white">{current.title}</p>
              </div>
            </div>
          </div>

          <div className="hidden border-t border-navy-900/10 lg:block">
            {services.map((service, i) => (
              <Link
                key={service.id}
                href={`/services/${service.slug}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={`group flex items-start gap-4 border-b border-navy-900/10 px-1 py-5 transition-colors sm:items-center sm:gap-6 sm:py-6 ${
                  active === i ? 'text-navy-900' : 'text-navy-900/65 hover:text-navy-900'
                }`}
              >
                <span className={`mt-1 font-mono text-[10px] tracking-[0.16em] transition-colors sm:mt-0 ${active === i ? 'text-primary-600' : 'text-muted/50'}`}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-semibold leading-snug sm:text-xl">{service.title}</span>
                  {service.description && (
                    <span className="mt-1.5 hidden max-w-lg text-xs leading-6 text-muted sm:block">{service.description}</span>
                  )}
                </span>
                <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border transition ${
                  active === i
                    ? 'border-primary-500 bg-primary-500 text-white'
                    : 'border-navy-900/10 text-navy-900/35 group-hover:border-primary-300 group-hover:text-primary-600'
                }`}>
                  <ArrowUpLeft className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:hidden">
          {services.map((service, i) => (
            <Link key={service.id} href={`/services/${service.slug}`} className="group overflow-hidden rounded-[1.5rem] border border-navy-900/[0.07] bg-white shadow-sm">
              <div className="relative h-44 overflow-hidden bg-primary-50">
                {service.cover_image_url ? (
                  <Image src={service.cover_image_url} alt={service.title} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />
                ) : (
                  <div className="flex h-full items-center justify-center text-primary-300">
                    <Wrench className="h-10 w-10" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/55 to-transparent" />
                <span className="absolute right-4 top-4 font-mono text-[10px] tracking-widest text-white/60">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <div className="p-4">
                <h3 className="font-display text-base font-bold text-navy-900">{service.title}</h3>
                {service.description && <p className="mt-2 line-clamp-2 text-xs leading-6 text-muted">{service.description}</p>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
