// components/public/FloatingButtons.tsx
'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowUp, MessageCircle, Phone, X } from 'lucide-react';
import { clsx } from 'clsx';
import LiveChatWidget from './LiveChatWidget';
import { WhatsAppIcon } from './icons';
import { PHONE_DISPLAY, whatsappLink } from '@/lib/site-config';
import { type Locale } from '@/lib/i18n';

interface Props {
  whatsapp?: string | null;
  phone?: string | null;
  locale?: Locale;
}

export default function FloatingButtons({ phone, locale = 'ar' }: Props) {
  const isEn = locale === 'en';
  const [showTop, setShowTop] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const handleUnread = useCallback((count: number) => setUnread(count), []);

  const iconButton =
    'flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg transition-all duration-200 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2';

  return (
    <>
      <div className="fixed bottom-5 left-4 z-[60] flex flex-col items-center gap-2.5 sm:bottom-6" dir={isEn ? 'ltr' : 'rtl'}>
        {!isEn && (
          <button
            type="button"
            onClick={() => setChatOpen((v) => !v)}
            aria-label={chatOpen ? 'إغلاق المحادثة المباشرة' : 'فتح المحادثة المباشرة'}
            aria-expanded={chatOpen}
            className={clsx(iconButton, 'relative bg-navy-900 hover:bg-navy-950')}
          >
            {chatOpen ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
            {!chatOpen && unread > 0 && (
              <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary-500 px-1 text-xs font-bold text-navy-950 ring-2 ring-water">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
        )}

        <a
          href={whatsappLink(isEn ? 'Hello, I would like to ask about Aqua Vision services' : 'مرحباً، أرغب في الاستفسار عن خدمات أكوا فيجن')}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={isEn ? 'Contact us on WhatsApp' : 'تواصل عبر واتساب'}
          className={clsx(iconButton, 'relative bg-[#25D366] hover:bg-[#1fb958]')}
        >
          <WhatsAppIcon className="h-6 w-6" />
          <span className="absolute inset-0 -z-10 animate-fab-pulse rounded-full" />
        </a>

        <a
          href={`tel:${(phone || PHONE_DISPLAY).replace(/\s/g, '')}`}
          aria-label={isEn ? 'Call us' : 'اتصل بنا'}
          className={clsx(iconButton, 'bg-primary-500 hover:bg-primary-600')}
        >
          <Phone className="h-5 w-5" />
        </a>

        {showTop && (
          <button
            type="button"
            onClick={scrollToTop}
            aria-label={isEn ? 'Back to top' : 'العودة للأعلى'}
            className="flex h-10 w-10 animate-fade-in items-center justify-center rounded-full border border-navy-900/10 bg-white/90 text-navy-900 shadow-lg backdrop-blur transition hover:bg-white"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>

      {!isEn && <LiveChatWidget open={chatOpen} onClose={() => setChatOpen(false)} onUnreadChange={handleUnread} />}
    </>
  );
}
