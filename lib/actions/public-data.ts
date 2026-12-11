// lib/actions/public-data.ts
// دوال جلب البيانات العامة — مُغلفة بـ unstable_cache لتحسين الأداء بشكل كبير
// بدلاً من 15+ استعلام DB في كل طلب، يتم جلب البيانات مرة كل 30 ثانية فقط
// استخدام createPublicClient (بدون كوكيز) لضمان عدم جعل الصفحات ديناميكية
import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';
import type { SiteSettings } from '@/types';
import { parseQuotePricing } from '@/lib/quote/pricing';
import {
  clampPage,
  normalizeProductSort,
  normalizeProjectSort,
  pageCount,
  type ProductSort,
} from '@/lib/catalog';

const REVALIDATE = 30; // ثانية — مدة صلاحية الكاش
const TAGS = ['public'];

// ─── الإعدادات العامة ──────────────────────────────────────────
async function fetchSiteSettings() {
  const supabase = createPublicClient();
  const { data } = await supabase.from('site_settings').select('key, value');
  return (data ?? []).reduce(
    (acc: Record<string, string>, r: { key: string; value: string }) => ({ ...acc, [r.key]: r.value }),
    {} as SiteSettings
  );
}
export const getPublicSiteSettings = unstable_cache(
  fetchSiteSettings,
  ['public-site-settings'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── القوائم (Header/Footer) ───────────────────────────────────
async function fetchMenuItems(location: string) {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('menus')
    .select('*, menu_items(*)')
    .eq('location', location)
    .single();
  if (!data) return [];
  return (data.menu_items ?? [])
    .filter((i: any) => i.is_active)
    .sort((a: any, b: any) => a.sort_order - b.sort_order);
}
export const getMenuItems = unstable_cache(
  (location: string) => fetchMenuItems(location),
  ['public-menu'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── خلفية صفحة ────────────────────────────────────────────────
async function fetchPageBackground(pageKey: string) {
  const supabase = createPublicClient();
  const { data } = await supabase.from('page_backgrounds').select('*').eq('page_key', pageKey).single();
  return data;
}
export const getPageBackgroundByKey = unstable_cache(
  (pageKey: string) => fetchPageBackground(pageKey),
  ['public-page-bg'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── أعمدة الفوتر ──────────────────────────────────────────────
async function fetchFooterColumns() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('footer_columns')
    .select('*, footer_links(*)')
    .eq('is_active', true)
    .order('display_order');
  return (data ?? [])
    .map((c: any) => ({
      ...c,
      footer_links: (c.footer_links ?? [])
        .filter((l: any) => l.is_active)
        .sort((a: any, b: any) => a.display_order - b.display_order),
    }))
    .sort((a: any, b: any) => a.display_order - b.display_order);
}
export const getFooterColumns = unstable_cache(
  fetchFooterColumns,
  ['public-footer'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── إعدادات الثيم (الخطوط والألوان) ───────────────────────────
async function fetchThemeSettings() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('theme_settings')
    .select('*')
    .eq('is_active', true)
    .single();
  return data;
}
export const getActiveTheme = unstable_cache(
  fetchThemeSettings,
  ['public-theme'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── بيانات الصفحة الرئيسية (10 استعلامات → كاش واحد) ──────────
async function fetchHomePageData() {
  const supabase = createPublicClient();
  const [heroR, bottomR, servicesR, projectsR, statsR, testimonialsR, productsR, partnersR, settingsR, faqsR, mediaR, articlesR] =
    await Promise.allSettled([
      supabase.from('sliders').select('*, slider_items(*)').eq('position', 'home_hero').eq('is_active', true).single(),
      supabase.from('sliders').select('*, slider_items(*)').eq('position', 'home_bottom').eq('is_active', true).single(),
      supabase.from('services').select('id,title,slug,description,cover_image_url').eq('is_published', true).order('sort_order').limit(6),
      supabase.from('projects').select('id,title,slug,location,cover_image_url,gallery,tags').eq('is_published', true).order('created_at', { ascending: false }).limit(6),
      supabase.from('stats').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('testimonials').select('*').eq('is_published', true).order('sort_order').limit(6),
      supabase.from('products').select('id,name,slug,image_url,price,sale_price,currency,category:product_categories(name)').eq('is_published', true).eq('is_featured', true).limit(4),
      supabase.from('partners').select('*').eq('is_active', true).order('sort_order').limit(30),
      supabase.from('site_settings').select('key,value').in('key', ['site_name', 'site_tagline', 'site_description', 'site_url', 'contact_phone', 'contact_address', 'footer_about_text']),
      supabase.from('faqs').select('id,question,answer').eq('is_published', true).order('sort_order').limit(6),
      supabase.from('media').select('file_url,alt_text,caption').eq('file_type', 'image').order('created_at', { ascending: false }).limit(8),
      supabase.from('articles').select('id,title,slug,excerpt,cover_image_url,reading_time,published_at,category:article_categories(name,slug)').eq('is_published', true).order('published_at', { ascending: false }).limit(3),
    ]);

  return {
    heroSlider:    heroR.status === 'fulfilled'    ? (heroR as PromiseFulfilledResult<any>).value.data : null,
    bottomSlider:  bottomR.status === 'fulfilled'  ? (bottomR as PromiseFulfilledResult<any>).value.data : null,
    services:      servicesR.status === 'fulfilled'      ? ((servicesR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    projects:      projectsR.status === 'fulfilled'      ? ((projectsR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    stats:         statsR.status === 'fulfilled'         ? ((statsR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    testimonials:  testimonialsR.status === 'fulfilled'  ? ((testimonialsR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    featuredProds: productsR.status === 'fulfilled'      ? ((productsR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    partners:      partnersR.status === 'fulfilled'      ? ((partnersR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    settingsArr:   settingsR.status === 'fulfilled'      ? ((settingsR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    faqs:          faqsR.status === 'fulfilled'           ? ((faqsR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    media:         mediaR.status === 'fulfilled'          ? ((mediaR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    articles:      articlesR.status === 'fulfilled'       ? ((articlesR as PromiseFulfilledResult<any>).value.data ?? []) : [],
  };
}
export const getHomePageData = unstable_cache(
  fetchHomePageData,
  ['public-home-data'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── إعدادات حاسبة المقاسات وعرض السعر ─────────────────────────
async function fetchQuotePricing() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'quote_pricing')
    .maybeSingle();
  return parseQuotePricing(data?.value ?? null);
}
export const getPublicQuotePricing = unstable_cache(
  fetchQuotePricing,
  ['public-quote-pricing'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── قائمة الخدمات لصفحة "طلب عرض سعر" ─────────────────────────
async function fetchQuoteServices() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('services')
    .select('id, title')
    .eq('is_published', true)
    .order('sort_order');
  return data ?? [];
}
export const getQuoteServices = unstable_cache(
  fetchQuoteServices,
  ['public-quote-services'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── صفحة الخدمات ────────────────────────────────────────────────
async function fetchServicesPageData() {
  const supabase = createPublicClient();
  const { data } = await supabase.from('services').select('*').eq('is_published', true).order('sort_order');
  return data ?? [];
}
export const getServicesPageData = unstable_cache(
  fetchServicesPageData,
  ['public-services'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── صفحة المشاريع (فلترة + ترتيب + Pagination) ────────────────
export type ProjectFilters = {
  service?: string;
  tag?: string;
  q?: string;
  sort?: string;
  page?: number | string;
  pageSize?: number;
};

const PROJECT_PAGE_SIZE = 9;

async function fetchProjectsPageData(filters: ProjectFilters = {}) {
  const supabase = createPublicClient();
  const sort = normalizeProjectSort(filters.sort);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? PROJECT_PAGE_SIZE));

  // الخدمات والوسوم تُجلب أولاً لحل الفلاتر النصية (slug) إلى معرّفات
  const [srvsR, tagsR] = await Promise.allSettled([
    supabase.from('services').select('id, title, slug').eq('is_published', true).order('sort_order'),
    supabase.from('projects').select('tags').eq('is_published', true).limit(300),
  ]);

  const services = srvsR.status === 'fulfilled' ? ((srvsR as PromiseFulfilledResult<any>).value.data ?? []) : [];
  const allTags = tagsR.status === 'fulfilled' ? ((tagsR as PromiseFulfilledResult<any>).value.data ?? []) : [];

  let query = supabase
    .from('projects')
    .select('*, service:services(id, title, slug)', { count: 'exact' })
    .eq('is_published', true);

  if (filters.service) {
    const matched = services.find((s: any) => s.id === filters.service || s.slug === filters.service);
    query = query.eq('service_id', matched?.id ?? filters.service);
  }
  if (filters.tag) query = query.contains('tags', [filters.tag]);

  const q = filters.q?.trim().replace(/[%,()]/g, ' ').trim();
  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%,location.ilike.%${q}%`);

  switch (sort) {
    case 'oldest':
      query = query.order('created_at', { ascending: true });
      break;
    case 'featured':
      query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
  }

  // نحتاج العدد الإجمالي قبل حساب الصفحة
  const countResult = await query.range(0, 0);
  const total = countResult.count ?? (countResult.data?.length ?? 0);
  const totalPages = pageCount(total, pageSize);
  const page = clampPage(filters.page, totalPages);
  const from = (page - 1) * pageSize;

  const { data } = await query.range(from, from + pageSize - 1);

  return {
    projects: data ?? [],
    services,
    tags: allTags,
    total,
    page,
    pageSize,
    totalPages,
  };
}

export const getProjectsPageData = (filters: ProjectFilters = {}) => {
  const key = [
    filters.service ?? '',
    filters.tag ?? '',
    normalizeProjectSort(filters.sort),
    String(filters.page ?? '1'),
    String(filters.pageSize ?? PROJECT_PAGE_SIZE),
  ];
  // البحث النصي لا يُخزَّن: عدد لا نهائي من المفاتيح
  if (filters.q && filters.q.trim()) return fetchProjectsPageData(filters);
  return unstable_cache(() => fetchProjectsPageData(filters), ['public-projects', ...key], {
    revalidate: REVALIDATE,
    tags: TAGS,
  })();
};

// ─── صفحة المنتجات (فلاتر + ترتيب + Pagination) ─────────────────
export type ProductFilters = {
  category?: string;
  brand?: string;
  q?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  sort?: string;
  page?: number | string;
  pageSize?: number;
};

const PRODUCT_PAGE_SIZE = 12;

function parseMoney(value: string | number | undefined): number | null {
  if (value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

async function fetchProductsPageData(filters: ProductFilters = {}) {
  const supabase = createPublicClient();
  const sort = normalizeProductSort(filters.sort);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? PRODUCT_PAGE_SIZE));

  // التصنيفات والبراندات تُجلب أولاً لدعم الفلترة بالـ slug أو الـ id
  const [catsR, brsR] = await Promise.allSettled([
    supabase.from('product_categories').select('*').eq('is_active', true).order('sort_order'),
    supabase.from('brands').select('*').eq('is_active', true).order('name'),
  ]);
  const categories = catsR.status === 'fulfilled' ? ((catsR as PromiseFulfilledResult<any>).value.data ?? []) : [];
  const brands = brsR.status === 'fulfilled' ? ((brsR as PromiseFulfilledResult<any>).value.data ?? []) : [];

  let query = supabase
    .from('products')
    .select('*, category:product_categories(id,name,slug), brand:brands(id,name,slug)', { count: 'exact' })
    .eq('is_published', true);

  if (filters.category) {
    const matched = categories.find((c: any) => c.id === filters.category || c.slug === filters.category);
    query = query.eq('category_id', matched?.id ?? filters.category);
  }
  if (filters.brand) {
    const matched = brands.find((b: any) => b.id === filters.brand || b.slug === filters.brand);
    query = query.eq('brand_id', matched?.id ?? filters.brand);
  }

  const q = filters.q?.trim().replace(/[%,()]/g, ' ').trim();
  if (q) query = query.or(`name.ilike.%${q}%,short_description.ilike.%${q}%,sku.ilike.%${q}%`);

  const min = parseMoney(filters.minPrice);
  const max = parseMoney(filters.maxPrice);
  if (min !== null) query = query.gte('price', min);
  if (max !== null) query = query.lte('price', max);

  query = applyProductSort(query, sort);

  // العدد الإجمالي قبل حساب الصفحة
  const countResult = await query.range(0, 0);
  const total = countResult.count ?? (countResult.data?.length ?? 0);
  const totalPages = pageCount(total, pageSize);
  const page = clampPage(filters.page, totalPages);
  const from = (page - 1) * pageSize;

  const { data } = await query.range(from, from + pageSize - 1);

  return {
    products: data ?? [],
    categories,
    brands,
    total,
    page,
    pageSize,
    totalPages,
    sort,
    min,
    max,
  };
}

function applyProductSort(query: any, sort: ProductSort) {
  switch (sort) {
    case 'newest':
      return query.order('created_at', { ascending: false });
    case 'price_asc':
      return query.order('price', { ascending: true });
    case 'price_desc':
      return query.order('price', { ascending: false });
    case 'name':
      return query.order('name', { ascending: true });
    case 'featured':
    default:
      return query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
  }
}

export const getProductsPageData = (filters: ProductFilters = {}) => {
  const key = [
    filters.category ?? '',
    filters.brand ?? '',
    filters.minPrice !== undefined ? String(filters.minPrice) : '',
    filters.maxPrice !== undefined ? String(filters.maxPrice) : '',
    normalizeProductSort(filters.sort),
    String(filters.page ?? '1'),
    String(filters.pageSize ?? PRODUCT_PAGE_SIZE),
  ];
  // لا نُخزّن نتائج البحث النصي: مفاتيح غير محدودة وقد تلوّث الكاش
  if (filters.q && filters.q.trim()) return fetchProductsPageData(filters);
  return unstable_cache(() => fetchProductsPageData(filters), ['public-products', ...key], {
    revalidate: REVALIDATE,
    tags: TAGS,
  })();
};

// ─── منتجات صفحة تفاصيل المنتج (ذات صلة + بدائل) ────────────────
async function fetchRelatedProducts(categoryId: string | null, brandId: string | null, excludeId: string) {
  const supabase = createPublicClient();
  const [relatedR, alternativesR] = await Promise.allSettled([
    categoryId
      ? supabase.from('products').select('*, category:product_categories(id,name,slug), brand:brands(id,name,slug)')
          .eq('is_published', true).eq('category_id', categoryId).neq('id', excludeId).limit(4)
      : Promise.resolve({ data: [] }),
    brandId
      ? supabase.from('products').select('*, category:product_categories(id,name,slug), brand:brands(id,name,slug)')
          .eq('is_published', true).eq('brand_id', brandId).neq('id', excludeId).limit(4)
      : Promise.resolve({ data: [] }),
  ]);
  return {
    related: relatedR.status === 'fulfilled' ? ((relatedR as any).value.data ?? []) : [],
    alternatives: alternativesR.status === 'fulfilled' ? ((alternativesR as any).value.data ?? []) : [],
  };
}

export const getRelatedProducts = (categoryId: string | null, brandId: string | null, excludeId: string) =>
  unstable_cache(
    () => fetchRelatedProducts(categoryId, brandId, excludeId),
    ['public-related-products', categoryId ?? '', brandId ?? '', excludeId],
    { revalidate: REVALIDATE, tags: TAGS }
  )();

// ─── منتجات مختارة لصفحات الخدمات ──────────────────────────────
async function fetchFeaturedProducts(limit = 4) {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('products')
    .select('*, category:product_categories(id,name,slug), brand:brands(id,name,slug)')
    .eq('is_published', true)
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(limit);
  return data ?? [];
}
export const getFeaturedProducts = (limit = 4) =>
  unstable_cache(() => fetchFeaturedProducts(limit), ['public-featured-products', String(limit)], {
    revalidate: REVALIDATE,
    tags: TAGS,
  })();

// ─── صفحة المدونة (مع فلترة حسب التصنيف) ────────────────────────
async function fetchBlogPageData(category?: string) {
  const supabase = createPublicClient();
  let q = supabase
    .from('articles')
    .select('*, category:article_categories(id,name,slug)')
    .eq('is_published', true)
    .order('published_at', { ascending: false });
  if (category) q = q.eq('category_id', category);
  const [artsR, catsR] = await Promise.allSettled([
    q,
    supabase.from('article_categories').select('*'),
  ]);
  return {
    articles:   artsR.status === 'fulfilled' ? ((artsR as PromiseFulfilledResult<any>).value.data ?? []) : [],
    categories: catsR.status === 'fulfilled' ? ((catsR as PromiseFulfilledResult<any>).value.data ?? []) : [],
  };
}
export const getBlogPageData = (category?: string) => {
  const cached = unstable_cache(
    () => fetchBlogPageData(category),
    ['public-blog', category ?? ''],
    { revalidate: REVALIDATE, tags: TAGS }
  );
  return cached();
};

// ─── صفحة الأسئلة الشائعة ───────────────────────────────────────
async function fetchFaqPageData() {
  const supabase = createPublicClient();
  const { data } = await supabase.from('faqs').select('*').eq('is_published', true).order('sort_order');
  return data ?? [];
}
export const getFaqPageData = unstable_cache(
  fetchFaqPageData,
  ['public-faqs'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── صفحة من نحن ───────────────────────────────────────────────
async function fetchAboutPageData() {
  const supabase = createPublicClient();
  const { data } = await supabase.from('site_settings').select('key, value')
    .in('key', ['footer_about_text', 'site_name', 'site_description']);
  return (data ?? []).reduce(
    (a: Record<string, string>, r: { key: string; value: string }) => ({ ...a, [r.key]: r.value ?? '' }),
    {}
  );
}
export const getAboutPageData = unstable_cache(
  fetchAboutPageData,
  ['public-about'],
  { revalidate: REVALIDATE, tags: TAGS }
);

async function fetchAboutStats() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('stats')
    .select('id,label,value,suffix')
    .eq('is_active', true)
    .order('sort_order')
    .limit(4);
  return data ?? [];
}
export const getAboutStats = unstable_cache(
  fetchAboutStats,
  ['public-about-stats'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── صفحة اتصل بنا ─────────────────────────────────────────────
async function fetchContactPageData() {
  const supabase = createPublicClient();
  const { data } = await supabase.from('site_settings').select('key, value')
    .in('key', ['contact_phone','contact_phone_2','contact_email','contact_address','contact_whatsapp']);
  return (data ?? []).reduce(
    (a: Record<string, string>, r: { key: string; value: string }) => ({ ...a, [r.key]: r.value ?? '' }),
    {}
  );
}
export const getContactPageData = unstable_cache(
  fetchContactPageData,
  ['public-contact'],
  { revalidate: REVALIDATE, tags: TAGS }
);

// ─── صفحة البحث ─────────────────────────────────────────────────
/**
 * تطبيع النص العربي للبحث: توحيد الهمزات، الياء/الألف المقصورة،
 * التاء المربوطة، وحذف التشكيل والتطويل. يجعل «اسباح» يطابق «أسباح»
 * و«مسبحه» يطابق «مسبحة» مع تجاهل حالة الأحرف اللاتينية.
 */
export function normalizeArabic(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchSearchPageData(query?: string) {
  const raw = (query ?? '').trim();
  const needle = normalizeArabic(raw);
  const empty = { services: [], products: [], projects: [], articles: [] };
  if (needle.length < 2) return empty;

  const supabase = createPublicClient();
  const results = await Promise.allSettled([
    supabase.from('services').select('id,title,slug,description,cover_image_url').eq('is_published', true).limit(200),
    supabase.from('products').select('id,name,slug,image_url,price,currency').eq('is_published', true).limit(200),
    supabase.from('projects').select('id,title,slug,location,cover_image_url').eq('is_published', true).limit(200),
    supabase.from('articles').select('id,title,slug,excerpt,cover_image_url').eq('is_published', true).limit(200),
  ]);
  const rows = (i: number): any[] =>
    results[i].status === 'fulfilled' ? ((results[i] as PromiseFulfilledResult<any>).value.data ?? []) : [];
  const matches = (row: any, fields: string[]) =>
    fields.some((field) => typeof row[field] === 'string' && normalizeArabic(row[field]).includes(needle));

  return {
    services: rows(0).filter((r) => matches(r, ['title', 'description'])).slice(0, 4),
    products: rows(1).filter((r) => matches(r, ['name'])).slice(0, 4),
    projects: rows(2).filter((r) => matches(r, ['title', 'location'])).slice(0, 4),
    articles: rows(3).filter((r) => matches(r, ['title', 'excerpt'])).slice(0, 4),
  };
}
export const getSearchPageData = (query?: string) => {
  // البحث لا يُخزَّن: كل استعلام مفتاح مختلف، والتخزين يستهلك الذاكرة بلا فائدة
  return fetchSearchPageData(query);
};