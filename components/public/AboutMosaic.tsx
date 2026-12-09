'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpLeft, BadgeCheck, Ruler, Settings2, Waves } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';

type Props = {
  images: (string | null | undefined)[];
  description?: string;
};

const capabilities = [
  { icon: Ruler, title: 'تصميم هندسي مدروس', text: 'دراسة الموقع والمساحات قبل التنفيذ.' },
  { icon: BadgeCheck, title: 'تنفيذ بمعايير عالية', text: 'مواد ومعدات مختارة بعناية.' },
  { icon: Settings2, title: 'تشغيل وصيانة', text: 'متابعة دورية تحافظ على كفاءة المسبح.' },
];

function Photo({ src, alt, className = '' }: { src?: string | null; alt: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-navy-900/5 ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes="(max-width: 768px) 80vw, 32vw" className="object-cover" />
      ) : (
        <div className="absolute inset-0 bg-[linear-gradient(140deg,#e9f7f8,#f7fbfc_56%,#e9dcc3)]">
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-primary-600/60">
            <Waves className="h-9 w-9" />
            <span className="text-[10px] font-semibold tracking-widest">أكوا فيجن</span>
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/30 via-transparent to-transparent" />
    </div>
  );
}

export default function AboutMosaic({ images, description }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y1 = useTransform(scrollYProgress, [0, 1], [-18, 26]);
  const y2 = useTransform(scrollYProgress, [0, 1], [22, -28]);
  const y3 = useTransform(scrollYProgress, [0, 1], [-10, 16]);

  return (
    <section id="about" className="section-pad relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute -left-40 top-16 h-96 w-96 rounded-full bg-primary-100/40 blur-3xl" />
      <div className="shell relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionEyebrow number="02" label="من نحن" />
          <h2 className="display-lg mt-6 max-w-[13ch] text-navy-900">
            هندسة ماء <span className="text-primary-600">تليق بالمكان</span>
          </h2>
          <p className="lead mt-6 max-w-xl">
            {description ||
              'نعمل على تصميم وتنفيذ وصيانة حمامات السباحة وشبكات المياه، بفريق متخصص واهتمام بالتفاصيل من أول فكرة حتى آخر لمسة.'}
          </p>

          <div className="mt-8 space-y-3">
            {capabilities.map((item) => (
              <div key={item.title} className="group flex items-start gap-4 rounded-2xl border border-navy-900/[0.07] bg-water/70 p-4 transition hover:border-primary-200 hover:bg-white hover:shadow-soft">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 transition group-hover:bg-primary-600 group-hover:text-white">
                  <item.icon className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-navy-900">{item.title}</h3>
                  <p className="mt-1 text-xs leading-6 text-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/about" className="btn btn-dark">
              تعرف علينا
              <ArrowUpLeft className="h-4 w-4" />
            </Link>
            <Link href="/services" className="btn btn-outline">
              خدماتنا
            </Link>
          </div>
        </div>

        <div ref={ref} className="relative h-[430px] sm:h-[540px] lg:h-[620px]">
          <motion.div
            style={{ y: reduced ? 0 : y1 }}
            className="absolute right-0 top-0 h-[76%] w-[78%] overflow-hidden rounded-[2rem] shadow-float image-wave"
          >
            <Photo src={images[0]} alt="مسبح من مشاريع أكوا فيجن" className="h-full w-full" />
          </motion.div>

          <motion.div
            style={{ y: reduced ? 0 : y2 }}
            className="absolute bottom-0 left-0 z-20 h-[48%] w-[50%] overflow-hidden rounded-[1.6rem] border-[6px] border-white shadow-float"
          >
            <Photo src={images[1]} alt="تفاصيل تنفيذ مسبح" className="h-full w-full" />
          </motion.div>

          <motion.div
            style={{ y: reduced ? 0 : y3 }}
            className="absolute left-[4%] top-[4%] z-10 h-[30%] w-[36%] overflow-hidden rounded-[1.4rem] border-[5px] border-white shadow-soft"
          >
            <Photo src={images[2]} alt="معدات وتشغيل المسبح" className="h-full w-full" />
          </motion.div>

          <div className="absolute bottom-[8%] right-[4%] z-30 flex h-24 w-24 flex-col items-center justify-center rounded-full border border-primary-500/20 bg-navy-900 text-center text-white shadow-float sm:h-28 sm:w-28">
            <Waves className="mb-1 h-5 w-5 text-primary-300" />
            <span className="font-display text-[11px] font-bold leading-tight">أكوا فيجن</span>
            <span className="mt-1 text-[10px] tracking-[0.16em] text-white/60">WATER SYSTEMS</span>
          </div>
        </div>
      </div>
    </section>
  );
}
