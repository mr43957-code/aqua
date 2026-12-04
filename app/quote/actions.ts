// app/quote/actions.ts
'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { createNotification, logActivity } from '@/lib/utils/logger';
import { firstZodError, quoteRequestSchema } from '@/lib/utils/validation';
import { checkRateLimit, getClientIp } from '@/lib/utils/rate-limit';
import { escapeHtml, mailRows, sendAdminEmail } from '@/lib/utils/mail';

export type QuoteResult = { success?: boolean; error?: string };

export async function submitQuoteAction(_prev: QuoteResult, formData: FormData): Promise<QuoteResult> {
  // Honeypot: الحقل مخفي للمستخدم، وأي قيمة فيه تعني بوت — نتجاهل الطلب بهدوء
  if (String(formData.get('website') || '').trim()) {
    return { success: true };
  }

  const ip = await getClientIp();
  const limit = checkRateLimit(`quote:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { error: `تم إرسال طلبات كثيرة، حاول بعد ${limit.retryAfterSeconds} ثانية` };
  }

  const parsed = quoteRequestSchema.safeParse({
    name: String(formData.get('name') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    email: String(formData.get('email') ?? ''),
    service_id: String(formData.get('service_id') ?? ''),
    budget: String(formData.get('budget') ?? ''),
    timeline: String(formData.get('timeline') ?? ''),
    details: String(formData.get('details') ?? ''),
  });

  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }

  const { name, phone, email, service_id, budget, timeline, details } = parsed.data;

  const detailsWithMeta = [
    budget ? `الميزانية التقريبية: ${budget}` : '',
    timeline ? `الجدول الزمني: ${timeline}` : '',
    details,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const admin = createAdminClient();
    const { error } = await admin.from('quotes').insert({
      name,
      phone,
      email: email || null,
      service_id,
      details: detailsWithMeta,
      status: 'pending',
    });
    if (error) throw error;

    await createNotification({
      type: 'quote',
      title: `طلب عرض سعر جديد من ${name}`,
      link: '/admin/quotes',
    });
    await logActivity({
      action: 'استلام طلب عرض سعر جديد',
      entityType: 'quotes',
      entityLabel: name,
      severity: 'info',
      ipAddress: ip,
    });

    await sendAdminEmail({
      subject: `طلب عرض سعر جديد من ${name}`,
      replyTo: email || undefined,
      html: `<h2>طلب عرض سعر جديد</h2><table>${mailRows([
        ['الاسم', name],
        ['الهاتف', phone],
        ['البريد', email],
        ['الميزانية', budget],
        ['الجدول الزمني', timeline],
      ])}</table><p><strong>التفاصيل:</strong></p><p>${escapeHtml(detailsWithMeta || '-').replace(/\n/g, '<br/>')}</p>`,
    });

    return { success: true };
  } catch (err) {
    console.error('[QUOTE]', err);
    return { error: 'حدث خطأ، حاول مجدداً' };
  }
}
