// app/about/page.tsx
import Link from 'next/link';
import { getAboutPageData, getAboutStats } from '@/lib/actions/public-data';
import { pageMetadata } from '@/lib/seo';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import JsonLd from '@/components/public/JsonLd';
import SectionEyebrow from '@/components/public/SectionEyebrow';
import { WaveMark } from '@/components/public/icons';
import { ArrowUpLeft, CheckCircle, Eye, Target, Users } from 'lucide-react';

export const metadata = pageMetadata({
  title: 'من نحن',
  description: 'تعرف على أكوا فيجن — خبراء إنشاء وصيانة حمامات السباحة وشبكات المياه في مصر، برؤية هندسية وخبرة تنفيذية.',
  path: '/about',
});

export default async function AboutPage() {
  let settings: Record<string, string> = {};
  let stats: any[] = [];
  try {
    [settings, stats] = await Promise.all([getAboutPageData(), getAboutStats()]);
  } catch {}

  const values = [
    { icon: CheckCircle, title: 'الجودة أولاً', desc: 'مواد ومعدات مختارة بعناية، وتنفيذ يخضع للمراجعة قبل التسليم.' },
    { icon: Target, title: 'الالتزام بالمواعيد', desc: 'خطة عمل واضحة ومتابعة ميدانية حتى إنجاز المشروع.' },
    { icon: Eye, title: 'الشفافية', desc: 'تفاصيل واضحة للعرض والتنفيذ قبل بدء أي خطوة.' },
    { icon: Users, title: 'فريق متخصص', desc: 'مهندسون وفنيون يعملون على تفاصيل المشروع من البداية للنهاية.' },
  ];

  const aboutLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'من نحن',
    description: settings.site_description || undefined,
  };

  return (
    <PublicLayout>
      <JsonLd data={aboutLd} />
      <Breadcrumbs crumbs={[{ label: 'من نحن' }]} />
      <PageHero
        title="من نحن"
        subtitle={settings.site_description || 'هندسة ماء تليق بالمكان — من الفكرة الأولى حتى التشغيل والصيانة.'}
        pageKey="about"
      />

      <section className="section-pad bg-white">
        <div className="shell grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
          <div>
            <SectionEyebrow number="01" label="قصتنا" />
            <h2 className="display-lg mt-6 max-w-[14ch] text-navy-900">
              {settings.site_name || 'أكوا فيجن'} — <span className="text-primary-600">هندسة الماء</span>
            </h2>
            <p className="lead mt-6 max-w-2xl">
              {settings.footer_about_text ||
                `${settings.site_name || 'أكوا فيجن'} متخصصة في إنشاء وصيانة حمامات السباحة وشبكات المياه، بهدف تقديم حلول عملية تجمع بين جودة التنفيذ ووضوح التعامل.`}
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-8 text-muted">
              نعتمد على فريق من المهندسين والفنيين المتخصصين، ونتعامل مع كل مشروع كمساحة تحتاج دراسة
              وتصميماً وتنفيذاً ومتابعة بعد التشغيل.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/services" className="btn btn-dark">
                استكشف خدماتنا
                <ArrowUpLeft className="h-4 w-4" />
              </Link>
              <Link href="/quote" className="btn btn-outline">
                اطلب عرض سعر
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
                ماء صافٍ، تفاصيل مدروسة، وتجربة تُبنى لتبقى.
              </p>
              <p className="mt-4 text-sm leading-8 text-white/55">
                نؤمن أن جودة المشروع تظهر في التفاصيل الصغيرة: في التصميم، في اختيار المعدات، وفي المتابعة بعد التشغيل.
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
            <SectionEyebrow number="02" label="قيمنا" className="justify-center" />
            <h2 className="display-lg mt-6">
              مبادئ تحكم <span className="text-primary-600">كل قرار</span>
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
              <p className="eyebrow eyebrow-dark justify-center">لنبدأ</p>
              <h2 className="display-md mx-auto mt-5 max-w-2xl">جاهزون لمناقشة مشروعك القادم</h2>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link href="/quote" className="btn btn-primary">
                  اطلب عرض سعر
                  <ArrowUpLeft className="h-4 w-4" />
                </Link>
                <Link href="/contact" className="btn btn-outline-light">
                  تواصل معنا
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
