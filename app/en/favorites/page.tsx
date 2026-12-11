// app/en/favorites/page.tsx — English favorites
import PublicLayout from '@/components/public/PublicLayout';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import FavoritesClient from '@/app/favorites/FavoritesClient';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Favorites',
  description: 'Products you saved from the Aqua Vision shop.',
  path: '/favorites',
  index: false,
  locale: 'en',
});

export default function EnglishFavoritesPage() {
  return (
    <PublicLayout locale="en">
      <Breadcrumbs locale="en" crumbs={[{ label: 'Favorites' }]} />
      <div className="shell py-10 sm:py-12">
        <div className="mb-7">
          <p className="eyebrow">Your account</p>
          <h1 className="display-md mt-4 text-navy-900">Favorites</h1>
          <p className="lead mt-2 max-w-2xl">Products you liked are saved on this device.</p>
        </div>
        <FavoritesClient locale="en" />
      </div>
    </PublicLayout>
  );
}
