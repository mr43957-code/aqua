// app/en/services/[slug]/page.tsx — English service detail
import { createPublicClient, createAdminClient } from '@/lib/supabase/server';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import ProjectGallery from '@/components/public/ProjectGallery';
import ProductCard from '@/components/public/ProductCard';
import JsonLd from '@/components/public/JsonLd';
import QuoteForm from '@/app/quote/QuoteForm';
import { getFaqPageData, getFeaturedProducts } from '@/lib/actions/public-data';
import { isOptimizableImage } from '@/lib/catalog';
import { sendInquiryLink } from '@/lib/public-links';
import { pageMetadata } from '@/lib/seo';
import { ArrowRight, CheckCircle2, ClipboardList, MessageCircle, PencilRuler, ShieldCheck, Wrench } from 'lucide-react';

type Props = { params: Promise<{ slug: string }> };

const PROCESS_STEPS = [
  { icon: MessageCircle, title: 'Consultation & site visit', text: 'We listen to your needs and review the site or available data to define the right scope.' },
  { icon: PencilRuler, title: 'Design & quote', text: 'We propose the technical solution and send an itemised quote before any work begins.' },
  { icon: Wrench, title: 'Execution', text: 'Approved stages are delivered with on-site follow-up and progress updates.' },
  { icon: ShieldCheck, title: 'Handover & support', text: 'Commissioning and handover, with clear usage and maintenance guidance.' },
];

