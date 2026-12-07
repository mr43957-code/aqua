// lib/public-links.ts
// روابط تواصل موحّدة للواجهة العامة.
import { whatsappLink } from '@/lib/site-config';

export function sendInquiryLink(message?: string): string {
  return whatsappLink(message);
}

export function productInquiryLink(name: string, reference?: string | null): string {
  const ref = reference ? ` (${reference})` : '';
  return whatsappLink(`مرحباً، أريد الاستفسار عن المنتج: ${name}${ref}`);
}

export function projectInquiryLink(title: string): string {
  return whatsappLink(`مرحباً، شاهدت مشروع "${title}" وأرغب في مشروع مشابه.`);
}
