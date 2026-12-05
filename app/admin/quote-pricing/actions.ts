// app/admin/quote-pricing/actions.ts
// حفظ أسعار حاسبة المقاسات في site_settings بدون أي تغيير في قاعدة البيانات.
'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/server';
import { requireManager } from '@/lib/auth/require-admin';
import { logActivity } from '@/lib/utils/logger';
import { QUOTE_PRICING_KEY, parseQuotePricing } from '@/lib/quote/pricing';
import type { QuotePricing } from '@/lib/quote/types';

async function requirePricingEditor() {
  return requireManager();
}

export async function saveQuotePricingAction(
  input: unknown
): Promise<{ success: boolean; error?: string; pricing?: QuotePricing }> {
  try {
    const ctx = await requirePricingEditor();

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
      userId: ctx.userId,
      userName: ctx.fullName ?? null,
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
