// lib/catalog.ts
// دوال نقية (بدون اعتماد على Supabase أو Next) تُستخدم في الواجهة العامة
// والإدارة والاختبارات. تُبقي منطق السعر/الخصم/المواصفات في مكان واحد.

export type StockStatus = string | null | undefined;

export type PriceLike = {
  price?: number | string | null;
  sale_price?: number | string | null;
};

export type ProductLike = PriceLike & {
  image_url?: string | null;
  gallery?: unknown;
  attributes?: Record<string, unknown> | null;
  brand?: { name?: string | null } | null;
  category?: { name?: string | null } | null;
  sku?: string | null;
  stock_status?: StockStatus;
};

export type SpecRow = { label: string; value: string };

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** السعر الفعلي المعروض: سعر العرض فقط إذا كان أقل من السعر الأصلي وكان موجباً. */
export function productUnitPrice(product: PriceLike): number {
  const price = toNumber(product.price) ?? 0;
  const sale = toNumber(product.sale_price);
  if (sale !== null && sale >= 0 && sale < price) return sale;
  return price;
}

/** هل يوجد خصم حقيقي (سعر عرض أقل من السعر الأصلي)؟ */
export function hasRealDiscount(product: PriceLike): boolean {
  const price = toNumber(product.price) ?? 0;
  const sale = toNumber(product.sale_price);
  return price > 0 && sale !== null && sale >= 0 && sale < price;
}

/** نسبة الخصم كعدد صحيح 1..99، أو 0 عند عدم وجود خصم حقيقي. */
export function discountPercent(product: PriceLike): number {
  if (!hasRealDiscount(product)) return 0;
  const price = toNumber(product.price) ?? 0;
  const sale = toNumber(product.sale_price) ?? 0;
  const pct = Math.round((1 - sale / price) * 100);
  return Math.min(99, Math.max(1, pct));
}

export type StockInfo = { label: string; tone: 'success' | 'warning' | 'danger'; available: boolean };

export function stockInfo(status: StockStatus, locale: 'ar' | 'en' = 'ar'): StockInfo {
  const en = locale === 'en';
  switch (status) {
    case 'out_of_stock':
      return { label: en ? 'Out of stock' : 'غير متوفر حالياً', tone: 'danger', available: false };
    case 'pre_order':
      return { label: en ? 'Available for pre-order' : 'متاح للطلب المسبق', tone: 'warning', available: true };
    case 'in_stock':
    default:
      return { label: en ? 'In stock' : 'متوفر', tone: 'success', available: true };
  }
}

export function formatPrice(value: number | string | null | undefined): string {
  const n = toNumber(value);
  if (n === null) return '—';
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** كل روابط صور المنتج (الغلاف + المعرض) بدون تكرار. */
export function productGallery(product: ProductLike): string[] {
  const gallery = Array.isArray(product.gallery)
    ? product.gallery.filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
    : [];
  return Array.from(new Set([product.image_url, ...gallery].filter((url): url is string => Boolean(url))));
}

export function projectGallery(project: { cover_image_url?: string | null; gallery?: unknown }): string[] {
  const gallery = Array.isArray(project.gallery)
    ? project.gallery.filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
    : [];
  return Array.from(new Set([project.cover_image_url, ...gallery].filter((url): url is string => Boolean(url))));
}

function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/[\s_\-]+/g, ' ');
}

/**
 * البحث عن قيمة مواصفة داخل attributes بأسماء بديلة (عربي/إنجليزي).
 * لا نخترع قيمة: يعيد null إذا لم تكن موجودة.
 */
export function getAttribute(
  attributes: Record<string, unknown> | null | undefined,
  aliases: string[]
): string | null {
  if (!attributes) return null;
  const wanted = new Set(aliases.map(normalizeKey));
  for (const [rawKey, rawValue] of Object.entries(attributes)) {
    if (!wanted.has(normalizeKey(rawKey))) continue;
    if (rawValue === null || rawValue === undefined) continue;
    const value = typeof rawValue === 'string' ? rawValue.trim() : String(rawValue).trim();
    if (value) return value;
  }
  return null;
}

const ATTRIBUTE_ALIASES = {
  model: ['model', 'model number', 'model no', 'الموديل', 'موديل', 'رقم الموديل'],
  origin: ['origin', 'country of origin', 'country', 'made in', 'بلد المنشأ', 'بلد المنشا', 'بلد الصنع', 'بلد المنشأ/الصنع'],
  warranty: ['warranty', 'warranty period', 'guarantee', 'الضمان', 'مدة الضمان'],
  dimensions: ['dimensions', 'dimension', 'size', 'measurements', 'الأبعاد', 'الابعاد', 'المقاس', 'الحجم'],
  power: ['power', 'power consumption', 'wattage', 'kw', 'القدرة', 'القوة', 'القدرة الكهربائية'],
  flow: ['flow rate', 'flow', 'flowrate', 'معدل التدفق', 'التصريف', 'معدل السحب'],
  capacity: ['capacity', 'volume', 'السعة', 'الحجم'],
  material: ['material', 'body material', 'الخامة', 'المادة', 'مادة الصنع'],
  color: ['color', 'colour', 'اللون'],
  voltage: ['voltage', 'volt', 'الفولت', 'الجهد'],
  frequency: ['frequency', 'hz', 'التردد'],
  connection: ['connection', 'connection size', 'المقاس/الوصلة', 'قطر الوصلة'],
} as const;

