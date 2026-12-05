// app/admin/orders/actions.ts
'use server';
import { createAdminClient } from '@/lib/supabase/server';
import { requireManager } from '@/lib/auth/require-admin';
import { revalidatePath } from 'next/cache';
import { logActivity } from '@/lib/utils/logger';

export async function updateOrderStatusAction(id: string, status: string) {
  const ctx = await requireManager();
  const admin = createAdminClient();
  const { error } = await admin.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(error.message);
  await logActivity({ userId: ctx.userId, action: `تحديث حالة الطلب إلى: ${status}`, entityType: 'orders', entityId: id, severity: 'info' });
  revalidatePath('/admin/orders');
}

export async function updateOrderNotesAction(id: string, formData: FormData) {
  await requireManager();
  const admin = createAdminClient();
  const { error } = await admin.from('orders').update({ admin_notes: String(formData.get('admin_notes') || '') }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/orders');
}
