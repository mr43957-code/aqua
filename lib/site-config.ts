// lib/site-config.ts
// ثوابت الهوية والتواصل — مصدر واحد لرقم واتساب في كل الواجهة.
export const SITE_NAME = 'أكوا فيجن';
export const WHATSAPP_NUMBER = '201091799665';
export const PHONE_DISPLAY = '01091799665';
export const PHONE_TEL = '+201091799665';

export function whatsappLink(message?: string) {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function normalizePhone(value?: string | null) {
  if (!value) return PHONE_DISPLAY;
  return value;
}
