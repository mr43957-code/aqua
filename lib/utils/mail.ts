// lib/utils/mail.ts — إرسال إشعارات البريد بشكل آمن وموحّد
// لا يُرسل أي بريد إذا لم تُضبط MAIL_FROM / ADMIN_NOTIFICATION_EMAIL،
// حتى لا نستخدم عناوين وهمية مثل yourdomain.com في الإنتاج.
import { Resend } from 'resend';

/** تهريب النصوص قبل حقنها داخل HTML لمنع حقن الوسوم */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isMailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM && getAdminEmail());
}

export function getAdminEmail(): string | null {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  if (!to) return null;
  // تجاهل العناوين الوهمية القديمة
  if (to.includes('yourdomain.com')) return null;
  return to;
}

export function getMailFrom(): string | null {
  const from = process.env.MAIL_FROM?.trim();
  if (!from) return null;
  if (from.includes('yourdomain.com')) return null;
  return from;
}

type AdminMailInput = {
  subject: string;
  html: string;
  replyTo?: string;
  to?: string;
};

/**
 * إرسال بريد إشعار إلى فريق الإدارة.
 * يعيد false بهدوء إذا لم يكن البريد مضبوطاً أو فشل الإرسال.
 */
export async function sendAdminEmail({ subject, html, replyTo, to }: AdminMailInput): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = getMailFrom();
  const recipient = to?.trim() || getAdminEmail();

  if (!apiKey || !from || !recipient) {
    console.warn('[MAIL] Skipped: RESEND_API_KEY / MAIL_FROM / ADMIN_NOTIFICATION_EMAIL not configured');
    return false;
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: recipient,
      subject,
      html,
      ...(replyTo && !replyTo.includes('yourdomain.com') ? { reply_to: replyTo } : {}),
    });
    if (error) {
      console.error('[MAIL] Resend error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[MAIL] Send failed:', err);
    return false;
  }
}

/** بناء جدول HTML بسيط من صفوف [label, value] مع تهريب القيم */
export function mailRows(rows: Array<[string, string | null | undefined]>): string {
  return rows
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#64748b">${escapeHtml(label)}</td><td style="padding:4px 0;color:#0f172a">${escapeHtml(value)}</td></tr>`
    )
    .join('');
}
