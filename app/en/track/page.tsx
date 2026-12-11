// app/en/track/page.tsx — English order tracking
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import TrackClient from '@/app/track/TrackClient';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Track order',
  description: 'Track your Aqua Vision order by order number or phone number and follow shipping and delivery step by step.',
  path: '/track',
  locale: 'en',
});

export default function EnglishTrackOrderPage() {
  return (
    <PublicLayout locale="en">
      <Breadcrumbs locale="en" crumbs={[{ label: 'Track order' }]} />
      <div dir="ltr" className="flex-1">
        <TrackClient locale="en" />
      </div>
    </PublicLayout>
  );
}
