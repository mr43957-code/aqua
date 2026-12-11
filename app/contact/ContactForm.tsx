// app/contact/ContactForm.tsx
'use client';

import { useActionState } from 'react';
import { submitContactAction, type ContactResult } from './actions';
import { Send, CheckCircle } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

const initialState: ContactResult = {};

export default function ContactForm({ locale = 'ar' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const [state, formAction] = useActionState(submitContactAction, initialState);

  if (state.success) {
    return (
      <div className="text-center py-8">
        <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-gray-900 mb-1">{isEn ? 'Your message has been sent!' : 'تم إرسال رسالتك!'}</h3>
        <p className="text-gray-500 text-sm">{isEn ? 'We will get back to you as soon as possible.' : 'سنرد عليك في أقرب وقت ممكن.'}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {/* Honeypot — يبقى مخفياً عن المستخدم ويمنع البوتات */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-name" className="block text-sm font-medium text-gray-700 mb-1.5">{isEn ? 'Name *' : 'الاسم *'}</label>
          <input id="contact-name" name="name" required placeholder={isEn ? 'Your full name' : 'اسمك الكريم'} autoComplete="name"
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <div>
          <label htmlFor="contact-phone" className="block text-sm font-medium text-gray-700 mb-1.5">{isEn ? 'Phone' : 'الهاتف'}</label>
          <input id="contact-phone" name="phone" placeholder="01XXXXXXXXX" autoComplete="tel" inputMode="tel"
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-sm font-medium text-gray-700 mb-1.5">{isEn ? 'Email *' : 'البريد الإلكتروني *'}</label>
        <input id="contact-email" name="email" type="email" required placeholder="email@example.com" autoComplete="email"
          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-500" />
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-sm font-medium text-gray-700 mb-1.5">{isEn ? 'Subject' : 'الموضوع'}</label>
        <input id="contact-subject" name="subject" placeholder={isEn ? 'Message subject' : 'موضوع رسالتك'}
          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-500" />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-sm font-medium text-gray-700 mb-1.5">{isEn ? 'Message *' : 'الرسالة *'}</label>
        <textarea id="contact-message" name="message" required rows={5} placeholder={isEn ? 'Write your message here...' : 'اكتب رسالتك هنا...'}
          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
      </div>

      {state.error && <p className="text-red-600 text-sm bg-red-50 rounded-xl p-3">{state.error}</p>}

      <button type="submit"
        className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2">
        <Send className="w-4 h-4" /> {isEn ? 'Send message' : 'إرسال الرسالة'}
      </button>
    </form>
  );
}