const getService = cache(async (slug: string) => {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('services')
      .select('*')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();
    return data;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = await getService(slug);
  if (!s) return {};
  const image = s.og_image_url || s.cover_image_url;
  return {
    ...pageMetadata({
      title: s.meta_title || s.title,
      description: s.meta_description || s.description || 'Aqua Vision service in Egypt.',
      path: `/services/${s.slug}`,
      locale: 'en',
    }),
    ...(image ? { openGraph: { title: s.meta_title || s.title, description: s.meta_description || s.description || undefined, url: `/en/services/${s.slug}`, type: 'website', images: [{ url: image, alt: s.title }] } } : {}),
  };
}

export default async function EnglishServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const service = await getService(slug);
  if (!service) notFound();

  void (async () => {
    try {
      await createAdminClient().from('services').update({ views_count: (service.views_count ?? 0) + 1 }).eq('id', service.id);
    } catch {}
  })();

  const features: string[] = Array.isArray(service.features) ? service.features.filter((f: unknown): f is string => typeof f === 'string') : [];
  const gallery: string[] = Array.isArray(service.gallery) ? service.gallery.filter((f: unknown): f is string => typeof f === 'string') : [];

  const [faqs, products] = await Promise.all([
    getFaqPageData().catch(() => []),
    getFeaturedProducts(4).catch(() => []),
  ]);

  let relatedServices: any[] = [];
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('services')
      .select('id,title,slug,description,cover_image_url')
      .eq('is_published', true)
      .neq('id', service.id)
      .order('sort_order')
      .limit(4);
    relatedServices = data ?? [];
  } catch {}

  const shownFaqs = (faqs as any[]).slice(0, 5);
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.description || undefined,
    image: service.cover_image_url || undefined,
    url: `/en/services/${service.slug}`,
    provider: { '@type': 'Organization', name: 'Aqua Vision' },
    areaServed: 'Egypt',
  };
  const faqLd = shownFaqs.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: shownFaqs.map((faq: any) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  return (
    <PublicLayout locale="en">
      <JsonLd data={serviceLd} />
      {faqLd && <JsonLd data={faqLd} />}
      <Breadcrumbs locale="en" crumbs={[{ label: 'Services', href: '/services' }, { label: service.title }]} />

      <section className="relative overflow-hidden bg-navy-950 pb-16 pt-12 text-white">
        {service.cover_image_url && (
          <Image
            src={service.cover_image_url}
            alt={service.title}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-30"
            unoptimized={!isOptimizableImage(service.cover_image_url)}
          />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,26,41,.96),rgba(3,26,41,.7)_60%,rgba(3,26,41,.92))]" />
        <div className="shell relative z-10">
          <p className="eyebrow eyebrow-dark">Services</p>
          <h1 className="display-lg mt-5 max-w-4xl text-white">{service.title}</h1>
          {service.description && <p className="mt-4 max-w-3xl text-sm leading-8 text-white/65 sm:text-base">{service.description}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={`/en/quote?service=${service.id}`} className="btn btn-primary">Request a quote</Link>
            <a
              href={sendInquiryLink(`Hello, I would like to ask about the service: ${service.title}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline-light"
            >
              WhatsApp consultation
            </a>
          </div>
        </div>
      </section>

      <section className="section-pad-sm bg-water">
        <div className="shell grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="space-y-8">
            <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-navy-900">About this service</h2>
              <div className="mt-4 whitespace-pre-line text-sm leading-8 text-navy-900/75">
                {service.content || service.description || 'Contact us to learn more about this service and the right scope for your project.'}
              </div>
            </div>

            {features.length > 0 && (
              <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-navy-900">Features and specifications</h2>
                <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm leading-7 text-navy-900/75">
                      <CheckCircle2 className="mt-1 h-4 w-4 flex-shrink-0 text-primary-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary-600" />
                <h2 className="text-xl font-bold text-navy-900">How we deliver</h2>
              </div>
              <ol className="mt-5 space-y-5">
                {PROCESS_STEPS.map(({ icon: Icon, title, text }, index) => (
                  <li key={title} className="flex gap-4">
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-navy-900">
                        <span className="mr-1 font-mono text-xs text-primary-600">{String(index + 1).padStart(2, '0')}</span>
                        {title}
                      </p>
                      <p className="mt-1 text-xs leading-6 text-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {gallery.length > 0 && (
              <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6 sm:p-8">
                <ProjectGallery images={gallery} title={service.title} />
              </div>
            )}

            {shownFaqs.length > 0 && (
              <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-navy-900">Frequently asked questions</h2>
                <div className="mt-4 divide-y divide-navy-900/[0.07]">
                  {shownFaqs.map((faq: any) => (
                    <details key={faq.id} className="group py-3">
                      <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-navy-900">
                        {faq.question}
                        <span className="text-primary-600 transition group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-2 whitespace-pre-line text-xs leading-7 text-muted">{faq.answer}</p>
                    </details>
                  ))}
                </div>
                <Link href="/en/faq" className="mt-3 inline-block text-xs font-semibold text-primary-700 hover:underline">All FAQs</Link>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-5">
              <h2 className="text-lg font-bold text-navy-900">Request a quote</h2>
              <p className="mt-1 text-xs leading-6 text-muted">Send your details and our team will follow up with a detailed quote.</p>
              <div className="mt-4">
                <QuoteForm services={[{ id: service.id, title: service.title }]} defaultServiceId={service.id} locale="en" />
              </div>
            </div>

            {relatedServices.length > 0 && (
              <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-5">
                <h2 className="text-sm font-bold text-navy-900">Other services</h2>
                <div className="mt-3 space-y-3">
                  {relatedServices.map((s) => (
                    <Link key={s.id} href={`/en/services/${s.slug}`} className="group flex items-center gap-3">
                      <div className="relative h-14 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-primary-50">
                        {s.cover_image_url ? (
                          <Image
                            src={s.cover_image_url}
                            alt={s.title}
                            fill
                            sizes="64px"
                            className="object-cover transition group-hover:scale-105"
                            unoptimized={!isOptimizableImage(s.cover_image_url)}
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-primary-400"><Wrench className="h-5 w-5" /></span>
                        )}
                      </div>
                      <span className="text-xs font-semibold leading-5 text-navy-900 group-hover:text-primary-700">{s.title}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>

      {products.length > 0 && (
        <section className="section-pad-sm bg-white">
          <div className="shell">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Shop</p>
                <h2 className="display-md mt-3 text-navy-900">Related products</h2>
              </div>
              <Link href="/en/products" className="btn btn-outline min-h-0 px-4 py-2 text-xs">All products</Link>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {products.map((p: any) => <ProductCard key={p.id} product={p} locale="en" />)}
            </div>
          </div>
        </section>
      )}

      <div className="shell pb-12">
        <Link href="/en/services" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline">
          <ArrowRight className="h-4 w-4" /> All services
        </Link>
      </div>
    </PublicLayout>
  );
}
