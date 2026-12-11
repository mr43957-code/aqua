// app/page.tsx — الصفحة الرئيسية
import Header from '@/components/public/Header';
import Footer from '@/components/public/Footer';
import FloatingButtons from '@/components/public/FloatingButtons';
import JsonLd from '@/components/public/JsonLd';
import HomeHero from '@/components/public/HomeHero';
import StatsStrip from '@/components/public/StatsStrip';
import PartnersMarquee, { type Partner } from '@/components/public/PartnersMarquee';
import AboutMosaic from '@/components/public/AboutMosaic';
import ServicesShowcase from '@/components/public/ServicesShowcase';
import ProjectsShowcase from '@/components/public/ProjectsShowcase';
import PoolWizard from '@/components/public/PoolWizard';
import ProcessTimeline from '@/components/public/ProcessTimeline';
import GalleryGrid from '@/components/public/GalleryGrid';
import FeaturedProducts from '@/components/public/FeaturedProducts';
import TestimonialsSection from '@/components/public/TestimonialsSection';
import FaqSection from '@/components/public/FaqSection';
import LatestArticles from '@/components/public/LatestArticles';
import VideoCta from '@/components/public/VideoCta';
import { getHomePageData, getPublicQuotePricing } from '@/lib/actions/public-data';
import { resolveSiteUrl } from '@/lib/site-url';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 60;

export const metadata = pageMetadata({
  title: 'إنشاء وصيانة حمامات السباحة وشبكات المياه في مصر',
  description: 'أكوا فيجن — متخصصون في إنشاء وصيانة حمامات السباحة وشبكات المياه بحلول احترافية وجودة عالية في مصر.',
  path: '/',
});

type GalleryImage = { src: string; alt: string };

function uniqueImages(urls: (string | null | undefined)[]): string[] {
  return Array.from(new Set(urls.filter((url): url is string => Boolean(url))));
}

export default async function HomePage() {
  const [data, quotePricing] = await Promise.all([getHomePageData(), getPublicQuotePricing()]);

  const heroSlider = data.heroSlider;
  const bottomSlider = data.bottomSlider;
  const services = data.services as any[];
  const projects = data.projects as any[];
  const stats = data.stats as any[];
  const testimonials = data.testimonials as any[];
  const featuredProds = data.featuredProds as any[];
  const partners = data.partners as Partner[];
  const faqs = data.faqs as any[];
  const media = data.media as any[];
  const articles = (data.articles ?? []) as any[];

  const settings: Record<string, string> = (data.settingsArr as any[]).reduce(
    (acc, row: any) => ({ ...acc, [row.key]: row.value ?? '' }),
    {}
  );

  const heroItems = [...((heroSlider?.slider_items ?? []) as any[])].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const bottomItems = [...((bottomSlider?.slider_items ?? []) as any[])].sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const siteUrl = resolveSiteUrl(settings.site_url);
  const siteName = settings.site_name || 'أكوا فيجن';
  const description = settings.site_description || settings.footer_about_text || '';

  const localBusinessLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: siteName,
    description: description || undefined,
    url: siteUrl,
    telephone: settings.contact_phone || undefined,
    address: settings.contact_address
      ? { '@type': 'PostalAddress', streetAddress: settings.contact_address }
      : undefined,
    areaServed: 'مصر',
  };

  const sliderImages = uniqueImages([
    ...heroItems.map((item) => (item.media_type === 'image' ? item.media_url : null)),
    ...bottomItems.map((item) => (item.media_type === 'image' ? item.media_url : null)),
  ]);
  const projectImages = uniqueImages(projects.flatMap((project) => [project.cover_image_url, ...(project.gallery ?? [])]));
  const serviceImages = uniqueImages(services.map((service) => service.cover_image_url));
  const mediaImages = uniqueImages(media.map((item) => item.file_url));

  const galleryImages: GalleryImage[] = uniqueImages([
    ...sliderImages,
    ...projectImages,
    ...serviceImages,
    ...mediaImages,
  ])
    .slice(0, 8)
    .map((src, index) => {
      const matchedMedia = media.find((item) => item.file_url === src);
      return {
        src,
        alt: matchedMedia?.alt_text || matchedMedia?.caption || `${siteName} — صورة ${index + 1}`,
      };
    });

  const aboutImages = uniqueImages([
    ...projectImages,
    ...sliderImages,
    ...serviceImages,
    ...mediaImages,
  ]).slice(0, 3);

  const videoItem = [...heroItems, ...bottomItems].find(
    (item) => item.media_type === 'video' && item.media_url
  );
  const heroPoster =
    heroItems.find((item) => item.media_type === 'image' && item.media_url)?.media_url ??
    galleryImages[0]?.src ??
    null;

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd data={localBusinessLd} />
      <Header />

      <main id="main-content" dir="rtl" className="flex-1">
        <HomeHero
          slider={heroSlider}
          items={heroItems}
          services={services}
          fallbackTitle={siteName}
          phone={settings.contact_phone}
        />

        <StatsStrip stats={stats} />

        {partners.length > 0 && <PartnersMarquee partners={partners} />}

        <AboutMosaic images={aboutImages} description={description} />

        <ServicesShowcase services={services} />

        <ProjectsShowcase projects={projects} />

        <PoolWizard pricing={quotePricing} />

        <ProcessTimeline />

        <GalleryGrid images={galleryImages} />

        <FeaturedProducts products={featuredProds} />

        <TestimonialsSection testimonials={testimonials} />

        <FaqSection faqs={faqs} />

        <LatestArticles articles={articles} />

        <VideoCta
          videoUrl={videoItem?.media_url ?? null}
          posterUrl={heroPoster}
          description={description || undefined}
        />
      </main>

      <Footer />
      <FloatingButtons phone={settings.contact_phone ?? ''} />
    </div>
  );
}
