// app/contact/actions.ts
'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { createNotification, logActivity } from '@/lib/utils/logger';
import { contactRequestSchema, firstZodError } from '@/lib/utils/validation';
import { checkRateLimit, getClientIp } from '@/lib/utils/rate-limit';
import { escapeHtml, mailRows, sendAdminEmail } from '@/lib/utils/mail';

export type ContactResult = { success?: boolean; error?: string };

export async function submitContactAction(_prev: ContactResult, formData: FormData): Promise<ContactResult> {
  // Honeypot
  if (String(formData.get('website') || '').trim()) {
    return { success: true };
  }

  const ip = await getClientIp();
  const limit = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { error: `تم إرسال رسائل كثيرة، حاول بعد ${limit.retryAfterSeconds} ثانية` };
  }

  const parsed = contactRequestSchema.safeParse({
    name: String(formData.get('name') ?? ''),
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    subject: String(formData.get('subject') ?? ''),
    message: String(formData.get('message') ?? ''),
  });

  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }

  const { name, email, phone, subject, message } = parsed.data;
  const messageWithSubject = subject ? `الموضوع: ${subject}\n\n${message}` : message;

  try {
    const admin = createAdminClient();
    const { error } = await admin.from('contacts').insert({
      name,
      email,
      phone,
      message: messageWithSubject,
      status: 'unread',
    });
    if (error) throw error;

    await createNotification({
      type: 'contact',
      title: `رسالة تواصل جديدة من ${name}`,
      link: '/admin/contacts',
    });
    await logActivity({
      action: 'استلام رسالة تواصل جديدة',
      entityType: 'contacts',
      entityLabel: name,
      severity: 'info',
      ipAddress: ip,
    });

    await sendAdminEmail({
      subject: subject ? `رسالة تواصل: ${subject}` : `رسالة تواصل جديدة من ${name}`,
      replyTo: email,
      html: `<h2>رسالة تواصل جديدة</h2><table>${mailRows([
        ['الاسم', name],
        ['البريد', email],
        ['الهاتف', phone],
        ['الموضوع', subject],
      ])}</table><p><strong>الرسالة:</strong></p><p>${escapeHtml(message).replace(/\n/g, '<br/>')}</p>`,
    });

    return { success: true };
  } catch (err) {
    console.error('[CONTACT]', err);
    return { error: 'حدث خطأ، حاول مجدداً' };
  }
}
