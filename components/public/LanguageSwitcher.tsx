// components/public/LanguageSwitcher.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import { clsx } from 'clsx';
import {
  alternateLocalePath,
  LOCALE_COOKIE,
  type Locale,
} from '@/lib/i18n';

type Props = {
  locale: Locale;
  variant?: 'header' | 'mobile';
  className?: string;
};

/**
 * زر تبديل اللغة في الهيدر. يحفظ الاختيار في كوكي NEXT_LOCALE،
 * وينقل إلى المسار المكافئ في اللغة الأخرى (/about ↔ /en/about).
 */
export default function LanguageSwitcher({ locale, variant = 'header', className }: Props) {
  const pathname = usePathname() || '/';
  const { locale: target, href } = alternateLocalePath(pathname);
  const [suffix, setSuffix] = useState('');

  // يُقرأ بعد التركيب لتجنب اختلاف SSR/CSR، ويحافظ على الاستعلام والمرساة.
  useEffect(() => {
    setSuffix(`${window.location.search || ''}${window.location.hash || ''}`);
  }, [pathname]);

  const fullHref = `${href}${suffix}`;

  const remember = () => {
    document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
  };

  const label = target === 'en' ? 'English' : 'العربية';
  const aria = target === 'en' ? 'Switch to English' : 'التبديل إلى العربية';

  if (variant === 'mobile') {
    return (
      <Link
        href={fullHref}
        hrefLang={target}
        onClick={remember}
        className={clsx('inline-flex items-center gap-2 font-semibold text-primary-300 transition hover:text-primary-200', className)}
        aria-label={aria}
      >
        <Languages className="h-4 w-4" aria-hidden="true" />
        {label}
      </Link>
    );
  }

  return (
    <Link
      href={fullHref}
      hrefLang={target}
      onClick={remember}
      className={clsx(
        'flex h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 text-xs font-bold text-white/80 transition hover:bg-white/[0.14] hover:text-white',
        className
      )}
      aria-label={aria}
      title={aria}
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span dir="ltr">{locale === 'ar' ? 'EN' : 'AR'}</span>
    </Link>
  );
}
