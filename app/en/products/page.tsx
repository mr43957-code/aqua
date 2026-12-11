// app/en/products/page.tsx — English shop listing
import { getProductsPageData } from '@/lib/actions/public-data';
import Link from 'next/link';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import PageHero from '@/components/public/PageHero';
import ProductCard from '@/components/public/ProductCard';
import JsonLd from '@/components/public/JsonLd';
import EmptyState from '@/components/public/EmptyState';
import { Package, SlidersHorizontal, X } from 'lucide-react';
import { PRODUCT_SORTS, formatPrice, withQuery } from '@/lib/catalog';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Pool supplies shop',
  description:
    'Shop pool supplies: filters, pumps, chemicals, lighting and cleaning tools at competitive prices with fast delivery in Egypt.',
  path: '/products',
  locale: 'en',
});

const BASE = '/en/products';

const SORT_LABELS: Record<string, string> = {
  featured: 'Featured first',
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  name: 'Name (A - Z)',
};

type StoreSearchParams = {
  category?: string | string[];
  brand?: string | string[];
  q?: string | string[];
  min?: string | string[];
  max?: string | string[];
  sort?: string | string[];
  page?: string | string[];
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function EnglishProductsPage({ searchParams }: { searchParams: Promise<StoreSearchParams> }) {
  const raw = await searchParams;
  const sp = {
    category: first(raw.category),
    brand: first(raw.brand),
    q: first(raw.q),
    min: first(raw.min),
    max: first(raw.max),
    sort: first(raw.sort),
    page: first(raw.page),
  };

  let data;
  try {
    data = await getProductsPageData({
      category: sp.category,
      brand: sp.brand,
      q: sp.q,
      minPrice: sp.min,
      maxPrice: sp.max,
      sort: sp.sort,
      page: sp.page,
    });
  } catch {
    data = {
      products: [] as any[],
      categories: [] as any[],
      brands: [] as any[],
      total: 0,
      page: 1,
      pageSize: 12,
      totalPages: 1,
      sort: 'featured' as const,
      min: null,
      max: null,
    };
  }

  const { products, categories, brands, total, page, totalPages } = data;
  const hasFilters = Boolean(sp.category || sp.brand || sp.q || sp.min || sp.max || (sp.sort && sp.sort !== 'featured'));
  const currentCategory = categories.find((c: any) => c.id === sp.category || c.slug === sp.category);
  const currentBrand = brands.find((b: any) => b.id === sp.brand || b.slug === sp.brand);

  const baseParams = { category: sp.category, brand: sp.brand, q: sp.q, min: sp.min, max: sp.max, sort: sp.sort };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Pool supplies shop',
    numberOfItems: total,
    itemListElement: products.map((p: any, i: number) => ({
      '@type': 'ListItem',
      position: (page - 1) * data.pageSize + i + 1,
      name: p.name,
      url: `/en/products/${p.slug}`,
    })),
  };

  const categoryHref = (slug?: string) => withQuery(BASE, { ...baseParams, category: slug, page: undefined });
  const brandHref = (slug?: string) => withQuery(BASE, { ...baseParams, brand: slug, page: undefined });
  const sortHref = (sort: string) => withQuery(BASE, { ...baseParams, sort: sort === 'featured' ? undefined : sort, page: undefined });
  const pageHref = (p: number) => withQuery(BASE, { ...baseParams, page: p > 1 ? p : undefined });

  return (
    <PublicLayout locale="en">
      <JsonLd data={jsonLd} />
      <Breadcrumbs locale="en" crumbs={[{ label: 'Shop' }]} />
      <PageHero
        title="Equipment shop"
        subtitle={`${total} products available from pool equipment and systems`}
        pageKey="products"
      />

      <section className="section-pad-sm bg-water">
        <div className="shell">
          <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
            <aside className="space-y-5">
              <details className="group rounded-2xl border border-navy-900/[0.07] bg-white p-4 lg:hidden" open={hasFilters}>
                <summary className="flex cursor-pointer items-center justify-between text-sm font-bold text-navy-900">
                  <span className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4 text-primary-600" /> Filters & search</span>
                  <span className="text-xs text-muted group-open:hidden">Open</span>
                </summary>
                <div className="mt-4">
                  <StoreSidebar sp={sp} categories={categories} brands={brands} currentCategory={currentCategory} currentBrand={currentBrand} categoryHref={categoryHref} brandHref={brandHref} hasFilters={hasFilters} />
                </div>
              </details>

              <div className="hidden rounded-2xl border border-navy-900/[0.07] bg-white p-5 lg:block lg:sticky lg:top-24">
                <StoreSidebar sp={sp} categories={categories} brands={brands} currentCategory={currentCategory} currentBrand={currentBrand} categoryHref={categoryHref} brandHref={brandHref} hasFilters={hasFilters} />
              </div>
            </aside>

            <div>
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <form action={BASE} method="GET" className="flex flex-1 gap-2" role="search">
                  <input name="q" defaultValue={sp.q} placeholder="Search by name or code..." className="field" aria-label="Search products" />
                  {sp.category && <input type="hidden" name="category" value={sp.category} />}
                  {sp.brand && <input type="hidden" name="brand" value={sp.brand} />}
                  {sp.min && <input type="hidden" name="min" value={sp.min} />}
                  {sp.max && <input type="hidden" name="max" value={sp.max} />}
                  {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
                  <button className="btn btn-dark min-h-0 px-4 py-2 text-sm" type="submit">Search</button>
                </form>

                <div className="flex flex-wrap gap-1.5">
                  {PRODUCT_SORTS.map((option) => {
                    const active = data.sort === option.value;
                    return (
                      <Link
                        key={option.value}
                        href={sortHref(option.value)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          active ? 'bg-navy-900 text-white' : 'border border-navy-900/10 bg-white text-navy-900/65 hover:border-primary-300'
                        }`}
                      >
                        {SORT_LABELS[option.value] ?? option.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {hasFilters && (
                <div className="mb-5 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted">Active filters:</span>
                  {currentCategory && <FilterChip label={currentCategory.name} href={categoryHref(undefined)} />}
                  {currentBrand && <FilterChip label={currentBrand.name} href={brandHref(undefined)} />}
                  {sp.q && <FilterChip label={`Search: ${sp.q}`} href={withQuery(BASE, { ...baseParams, q: undefined, page: undefined })} />}
                  {(sp.min || sp.max) && (
                    <FilterChip
                      label={`Price: ${sp.min ? formatPrice(sp.min) : '0'} - ${sp.max ? formatPrice(sp.max) : '∞'} EGP`}
                      href={withQuery(BASE, { ...baseParams, min: undefined, max: undefined, page: undefined })}
                    />
                  )}
                  <Link href={BASE} className="text-xs font-semibold text-red-600 hover:underline">Clear all</Link>
                </div>
              )}

              <h2 className="sr-only">Products</h2>

              {products.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
                  {products.map((p: any) => <ProductCard key={p.id} product={p} locale="en" />)}
                </div>
              ) : (
                <EmptyState
                  icon={Package}
                  title="No products match your search"
                  description="Try adjusting the filters or searching for another name, or browse all products."
                  actionLabel="View all products"
                  actionHref={BASE}
                />
              )}

              {totalPages > 1 && (
                <nav className="mt-9 flex flex-wrap items-center justify-center gap-2" aria-label="Product pages">
                  <Link
                    href={pageHref(page - 1)}
                    aria-disabled={page <= 1}
                    className={`rounded-full border px-4 py-2 text-xs font-semibold ${
                      page <= 1 ? 'pointer-events-none border-navy-900/5 text-muted/40' : 'border-navy-900/10 bg-white text-navy-900 hover:border-primary-300'
                    }`}
                  >
                    Previous
                  </Link>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                    .map((p, index, list) => (
                      <span key={p} className="flex items-center gap-2">
                        {index > 0 && p - list[index - 1] > 1 && <span className="text-xs text-muted">…</span>}
                        <Link
                          href={pageHref(p)}
                          aria-current={p === page ? 'page' : undefined}
                          className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ${
                            p === page ? 'bg-primary-600 text-white' : 'border border-navy-900/10 bg-white text-navy-900 hover:border-primary-300'
                          }`}
                        >
                          {p}
                        </Link>
                      </span>
                    ))}
                  <Link
                    href={pageHref(page + 1)}
                    aria-disabled={page >= totalPages}
                    className={`rounded-full border px-4 py-2 text-xs font-semibold ${
                      page >= totalPages ? 'pointer-events-none border-navy-900/5 text-muted/40' : 'border-navy-900/10 bg-white text-navy-900 hover:border-primary-300'
                    }`}
                  >
                    Next
                  </Link>
                </nav>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

function FilterChip({ label, href }: { label: string; href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white">
      {label}
      <X className="h-3 w-3" />
    </Link>
  );
}

function StoreSidebar({
  sp, categories, brands, currentCategory, currentBrand, categoryHref, brandHref, hasFilters,
}: {
  sp: { category?: string; brand?: string; q?: string; min?: string; max?: string; sort?: string };
  categories: any[];
  brands: any[];
  currentCategory?: any;
  currentBrand?: any;
  categoryHref: (slug?: string) => string;
  brandHref: (slug?: string) => string;
  hasFilters: boolean;
}) {
  return (
    <div className="space-y-5">
      {categories.length > 0 && (
        <div>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Categories</h2>
          <div className="space-y-1">
            <Link href={categoryHref(undefined)} className={`block rounded-lg px-3 py-2 text-sm transition ${!currentCategory ? 'bg-primary-50 font-semibold text-primary-700' : 'text-navy-900/70 hover:bg-water'}`}>
              All
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={categoryHref(c.slug)}
                className={`block rounded-lg px-3 py-2 text-sm transition ${currentCategory?.id === c.id ? 'bg-primary-50 font-semibold text-primary-700' : 'text-navy-900/70 hover:bg-water'}`}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {brands.length > 0 && (
        <div>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Brand</h2>
          <div className="flex flex-wrap gap-1.5">
            {brands.map((b) => (
              <Link
                key={b.id}
                href={brandHref(b.slug)}
                className={`rounded-full px-2.5 py-1.5 text-xs font-semibold transition ${
                  currentBrand?.id === b.id ? 'bg-navy-900 text-white' : 'border border-navy-900/10 text-navy-900/65 hover:border-primary-300'
                }`}
              >
                {b.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      <form action={BASE} method="GET" className="border-t border-navy-900/10 pt-4">
        <h2 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Price (EGP)</h2>
        <p className="mb-2 text-xs leading-4 text-muted/80">The filter uses the original price before discount.</p>
        {sp.category && <input type="hidden" name="category" value={sp.category} />}
        {sp.brand && <input type="hidden" name="brand" value={sp.brand} />}
        {sp.q && <input type="hidden" name="q" value={sp.q} />}
        {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
        <div className="flex items-center gap-2">
          <input name="min" type="number" min={0} inputMode="numeric" defaultValue={sp.min} placeholder="From" className="field min-h-0 px-3 py-2 text-xs" aria-label="Minimum price" />
          <span className="text-xs text-muted">—</span>
          <input name="max" type="number" min={0} inputMode="numeric" defaultValue={sp.max} placeholder="To" className="field min-h-0 px-3 py-2 text-xs" aria-label="Maximum price" />
        </div>
        <button type="submit" className="btn btn-outline mt-2 min-h-0 w-full px-3 py-2 text-xs">Apply price</button>
      </form>

      {hasFilters && (
        <Link href={BASE} className="block text-center text-xs font-semibold text-red-600 hover:underline">Remove all filters</Link>
      )}
    </div>
  );
}
