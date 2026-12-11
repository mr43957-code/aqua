// app/quote/QuoteForm.tsx
'use client';

import { useActionState } from 'react';
import { submitQuoteAction, type QuoteResult } from './actions';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CheckCircle } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

const initialState: QuoteResult = {};

function QuoteFormInner({ services, defaultServiceId = '', locale = 'ar' }: { services: { id: string; title: string }[]; defaultServiceId?: string; locale?: Locale }) {
  const isEn = locale === 'en';
  const [state, formAction] = useActionState(submitQuoteAction, initialState);
  const searchParams = useSearchParams();
  const serviceId = searchParams.get('service') || defaultServiceId || '';

  if (state.success) {
    return (
      <div className="text-center py-8">
        <CheckCircle className="w-16 h-16 text-primary-600 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-navy-900 mb-2">{isEn ? 'Your request was sent successfully!' : 'تم إرسال طلبك بنجاح!'}</h3>
        <p className="text-muted">{isEn ? 'We will contact you within 24 hours with a detailed quote.' : 'سنتواصل معك خلال 24 ساعة بعرض سعر تفصيلي.'}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {/* Honeypot — يبقى مخفياً عن المستخدم ويمنع البوتات */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <input type="hidden" name="service_id" value={serviceId} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="quote-name" className="block text-sm font-medium text-navy-800 mb-1.5">{isEn ? 'Full name *' : 'الاسم الكامل *'}</label>
          <input id="quote-name" name="name" required placeholder={isEn ? 'Mohamed Ahmed' : 'محمد أحمد'} autoComplete="name"
            className="w-full border border-navy-900/15 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-600" />
        </div>
        <div>
          <label htmlFor="quote-phone" className="block text-sm font-medium text-navy-800 mb-1.5">{isEn ? 'Phone number *' : 'رقم الهاتف *'}</label>
          <input id="quote-phone" name="phone" required placeholder="01XXXXXXXXX" autoComplete="tel" inputMode="tel"
            className="w-full border border-navy-900/15 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-600" />
        </div>
      </div>

      <div>
        <label htmlFor="quote-email" className="block text-sm font-medium text-navy-800 mb-1.5">{isEn ? 'Email' : 'البريد الإلكتروني'}</label>
        <input id="quote-email" name="email" type="email" placeholder="email@example.com" autoComplete="email"
          className="w-full border border-navy-900/15 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-600" />
      </div>

      {services.length > 0 && !serviceId && (
        <div>
          <label htmlFor="quote-service" className="block text-sm font-medium text-navy-800 mb-1.5">{isEn ? 'Service needed' : 'الخدمة المطلوبة'}</label>
          <select id="quote-service" name="service_id"
            className="w-full border border-navy-900/15 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-600">
            <option value="">{isEn ? 'Select a service...' : 'اختر الخدمة...'}</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="quote-budget" className="block text-sm font-medium text-navy-800 mb-1.5">{isEn ? 'Approximate budget' : 'الميزانية التقريبية'}</label>
          <select id="quote-budget" name="budget"
            className="w-full border border-navy-900/15 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-600">
            <option value="">{isEn ? 'Not specified' : 'غير محدد'}</option>
            <option value={isEn ? 'Under EGP 10,000' : 'أقل من 10,000 ج.م'}>{isEn ? 'Under EGP 10,000' : 'أقل من 10,000 ج.م'}</option>
            <option value={isEn ? 'EGP 10,000 – 50,000' : '10,000 – 50,000 ج.م'}>{isEn ? 'EGP 10,000 – 50,000' : '10,000 – 50,000 ج.م'}</option>
            <option value={isEn ? 'EGP 50,000 – 100,000' : '50,000 – 100,000 ج.م'}>{isEn ? 'EGP 50,000 – 100,000' : '50,000 – 100,000 ج.م'}</option>
            <option value={isEn ? 'Over EGP 100,000' : 'أكثر من 100,000 ج.م'}>{isEn ? 'Over EGP 100,000' : 'أكثر من 100,000 ج.م'}</option>
          </select>
        </div>
        <div>
          <label htmlFor="quote-timeline" className="block text-sm font-medium text-navy-800 mb-1.5">{isEn ? 'Timeline' : 'الجدول الزمني'}</label>
          <select id="quote-timeline" name="timeline"
            className="w-full border border-navy-900/15 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-600">
            <option value="">{isEn ? 'Not specified' : 'غير محدد'}</option>
            <option value={isEn ? 'Urgent (within a week)' : 'عاجل (خلال أسبوع)'}>{isEn ? 'Urgent (within a week)' : 'عاجل (خلال أسبوع)'}</option>
            <option value={isEn ? 'Within a month' : 'خلال شهر'}>{isEn ? 'Within a month' : 'خلال شهر'}</option>
            <option value={isEn ? 'Within 3 months' : 'خلال 3 أشهر'}>{isEn ? 'Within 3 months' : 'خلال 3 أشهر'}</option>
            <option value={isEn ? 'Flexible' : 'مرن'}>{isEn ? 'Flexible' : 'مرن'}</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="quote-details" className="block text-sm font-medium text-navy-800 mb-1.5">{isEn ? 'Project details' : 'تفاصيل المشروع'}</label>
        <textarea id="quote-details" name="details" rows={4} placeholder={isEn ? 'Tell us what you need in detail: area, shape, special requirements...' : 'اشرح لنا ما تحتاجه بالتفصيل: المساحة، الشكل المطلوب، أي متطلبات خاصة...'}
          className="w-full border border-navy-900/15 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-600 resize-none" />
      </div>

      {state.error && (
        <p className="text-red-600 text-sm bg-red-50 rounded-xl p-3">{state.error}</p>
      )}

      <button type="submit"
        className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 rounded-xl transition shadow-sm">
        {isEn ? 'Send my free quote request' : 'إرسال طلب عرض السعر المجاني'}
      </button>
    </form>
  );
}

export default function QuoteForm({ services = [], defaultServiceId = '', locale = 'ar' }: { services?: { id: string; title: string }[]; defaultServiceId?: string; locale?: Locale }) {
  return (
    <Suspense fallback={<div className="animate-pulse space-y-3">{Array.from({length:4}).map((_,i)=><div key={i} className="h-10 bg-navy-900/10 rounded-xl"/>)}</div>}>
      <QuoteFormInner services={services} defaultServiceId={defaultServiceId} locale={locale} />
    </Suspense>
  );
}
