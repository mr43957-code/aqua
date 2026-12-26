// components/admin/Sidebar.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { getLiveChatUnreadCount } from '@/lib/actions/chat';
import { getInternalUnreadTotal } from '@/lib/actions/internal-chat';
import {
  LayoutDashboard, Settings, Package,
  FolderOpen, FileText, ShoppingCart, MessageSquare, FileQuestion,
  Users, Activity, Bell, Globe, ChevronDown, ChevronRight,
  Menu, X, Wrench, BarChart3, Star, MessageCircle, MessagesSquare, Calculator, PencilRuler, Bot, Share2
} from 'lucide-react';

interface NavItem {
  href?: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
  /** مفتاح شارة ديناميكية تُمرَّر من الـ layout */
  badgeKey?: 'live' | 'team';
  /** مسارات إضافية تُبقي العنصر مظللاً (مسارات الأقسام القديمة) */
  matchPaths?: string[];
  /** عناصر تظهر لحسابات super_admin وadmin فقط */
  adminOnly?: boolean;
  children?: NavItem[];
}

const navGroups: { title: string; items: NavItem[] }[] = [
  {
    title: 'عام',
    items: [
      { href: '/admin/dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
      { href: '/admin/notifications', label: 'الإشعارات', icon: Bell },
    ],
  },
  {
    title: 'الموقع',
    items: [
      {
        href: '/admin/site',
        label: 'إدارة الموقع',
        icon: Globe,
        matchPaths: [
          '/admin/site-builder',
          '/admin/theme-builder',
          '/admin/backgrounds',
          '/admin/footer',
          '/admin/slider',
          '/admin/media',
        ],
      },
    ],
  },
  {
    title: 'المحتوى',
    items: [
      { href: '/admin/services', label: 'الخدمات', icon: Wrench },
      { href: '/admin/products', label: 'المنتجات', icon: Package },
      { href: '/admin/projects', label: 'المشاريع', icon: FolderOpen },
      { href: '/admin/articles', label: 'المدونة', icon: FileText },
      { href: '/admin/testimonials', label: 'آراء العملاء', icon: Star },
      { href: '/admin/faqs', label: 'الأسئلة الشائعة', icon: FileQuestion },
      { href: '/admin/stats', label: 'إحصائيات الموقع', icon: BarChart3 },
      { href: '/admin/partners', label: 'الشركاء والموردون', icon: Users },
    ],
  },
  {
    title: 'العمليات',
    items: [
      { href: '/admin/orders', label: 'الطلبات', icon: ShoppingCart },
      { href: '/admin/quotes', label: 'طلبات عروض السعر', icon: FileQuestion },
      { href: '/admin/quote-pricing', label: 'أسعار الحاسبة', icon: Calculator },
      { href: '/admin/design-studio', label: 'استوديو التصميم', icon: PencilRuler, adminOnly: true },
      { href: '/admin/contacts', label: 'رسائل التواصل', icon: MessageSquare },
    ],
  },
  {
    title: 'المحادثات',
    items: [
      { href: '/admin/live-chat', label: 'شات الزوار', icon: MessageCircle, badgeKey: 'live' },
      { href: '/admin/team-chat', label: 'شات الفريق', icon: MessagesSquare, badgeKey: 'team' },
    ],
  },
  {
    title: 'النظام',
    items: [
      { href: '/admin/users', label: 'المستخدمون', icon: Users },
      { href: '/admin/logs', label: 'سجل النشاطات', icon: Activity },
    ],
  },
  {
    title: 'الفريق الذكي',
    items: [
      { href: '/admin/team', label: 'الموظفون العشرة', icon: Bot },
      { href: '/admin/team/content', label: 'محتوى السوشيال والتيك توك', icon: Share2 },
    ],
  },
];

export default function Sidebar({
  siteSettings,
  chatBadges,
  role,
}: {
  siteSettings?: { site_name?: string | null; site_logo_url?: string | null };
  notifications?: number;
  chatBadges?: { live?: number; team?: number };
  role?: string | null;
}) {
  const pathname = usePathname();
  const isAdmin = role === 'super_admin' || role === 'admin';
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // شارات المحادثات — تبدأ بقيم السيرفر ثم تتحدث تلقائياً
  const [liveBadge, setLiveBadge] = useState(chatBadges?.live ?? 0);
  const [teamBadge, setTeamBadge] = useState(chatBadges?.team ?? 0);

  useEffect(() => {
    setLiveBadge(chatBadges?.live ?? 0);
    setTeamBadge(chatBadges?.team ?? 0);
  }, [chatBadges?.live, chatBadges?.team]);

  useEffect(() => {
    let active = true;
    const tick = async () => {
      try {
        const [live, team] = await Promise.all([
          getLiveChatUnreadCount(),
          getInternalUnreadTotal(),
        ]);
        if (active) {
          setLiveBadge(live);
          setTeamBadge(team);
        }
      } catch {
        /* تجاهل أخطاء الشبكة */
      }
    };
    const timer = setInterval(tick, 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const matches = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const isActive = (item: NavItem) => {
    if (!item.href) return false;
    return matches(item.href) || (item.matchPaths ?? []).some(matches);
  };

  const SidebarContent = () => (
    <div className={clsx('flex flex-col h-full', collapsed ? 'w-16' : 'w-64')}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center flex-shrink-0 ring-1 ring-white/20">
          <span className="text-white font-bold text-sm">A</span>
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-white font-bold text-sm truncate">{siteSettings?.site_name ?? 'أكوا فيجن'}</p>
            <p className="text-primary-200 text-xs">لوحة التحكم</p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="mr-auto text-primary-200 hover:text-white hidden lg:block transition"
          aria-label="طي الشريط"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4 rotate-90" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-4">
        {navGroups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="text-primary-300 text-xs font-semibold uppercase tracking-wider px-3 mb-1">
                {group.title}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items
                .filter((item) => !item.adminOnly || isAdmin)
                .map((item) => {
                  const badgeValue =
                    item.badgeKey === 'live'
                      ? liveBadge
                      : item.badgeKey === 'team'
                        ? teamBadge
                        : item.badge ?? 0;

                  return (
                    <Link
                      key={item.href ?? item.label}
                      href={item.href ?? '#'}
                      onClick={() => setMobileOpen(false)}
                      className={clsx(
                        'flex items-center gap-3 px-3 py-2 rounded-xl transition-all text-sm',
                        isActive(item)
                          ? 'bg-white text-primary-800 font-semibold shadow-md'
                          : 'text-primary-200 hover:bg-white/10 hover:text-white',
                        collapsed && 'justify-center'
                      )}
                      title={collapsed ? item.label : undefined}
                    >
                      <item.icon className="w-5 h-5 flex-shrink-0" />
                      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                      {!collapsed && badgeValue > 0 ? (
                        <span className="bg-red-500 text-white text-xs rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center">
                          {badgeValue > 99 ? '99+' : badgeValue}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-2 py-3 border-t border-white/10">
        <Link
          href="/admin/site?tab=site-builder"
          className={clsx(
            'flex items-center gap-3 px-3 py-2 rounded-xl text-primary-200 hover:bg-white/10 hover:text-white transition-all text-sm',
            collapsed && 'justify-center'
          )}
        >
          <Settings className="w-5 h-5" />
          {!collapsed && 'الإعدادات'}
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={clsx(
        'hidden lg:flex flex-col bg-gradient-to-b from-primary-950 via-primary-900 to-primary-950 transition-all duration-300 flex-shrink-0',
        collapsed ? 'w-16' : 'w-64'
      )}>
        <SidebarContent />
      </aside>

      {/* Mobile toggle */}
      <button
        className="lg:hidden fixed bottom-6 right-6 z-50 bg-gradient-to-br from-primary-600 to-primary-800 text-white p-3 rounded-full shadow-lg hover:scale-110 transition-all duration-200"
        onClick={() => setMobileOpen(true)}
        aria-label="فتح القائمة"
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative bg-gradient-to-b from-primary-950 to-primary-900 w-64 flex flex-col h-full animate-slide-in">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 left-4 text-primary-200 hover:text-white transition"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  );
}
