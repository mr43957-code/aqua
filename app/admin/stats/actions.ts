// app/admin/stats/actions.ts
'use server';
import { createAdminClient } from '@/lib/supabase/server';
import { requireContentEditor } from '@/lib/auth/require-admin';
import { revalidatePath, updateTag } from 'next/cache';

function revalidateStats() {
  revalidatePath('/admin/stats');
  revalidatePath('/');
  // إبطال فوري لكاش الصفحة الرئيسية حتى تظهر التعديلات مباشرة.
  updateTag('public');
}

export async function updateStatAction(id: string, formData: FormData) {
  await requireContentEditor();
  const admin = createAdminClient();
  const label = String(formData.get('label') || '').trim();
  const value = String(formData.get('value') || '').trim();
  if (!label || !value) throw new Error('التسمية والقيمة مطلوبتان');

  const payload: Record<string, unknown> = {
    label,
    value,
    suffix: String(formData.get('suffix') || '').trim(),
  };
  // لا نغيّر حالة الظهور إلا إذا أرسلها النموذج فعلاً، حتى لا تختفي
  // العدادات بسبب نماذج قديمة لا تحتوي على حقل is_active.
  if (formData.has('is_active')) {
    payload.is_active = formData.get('is_active') === 'on';
  }

  const { error } = await admin.from('stats').update(payload).eq('id', id);
  if (error) throw new Error(error.message);
  revalidateStats();
}

export async function createStatAction(formData: FormData) {
  await requireContentEditor();
  const admin = createAdminClient();
  const label = String(formData.get('label') || '').trim();
  const value = String(formData.get('value') || '').trim();
  if (!label || !value) throw new Error('التسمية والقيمة مطلوبتان');

  // ضع العداد الجديد في نهاية القائمة بدلاً من sort_order = 0
  // حتى لا يزاحم العدادات الحالية أو يختفي خارج أول 4 عناصر.
  const { data: last } = await admin
    .from('stats')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await admin.from('stats').insert({
    label,
    value,
    suffix: String(formData.get('suffix') || '').trim(),
    sort_order: (last?.sort_order ?? 0) + 1,
    is_active: true,
  });
  if (error) throw new Error(error.message);
  revalidateStats();
}

export async function activateAllStatsAction() {
  await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('stats').update({ is_active: true }).not('id', 'is', null);
  if (error) throw new Error(error.message);
  revalidateStats();
}

export async function deleteStatAction(id: string) {  await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('stats').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidateStats();
}
