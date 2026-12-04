// app/admin/quote-pricing/page.tsx — إدارة أسعار حاسبة المقاسات
import TopBar from '@/components/admin/TopBar';
import QuotePricingEditor from '@/components/admin/QuotePricingEditor';
import { createClient } from '@/lib/supabase/server';
import { parseQuotePricing, QUOTE_PRICING_KEY } from '@/lib/quote/pricing';

export const dynamic = 'force-dynamic';

export default async function AdminQuotePricingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: row }] = await Promise.all([
    user
      ? supabase.from('admin_profiles').select('role').eq('id', user.id).single()
      : Promise.resolve({ data: null }),
    supabase.from('site_settings').select('value').eq('key', QUOTE_PRICING_KEY).maybeSingle(),
  ]);

  const canEdit = Boolean(profile && ['super_admin', 'admin'].includes(profile.role));
  const pricing = parseQuotePricing(row?.value ?? null);

  return (
    <>
      <TopBar title="أسعار حاسبة المقاسات" />
      <div className="p-6">
        <QuotePricingEditor initial={pricing} canEdit={canEdit} />
      </div>
    </>
  );
}
