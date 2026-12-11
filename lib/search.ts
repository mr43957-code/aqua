// lib/search.ts — تطبيع النص العربي للبحث في الموقع
// دالة نقية قابلة للاختبار، تُستخدم في lib/actions/public-data.ts

/** توحيد الهمزات والياء/الألف المقصورة والتاء المربوطة وحذف التشكيل. */
export function normalizeArabic(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * يُرجع صيغ البحث المكافئة: النص المطبّع، وبدون «ال» التعريف.
 * مثال: «الفلتر» → ["الفلتر", "فلتر"].
 */
export function searchNeedles(query: string): string[] {
  const needle = normalizeArabic(query);
  if (!needle || needle === 'ال') return [];
  const needles = new Set<string>([needle]);
  const withoutAl = needle.replace(/^ال/, '');
  if (withoutAl.length >= 2) needles.add(withoutAl);
  return [...needles];
}
