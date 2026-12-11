// app/en/page.tsx — English home page
import Image from 'next/image';
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import JsonLd from '@/components/public/JsonLd';
import { getHomePageData } from '@/lib/actions/public-data';
import { resolveSiteUrl } from '@/lib/site-url';
import { formatPrice } from '@/lib/catalog';
import { pageMetadata } from '@/lib/seo';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Droplets,
  Gauge,
  HardHat,
  PencilRuler,
  Phone,
  Settings2,
  ShieldCheck,
  Sparkles,
  Waves,
  Wrench,
} from 'lucide-react';
import { whatsappLink } from '@/lib/site-config';
import { WhatsAppIcon } from '@/components/public/icons';

export const revalidate = 60;

const pageSeo = pageMetadata({
  title: 'Pool Construction, Design & Maintenance in Egypt',
  description:
    'Aqua Vision designs, builds and maintains swimming pools and water systems in Egypt. Engineering-led design, quality construction, filtration, lighting and lifetime care.',
  path: '/',
  locale: 'en',
});

export const metadata = {
  ...pageSeo,
  // صفحة /en في نفس مقطع layout الجذر، لذا قالب عنوان العربية لا يُطبَّق هنا؛ نثبّت العنوان الكامل.
  title: { absolute: 'Pool Construction, Design & Maintenance in Egypt | Aqua Vision' },
};

const capabilities = [
  { icon: PencilRuler, title: 'Engineering-led design', text: 'Site study, hydraulics and drawings before a single brick is laid.' },
  { icon: HardHat, title: 'Quality construction', text: 'Selected materials, staged execution and on-site supervision.' },
  { icon: Settings2, title: 'Operation & maintenance', text: 'Water chemistry, filtration and scheduled care all year round.' },
];

const services = [
  { icon: Waves, title: 'Pool construction', text: 'Concrete and liner pools for villas, resorts and commercial facilities.', href: '/services' },
  { icon: Wrench, title: 'Pool maintenance', text: 'Scheduled cleaning, water testing and equipment servicing.', href: '/services' },
  { icon: Droplets, title: 'Water networks', text: 'Supply, installation and testing of domestic and landscape water networks.', href: '/services' },
  { icon: Gauge, title: 'Filtration & disinfection', text: 'Pumps, sand filters, dosing and circulation designed for your volume.', href: '/services' },
  { icon: Sparkles, title: 'Underwater lighting', text: 'Safe low-voltage LED lighting for ambience and night swimming.', href: '/services' },
  { icon: ShieldCheck, title: 'Renovation & repair', text: 'Leak detection, resurfacing and upgrades for existing pools.', href: '/services' },
];

const steps = [
  { icon: PencilRuler, title: 'Design', text: 'We study the site, usage and budget, then produce a buildable engineering concept.' },
  { icon: HardHat, title: 'Build', text: 'Staged construction with selected materials and continuous site supervision.' },
  { icon: Waves, title: 'Commission', text: 'Hydraulics, filtration and disinfection balanced and handed over ready to swim.' },
  { icon: ClipboardList, title: 'Maintain', text: 'Scheduled care that protects water quality and equipment performance.' },
];

type MediaItem = { media_type?: string | null; media_url?: string | null; title?: string | null };

