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

export const metadata: Metadata = { alternates: { canonical: '/quote' }, title: 'الحاسبة التفصيلية وعرض السعر', description: 'احسب مقاسات مسبحك وبنود التكلفة التقديرية بدقة، أو ابدأ بالمساعد السريع، وأرسل طلب عرض سعر مجاني من فريق أكوا فيجن خلال 24 ساعة.' };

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
      <PageHero title="الحاسبة التفصيلية وعرض السعر" subtitle="احسب المقاسات والبنود التقديرية بدقة، ثم أرسل طلبك أو انتقل إلى استوديو التصميم الهندسي" pageKey="quote" />

      <div className="max-w-5xl mx-auto px-4 pt-6">
        <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-primary-100 bg-primary-50/70 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-navy-900">هل تريد بداية أسرع؟</h2>
            <p className="mt-1 max-w-xl text-sm text-muted">
              المساعد الذكي في الرئيسية يبني تصورًا مبدئيًا في دقائق، بينما استوديو التصميم الهندسي يحسب الهيدروليك والمواسير وTDH والمضخات والفلاتر والكيمياء والتسخين والحصر المدني وBOQ مع تقرير قابل للمراجعة.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link
              href="/#quote"
              className="rounded-xl bg-primary-600 px-4 py-2.5 text-center text-sm font-bold text-white transition hover:bg-primary-700"
            >
              المساعد الذكي
            </Link>
            <Link
              href="/design"
              className="rounded-xl border border-primary-600 px-4 py-2.5 text-center text-sm font-bold text-primary-700 transition hover:bg-primary-50"
            >
              استوديو التصميم
            </Link>
          </div>
        </div>
      </div>

      <QuoteCalculator pricing={pricing} />

      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-navy-900">أو أرسل طلبك يدوياً</h2>
          <p className="mt-2 text-sm text-muted">تفضل التواصل المباشر؟ اترك بياناتك وسيتواصل معك فريقنا خلال 24 ساعة.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <h2 className="text-xl font-bold text-navy-900 mb-5">لماذا تختار خدماتنا؟</h2>
            <div className="space-y-4">
              {benefits.map((b, i) => (
                <div key={i} className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-primary-600 flex-shrink-0" />
                  <p className="text-navy-800 text-sm font-medium">{b}</p>
                </div>
              ))}
            </div>
            {services.length > 0 && (
              <div className="mt-8 bg-primary-50 rounded-2xl p-5">
                <h3 className="font-bold text-navy-900 mb-3 text-sm">خدماتنا المتاحة</h3>
                <ul className="space-y-1">
                  {services.map((s) => (
                    <li key={s.id} className="text-sm text-muted flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary-600 rounded-full" />
                      {s.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-navy-900/10 p-7">
            <h2 className="text-xl font-bold text-navy-900 mb-5">تفاصيل طلبك</h2>
            <QuoteForm services={services} />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
