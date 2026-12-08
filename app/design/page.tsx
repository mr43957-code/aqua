// app/design/page.tsx
import type { Metadata } from 'next';
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import { getPublicQuotePricing } from '@/lib/actions/public-data';
import { DEFAULT_QUOTE_PRICING } from '@/lib/quote/pricing';
import type { QuotePricing } from '@/lib/quote/types';
import DesignStudio from './DesignStudio';

export const metadata: Metadata = {
  alternates: { canonical: '/design' },
  title: 'استوديو التصميم الهندسي للمسابح',
  description:
    'أداة هندسية متكاملة لتصميم حمامات السباحة: هندسة وحجوم، هيدروليك ومواسير وTDH، مضخات وفلاتر، كيمياء، تسخين، كهرباء، حصر مدني، BOQ وتقرير هندسي قابل للمراجعة.',
};

export default async function DesignPage() {
  let pricing: QuotePricing = DEFAULT_QUOTE_PRICING;
  try {
    pricing = await getPublicQuotePricing();
  } catch {}

  return (
    <PublicLayout>
      <Breadcrumbs crumbs={[{ label: 'استوديو التصميم الهندسي' }]} />
      <DesignStudio quotePricing={pricing} />
    </PublicLayout>
  );
}
