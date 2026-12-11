// app/en/about/page.tsx — English about page
import Link from 'next/link';
import { getAboutPageData, getAboutStats } from '@/lib/actions/public-data';
import { pageMetadata } from '@/lib/seo';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import JsonLd from '@/components/public/JsonLd';
import SectionEyebrow from '@/components/public/SectionEyebrow';
import { WaveMark } from '@/components/public/icons';
import { ArrowUpRight, CheckCircle, Eye, Target, Users } from 'lucide-react';

export const metadata = pageMetadata({
  title: 'About us',
  description:
    'Learn about Aqua Vision — pool construction, maintenance and water systems experts in Egypt, with an engineering mindset and hands-on delivery experience.',
  path: '/about',
  locale: 'en',
});

export default async function EnglishAboutPage() {
  let stats: any[] = [];
  try {
    [, stats] = await Promise.all([getAboutPageData(), getAboutStats()]);
  } catch {}

  const values = [
    { icon: CheckCircle, title: 'Quality first', desc: 'Carefully selected materials and equipment, with checks before every handover.' },
    { icon: Target, title: 'On schedule', desc: 'A clear work plan and on-site follow-up until the project is complete.' },
    { icon: Eye, title: 'Transparency', desc: 'Clear scope and pricing details before any step begins.' },
    { icon: Users, title: 'A specialist team', desc: 'Engineers and technicians who own the details from start to finish.' },
  ];

  const aboutLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Aqua Vision',
    description: 'Swimming pool design, construction and maintenance, and water systems in Egypt.',
  };

  return (
    <PublicLayout locale="en">
      <JsonLd data={aboutLd} />
      <Breadcrumbs locale="en" crumbs={[{ label: 'About us' }]} />
      <PageHero
        title="About us"
        subtitle="Water engineering that respects the place — from the first idea to operation and maintenance."
        pageKey="about"
      />

      <section className="section-pad bg-white">
        <div className="shell grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
          <div>
            <SectionEyebrow number="01" label="Our story" />
            <h2 className="display-lg mt-6 max-w-[14ch] text-navy-900">
              Aqua Vision — <span className="text-primary-600">water engineering</span>
            </h2>
            <p className="lead mt-6 max-w-2xl">
              Aqua Vision specialises in designing, building and maintaining swimming pools and water systems, with
              practical solutions that combine quality delivery and clear communication.
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-8 text-muted">
              We work with a team of specialised engineers and technicians, and treat every project as a space that needs
              study, design, delivery and support after commissioning.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/en/services" className="btn btn-dark">
                Explore our services
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link href="/en/quote" className="btn btn-outline">
                Request a quote
              </Link>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] bg-navy-950 p-8 text-white shadow-float sm:p-10">
            <div className="hero-ripple pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
            <div className="relative">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-400/25 bg-primary-500/10 text-primary-300">
                <WaveMark className="h-11 w-11" />
              </span>
              <p className="mt-8 font-display text-2xl font-bold leading-snug">
                Clear water, considered details, and work built to last.
              </p>
              <p className="mt-4 text-sm leading-8 text-white/55">
                We believe project quality shows in the small details: the design, the equipment choice, and the
                follow-up after commissioning.
              </p>

              {stats.length > 0 && (
                <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-7">
                  {stats.map((stat) => (
                    <div key={stat.id}>
                      <p className="font-display text-3xl font-bold text-white">
                        {stat.value}
                        <span className="text-primary-300">{stat.suffix ?? ''}</span>
                      </p>
                      <p className="mt-1 text-xs text-white/45">{stat.label}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad relative overflow-hidden bg-water">
        <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-primary-100/40 blur-3xl" />
        <div className="shell relative">
          <div className="mx-auto max-w-2xl text-center">
            <SectionEyebrow number="02" label="Our values" className="justify-center" />
            <h2 className="display-lg mt-6">
              Principles behind <span className="text-primary-600">every decision</span>
            </h2>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => (
              <div
                key={value.title}
                className="rounded-[1.5rem] border border-navy-900/[0.07] bg-white p-6 shadow-[0_14px_40px_-34px_rgba(6,40,61,.5)] transition hover:-translate-y-1 hover:shadow-soft"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <value.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-base font-bold text-navy-900">{value.title}</h3>
                <p className="mt-2 text-sm leading-7 text-muted">{value.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad-sm bg-white">
        <div className="shell">
          <div className="relative overflow-hidden rounded-[2rem] bg-navy-950 px-6 py-12 text-center text-white sm:px-12">
            <div className="hero-ripple pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
            <div className="relative">
              <p className="eyebrow eyebrow-dark justify-center">Let&apos;s begin</p>
              <h2 className="display-md mx-auto mt-5 max-w-2xl">Ready to discuss your next project</h2>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link href="/en/quote" className="btn btn-primary">
                  Request a quote
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link href="/en/contact" className="btn btn-outline-light">
                  Contact us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
