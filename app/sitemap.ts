// app/sitemap.ts
import { createPublicClient } from '@/lib/supabase/server';
import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

export const revalidate = 3600;

const STATIC_PAGES: Array<{ path: string; priority: number; changeFrequency: 'weekly' | 'monthly' | 'yearly' }> = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/about', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/services', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/products', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/projects', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/blog', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/faq', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/design', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/quote', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.2, changeFrequency: 'yearly' },
];

function pairs(baseUrl: string, path: string) {
  const ar = `${baseUrl}${path === '/' ? '/' : path}`;
  const en = `${baseUrl}${path === '/' ? '/en' : `/en${path}`}`;
  const languages = { 'ar-EG': ar, en, 'x-default': ar };
  return [
    { url: ar, alternates: { languages } },
    { url: en, alternates: { languages } },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (await getSiteUrl()).replace(/\/$/, '');
  let services: any[] = [], products: any[] = [], projects: any[] = [], articles: any[] = [];

  try {
    const supabase = createPublicClient();
    const results = await Promise.allSettled([
      supabase.from('services').select('slug, updated_at').eq('is_published', true),
      supabase.from('products').select('slug, updated_at').eq('is_published', true),
      supabase.from('projects').select('slug, updated_at').eq('is_published', true),
      supabase.from('articles').select('slug, published_at').eq('is_published', true),
    ]);
    const get = <T,>(i: number): T[] => results[i].status === 'fulfilled' ? ((results[i] as any).value.data ?? []) : [];
    services = get(0); products = get(1); projects = get(2); articles = get(3);
  } catch {}

  const staticEntries = STATIC_PAGES.flatMap((page) =>
    pairs(baseUrl, page.path).map((entry) => ({
      ...entry,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    }))
  );

  const dynamicEntries = (items: any[], prefix: string, lastKey: string, priority: number, changeFrequency: 'weekly' | 'monthly') =>
    items.flatMap((item) =>
      pairs(baseUrl, `${prefix}/${item.slug}`).map((entry) => ({
        ...entry,
        lastModified: item[lastKey] || undefined,
        changeFrequency,
        priority,
      }))
    );

  return [
    ...staticEntries,
    ...dynamicEntries(services, '/services', 'updated_at', 0.8, 'monthly'),
    ...dynamicEntries(products, '/products', 'updated_at', 0.7, 'weekly'),
    ...dynamicEntries(projects, '/projects', 'updated_at', 0.6, 'monthly'),
    ...dynamicEntries(articles, '/blog', 'published_at', 0.6, 'monthly'),
  ];
}
