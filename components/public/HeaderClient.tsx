// components/public/HeaderClient.tsx
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useCartStore } from '@/store/cartStore';
import { ArrowUpLeft, Heart, Menu, Phone, Scale, Search, ShoppingCart, X } from 'lucide-react';
import { clsx } from 'clsx';
import { PHONE_DISPLAY, whatsappLink } from '@/lib/site-config';
import { useSavedStore } from '@/store/savedStore';
import { localePath, type Locale } from '@/lib/i18n';
import LanguageSwitcher from './LanguageSwitcher';
import { WaveMark, WhatsAppIcon } from './icons';

type Props = {
  links: { href: string; label: string }[];
  siteName: string;
  logoUrl: string | null;
  phone: string;
  announcement: string | null;
  locale?: Locale;
};

export default function HeaderClient({ links, siteName, logoUrl, phone, announcement, locale = 'ar' }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const totalItems = useCartStore((s) => s.totalItems());
  const favoritesCount = useSavedStore((s) => s.favorites.length);
  const compareCount = useSavedStore((s) => s.compare.length);
  const pathname = usePathname();
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  const lp = (path: string) => localePath(locale, path);
  const c =
    locale === 'en'
      ? {
          skip: 'Skip to content',
          mainNav: 'Main navigation',
          quote: 'Get a quote',
          search: 'Search',
          searchSite: 'Search the site',
          searchPlaceholder: 'Search the site...',
          closeSearch: 'Close search',
          favorites: 'Favorites',
          compare: 'Compare products',
          cart: 'Shopping cart',
          openMenu: 'Open menu',
          closeMenu: 'Close menu',
          mobileMenu: 'Mobile menu',
          whatsapp: 'WhatsApp',
          track: 'Track order',
          compareShort: 'Compare',
          cartShort: 'Cart',
          whatsappMessage: 'Hello, I would like to ask about Aqua Vision services',
        }
      : {
          skip: 'تجاوز إلى المحتوى',
          mainNav: 'التنقل الرئيسي',
          quote: 'اطلب عرض سعر',
          search: 'بحث',
          searchSite: 'بحث الموقع',
          searchPlaceholder: 'ابحث في الموقع...',
          closeSearch: 'إغلاق البحث',
          favorites: 'المفضلة',
          compare: 'مقارنة المنتجات',
          cart: 'سلة المشتريات',
          openMenu: 'فتح القائمة',
          closeMenu: 'إغلاق القائمة',
          mobileMenu: 'قائمة الموبايل',
          whatsapp: 'واتساب',
          track: 'تتبع طلبي',
          compareShort: 'المقارنة',
          cartShort: 'السلة',
          whatsappMessage: 'مرحباً، أرغب في الاستفسار عن خدمات أكوا فيجن',
        };

  const isHome = pathname === '/' || pathname === '/en';
  const solid = !isHome || scrolled || mobileOpen || searchOpen;
  const displayPhone = phone || PHONE_DISPLAY;

  // تنقل الديسكتوب مختصر: الرئيسية والاستوديو وعرض السعر لها أزرار مخصّصة،
  // والقائمة الكاملة تبقى متاحة على الموبايل.
  const normalizeHref = (href: string) => {
    let path = href.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0];
    if (locale === 'en' && path === '/en') path = '/';
    else if (locale === 'en' && path.startsWith('/en/')) path = path.slice(3);
    return path.replace(/\/+$/, '') || '/';
  };
  const desktopHidden = new Set(['/', '/design', '/quote']);
  const desktopLinks = links
    .filter((link) => !desktopHidden.has(normalizeHref(link.href)))
    .slice(0, 6);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  // إغلاق البحث/القائمة بالنقر خارج الهيدر أو بمفتاح Escape
  useEffect(() => {
    if (!mobileOpen && !searchOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [mobileOpen, searchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      router.push(`${lp('/search')}?q=${encodeURIComponent(query)}`);
      setSearchOpen(false);
      setMobileOpen(false);
      setSearchQuery('');
    }
  };

  const iconButton =
    'relative flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.14] hover:text-white';

  return (
    <header
      ref={headerRef}
      dir={locale === 'en' ? 'ltr' : 'rtl'}
      className={clsx(
        'relative z-50 transition-[background-color,box-shadow,border-color] duration-500',
        isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0',
        solid
          ? 'border-b border-white/10 bg-navy-950/95 shadow-[0_18px_50px_-30px_rgba(3,26,41,.8)] backdrop-blur-xl'
          : 'border-b border-white/10 bg-navy-950/80 backdrop-blur-md'
      )}
    >
      <a
        href="#main-content"
        className={clsx(
          'sr-only focus:not-sr-only focus:fixed focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-navy-900 focus:shadow-xl',
          locale === 'en' ? 'focus:left-4' : 'focus:right-4'
        )}
      >
        {c.skip}
      </a>
      {announcement && (
        <div className="bg-primary-500 px-4 py-1.5 text-center text-xs font-semibold text-navy-950">
          {announcement}
        </div>
      )}

      <div className="shell flex h-[78px] items-center justify-between gap-3">
        <Link href={lp('/')} className="group flex flex-shrink-0 items-center gap-2.5" aria-label={`${siteName} WATER SYSTEMS`}>
          {logoUrl ? (
            <span className="relative h-11 w-11 overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-1">
              <Image src={logoUrl} alt={siteName} fill sizes="44px" className="object-contain" />
            </span>
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary-400/30 bg-primary-500/15 text-primary-300 transition group-hover:bg-primary-500/25">
              <WaveMark className="h-8 w-8" />
            </span>
          )}
          <span className="hidden flex-col leading-none sm:flex">
            <span className="font-display text-lg font-bold text-white">{siteName}</span>
            <span className="mt-1 text-xs font-medium tracking-[0.2em] text-white/75">WATER SYSTEMS</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label={c.mainNav}>
          {desktopLinks.map((l) => {
            const active = pathname === l.href || (l.href !== '/' && pathname.startsWith(`${l.href}/`));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={clsx(
                  'relative rounded-full px-3 py-2 text-[13px] font-medium transition-colors',
                  active ? 'text-primary-300' : 'text-white/70 hover:text-white'
                )}
              >
                {l.label}
                <span
                  className={clsx(
                    'absolute inset-x-3 -bottom-0.5 h-px origin-center rounded-full bg-primary-400 transition-transform duration-300',
                    active ? 'scale-x-100' : 'scale-x-0'
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link href={lp('/quote')} className="btn btn-primary !hidden !min-h-10 !px-4 !text-xs md:!inline-flex">
            {c.quote}
            <ArrowUpLeft className="h-3.5 w-3.5" />
          </Link>

          <LanguageSwitcher locale={locale} />

          <button
            type="button"
            onClick={() => {
              setSearchOpen((open) => !open);
              setMobileOpen(false);
            }}
            className={iconButton}
            aria-label={c.search}
            aria-expanded={searchOpen}
            aria-controls="site-search-panel"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <Link href={lp('/favorites')} aria-label={c.favorites} className={clsx(iconButton, 'hidden md:inline-flex')}>
            <Heart className="h-[18px] w-[18px]" />
            {favoritesCount > 0 && (
              <span className="absolute -left-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                {favoritesCount > 9 ? '9+' : favoritesCount}
              </span>
            )}
          </Link>

          <Link href={lp('/compare')} aria-label={c.compare} className={clsx(iconButton, 'hidden md:inline-flex')}>
            <Scale className="h-[18px] w-[18px]" />
            {compareCount > 0 && (
              <span className="absolute -left-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-navy-900 px-1 text-xs font-bold text-white">
                {compareCount}
              </span>
            )}
          </Link>

          <Link href={lp('/cart')} aria-label={c.cart} className={iconButton}>
            <ShoppingCart className="h-[18px] w-[18px]" />
            {totalItems > 0 && (
              <span className="absolute -left-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary-500 px-1 text-xs font-bold text-navy-950">
                {totalItems > 9 ? '9+' : totalItems}
              </span>
            )}
          </Link>

          <button
            type="button"
            className={clsx(iconButton, 'lg:hidden')}
            onClick={() => {
              setMobileOpen((open) => !open);
              setSearchOpen(false);
            }}
            aria-label={mobileOpen ? c.closeMenu : c.openMenu}
            aria-expanded={mobileOpen}
            aria-controls="site-mobile-menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div
          id="site-search-panel"
          className="absolute inset-x-0 top-full border-t border-white/10 bg-navy-950/98 p-4 shadow-2xl backdrop-blur-xl"
          role="search"
          aria-label={c.searchSite}
        >
          <form onSubmit={handleSearch} className="shell flex items-center gap-2">
            <input
              ref={searchRef}
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={c.searchPlaceholder}
              aria-label={c.searchSite}
              className="field !border-white/10 !bg-white/10 !text-white placeholder:!text-white/60"
            />
            <button type="submit" className="btn btn-primary !min-h-11 !px-5">
              {c.search}
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:text-white"
              aria-label={c.closeSearch}
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {mobileOpen && (
        <div
          id="site-mobile-menu"
          className="absolute inset-x-0 top-full max-h-[calc(100svh-78px)] overflow-y-auto border-t border-white/10 bg-navy-950/98 shadow-2xl backdrop-blur-xl lg:hidden"
        >
          <nav className="shell flex flex-col py-4" aria-label={c.mobileMenu}>
            {links.map((l, i) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className={clsx(
                    'flex items-center justify-between border-b border-white/[0.06] py-3.5 text-sm transition',
                    active ? 'text-primary-300' : 'text-white/75 hover:text-white'
                  )}
                >
                  <span>{l.label}</span>
                  <span className="font-mono text-xs tracking-widest text-white/55">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="shell grid gap-2 border-t border-white/10 py-4 sm:grid-cols-2">
            <Link href={lp('/quote')} onClick={() => setMobileOpen(false)} className="btn btn-primary w-full">
              {c.quote}
              <ArrowUpLeft className="h-4 w-4" />
            </Link>
            <a href={whatsappLink(c.whatsappMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-outline-light w-full">
              <WhatsAppIcon className="h-4 w-4" />
              {c.whatsapp}
            </a>
            <a href={`tel:${displayPhone.replace(/\s/g, '')}`} className="flex items-center justify-center gap-2 py-3 text-sm font-semibold text-white/65 sm:col-span-2">
              <Phone className="h-4 w-4 text-primary-300" />
              <span dir="ltr">{displayPhone}</span>
            </a>
            <Link href={lp('/track')} onClick={() => setMobileOpen(false)} className="py-2 text-center text-xs text-white/60 hover:text-white sm:col-span-2">
              {c.track}
            </Link>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-white/10 pt-3 text-xs text-white/55 sm:col-span-2">
              <Link href={lp('/favorites')} onClick={() => setMobileOpen(false)} className="hover:text-white">{c.favorites} ({favoritesCount})</Link>
              <Link href={lp('/compare')} onClick={() => setMobileOpen(false)} className="hover:text-white">{c.compareShort} ({compareCount})</Link>
              <Link href={lp('/cart')} onClick={() => setMobileOpen(false)} className="hover:text-white">{c.cartShort} ({totalItems})</Link>
              <LanguageSwitcher locale={locale} variant="mobile" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
