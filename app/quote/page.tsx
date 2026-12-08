// app/quote/page.tsx - Server Component
import type { Metadata } from 'next';
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import QuoteForm from './QuoteForm';
import QuoteCalculator from '@/components/public/QuoteCalculator';
import { getPublicQuotePricing, getQuoteServices } from '@/lib/actions/public-data';
import { DEFAULT_QUOTE_PRICING } from '@/lib/quote/pricing';
import type { QuotePricing } from '@/lib/quote/types';
import { CheckCircle } from 'lucide-react';

export const metadata: Metadata = { alternates: { canonical: '/quote' }, title: 'حاسبة المقاسات وعرض السعر', description: 'احسب مقاسات مسبحك واحصل على عرض سعر تفصيلي لحظي، أو اطلب عرض سعر مجاني من فريق أكوا فيجن خلال 24 ساعة.' };

export default async function QuotePage() {
  let services: any[] = [];
  let pricing: QuotePricing = DEFAULT_QUOTE_PRICING;
  try {
    [services, pricing] = await Promise.all([getQuoteServices(), getPublicQuotePricing()]);
  } catch {}

  const benefits = [
    'استشارة مجانية من متخصص',
    'عرض سعر تفصيلي خلال 24 ساعة',
    'بدون أي التزام أو رسوم',
    'ضمان أفضل الأسعار',
  ];

  return (
    <PublicLayout>
      <Breadcrumbs crumbs={[{ label: 'طلب عرض سعر' }]} />
      <PageHero title="حاسبة المقاسات وعرض السعر" subtitle="احسب مقاسات مسبحك، شاهد البنود التقديرية، وأرسل طلبك في دقائق" pageKey="quote" />

      <div className="max-w-5xl mx-auto px-4 pt-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-primary-100 bg-primary-50/70 p-5">
          <div>
            <h2 className="text-base font-bold text-gray-900">تحتاج تصميمًا هندسيًا أعمق؟</h2>
            <p className="mt-1 text-sm text-gray-600">
              استوديو التصميم الهندسي يحسب الهيدروليك والمواسير وTDH والمضخات والفلاتر والكيمياء والتسخين والحصر المدني وBOQ مع تقرير قابل للمراجعة.
            </p>
          </div>
          <Link
            href="/design"
            className="shrink-0 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary-700"
          >
            فتح استوديو التصميم الهندسي
          </Link>
        </div>
      </div>

      <QuoteCalculator pricing={pricing} />

      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900">أو أرسل طلبك يدوياً</h2>
          <p className="mt-2 text-sm text-gray-500">تفضل التواصل المباشر؟ اترك بياناتك وسيتواصل معك فريقنا خلال 24 ساعة.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <h2 className="text-xl font-bold text-gray-900 mb-5">لماذا تختار خدماتنا؟</h2>
            <div className="space-y-4">
              {benefits.map((b, i) => (
                <div key={i} className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <p className="text-gray-700 text-sm font-medium">{b}</p>
                </div>
              ))}
            </div>
            {services.length > 0 && (
              <div className="mt-8 bg-primary-50 rounded-2xl p-5">
                <h3 className="font-bold text-gray-900 mb-3 text-sm">خدماتنا المتاحة</h3>
                <ul className="space-y-1">
                  {services.map((s) => (
                    <li key={s.id} className="text-sm text-gray-600 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary-500 rounded-full" />
                      {s.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-gray-100 p-7">
            <h2 className="text-xl font-bold text-gray-900 mb-5">تفاصيل طلبك</h2>
            <QuoteForm services={services} />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
