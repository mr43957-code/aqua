// app/track/page.tsx — Server Component
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import TrackClient from './TrackClient';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'تتبع طلبي',
  description: 'تتبّع حالة طلبك من أكوا فيجن برقم الطلب أو رقم الهاتف، واعرف موعد الشحن والتوصيل خطوة بخطوة.',
  path: '/track',
});

export default function TrackOrderPage() {
  return (
    <PublicLayout>
      <Breadcrumbs crumbs={[{ label: 'تتبع طلبي' }]} />
      <div dir="rtl" className="flex-1">
        <TrackClient />
      </div>
    </PublicLayout>
  );
}
