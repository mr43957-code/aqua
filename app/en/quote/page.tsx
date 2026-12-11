// app/en/quote/page.tsx — English quote request
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import QuoteForm from '@/app/quote/QuoteForm';
import { getQuoteServices } from '@/lib/actions/public-data';
import { CheckCircle, ArrowUpRight } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Request a quote',
  description:
    'Send your pool or water system requirements and get a free, detailed quote from the Aqua Vision team within 24 hours.',
  path: '/quote',
  locale: 'en',
});

export default async function EnglishQuotePage() {
  let services: any[] = [];
  try {
    services = await getQuoteServices();
  } catch {}

  const benefits = [
    'Free consultation with a specialist',
    'Detailed quote within 24 hours',
    'No obligation and no fees',
    'Best-price commitment',
  ];

  return (
    <PublicLayout locale="en">
      <Breadcrumbs locale="en" crumbs={[{ label: 'Request a quote' }]} />
      <PageHero
        title="Request a quote"
        subtitle="Tell us about your project and our team will prepare an itemised estimate"
        pageKey="quote"
      />

      <div className="max-w-5xl mx-auto px-4 pt-6">
        <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-primary-100 bg-primary-50/70 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-navy-900">Want a faster start?</h2>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Send a quick request and we will get back with a clear estimate. For full hydraulic and BOQ engineering, use
              the Arabic design studio.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link
              href="/en/contact"
              className="rounded-xl bg-primary-600 px-4 py-2.5 text-center text-sm font-bold text-white transition hover:bg-primary-700"
            >
              Contact us
            </Link>
            <Link
              href="/en/services"
              className="rounded-xl border border-primary-600 px-4 py-2.5 text-center text-sm font-bold text-primary-700 transition hover:bg-primary-50"
            >
              Our services
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <h2 className="text-xl font-bold text-navy-900 mb-5">Why choose us?</h2>
            <div className="space-y-4">
              {benefits.map((b) => (
                <div key={b} className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-primary-600 flex-shrink-0" />
                  <p className="text-navy-800 text-sm font-medium">{b}</p>
                </div>
              ))}
            </div>
            {services.length > 0 && (
              <div className="mt-8 bg-primary-50 rounded-2xl p-5">
                <h3 className="font-bold text-navy-900 mb-3 text-sm">Available services</h3>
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
            <Link href="/en/design" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline">
              About the engineering design studio <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-navy-900/10 p-7">
            <h2 className="text-xl font-bold text-navy-900 mb-5">Your request details</h2>
            <QuoteForm services={services} locale="en" />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
