// lib/auth/require-admin.ts
// تحقق موحّد من صلاحيات الأدمن داخل Server Actions و Route Handlers.
// مهم: Server Actions هي نقاط HTTP عامة، ولا يكفي حمايتها عبر proxy أو إخفاء الأزرار.
// كل إجراء يستخدم service role يجب أن يستدعي أحد هذه الدوال أولاً.
import { createClient } from '@/lib/supabase/server';

export const ADMIN_ROLES = ['super_admin', 'admin', 'editor', 'content_manager', 'viewer'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** الأدوار التي يُسمح لها بتعديل المحتوى (وليس viewer) */
export const CONTENT_ROLES: readonly AdminRole[] = ['super_admin', 'admin', 'editor', 'content_manager'];
/** الأدوار الإدارية الكاملة */
export const MANAGER_ROLES: readonly AdminRole[] = ['super_admin', 'admin'];

export type AdminContext = {
  userId: string;
  role: AdminRole;
  fullName: string | null;
};

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && (ADMIN_ROLES as readonly string[]).includes(value);
}

/** يعيد سياق الأدمن إن كان مسجّلاً ونشطاً، وإلا null (بدون رمي استثناء) */
export async function getAdminContext(): Promise<AdminContext | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from('admin_profiles')
      .select('role, is_active, full_name')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile?.is_active || !isAdminRole(profile.role)) return null;

    return {
      userId: user.id,
      role: profile.role,
      fullName: profile.full_name ?? null,
    };
  } catch {
    return null;
  }
}

/** يرمي استثناءً إذا لم يكن المستخدم أدمن نشطاً */
export async function requireAdmin(): Promise<AdminContext> {
  const ctx = await getAdminContext();
  if (!ctx) throw new Error('غير مخوّل');
  return ctx;
}

/** يتطلب دوراً ضمن قائمة محددة */
export async function requireRoles(allowed: readonly AdminRole[]): Promise<AdminContext> {
  const ctx = await requireAdmin();
  if (!allowed.includes(ctx.role)) throw new Error('ليس لديك صلاحية لهذا الإجراء');
  return ctx;
}

/** تعديل المحتوى: super_admin / admin / editor / content_manager */
export async function requireContentEditor(): Promise<AdminContext> {
  return requireRoles(CONTENT_ROLES);
}

/** إدارة الطلبات والعروض والرسائل: super_admin / admin */
export async function requireManager(): Promise<AdminContext> {
  return requireRoles(MANAGER_ROLES);
}

/** إدارة المستخدمين والصلاحيات */
export async function requireSuperAdmin(): Promise<AdminContext> {
  return requireRoles(['super_admin']);
}
