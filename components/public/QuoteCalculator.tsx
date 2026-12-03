'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Ruler, UserRound, Waves } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';
import { WhatsAppIcon } from './icons';
import { whatsappLink } from '@/lib/site-config';

type FormState = {
  poolType: string;
  length: string;
  width: string;
  depth: string;
  name: string;
  phone: string;
  notes: string;
};

const initialForm: FormState = {
  poolType: '',
  length: '',
  width: '',
  depth: '',
  name: '',
  phone: '',
  notes: '',
};

const poolTypes = ['مسبح فيلا', 'مسبح فندق', 'مسبح منتجع', 'أخرى'];

const steps = [
  { title: 'نوع المسبح', icon: Waves },
  { title: 'المقاس', icon: Ruler },
  { title: 'بياناتك', icon: UserRound },
  { title: 'الملخص', icon: ClipboardCheck },
];

export default function QuoteCalculator() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(initialForm);
  const [error, setError] = useState('');
  const [prepared, setPrepared] = useState(false);
  const reduced = useReducedMotion();

  const update = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
    setPrepared(false);
  };

  const validate = () => {
    if (step === 0 && !form.poolType) {
      setError('اختر نوع المسبح للمتابعة.');
      return false;
    }
    if (step === 1) {
      if (!form.length || !form.width || !form.depth) {
        setError('أدخل الطول والعرض والعمق.');
        return false;
      }
      if ([form.length, form.width, form.depth].some((v) => Number(v) <= 0)) {
        setError('يجب أن تكون القياسات أكبر من صفر.');
        return false;
      }
    }
    if (step === 2) {
      if (!form.name.trim()) {
        setError('أدخل الاسم.');
        return false;
      }
      if (form.phone.replace(/\D/g, '').length < 10) {
        setError('أدخل رقم هاتف صحيحاً.');
        return false;
      }
    }
    setError('');
    return true;
  };

  const next = () => {
    if (!validate()) return;
    setStep((s) => Math.min(3, s + 1));
  };

  const back = () => {
    setError('');
    setStep((s) => Math.max(0, s - 1));
  };

  const message = [
    'مرحباً أكوا فيجن،',
    'أرغب في طلب عرض سعر لمسبح:',
    `• نوع المسبح: ${form.poolType}`,
    `• المقاس: الطول ${form.length} م × العرض ${form.width} م × العمق ${form.depth} م`,
    `• الاسم: ${form.name}`,
    `• الهاتف: ${form.phone}`,
    form.notes.trim() ? `• ملاحظات: ${form.notes.trim()}` : '',
    '',
    'بانتظار عرض السعر المناسب. شكراً لكم.',
  ]
    .filter(Boolean)
    .join('\n');

  const progress = ((step + 1) / steps.length) * 100;

  return (
    <section id="quote" className="section-pad relative overflow-hidden bg-navy-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_8%_10%,rgba(20,184,196,.18),transparent_34%),radial-gradient(circle_at_92%_88%,rgba(233,220,195,.1),transparent_34%)]" />
      <div className="hero-ripple pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
      <div className="shell relative grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <SectionEyebrow number="05" label="عرض السعر" tone="dark" />
          <h2 className="display-lg mt-6 max-w-[12ch]">
            احسب طلبك <span className="text-primary-300">في 4 خطوات</span>
          </h2>
          <p className="mt-6 max-w-md text-sm leading-8 text-white/55">
            أخبرنا بتفاصيل مشروعك، وسنجهز رسالة واتساب منظمة لفريقنا. لا تظهر أي أسعار هنا؛ نعود إليك بعرض مخصص بعد مراجعة التفاصيل.
          </p>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-1">
            {steps.map((item, i) => {
              const active = i === step;
              const done = i < step;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => {
                    if (i <= step) setStep(i);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-right transition ${
                    active
                      ? 'border-primary-400/40 bg-primary-500/10 text-white'
                      : done
                        ? 'border-white/10 bg-white/[0.04] text-white/65'
                        : 'border-white/[0.07] bg-transparent text-white/35'
                  }`}
                  aria-current={active ? 'step' : undefined}
                >
                  <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    active ? 'bg-primary-500 text-navy-950' : done ? 'bg-primary-500/20 text-primary-300' : 'bg-white/[0.06] text-white/35'
                  }`}>
                    {done ? <Check className="h-4 w-4" /> : String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-semibold">{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-[2rem] bg-white text-ink shadow-float">
          <div className="h-1.5 bg-navy-900/[0.06]">
            <div className="h-full bg-primary-500 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>

          <div className="p-5 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-primary-600">STEP {String(step + 1).padStart(2, '0')}</p>
                <h3 className="mt-1 font-display text-xl font-bold text-navy-900">{steps[step].title}</h3>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
                {(() => {
                  const Icon = steps[step].icon;
                  return <Icon className="h-5 w-5" />;
                })()}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={reduced ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: 12 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                {step === 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {poolTypes.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => update('poolType', type)}
                        className={`flex min-h-16 items-center gap-3 rounded-2xl border px-4 text-right text-sm font-semibold transition ${
                          form.poolType === type
                            ? 'border-primary-500 bg-primary-50 text-navy-900'
                            : 'border-navy-900/10 bg-white text-navy-900/65 hover:border-primary-200 hover:bg-water'
                        }`}
                      >
                        <span className={`flex h-8 w-8 items-center justify-center rounded-full ${form.poolType === type ? 'bg-primary-500 text-white' : 'bg-water text-primary-600'}`}>
                          <Waves className="h-4 w-4" />
                        </span>
                        {type}
                      </button>
                    ))}
                  </div>
                )}

                {step === 1 && (
                  <div className="grid gap-4 sm:grid-cols-3">
                    {[
                      { key: 'length' as const, label: 'الطول (م)' },
                      { key: 'width' as const, label: 'العرض (م)' },
                      { key: 'depth' as const, label: 'العمق (م)' },
                    ].map((field) => (
                      <label key={field.key} className="block">
                        <span className="mb-2 block text-xs font-semibold text-navy-900/65">{field.label}</span>
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          inputMode="decimal"
                          value={form[field.key]}
                          onChange={(e) => update(field.key, e.target.value)}
                          placeholder="0"
                          className="field"
                        />
                      </label>
                    ))}
                  </div>
                )}

                {step === 2 && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-2 block text-xs font-semibold text-navy-900/65">الاسم</span>
                      <input value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="اسمك الكريم" className="field" autoComplete="name" />
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-xs font-semibold text-navy-900/65">رقم الهاتف</span>
                      <input value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="01xxxxxxxxx" inputMode="tel" className="field" autoComplete="tel" dir="ltr" />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="mb-2 block text-xs font-semibold text-navy-900/65">ملاحظات إضافية <span className="font-normal text-muted">(اختياري)</span></span>
                      <textarea value={form.notes} onChange={(e) => update('notes', e.target.value)} placeholder="أي تفاصيل تساعدنا في فهم مشروعك..." rows={4} className="field resize-none" />
                    </label>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-2xl border border-navy-900/10">
                      {[
                        ['نوع المسبح', form.poolType],
                        ['المقاس', `${form.length} م × ${form.width} م × ${form.depth} م`],
                        ['الاسم', form.name],
                        ['الهاتف', form.phone],
                        ['ملاحظات', form.notes || 'لا توجد'],
                      ].map(([label, value]) => (
                        <div key={label} className="flex items-start justify-between gap-4 border-b border-navy-900/[0.06] px-4 py-3 text-sm last:border-b-0">
                          <span className="text-muted">{label}</span>
                          <span className="max-w-[65%] text-left font-semibold text-navy-900" dir={label === 'الهاتف' ? 'ltr' : undefined}>{value}</span>
                        </div>
                      ))}
                    </div>
                    <p className="rounded-2xl bg-sand-50 px-4 py-3 text-xs leading-6 text-navy-900/60">
                      لن يتم إرسال أي بيانات إلى قاعدة البيانات من هذه الحاسبة. سيتم تجهيز رسالة واتساب تحتوي تفاصيل طلبك فقط.
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-600" role="alert" aria-live="polite">
                {error}
              </p>
            )}

            <div className="mt-7 flex items-center justify-between gap-3 border-t border-navy-900/[0.07] pt-5">
              <button
                type="button"
                onClick={back}
                disabled={step === 0}
                className="btn btn-outline !min-h-11 !px-4 !text-xs disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowRight className="h-4 w-4" />
                السابق
              </button>

              {step < 3 ? (
                <button type="button" onClick={next} className="btn btn-dark !min-h-11 !px-5 !text-xs">
                  التالي
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <a
                  href={whatsappLink(message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setPrepared(true)}
                  className="btn btn-primary !min-h-11 !px-5 !text-xs"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  إرسال على واتساب
                </a>
              )}
            </div>

            {prepared && step === 3 && (
              <p className="mt-3 text-center text-[11px] font-medium text-primary-700" role="status">
                تم تجهيز رسالتك — أكمل الإرسال من نافذة واتساب.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
