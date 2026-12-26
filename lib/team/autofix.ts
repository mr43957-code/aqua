// lib/team/autofix.ts — تحديثات الفريق الآمنة على بيانات الموقع
// كل تعديل يُسجَّل في activity_logs بالقيم القديمة (old_data) والجديدة (new_data)
// ليكون قابلًا للمراجعة والتراجع عبر scripts/team-rollback.mjs
import type { createAdminClient } from '@/lib/supabase/server';

export type AdminClient = ReturnType<typeof createAdminClient>;
export type Row = Record<string, unknown>;

export const AUTOFIX_MARKER = '_team_auto_fix';

export interface AutoFixOptions {
  admin: AdminClient;
  taskKey: string;
  table: string;
  id: string;
  label: string;
  oldValues: Row;
  patch: Row;
  keyColumn?: string;
}

/** يطبّق تحديثًا على صف واحد ويسجّل أثره في سجل النشاط. لا يرمي استثناءً عند الفشل. */
export async function applyAutoFix(opts: AutoFixOptions): Promise<boolean> {
  const { admin, taskKey, table, id, label, oldValues, patch, keyColumn = 'id' } = opts;
  if (!id || Object.keys(patch).length === 0) return false;

  const { error } = await admin.from(table).update(patch).eq(keyColumn, id);
  if (error) {
    await admin.from('activity_logs').insert({
      user_name: 'فريق Aqua الذكي',
      action: `تعذّر التحديث التلقائي (${taskKey})`,
      entity_type: table,
      entity_id: id,
      entity_label: label,
      new_data: { [AUTOFIX_MARKER]: taskKey, error: error.message, attempted: patch },
      severity: 'warning',
      user_agent: 'aqua-team-autofix/1.0',
    });
    return false;
  }

  await admin.from('activity_logs').insert({
    user_name: 'فريق Aqua الذكي',
    action: `تحديث تلقائي: ${taskKey}`,
    entity_type: table,
    entity_id: id,
    entity_label: label,
    old_data: { ...oldValues, [AUTOFIX_MARKER]: taskKey },
    new_data: { ...patch, [AUTOFIX_MARKER]: taskKey },
    severity: 'info',
    user_agent: 'aqua-team-autofix/1.0',
  });
  return true;
}

export function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(value: string, max: number): string {
  const clean = stripHtml(value);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1).trimEnd();
  return `${cut}…`;
}

export function buildMetaTitle(name: string, siteName = 'Aqua Vision'): string {
  const base = stripHtml(name);
  if (!base) return '';
  const withBrand = `${base} | ${siteName}`;
  return truncate(withBrand, 65);
}

export function buildMetaDescription(...sources: string[]): string {
  const text = sources.map(stripHtml).find((s) => s.length >= 20) || sources.map(stripHtml).find(Boolean) || '';
  return text ? truncate(text, 155) : '';
}

const FOLDER_AR: Record<string, string> = {
  backgrounds: 'خلفية',
  products: 'صورة منتج',
  services: 'صورة خدمة',
  articles: 'صورة مقال',
  partners: 'شعار شريك',
  general: 'صورة',
};

const TOKEN_AR: [RegExp, string][] = [
  [/pump|inverter|sp2807/i, 'مضخة سباحة'],
  [/filter|sand|cartridge/i, 'فلتر سباحة'],
  [/hayward/i, 'هايوارد'],
  [/astralpool/i, 'أسترال بول'],
  [/atlaspool/i, 'أطلس بول'],
  [/brush|rake|vacuum|net/i, 'أداة تنظيف'],
  [/light|led/i, 'إضاءة سباحة'],
  [/ladder/i, 'سلم سباحة'],
  [/cover/i, 'غطاء سباحة'],
  [/chlorine|algicide|ph/i, 'مواد كيميائية'],
  [/logo|seeklogo/i, 'شعار'],
  [/pool|swim/i, 'حمام سباحة'],
];

/** يولّد نصًا بديلًا عربيًا مفيدًا من اسم الملف والمجلد دون اختراع تفاصيل. */
export function buildAltText(row: Row): string {
  const folder = String(row.folder || '').trim();
  const original = String(row.original_name || '').trim();
  const file = String(row.file_name || '').trim();
  const source = original || file;
  const base = source.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();

  const tokens: string[] = [];
  for (const [re, ar] of TOKEN_AR) {
    if (re.test(source) && !tokens.includes(ar)) tokens.push(ar);
  }

  // كلمات واضحة بالعربية أو الإنجليزية غير المجهولة
  const words = base.split(' ').filter((w) => /^[\p{L}]{3,}$/u.test(w) && !/^(img|images|image|pexels|generated|preview|removebg|jpg|png|jpeg|webp|jfif|ac|uf|ql)$/i.test(w));
  for (const w of words.slice(0, 3)) {
    if (tokens.length >= 3) break;
    if (!tokens.some((t) => t.toLowerCase().includes(w.toLowerCase()))) tokens.push(w);
  }

  const folderAr = FOLDER_AR[folder] || 'صورة';
  const detail = tokens.join(' ');
  return detail ? `${folderAr}: ${truncate(detail, 90)}` : folderAr;
}
