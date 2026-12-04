// lib/utils/validation.ts — تحقق موحّد من مدخلات النماذج (server-side)
import { z } from 'zod';

/** نص مع إزالة المسافات وحدود طول واضحة */
const trimmedString = (min: number, max: number, message: string) =>
  z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().min(min, message).max(max, message));

export const phoneSchema = trimmedString(10, 20, 'رقم الهاتف غير صالح').refine(
  (value) => value.replace(/\D/g, '').length >= 10,
  'رقم الهاتف يجب أن يحتوي 10 أرقام على الأقل'
);

export const optionalEmailSchema = z
  .string()
  .optional()
  .transform((value) => (value ?? '').trim())
  .pipe(z.string().email('البريد الإلكتروني غير صالح').max(200).or(z.literal('')));

export const optionalUuidSchema = z
  .string()
  .optional()
  .transform((value) => (value ?? '').trim())
  .pipe(z.string().uuid('معرّف غير صالح').or(z.literal('')))
  .transform((value) => (value ? value : null));

const optionalShortText = (max: number, message: string) =>
  z
    .string()
    .optional()
    .transform((value) => (value ?? '').trim())
    .pipe(z.string().max(max, message));

export const quoteRequestSchema = z.object({
  name: trimmedString(2, 120, 'الاسم قصير جداً'),
  phone: phoneSchema,
  email: optionalEmailSchema,
  service_id: optionalUuidSchema,
  budget: optionalShortText(100, 'الميزانية غير صالحة'),
  timeline: optionalShortText(100, 'الجدول الزمني غير صالح'),
  details: z
    .string()
    .optional()
    .transform((value) => (value ?? '').trim())
    .pipe(z.string().max(5000, 'تفاصيل المشروع طويلة جداً')),
});

export const contactRequestSchema = z.object({
  name: trimmedString(2, 120, 'الاسم قصير جداً'),
  email: z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().email('البريد الإلكتروني غير صالح').max(200)),
  phone: z
    .string()
    .optional()
    .transform((value) => (value ?? '').trim())
    .pipe(z.string().max(20, 'رقم الهاتف طويل جداً')),
  subject: z
    .string()
    .optional()
    .transform((value) => (value ?? '').trim())
    .pipe(z.string().max(200, 'الموضوع طويل جداً')),
  message: trimmedString(5, 5000, 'الرسالة قصيرة جداً'),
});

export const checkoutCustomerSchema = z.object({
  name: trimmedString(2, 120, 'الاسم قصير جداً'),
  phone: phoneSchema,
  address: trimmedString(5, 500, 'العنوان قصير جداً'),
  notes: z
    .string()
    .optional()
    .transform((value) => (value ?? '').trim())
    .pipe(z.string().max(1000, 'الملاحظات طويلة جداً')),
});

export const cartItemsSchema = z
  .array(
    z.object({
      productId: z.string().uuid('معرّف منتج غير صالح'),
      quantity: z.number().int().min(1).max(99),
    })
  )
  .min(1, 'السلة فارغة')
  .max(50, 'عدد المنتجات كبير جداً');

/** أول رسالة خطأ من Zod بشكل عربي واضح */
export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message || 'بيانات غير صالحة';
}