export type AttributeKind = keyof typeof ATTRIBUTE_ALIASES;

export function getProductAttribute(product: ProductLike, kind: AttributeKind): string | null {
  return getAttribute(product.attributes, [...ATTRIBUTE_ALIASES[kind]]);
}

const KNOWN_ATTRIBUTE_LABELS: Record<string, string> = {
  model: 'الموديل',
  origin: 'بلد المنشأ',
  warranty: 'الضمان',
  dimensions: 'الأبعاد',
  power: 'القدرة',
  flow: 'معدل التدفق',
  capacity: 'السعة',
  material: 'الخامة',
  color: 'اللون',
  voltage: 'الجهد',
  frequency: 'التردد',
  connection: 'قطر الوصلة',
};

/**
 * صفوف جدول المواصفات الفنية: بيانات المنتج الأساسية + كل attributes.
 * لا نضيف صفوفاً فارغة أو بيانات غير موجودة.
 */
export function productSpecRows(product: ProductLike): SpecRow[] {
  const rows: SpecRow[] = [];
  const seen = new Set<string>();

  const push = (label: string, value: string | null | undefined) => {
    const clean = value?.toString().trim();
    if (!clean || seen.has(label)) return;
    seen.add(label);
    rows.push({ label, value: clean });
  };

  push('الشركة المصنعة', product.brand?.name);
  push('التصنيف', product.category?.name);
  push('كود المنتج (SKU)', product.sku ?? null);

  const attributes = product.attributes ?? {};
  const knownRawKeys = new Set<string>();

  for (const [kind, aliases] of Object.entries(ATTRIBUTE_ALIASES) as [AttributeKind, readonly string[]][]) {
    const value = getAttribute(attributes, [...aliases]);
    if (value) push(KNOWN_ATTRIBUTE_LABELS[kind] ?? kind, value);
    for (const key of Object.keys(attributes)) {
      if (aliases.some((alias) => normalizeKey(alias) === normalizeKey(key))) knownRawKeys.add(key);
    }
  }

  // أي مواصفة إضافية يضيفها المدير تظهر كما هي دون حذف.
  for (const [key, rawValue] of Object.entries(attributes)) {
    if (knownRawKeys.has(key)) continue;
    if (rawValue === null || rawValue === undefined) continue;
    const value = typeof rawValue === 'string' ? rawValue : String(rawValue);
    push(key.trim(), value);
  }

  push('حالة التوفر', stockInfo(product.stock_status).label);

  return rows;
}

/** ترتيب معتمد للمتجر — القيم تُترجم إلى استعلام في طبقة البيانات. */
export const PRODUCT_SORTS = [
  { value: 'featured', label: 'المميز أولاً' },
  { value: 'newest', label: 'الأحدث' },
  { value: 'price_asc', label: 'السعر: من الأقل للأعلى' },
  { value: 'price_desc', label: 'السعر: من الأعلى للأقل' },
  { value: 'name', label: 'الاسم (أ - ي)' },
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number]['value'];

export function normalizeProductSort(value: string | undefined | null): ProductSort {
  return PRODUCT_SORTS.some((s) => s.value === value) ? (value as ProductSort) : 'featured';
}

export const PROJECT_SORTS = [
  { value: 'newest', label: 'الأحدث' },
  { value: 'oldest', label: 'الأقدم' },
  { value: 'featured', label: 'المميز أولاً' },
] as const;

export type ProjectSort = (typeof PROJECT_SORTS)[number]['value'];

export function normalizeProjectSort(value: string | undefined | null): ProjectSort {
  return PROJECT_SORTS.some((s) => s.value === value) ? (value as ProjectSort) : 'newest';
}

/** صفحة صحيحة داخل النطاق 1..totalPages. */
export function clampPage(value: string | number | null | undefined, totalPages: number): number {
  const n = Math.trunc(Number(value));
  const max = Math.max(1, totalPages);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, max);
}

export function pageCount(total: number, pageSize: number): number {
  if (pageSize <= 0) return 1;
  return Math.max(1, Math.ceil(Math.max(0, total) / pageSize));
}

/** هل يمكن لـ next/image تحسين الرابط؟ (محلي أو Supabase Storage العام) */
export function isOptimizableImage(url: string | null | undefined): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    return parsed.hostname.endsWith('.supabase.co') && parsed.pathname.startsWith('/storage/v1/object/public/');
  } catch {
    return false;
  }
}

/** فلاتر المشاريع المشتقة من وسوم المشاريع الحقيقية فقط. */
export function collectProjectTags(
  projects: Array<{ tags?: unknown }>
): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const project of projects) {
    if (!Array.isArray(project.tags)) continue;
    const unique = new Set(
      project.tags
        .filter((tag): tag is string => typeof tag === 'string')
        .map((tag) => tag.trim())
        .filter(Boolean)
    );
    for (const tag of unique) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ar'));
}

/** رابط مع فلاتر محافظ عليها (بدون قيم فارغة). */
export function withQuery(
  base: string,
  params: Record<string, string | number | null | undefined>
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${base}?${qs}` : base;
}
