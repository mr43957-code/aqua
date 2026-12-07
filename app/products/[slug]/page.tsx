// app/products/[slug]/page.tsx
import { createPublicClient, createAdminClient } from '@/lib/supabase/server';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import AddToCartButton from '@/components/public/AddToCartButton';
import ProductGallery from '@/components/public/ProductGallery';
import ProductCard from '@/components/public/ProductCard';
import JsonLd from '@/components/public/JsonLd';
import { getRelatedProducts } from '@/lib/actions/public-data';
import {
  discountPercent,
  formatPrice,
  getProductAttribute,
  hasRealDiscount,
  productGallery,
  productSpecRows,
  productUnitPrice,
  stockInfo,
} from '@/lib/catalog';
import { sendInquiryLink } from '@/lib/public-links';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ShieldCheck,
  Truck,
} from 'lucide-react';

type Props = { params: Promise<{ slug: string }> };

const getProduct = cache(async (slug: string) => {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('products')
      .select('*, category:product_categories(*), brand:brands(*)')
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
  const p = await getProduct(slug);
  if (!p) return {};
  const image = p.og_image_url || p.image_url;
  return {
    title: p.meta_title || p.name,
    description: p.meta_description || p.short_description || p.description || undefined,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: {
      title: p.meta_title || p.name,
      description: p.meta_description || p.short_description || undefined,
      url: `/products/${p.slug}`,
      type: 'website',
      images: image ? [{ url: image, alt: p.name }] : [],
    },
    twitter: { card: 'summary_large_image', images: image ? [image] : [] },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  void (async () => {
    try {
      await createAdminClient().from('products').update({ views_count: (product.views_count ?? 0) + 1 }).eq('id', product.id);
    } catch {}
  })();

  const images = productGallery(product);
  const price = productUnitPrice(product);
  const discount = discountPercent(product);
  const stock = stockInfo(product.stock_status);
  const specs = productSpecRows(product);
  const model = getProductAttribute(product, 'model');
  const origin = getProductAttribute(product, 'origin');
  const warranty = getProductAttribute(product, 'warranty');
  const { related, alternatives } = await getRelatedProducts(
    product.category_id ?? null,
    product.brand_id ?? null,
    product.id
  );

  const productUrl = `/products/${product.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.short_description || undefined,
    image: images.length ? images : undefined,
    sku: product.sku || undefined,
    mpn: model || undefined,
    category: product.category?.name || undefined,
    brand: product.brand ? { '@type': 'Brand', name: product.brand.name } : undefined,
    url: productUrl,
    offers: {
      '@type': 'Offer',
      price: price,
      priceCurrency: product.currency || 'EGP',
      availability:
        product.stock_status === 'out_of_stock'
          ? 'https://schema.org/OutOfStock'
          : product.stock_status === 'pre_order'
            ? 'https://schema.org/PreOrder'
            : 'https://schema.org/InStock',
      url: productUrl,
    },
    ...(warranty ? { additionalProperty: [{ '@type': 'PropertyValue', name: 'الضمان', value: warranty }] } : {}),
  };

  const categoryHref = product.category ? `/products?category=${product.category.slug || product.category_id}` : '/products';

  return (
    <PublicLayout>
      <JsonLd data={jsonLd} />
      <Breadcrumbs
        crumbs={[
          { label: 'المتجر', href: '/products' },
          ...(product.category ? [{ label: product.category.name, href: categoryHref }] : []),
          { label: product.name },
        ]}
      />

      <section className="bg-water pb-14 pt-8 sm:pt-10">
        <div className="shell">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
            <div>
              <div className="relative">
                <ProductGallery images={images} alt={product.name} category={product.category?.name} />
                {discount > 0 && (
                  <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-sand-200 px-3 py-1.5 text-[11px] font-bold text-navy-900 shadow-sm">
                    خصم {discount}%
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                {product.brand && (
                  <span className="rounded-full bg-navy-900 px-3 py-1.5 text-white">{product.brand.name}</span>
                )}
                {product.category && (
                  <Link href={categoryHref} className="rounded-full bg-primary-50 px-3 py-1.5 text-primary-700 transition hover:bg-primary-100">
                    {product.category.name}
                  </Link>
                )}
                <span className={`rounded-full px-3 py-1.5 ${
                  stock.tone === 'success' ? 'bg-emerald-50 text-emerald-700' : stock.tone === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                }`}>
                  {stock.label}
                </span>
              </div>

              <h1 className="display-md mt-4 text-navy-900">{product.name}</h1>

              {product.short_description && (
                <p className="lead mt-3 text-base">{product.short_description}</p>
              )}

              <div className="mt-6 flex flex-wrap items-end gap-3">
                <span className="font-display text-4xl font-bold text-primary-700">{formatPrice(price)}</span>
                <span className="pb-1 text-sm text-muted">{product.currency}</span>
                {hasRealDiscount(product) && (
                  <span className="pb-1 text-base text-muted/60 line-through">{formatPrice(product.price)} {product.currency}</span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
                {product.sku && <span>كود المنتج: <strong className="font-mono text-navy-900">{product.sku}</strong></span>}
                {model && <span>الموديل: <strong className="text-navy-900">{model}</strong></span>}
                {origin && <span>بلد المنشأ: <strong className="text-navy-900">{origin}</strong></span>}
                {warranty && <span>الضمان: <strong className="text-navy-900">{warranty}</strong></span>}
              </div>

              <div className="mt-7 rounded-2xl border border-navy-900/[0.07] bg-white p-5">
                <AddToCartButton product={product} />
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <Link href={`/quote?product=${encodeURIComponent(product.slug)}`} className="btn btn-outline min-h-0 px-4 py-2.5 text-xs">
                    طلب عرض سعر
                  </Link>
                  <a
                    href={sendInquiryLink(`مرحباً، أريد الاستفسار عن المنتج: ${product.name} (${product.sku || product.slug})`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-dark min-h-0 px-4 py-2.5 text-xs"
                  >
                    استفسار عبر واتساب
                  </a>
                </div>
                <p className="mt-3 text-[11px] leading-5 text-muted">
                  تأكيد التوفر والسعر النهائي يتم من فريق المتجر قبل تنفيذ الطلب. لا توجد مدفوعات إلكترونية حالياً.
                </p>
              </div>

              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {[
                  { icon: Truck, text: 'توصيل للمحافظات حسب سياسة المتجر' },
                  { icon: ShieldCheck, text: warranty ? `ضمان: ${warranty}` : 'منتجات أصلية من موردين معتمدين' },
                  { icon: BadgeCheck, text: 'دعم فني للإجابة عن الاستفسارات' },
                  { icon: CheckCircle2, text: 'إمكانية طلب عرض سعر لكميات المشاريع' },
                ].map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-2 text-xs leading-6 text-navy-900/70">
                    <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-600" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad-sm bg-white">
        <div className="shell grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6">
            <h2 className="text-xl font-bold text-navy-900">وصف المنتج</h2>
            {product.description ? (
              <div className="mt-4 whitespace-pre-line text-sm leading-8 text-navy-900/75">{product.description}</div>
            ) : (
              <p className="mt-3 text-sm text-muted">لم يُضف وصف تفصيلي لهذا المنتج بعد. تواصل معنا لمعرفة التفاصيل الفنية.</p>
            )}
          </div>

          <div className="rounded-2xl border border-navy-900/[0.07] bg-white p-6">
            <h2 className="text-xl font-bold text-navy-900">المواصفات الفنية</h2>
            {specs.length > 0 ? (
              <dl className="mt-4 divide-y divide-navy-900/[0.06] text-sm">
                {specs.map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="text-left font-semibold text-navy-900">{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-3 text-sm text-muted">المواصفات غير متوفرة حالياً.</p>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section-pad-sm bg-water">
          <div className="shell">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="display-md text-navy-900">منتجات ذات صلة</h2>
              <Link href={categoryHref} className="text-xs font-semibold text-primary-700 hover:underline">عرض التصنيف</Link>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {related.map((p: any) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {alternatives.length > 0 && (
        <section className="section-pad-sm bg-white">
          <div className="shell">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="display-md text-navy-900">بدائل من نفس الشركة</h2>
              {product.brand && <span className="text-xs font-semibold text-muted">{product.brand.name}</span>}
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {alternatives.map((p: any) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      <div className="shell pb-12">
        <Link href="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline">
          <ArrowRight className="h-4 w-4" /> العودة للمتجر
        </Link>
      </div>
    </PublicLayout>
  );
}
