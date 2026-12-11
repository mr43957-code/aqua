// app/not-found.tsx
import Link from 'next/link';
import { SearchX } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'الصفحة غير موجودة',
  description: 'الصفحة التي تبحث عنها غير موجودة أو تم نقلها. عد إلى الصفحة الرئيسية أو استخدم البحث.',
  path: '/404',
  index: false,
});

export default function NotFound() {
  return (
    <div id="main-content" dir="rtl" className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <SearchX className="w-12 h-12 text-gray-300 mx-auto mb-4" aria-hidden="true" />
        <h1 className="text-xl font-bold mb-2">الصفحة غير موجودة</h1>
        <p className="text-gray-500 mb-6">الصفحة التي تبحث عنها غير موجودة أو تم نقلها.</p>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg bg-primary-600 px-5 py-2 text-white transition hover:bg-primary-700">
          العودة للرئيسية
        </Link>
      </div>
    </div>
  );
}
