// app/en/design/page.tsx — English design studio overview
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import { pageMetadata } from '@/lib/seo';
import { ArrowUpRight, Droplets, Gauge, HardHat, PencilRuler, Ruler, ShieldCheck, Waves } from 'lucide-react';

export const metadata = pageMetadata({
  title: 'Engineering design studio',
  description:
    'Aqua Vision engineering design studio: geometry, hydraulics, pumps, filtration, chemistry, heating and a reviewable engineering report for your pool.',
  path: '/design',
  locale: 'en',
});

const capabilities = [
  { icon: Ruler, title: 'Geometry & volumes', text: 'Pool shape, surface area, volume and turnover calculations from your dimensions.' },
  { icon: Droplets, title: 'Hydraulics & pipes', text: 'Flow rates, pipe sizing, velocity checks and total dynamic head (TDH).' },
  { icon: Gauge, title: 'Pumps & filters', text: 'Equipment selection matched to your pool volume and circulation needs.' },
  { icon: Waves, title: 'Water chemistry', text: 'Disinfection, pH balance and dosing guidance for healthy water.' },
  { icon: ShieldCheck, title: 'Heating & electrical', text: 'Heating demand and safe low-voltage lighting considerations.' },
  { icon: HardHat, title: 'Civil quantities & BOQ', text: 'Civil take-off and a bill of quantities you can review with contractors.' },
];

export default function EnglishDesignPage() {
  return (
    <PublicLayout locale="en">
      <Breadcrumbs locale="en" crumbs={[{ label: 'Engineering design studio' }]} />
      <PageHero
        title="Engineering design studio"
        subtitle="A structured engineering approach to pool design — from geometry to a reviewable report"
        pageKey="design"
      />

      <section className="section-pad bg-white">
        <div className="shell">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center">Design with numbers</p>
            <h2 className="display-lg mt-5">
              Engineering before <span className="text-primary-600">construction</span>
            </h2>
            <p className="lead mx-auto mt-5 max-w-xl">
              Every pool is a water system. We size it correctly before a single brick is laid, so the finished pool
              performs as designed.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((item) => (
              <div key={item.title} className="rounded-[1.5rem] border border-navy-900/[0.07] bg-water/50 p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-7 text-muted">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-[2rem] border border-primary-100 bg-primary-50/60 p-6 sm:p-10">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-primary-700">
                  <PencilRuler className="h-5 w-5" />
                  <span className="text-xs font-bold uppercase tracking-wide">Full engineering studio</span>
                </div>
                <h2 className="display-md mt-4 text-navy-900">Need the complete calculator?</h2>
                <p className="mt-3 text-sm leading-8 text-muted">
                  The full interactive design studio is currently available in Arabic, with detailed hydraulic, equipment,
                  chemistry, civil take-off and BOQ outputs. Our team can also prepare the engineering report for you.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/en/quote" className="btn btn-primary">
                  Request a design quote <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link href="/design" hrefLang="ar" className="btn btn-outline">
                  Open Arabic studio
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
