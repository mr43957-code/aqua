// app/admin/layout.tsx
import { createClient } from '@/lib/supabase/server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/admin/Sidebar';
import { Toaster } from 'sonner';
import { getLiveChatUnreadCount } from '@/lib/actions/chat';
import { getInternalUnreadTotal } from '@/lib/actions/internal-chat';

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = (await headers()).get('x-aqua-pathname') || '';
  const isLoginPage = pathname === '/admin/login';
  const hasPathname = pathname.length > 0;

  // التحقق من ملف الأدمن النشط — وجود مستخدم مسجّل وحده لا يكفي
  let isActiveAdmin = false;
  let role: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from('admin_profiles')
      .select('is_active, role')
      .eq('id', user.id)
      .maybeSingle();
    isActiveAdmin = Boolean(profile?.is_active);
    role = profile?.role ?? null;
  }

  // حماية إضافية فوق الـ middleware
  if (hasPathname && !isLoginPage && !isActiveAdmin) {
    redirect(user ? '/admin/login?error=unauthorized' : '/admin/login');
  }

  // صفحة الدخول (أو حساب غير مخوّل) تُعرض بدون هيكل لوحة التحكم
  if (!isActiveAdmin || !user) {
    return (
      <div dir="rtl">
        {children}
        <Toaster richColors position="top-center" />
      </div>
    );
  }

  let siteSettings: { site_name?: string | null; site_logo_url?: string | null } = {};
  let chatBadges = { live: 0, team: 0 };
  const [settingsRes, liveUnread, teamUnread] = await Promise.all([
    supabase
      .from('site_settings')
      .select('key, value')
      .in('key', ['site_name', 'site_logo_url']),
    getLiveChatUnreadCount(),
    getInternalUnreadTotal(user.id),
  ]);
  siteSettings = (settingsRes.data ?? []).reduce(
    (acc, row) => ({ ...acc, [row.key]: row.value }),
    {}
  );
  chatBadges = { live: liveUnread, team: teamUnread };

  return (
    <div dir="rtl" className="min-h-screen flex bg-gray-50">
      <Sidebar siteSettings={siteSettings} chatBadges={chatBadges} role={role} />
      <div className="flex-1 flex flex-col min-w-0">{children}</div>
      <Toaster richColors position="top-center" />
    </div>
  );
}
