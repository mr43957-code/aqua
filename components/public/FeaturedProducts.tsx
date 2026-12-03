import Link from 'next/link';
import { ArrowUpLeft, ShoppingBag } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';
import ProductVisual from './ProductVisual';

type Product = {
  id: string;
  name: string;
  slug: string;
  image_url?: string | null;
  price: number;
  sale_price?: number | null;
  currency: string;
  category?: { name?: string | null } | null;
};

export default function FeaturedProducts({ products }: { products: Product[] }) {
  if (!products.length) return null;

  return (
    <section id="products" className="section-pad bg-water">
      <div className="shell">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <SectionEyebrow number="08" label="المتجر" />
            <h2 className="display-lg mt-6 max-w-[13ch] text-navy-900">
              منتجات <span className="text-primary-600">مختارة بعناية</span>
            </h2>
          </div>
          <Link href="/products" className="btn btn-outline self-start sm:self-auto">
            كل المنتجات
            <ArrowUpLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {products.slice(0, 4).map((product) => {
            const price = product.sale_price ?? product.price;
            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group flex flex-col overflow-hidden rounded-[1.4rem] border border-navy-900/[0.07] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-float"
              >
                <div className="relative aspect-[4/3.4] overflow-hidden bg-white">
                  <ProductVisual
                    src={product.image_url}
                    alt={product.name}
                    category={product.category?.name}
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="transition duration-700 group-hover:scale-105"
                  />
                  {product.sale_price && (
                    <span className="absolute right-3 top-3 rounded-full bg-sand-200 px-2.5 py-1 text-[9px] font-bold tracking-wide text-navy-900">
                      عرض
                    </span>
                  )}
                  <span className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-navy-950/20 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-6 text-navy-900">{product.name}</p>
                  <p className="mt-1 text-[10px] text-muted">{product.category?.name || 'معدات مسابح'}</p>
                  <div className="mt-auto flex items-baseline gap-2 pt-4">
                    <span className="font-display text-base font-bold text-primary-700">{price.toLocaleString('en-US')}</span>
                    <span className="text-[10px] text-muted">{product.currency}</span>
                    {product.sale_price && <span className="text-[10px] text-muted/50 line-through">{product.price.toLocaleString('en-US')}</span>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
