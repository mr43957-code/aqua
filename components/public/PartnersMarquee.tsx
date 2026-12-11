// components/public/PartnersMarquee.tsx
'use client';

import Image from 'next/image';

export type Partner = {
  id: string;
  name: string;
  logo_url: string | null;
  website_url: string | null;
};

export default function PartnersMarquee({ partners }: { partners: Partner[] }) {
  if (!partners.length) return null;

  const copies = [...partners, ...partners];

  return (
    <section className="relative overflow-hidden border-b border-navy-900/[0.06] bg-water py-8" dir="rtl">
      <div className="shell mb-5 flex items-center justify-between gap-4">
        <p className="eyebrow !text-[0.62rem]">موردون معتمدون</p>
        <p className="text-xs text-muted/70">شركاء نعمل معهم بثقة</p>
      </div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-water to-transparent sm:w-28" />
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-water to-transparent sm:w-28" />
        <div className="flex w-max animate-marquee items-center">
          {copies.map((partner, idx) => {
            const content = partner.logo_url ? (
              <div className="relative h-9 w-28 opacity-55 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0 sm:h-10 sm:w-32">
                <Image src={partner.logo_url} alt={partner.name} fill sizes="128px" className="object-contain" />
              </div>
            ) : (
              <span className="whitespace-nowrap text-sm font-semibold text-navy-800/45 transition group-hover:text-primary-700">
                {partner.name}
              </span>
            );
            const className =
              'group mx-2 flex h-16 flex-shrink-0 items-center justify-center rounded-2xl border border-transparent px-5 transition hover:border-navy-900/[0.06] hover:bg-white';

            return partner.website_url ? (
              <a
                key={`${partner.id}-${idx}`}
                href={partner.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
                aria-label={partner.name}
              >
                {content}
              </a>
            ) : (
              <div key={`${partner.id}-${idx}`} className={className}>
                {content}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