export default async function EnglishHomePage() {
  let data: any = {};
  try {
    data = await getHomePageData();
  } catch {}

  const settings: Record<string, string> = ((data.settingsArr ?? []) as any[]).reduce(
    (acc, row: any) => ({ ...acc, [row.key]: row.value ?? '' }),
    {}
  );

  const siteUrl = resolveSiteUrl(settings.site_url);
  const phone = settings.contact_phone ?? '';

  const heroItems = ([...(data.heroSlider?.slider_items ?? []), ...(data.bottomSlider?.slider_items ?? [])] as MediaItem[]);
  const heroImage =
    heroItems.find((item) => item.media_type === 'image' && item.media_url)?.media_url ??
    (data.projects ?? []).find((p: any) => p.cover_image_url)?.cover_image_url ??
    (data.services ?? []).find((s: any) => s.cover_image_url)?.cover_image_url ??
    null;

  const galleryImages = Array.from(
    new Set(
      [
        ...heroItems.map((item) => (item.media_type === 'image' ? item.media_url : null)),
        ...((data.projects ?? []) as any[]).map((p) => p.cover_image_url),
        ...((data.services ?? []) as any[]).map((s) => s.cover_image_url),
        ...((data.media ?? []) as any[]).map((m) => m.file_url),
      ].filter((url): url is string => Boolean(url))
    )
  ).slice(0, 4);

  const products = ((data.featuredProds ?? []) as any[]).slice(0, 4);

  const localBusinessLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'Aqua Vision',
    description: 'Swimming pool design, construction and maintenance, and water systems in Egypt.',
    url: `${siteUrl}/en`,
    telephone: phone || undefined,
    address: settings.contact_address ? { '@type': 'PostalAddress', streetAddress: settings.contact_address } : undefined,
    areaServed: 'Egypt',
  };

  return (
    <PublicLayout locale="en">
      <JsonLd data={localBusinessLd} />

      {/* Hero */}
      <section className="relative flex min-h-[92svh] items-end overflow-hidden bg-navy-950 pb-20 pt-36 text-white">
        {heroImage ? (
          <Image src={heroImage} alt="Aqua Vision swimming pool project" fill priority sizes="100vw" className="object-cover" />
        ) : (
          <div className="absolute inset-0 bg-[linear-gradient(135deg,#041b2a,#06283d_55%,#0d6570)]" />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,26,41,.95),rgba(3,26,41,.62)_55%,rgba(3,26,41,.45))]" />
        <div className="shell relative z-10">
          <p className="eyebrow eyebrow-dark">01 / Pool engineering</p>
          <h1 className="display-xl mt-6 max-w-[18ch] text-balance">
            Pools engineered to last. <span className="text-primary-300">Water built to perform.</span>
          </h1>
          <p className="lead mt-6 max-w-2xl !text-white/70">
            Aqua Vision designs, constructs and maintains swimming pools and water systems across Egypt — from the first
            site study to the last water test.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/en/quote" className="btn btn-primary">
              Start your project <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link href="/en/services" className="btn btn-outline-light">
              Explore services <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs tracking-[0.16em] text-white/55">
            <span>DESIGN</span>
            <span className="text-primary-400">·</span>
            <span>CONSTRUCTION</span>
            <span className="text-primary-400">·</span>
            <span>MAINTENANCE</span>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-navy-900/[0.06] bg-white">
        <div className="shell grid gap-6 py-10 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: 'Engineered for Egypt', text: 'Specified for local water, climate and site conditions.' },
            { icon: CheckCircle2, title: 'One accountable team', text: 'Design, build and care under a single roof.' },
            { icon: Phone, title: 'Support after handover', text: 'Clear maintenance plans and responsive service.' },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <item.icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-sm font-bold text-navy-900">{item.title}</p>
                <p className="mt-1 text-xs leading-6 text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About */}
      <section className="section-pad bg-water">
        <div className="shell grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow">02 / About Aqua Vision</p>
            <h2 className="display-lg mt-5 max-w-[15ch] text-navy-900">
              Water engineering <span className="text-primary-600">that respects the place</span>
            </h2>
            <p className="lead mt-6 max-w-xl">
              We approach every pool as an engineering project: understand the site, size the hydraulics correctly, then
              build with materials and equipment chosen for years of reliable operation.
            </p>
            <div className="mt-8 space-y-3">
              {capabilities.map((item) => (
                <div key={item.title} className="flex items-start gap-4 rounded-2xl border border-navy-900/[0.07] bg-white/70 p-4">
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white">
                    <item.icon className="h-[18px] w-[18px]" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-navy-900">{item.title}</p>
                    <p className="mt-1 text-xs leading-6 text-muted">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/en/about" className="btn btn-dark">
                About us <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link href="/en/contact" className="btn btn-outline">
                Talk to our team
              </Link>
            </div>
          </div>

          <div className="relative grid grid-cols-2 gap-4">
            {galleryImages.length > 0 ? (
              galleryImages.map((src, index) => (
                <div
                  key={src}
                  className={`relative overflow-hidden rounded-[1.5rem] bg-navy-900/5 ${index === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-square'}`}
                >
                  <Image
                    src={src}
                    alt={`Aqua Vision pool project ${index + 1}`}
                    fill
                    sizes="(max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
              ))
            ) : (
              <div className="col-span-2 flex aspect-[16/10] items-center justify-center rounded-[1.5rem] bg-[linear-gradient(145deg,#e9f7f8,#f7fbfc_60%,#e9dcc3)] text-primary-600/60">
                <Waves className="h-16 w-16" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="section-pad bg-white">
        <div className="shell">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="eyebrow">03 / Services</p>
              <h2 className="display-lg mt-5 max-w-[16ch] text-navy-900">
                Complete water solutions <span className="text-primary-600">under one roof</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-8 text-muted">
              From concept and civil works to equipment, commissioning and long-term care — one team accountable for the
              result.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <Link
                key={service.title}
                href={`/en${service.href}`}
                className="group flex flex-col rounded-[1.5rem] border border-navy-900/[0.07] bg-water/50 p-6 transition hover:border-primary-200 hover:bg-white hover:shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition group-hover:bg-primary-600 group-hover:text-white">
                  <service.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold text-navy-900">{service.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-7 text-muted">{service.text}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-primary-700">
                  Learn more <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="section-pad bg-water">
        <div className="shell">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center">04 / How we work</p>
            <h2 className="display-lg mt-5">
              From idea to <span className="text-primary-600">clear water</span>
            </h2>
            <p className="lead mx-auto mt-5 max-w-xl">
              Four clear stages, one team responsible for the details from start to finish.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <div key={step.title} className="relative rounded-[1.4rem] border border-navy-900/[0.07] bg-white p-6 shadow-[0_14px_40px_-34px_rgba(6,40,61,.5)]">
                <span className="font-mono text-xs tracking-widest text-primary-600">0{index + 1}</span>
                <span className="mt-4 flex h-11 w-11 items-center justify-center rounded-full bg-navy-900 text-white">
                  <step.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-muted">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Products */}
      {products.length > 0 && (
        <section className="section-pad bg-white">
          <div className="shell">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">05 / Equipment</p>
                <h2 className="display-lg mt-5 text-navy-900">Pool equipment & chemicals</h2>
              </div>
              <Link href="/en/products" className="btn btn-outline">
                Browse the shop <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product: any) => (
                <Link
                  key={product.id}
                  href={`/en/products/${product.slug}`}
                  className="group overflow-hidden rounded-[1.4rem] border border-navy-900/[0.07] bg-white shadow-sm transition hover:shadow-float"
                >
                  <div className="relative aspect-[4/3] bg-water">
                    {product.image_url ? (
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 100vw, 25vw"
                        className="object-cover transition duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-primary-300">
                        <Gauge className="h-10 w-10" />
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 text-sm font-bold text-navy-900">{product.name}</h3>
                    {product.price != null && (
                      <p className="mt-2 text-sm font-bold text-primary-700">{formatPrice(product.price)}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="relative overflow-hidden bg-navy-950 py-20 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(20,184,196,.22),transparent_40%),radial-gradient(circle_at_85%_80%,rgba(233,220,195,.12),transparent_35%)]" />
        <div className="shell relative z-10 flex flex-col items-center justify-between gap-8 lg:flex-row">
          <div className="max-w-2xl text-center lg:text-start">
            <p className="eyebrow eyebrow-dark justify-center lg:justify-start">06 / Start today</p>
            <h2 className="display-lg mt-5">Planning a pool or upgrading an existing one?</h2>
            <p className="mt-4 text-sm leading-8 text-white/65">
              Share your dimensions and requirements and our team will come back with a clear, itemised estimate.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/en/quote" className="btn btn-primary">
              Get a quote <ArrowUpRight className="h-4 w-4" />
            </Link>
            <a
              href={whatsappLink('Hello, I would like to discuss a pool project with Aqua Vision')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline-light"
            >
              <WhatsAppIcon className="h-4 w-4" /> WhatsApp
            </a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
