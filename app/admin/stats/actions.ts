// app/admin/stats/actions.ts
'use server';
import { createAdminClient } from '@/lib/supabase/server';
import { requireContentEditor } from '@/lib/auth/require-admin';
import { revalidatePath, revalidateTag } from 'next/cache';

export async function updateStatAction(id: string, formData: FormData) {
  await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('stats').update({
    label: String(formData.get('label') || ''),
    value: String(formData.get('value') || ''),
    suffix: String(formData.get('suffix') || ''),
    is_active: formData.get('is_active') === 'on',
  }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/stats');
  revalidatePath('/');
  revalidateTag('public', 'max');
}

export async function createStatAction(formData: FormData) {
  await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('stats').insert({
    label: String(formData.get('label') || ''),
    value: String(formData.get('value') || ''),
    suffix: String(formData.get('suffix') || ''),
    is_active: true,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/admin/stats');
  revalidatePath('/');
  revalidateTag('public', 'max');
}

export async function deleteStatAction(id: string) {
  await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('stats').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/stats');
  revalidatePath('/');
  revalidateTag('public', 'max');
}
