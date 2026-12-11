// app/en/offline/page.tsx — English offline page
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'You are offline',
  description: 'The internet could not be reached. Check your connection and try again.',
  path: '/offline',
  index: false,
  locale: 'en',
});

export default function EnglishOfflinePage() {
  return (
    <main dir="ltr" className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 px-4">
      <div className="text-center text-white max-w-md">
        <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
          📡
        </div>
        <h1 className="text-3xl font-bold mb-3">You are offline</h1>
        <p className="text-primary-200 mb-8">Your internet connection appears to be down. Try again once you are back online.</p>
        <Link
          href="/en"
          className="inline-block bg-white text-primary-700 font-bold px-8 py-3 rounded-xl hover:bg-primary-50 transition"
        >
          Try again
        </Link>
      </div>
    </main>
  );
}
