// app/admin/projects/actions.ts
'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { requireContentEditor } from '@/lib/auth/require-admin';
import { revalidatePath, revalidateTag } from 'next/cache';
import { uniqueSlug } from '@/lib/utils/helpers';
import { logActivity } from '@/lib/utils/logger';

function parseGallery(raw: FormDataEntryValue | null): string[] {
  try {
    const parsed = JSON.parse(String(raw || '[]'));
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0) : [];
  } catch {
    return [];
  }
}

function parseTags(raw: FormDataEntryValue | null): string[] {
  return String(raw || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export async function createProjectAction(formData: FormData) {
  const ctx = await requireContentEditor();
  const admin = createAdminClient();
  const title = String(formData.get('title') || '');

  const { data, error } = await admin.from('projects').insert({
    title,
    slug: uniqueSlug(title),
    description: String(formData.get('description') || ''),
    content: String(formData.get('content') || ''),
    client_name: String(formData.get('client_name') || '') || null,
    location: String(formData.get('location') || '') || null,
    start_date: String(formData.get('start_date') || '') || null,
    completion_date: String(formData.get('completion_date') || '') || null,
    status: String(formData.get('status') || 'completed'),
    cover_image_url: String(formData.get('cover_image_url') || '') || null,
    before_image_url: String(formData.get('before_image_url') || '') || null,
    after_image_url: String(formData.get('after_image_url') || '') || null,
    gallery: parseGallery(formData.get('gallery')),
    tags: parseTags(formData.get('tags')),
    video_url: String(formData.get('video_url') || '') || null,
    service_id: String(formData.get('service_id') || '') || null,
    meta_title: String(formData.get('meta_title') || '') || null,
    meta_description: String(formData.get('meta_description') || '') || null,
    is_published: formData.get('is_published') === 'on',
    is_featured: formData.get('is_featured') === 'on',
  }).select().single();

  if (error) throw new Error(error.message);
  await logActivity({ userId: ctx.userId, action: 'إضافة مشروع جديد', entityType: 'projects', entityId: data?.id, entityLabel: title, severity: 'info' });

  revalidatePath('/admin/projects');
  revalidatePath('/projects');
  revalidatePath('/');
  revalidateTag('public', 'max');
}

export async function updateProjectAction(id: string, formData: FormData) {
  const ctx = await requireContentEditor();
  const admin = createAdminClient();
  const title = String(formData.get('title') || '');

  const { error } = await admin.from('projects').update({
    title,
    description: String(formData.get('description') || ''),
    content: String(formData.get('content') || ''),
    client_name: String(formData.get('client_name') || '') || null,
    location: String(formData.get('location') || '') || null,
    start_date: String(formData.get('start_date') || '') || null,
    completion_date: String(formData.get('completion_date') || '') || null,
    status: String(formData.get('status') || 'completed'),
    cover_image_url: String(formData.get('cover_image_url') || '') || null,
    before_image_url: String(formData.get('before_image_url') || '') || null,
    after_image_url: String(formData.get('after_image_url') || '') || null,
    gallery: parseGallery(formData.get('gallery')),
    tags: parseTags(formData.get('tags')),
    video_url: String(formData.get('video_url') || '') || null,
    service_id: String(formData.get('service_id') || '') || null,
    meta_title: String(formData.get('meta_title') || '') || null,
    meta_description: String(formData.get('meta_description') || '') || null,
    is_published: formData.get('is_published') === 'on',
    is_featured: formData.get('is_featured') === 'on',
    updated_at: new Date().toISOString(),
  }).eq('id', id);

  if (error) throw new Error(error.message);
  await logActivity({ userId: ctx.userId, action: 'تعديل مشروع', entityType: 'projects', entityId: id, entityLabel: title, severity: 'info' });

  revalidatePath('/admin/projects');
  revalidatePath('/projects');
  revalidatePath('/');
  revalidateTag('public', 'max');
}

export async function deleteProjectAction(id: string) {
  const ctx = await requireContentEditor();
  const admin = createAdminClient();
  const { error } = await admin.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logActivity({ userId: ctx.userId, action: 'حذف مشروع', entityType: 'projects', entityId: id, severity: 'warning' });

  revalidatePath('/admin/projects');
  revalidatePath('/projects');
  revalidatePath('/');
  revalidateTag('public', 'max');
}
