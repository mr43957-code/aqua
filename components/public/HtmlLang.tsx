// components/public/HtmlLang.tsx
'use client';

import { useEffect } from 'react';
import type { Locale } from '@/lib/i18n';

/** يضبط lang/dir على عنصر html بعد التركيب (الجذر يبدأ عربيًا للتوافق مع الصفحات العربية). */
export default function HtmlLang({ locale }: { locale: Locale }) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = { lang: root.lang, dir: root.dir };
    root.lang = locale === 'en' ? 'en' : 'ar';
    root.dir = locale === 'en' ? 'ltr' : 'rtl';
    return () => {
      root.lang = previous.lang;
      root.dir = previous.dir;
    };
  }, [locale]);

  return null;
}
