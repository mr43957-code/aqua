// app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/server';
import { logActivity } from '@/lib/utils/logger';
import { checkRateLimit } from '@/lib/utils/rate-limit';

// SVG مستبعد عمدًا لأن ملفات SVG قد تحتوي على JavaScript/وسوم خطرة.
const MIME_EXTENSION: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'application/pdf': '.pdf',
};

// من يُسمح له بالرفع: الأدوار الإدارية فقط (وليس viewer)
const UPLOAD_ROLES = new Set(['super_admin', 'admin', 'editor', 'content_manager']);

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const FOLDER_RE = /[^a-z0-9_-]/g;

function sanitizeFolder(value: unknown): string {
  const folder = String(value ?? '')
    .toLowerCase()
    .replace(FOLDER_RE, '')
    .slice(0, 48);
  return folder || 'general';
}

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

export async function POST(request: NextRequest) {
  try {
    // 1) يجب أن يكون المستخدم أدمن نشطًا بدور إداري — وليس مجرد مستخدم مسجّل
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'غير مخوّل' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('admin_profiles')
      .select('role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile?.is_active || !UPLOAD_ROLES.has(profile.role)) {
      return NextResponse.json({ error: 'ليس لديك صلاحية رفع الملفات' }, { status: 403 });
    }

    // 2) حد لمعدل الرفع لكل مستخدم
    const limit = checkRateLimit(`upload:${user.id}`, 30, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `عدد مرات الرفع كبير، حاول بعد ${limit.retryAfterSeconds} ثانية` },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const folder = sanitizeFolder(formData.get('folder'));

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'لم يتم إرسال ملف' }, { status: 400 });
    }

    // 3) نوع الملف يُحدَّد من MIME فقط، والامتداد يُشتق منه (لا نثق باسم الملف)
    const ext = MIME_EXTENSION[file.type];
    if (!ext) {
      return NextResponse.json({ error: 'نوع الملف غير مدعوم' }, { status: 400 });
    }
    if (file.size <= 0) {
      return NextResponse.json({ error: 'الملف فارغ' }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'حجم الملف كبير جداً (الحد الأقصى 10MB)' }, { status: 400 });
    }

    const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    const filePath = `${folder}/${safeName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    const adminClient = createAdminClient();

    // Upload to Supabase Storage
    const { error: uploadError } = await adminClient.storage
      .from('media')
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Storage upload failed:', uploadError);
      return NextResponse.json({ error: 'فشل في رفع الملف: ' + uploadError.message }, { status: 500 });
    }

    // Get public URL
    const { data: { publicUrl } } = adminClient.storage.from('media').getPublicUrl(filePath);

    // Save to media library
    const fileType = file.type.startsWith('image/')
      ? 'image'
      : file.type.startsWith('video/')
      ? 'video'
      : file.type === 'application/pdf'
      ? 'document'
      : 'other';

    const { data: mediaRecord } = await adminClient.from('media').insert({
      file_name: safeName,
      original_name: String(file.name || safeName).slice(0, 200),
      file_path: filePath,
      file_url: publicUrl,
      file_type: fileType,
      mime_type: file.type,
      file_size: file.size,
      folder,
      uploaded_by: user.id,
    }).select().single();

    await logActivity({
      userId: user.id,
      action: 'رفع ملف',
      entityType: 'media',
      entityId: mediaRecord?.id,
      entityLabel: String(file.name || safeName).slice(0, 200),
      severity: 'info',
      ipAddress: clientIp(request),
    });

    return NextResponse.json({ url: publicUrl, id: mediaRecord?.id, path: filePath });
  } catch (err) {
    console.error('[UPLOAD]', err);
    return NextResponse.json({ error: 'حدث خطأ داخلي' }, { status: 500 });
  }
}
