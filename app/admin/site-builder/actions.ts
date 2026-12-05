// app/admin/site-builder/actions.ts
'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { requireManager } from '@/lib/auth/require-admin';
import { revalidatePath, revalidateTag } from 'next/cache';
import { logActivity } from '@/lib/utils/logger';

export async function saveSiteSettingsAction(formData: FormData) {
  const ctx = await requireManager();

  const admin = createAdminClient();
  const entries = Array.from(formData.entries()).filter(([key]) => key !== 'page');

  const updates = entries.map(([key, value]) =>
    admin.from('site_settings').upsert(
      { key, value: String(value), updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    )
  );

  const results = await Promise.allSettled(updates);
  const failed = results.some((r) => r.status === 'rejected');

  if (failed) {
    throw new Error('فشل حفظ بعض الإعدادات، حاول مجدداً');
  }

  await logActivity({
    userId: ctx.userId,
    userName: ctx.fullName ?? undefined,
    action: 'تحديث إعدادات الموقع من Site Builder',
    entityType: 'site_settings',
    newData: Object.fromEntries(entries),
    severity: 'info',
  });

  // Reflect changes immediately across the public site
  revalidatePath('/', 'layout');
  revalidateTag('public', 'max');
  revalidatePath('/admin/site-builder');
}
