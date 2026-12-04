// proxy.ts — حماية مسارات /admin بالتحقق من وجود مستخدم نشط في admin_profiles
// Next.js 16: استُبدل middleware بـ proxy (يعمل على Node.js runtime افتراضيًا)
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const LOGIN_PATH = '/admin/login';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // تمرير المسار إلى الـ layout (server component) لتحديد صفحة الدخول
  request.headers.set('x-aqua-pathname', pathname);

  let supabaseResponse = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request: { headers: request.headers } });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set({ name, value, ...options })
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginPage = pathname === LOGIN_PATH;
  const isAdminRoute = pathname.startsWith('/admin');

  if (!isAdminRoute) return supabaseResponse;

  // التحقق من أن المستخدم لديه ملف أدمن نشط — وليس مجرد مستخدم مسجّل
  let isActiveAdmin = false;
  if (user) {
    const { data: profile } = await supabase
      .from('admin_profiles')
      .select('is_active')
      .eq('id', user.id)
      .maybeSingle();
    isActiveAdmin = Boolean(profile?.is_active);
  }

  // غير مسجّل أو حساب غير مفعّل: لا وصول للوحة التحكم
  if (!isLoginPage && !isActiveAdmin) {
    const redirectUrl = new URL(LOGIN_PATH, request.url);
    if (!user) {
      redirectUrl.searchParams.set('redirect', pathname);
    } else {
      redirectUrl.searchParams.set('error', 'unauthorized');
    }
    return NextResponse.redirect(redirectUrl);
  }

  // أدمن نشط لا يحتاج صفحة الدخول
  if (isLoginPage && isActiveAdmin) {
    return NextResponse.redirect(new URL('/admin/dashboard', request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
};
