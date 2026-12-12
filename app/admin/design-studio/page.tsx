// app/admin/design-studio/page.tsx — استوديو التصميم الهندسي (للمشرفين فقط)
import TopBar from '@/components/admin/TopBar';
import DesignStudio from './DesignStudio';
import { createClient } from '@/lib/supabase/server';
import { getPublicQuotePricing } from '@/lib/actions/public-data';
import { DEFAULT_QUOTE_PRICING } from '@/lib/quote/pricing';
import type { QuotePricing } from '@/lib/quote/types';
import { ShieldAlert } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'استوديو التصميم الهندسي',
};

const ADMIN_ROLES = ['super_admin', 'admin'];

export default async function AdminDesignStudioPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase.from('admin_profiles').select('role').eq('id', user.id).single()
    : { data: null };

  if (!profile || !ADMIN_ROLES.includes(profile.role)) {
    return (
      <>
        <TopBar title="استوديو التصميم الهندسي" />
        <div className="p-6">
          <div className="flex items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <ShieldAlert className="mt-0.5 h-6 w-6 flex-shrink-0 text-amber-600" />
            <div>
              <h2 className="text-base font-bold text-amber-900">هذه الصفحة للمشرفين فقط</h2>
              <p className="mt-1 text-sm leading-7 text-amber-800">
                استوديو التصميم الهندسي متاح لحسابات مدير النظام (Super Admin) والمدير (Admin) فقط. تواصل مع مدير
                النظام إذا كنت تحتاج صلاحية الوصول.
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  let pricing: QuotePricing = DEFAULT_QUOTE_PRICING;
  try {
    pricing = await getPublicQuotePricing();
  } catch {}

  return (
    <>
      <TopBar title="استوديو التصميم الهندسي" />
      <DesignStudio quotePricing={pricing} />
    </>
  );
}
