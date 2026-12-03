import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpLeft } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';
import { WhatsAppIcon } from './icons';
import { whatsappLink } from '@/lib/site-config';

type Props = {
  videoUrl?: string | null;
  posterUrl?: string | null;
  title?: string;
  description?: string;
};

export default function VideoCta({ videoUrl, posterUrl, title, description }: Props) {
  return (
    <section className="section-pad relative overflow-hidden bg-navy-950 text-white">
      {videoUrl ? (
        <video
          src={videoUrl}
          poster={posterUrl ?? undefined}
          controls
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
      ) : posterUrl ? (
        <Image src={posterUrl} alt="" fill sizes="100vw" className="object-cover opacity-30" />
      ) : null}

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(3,26,41,.96),rgba(3,26,41,.7)_55%,rgba(3,26,41,.9))]" />
      <div className="hero-ripple pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />

      <div className="shell relative z-10 grid items-end gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <SectionEyebrow number="11" label="لنبدأ" tone="dark" />
          <h2 className="display-lg mt-6 max-w-[13ch]">
            {title || 'مشروعك القادم يبدأ بمكالمة'}
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-8 text-white/55">
            {description || 'شاركنا فكرة المكان، وسنساعدك في تحويلها إلى مساحة مائية متكاملة — من التصميم حتى الصيانة.'}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
          <Link href="/quote" className="btn btn-primary w-full">
            اطلب عرض سعر
            <ArrowUpLeft className="h-4 w-4" />
          </Link>
          <Link href="/projects" className="btn btn-outline-light w-full">
            شاهد المشاريع
          </Link>
          <a
            href={whatsappLink('مرحباً، أرغب في مناقشة مشروع مسبح جديد')}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 text-xs font-semibold text-white/55 transition hover:text-white"
          >
            <WhatsAppIcon className="h-4 w-4 text-primary-300" />
            أو تحدث معنا على واتساب
          </a>
        </div>
      </div>
    </section>
  );
}
