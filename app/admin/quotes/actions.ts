// app/admin/quotes/actions.ts
'use server';
import { createAdminClient } from '@/lib/supabase/server';
import { requireManager } from '@/lib/auth/require-admin';
import { revalidatePath } from 'next/cache';
import { logActivity } from '@/lib/utils/logger';

export async function updateQuoteStatusAction(id: string, status: string) {
  const ctx = await requireManager();
  const admin = createAdminClient();
  const { error } = await admin.from('quotes').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(error.message);
  await logActivity({ userId: ctx.userId, action: `تحديث حالة عرض السعر إلى: ${status}`, entityType: 'quotes', entityId: id, severity: 'info' });
  revalidatePath('/admin/quotes');
}

export async function updateQuoteNotesAction(id: string, formData: FormData) {
  await requireManager();
  const admin = createAdminClient();
  const { error } = await admin.from('quotes').update({ admin_notes: String(formData.get('admin_notes') || '') }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/quotes');
}
