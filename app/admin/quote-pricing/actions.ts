// app/admin/quote-pricing/actions.ts
// حفظ أسعار حاسبة المقاسات في site_settings بدون أي تغيير في قاعدة البيانات.
'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { logActivity } from '@/lib/utils/logger';
import { QUOTE_PRICING_KEY, parseQuotePricing } from '@/lib/quote/pricing';
import type { QuotePricing } from '@/lib/quote/types';

async function requirePricingEditor() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('يجب تسجيل الدخول أولاً.');

  const { data: profile } = await supabase
    .from('admin_profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single();

  if (!profile || !['super_admin', 'admin'].includes(profile.role)) {
    throw new Error('هذه الصفحة متاحة للمسؤول (Admin) فقط.');
  }

  return { user, profile };
}

export async function saveQuotePricingAction(
  input: unknown
): Promise<{ success: boolean; error?: string; pricing?: QuotePricing }> {
  try {
    const { user, profile } = await requirePricingEditor();

    const pricing = parseQuotePricing(input);
    pricing.updatedAt = new Date().toISOString();

    const admin = createAdminClient();
    const { error } = await admin.from('site_settings').upsert(
      {
        key: QUOTE_PRICING_KEY,
        value: JSON.stringify(pricing),
        value_json: pricing,
        category: 'advanced',
        type: 'json',
        label: 'أسعار حاسبة المقاسات وعرض السعر',
        updated_at: pricing.updatedAt,
      },
      { onConflict: 'key' }
    );

    if (error) {
      return { success: false, error: 'تعذّر حفظ الأسعار: ' + error.message };
    }

    await logActivity({
      userId: user.id,
      userName: profile.full_name ?? user.email ?? null,
      action: pricing.enabled ? 'تحديث وتفعيل أسعار حاسبة المقاسات' : 'تحديث أسعار حاسبة المقاسات (غير مفعّلة)',
      entityType: 'site_settings',
      entityId: QUOTE_PRICING_KEY,
      entityLabel: 'أسعار حاسبة المقاسات',
      newData: { enabled: pricing.enabled, currency: pricing.currency },
      severity: 'info',
    });

    revalidateTag('public', 'max');
    revalidatePath('/');
    revalidatePath('/quote');
    revalidatePath('/admin/quote-pricing');

    return { success: true, pricing };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء الحفظ.',
    };
  }
}
