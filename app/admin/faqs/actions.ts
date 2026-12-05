// app/admin/faqs/actions.ts
'use server';
import { createAdminClient } from '@/lib/supabase/server';
import { requireContentEditor } from '@/lib/auth/require-admin';
import { revalidatePath, revalidateTag } from 'next/cache';

export async function createFaqAction(formData: FormData) {
  await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('faqs').insert({
    question: String(formData.get('question') || ''),
    answer: String(formData.get('answer') || ''),
    category: String(formData.get('category') || '') || null,
    is_published: true,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/admin/faqs');
  revalidatePath('/faq');
  revalidateTag('public', 'max');
}

export async function updateFaqAction(id: string, formData: FormData) {
  await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('faqs').update({
    question: String(formData.get('question') || ''),
    answer: String(formData.get('answer') || ''),
    category: String(formData.get('category') || '') || null,
    is_published: formData.get('is_published') === 'on',
  }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/faqs');
  revalidatePath('/faq');
  revalidateTag('public', 'max');
}

export async function deleteFaqAction(id: string) {
  await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('faqs').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/faqs');
  revalidatePath('/faq');
  revalidateTag('public', 'max');
}
