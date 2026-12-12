// components/public/PoolWizard.tsx
// مساعد التصميم الذكي — أسئلة متتابعة يحدد كل سؤال فيها السؤال التالي حسب إجابة العميل.
// يعتمد على نفس محرك التسعير المعتمد في الموقع (لا أسعار مخترعة).
'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardCheck,
  Copy,
  Droplets,
  Gauge,
  Info,
  Layers,
  Printer,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Wallet,
  Waves,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';
import { WhatsAppIcon } from './icons';
import { whatsappLink } from '@/lib/site-config';
import {
  CIRCULATION_LABELS,
  CONSTRUCTION_LABELS,
  EQUIPMENT_LABELS,
  FINISH_LABELS,
  HEATING_LABELS,
  calculateQuote,
  formatEGP,
  formatQty,
} from '@/lib/quote/pricing';
import type { QuoteLineCategory, QuotePricing } from '@/lib/quote/types';
import {
  applyDefaults,
  estimateRemainingSteps,
  firstQuestionId,
  getQuestion,
  hasCompleteSize,
  isValidPhone,
  nextQuestionId,
  resolveFields,
  resolveOptions,
  validateQuestion,
} from '@/lib/wizard/questions';
import {
  budgetText,
  buildMessage,
  buildQuoteInput,
  depthEditId,
  depthText,
  disinfectionText,
  issuesText,
  profileText,
  selectedAddonLabels,
  sizeEditId,
  sizeNotes,
  sizeText,
  timelineText,
  withHeaterSuggestion,
} from '@/lib/wizard/summary';
import { RESULT_ID } from '@/lib/wizard/types';
import type { WizardAnswers } from '@/lib/wizard/types';

const STORAGE_KEY = 'aqua-pool-wizard-v1';

const CATEGORY_LABELS: Record<QuoteLineCategory, string> = {
  earthworks: 'أعمال الحفر والردم',
  structure: 'الأعمال الإنشائية',
  finishing: 'التشطيبات والمحيط',
  equipment: 'المعدات والتشغيل',
  extras: 'إضافات ورسوم',
  maintenance: 'الصيانة الدورية',
};

const QUESTION_ICONS: Record<string, LucideIcon> = {
  service: Waves,
  usage: Sparkles,
  useProfile: Sparkles,
  sizeKnowledge: Ruler,
  sizeClass: Ruler,
  shape: Ruler,
  dimensions: Ruler,
  freeformSize: Ruler,
  depthMode: Layers,
  depthUniform: Layers,
  depthRange: Layers,
  construction: ShieldCheck,
  circulation: Gauge,
  finish: Sparkles,
  equipment: Gauge,
  heating: Gauge,
  heater: Gauge,
  coverIntent: ShieldCheck,
  disinfection: Droplets,
  renovationIssues: ClipboardCheck,
  addons: Layers,
  surroundings: Layers,
  fenceNeeded: ShieldCheck,
  fenceLength: Ruler,
  maintenanceMonths: ClipboardCheck,
  timeline: CalendarDays,
  budget: Wallet,
  contact: ClipboardCheck,
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export default function PoolWizard({ pricing }: { pricing: QuotePricing }) {
  const [answers, setAnswers] = useState<WizardAnswers>({});
  const [currentId, setCurrentId] = useState<string>(firstQuestionId({}));
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [prepared, setPrepared] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const reduced = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // استعادة المسودة المحلية
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isRecord(parsed) && isRecord(parsed.answers)) {
          setAnswers(parsed.answers as WizardAnswers);
          if (typeof parsed.currentId === 'string') setCurrentId(parsed.currentId);
          if (Array.isArray(parsed.history)) {
            setHistory(parsed.history.filter((item): item is string => typeof item === 'string'));
          }
        }
      }
    } catch {
      // مسودة تالفة — نبدأ من جديد
    }
    setHydrated(true);
  }, []);

  // حفظ تلقائي
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, currentId, history }));
    } catch {
      // التخزين غير متاح (وضع خاص) — نتجاهل
    }
  }, [answers, currentId, history, hydrated]);

  // نقل التركيز لعنوان السؤال عند الانتقال (تحسين قارئ الشاشة)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [currentId]);

  const question = currentId === RESULT_ID ? undefined : getQuestion(currentId);

  // عرض القيم الافتراضية داخل الحقول الرقمية بدل تركها فارغة
  useEffect(() => {
    if (!question || question.kind !== 'numbers' || question.id === 'heater') return;
    const filled = applyDefaults(question, answers);
    if (filled !== answers) setAnswers(filled);
  }, [question, answers]);

  // اقتراح قدرة السخان عند الوصول لسؤال القدرة
  useEffect(() => {
    if (currentId !== 'heater') return;
    if (typeof answers.heaterCapacityKw === 'number') return;
    const suggestion = calculateQuote(buildQuoteInput(answers), pricing).metrics.suggestedHeaterKw;
    if (suggestion > 0) {
      setAnswers((prev) => (prev.heaterCapacityKw === undefined ? { ...prev, heaterCapacityKw: suggestion } : prev));
    }
  }, [currentId, answers, pricing]);

  const baseInput = useMemo(() => buildQuoteInput(answers), [answers]);
  const baseQuote = useMemo(() => calculateQuote(baseInput, pricing), [baseInput, pricing]);
  const input = useMemo(
    () => withHeaterSuggestion(baseInput, baseQuote.metrics.suggestedHeaterKw),
    [baseInput, baseQuote.metrics.suggestedHeaterKw]
  );
  const quote = useMemo(() => calculateQuote(input, pricing), [input, pricing]);

  const showLive = hasCompleteSize(answers);
  const answeredSteps = history.length;
  const remainingSteps = question ? estimateRemainingSteps(currentId, answers) : 0;
  const totalSteps = answeredSteps + remainingSteps;
  const progress = currentId === RESULT_ID ? 100 : totalSteps > 0 ? Math.round((answeredSteps / totalSteps) * 100) : 0;

  const updateAnswer = (key: string, value: string | number | string[] | undefined) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setError('');
    setPrepared(false);
    setCopied(false);
  };

  const setNumber = (key: string, raw: string) => {
    updateAnswer(key, raw === '' ? undefined : Number(raw));
  };

  const toggleAddon = (value: string) => {
    const current = Array.isArray(answers.addons) ? [...(answers.addons as string[])] : [];
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    updateAnswer('addons', next);
  };

  const goNext = () => {
    if (!question) return;
    const filled = applyDefaults(question, answers);
    const problem = validateQuestion(question, filled);
    if (problem) {
      setError(problem);
      return;
    }
    if (filled !== answers) setAnswers(filled);
    const target = nextQuestionId(question.id, filled);
    setHistory((prev) => [...prev, question.id]);
    setCurrentId(target);
    setError('');
    setPrepared(false);
  };

  const goBack = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setCurrentId(previous);
    setError('');
    setPrepared(false);
  };

  /** القفز المباشر لسؤال سابق من ملخص النتائج */
  const jumpTo = (id: string) => {
    setHistory((prev) => {
      const index = prev.indexOf(id);
      return index >= 0 ? prev.slice(0, index) : prev;
    });
    setCurrentId(id);
    setError('');
    setPrepared(false);
  };

  const restart = () => {
    if (!window.confirm('هل تريد مسح إجاباتك والبدء من جديد؟')) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // تجاهل
    }
    setAnswers({});
    setCurrentId(firstQuestionId({}));
    setHistory([]);
    setError('');
    setPrepared(false);
  };

  const ensureContact = (): boolean => {
    if (input.name.trim().length < 2) {
      setError('أدخل اسمك (حرفان على الأقل) قبل إرسال الطلب.');
      return false;
    }
    if (!isValidPhone(input.phone)) {
      setError('أدخل رقم هاتف صحيحًا (10 إلى 15 رقمًا).');
      return false;
    }
    return true;
  };

  const handleWhatsApp = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!ensureContact()) {
      event.preventDefault();
      return;
    }
    setError('');
    setPrepared(true);
  };

  const copySummary = async () => {
    if (!ensureContact()) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setError('');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('تعذّر نسخ الملخص. يمكنك استخدام زر الطباعة أو واتساب بدلًا من ذلك.');
    }
  };

  const printSummary = () => {
    if (!ensureContact()) return;
    const win = window.open('', '_blank', 'width=900,height=720');
    if (!win) {
      setError('تعذّر فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة ثم أعد المحاولة.');
      return;
    }

    const rows = quote.lines
      .map((line) => {
        const priceCells = quote.priced
          ? `<td>${formatEGP(line.unitPrice)}</td><td>${formatEGP(line.total)}</td>`
          : '';
        return `<tr><td>${escapeHtml(line.label)}</td><td>${formatQty(line.qty)} ${escapeHtml(line.unit)}</td>${priceCells}</tr>`;
      })
      .join('');

    const notes = sizeNotes(answers)
      .map((note) => `<li>${escapeHtml(note)}</li>`)
      .join('');

    const totals = quote.priced
      ? `
        <div class="totals">
          ${quote.contingency > 0 ? `<div><span>هامش احتياطي</span><strong>${formatEGP(quote.contingency)}</strong></div>` : ''}
          ${quote.vat > 0 ? `<div><span>ضريبة القيمة المضافة</span><strong>${formatEGP(quote.vat)}</strong></div>` : ''}
          <div class="grand"><span>الإجمالي التقديري</span><strong>${formatEGP(quote.total)}</strong></div>
          ${quote.totalLow !== quote.total ? `<div><span>النطاق التقديري</span><strong>${formatEGP(quote.totalLow)} – ${formatEGP(quote.totalHigh)}</strong></div>` : ''}
        </div>`
      : `<p class="pending">الأسعار قيد الاعتماد. هذا المستند يوضح المقاسات والكميات المطلوبة فقط، وسيتم إرسال عرض السعر الرسمي بعد المراجعة.</p>`;

    const html = `<!doctype html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8" />
<title>ملخص تصميم مسبح — أكوا فيجن</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Tahoma, sans-serif; color: #06283d; padding: 34px; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #14b8c4; padding-bottom: 16px; }
  h1 { margin: 0; font-size: 22px; }
  .brand { color: #14b8c4; font-weight: 700; letter-spacing: .04em; }
  .meta { font-size: 12px; color: #647a84; line-height: 1.9; text-align: left; }
  h2 { font-size: 15px; margin: 26px 0 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #06283d; color: #fff; padding: 8px; text-align: right; }
  td { border-bottom: 1px solid #e6eef1; padding: 8px; }
  tr:nth-child(even) td { background: #f7fbfc; }
  .totals { margin-top: 18px; margin-right: auto; width: 320px; font-size: 13px; }
  .totals div { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px dashed #dbe7eb; }
  .totals .grand { border-top: 2px solid #14b8c4; border-bottom: none; margin-top: 6px; padding-top: 10px; font-size: 16px; }
  .totals .grand strong { color: #0f9fae; }
  .pending { background: #fbf8f2; border: 1px solid #e9dcc3; border-radius: 10px; padding: 12px; font-size: 12px; line-height: 1.9; }
  .notes { font-size: 11px; color: #647a84; line-height: 1.9; padding-right: 18px; }
  .note { margin-top: 22px; font-size: 11px; color: #647a84; line-height: 1.9; border-top: 1px solid #e6eef1; padding-top: 12px; }
</style>
</head>
<body>
  <header>
    <div>
      <p class="brand">AQUA VISION — أكوا فيجن</p>
      <h1>ملخص تصميم مسبح (أولي)</h1>
      <p class="meta">${escapeHtml(sizeText(answers))} — ${escapeHtml(depthText(answers))}</p>
    </div>
    <div class="meta">
      <div>التاريخ: ${new Date().toLocaleDateString('ar-EG')}</div>
      <div>صلاحية العرض: ${pricing.validityDays} يوم</div>
      <div>العميل: ${escapeHtml(input.name || '—')}</div>
      <div>الهاتف: ${escapeHtml(input.phone || '—')}</div>
    </div>
  </header>

  <h2>المؤشرات المحسوبة</h2>
  <table>
    <tbody>
      <tr><td>مساحة المياه</td><td>${formatQty(quote.metrics.waterSurface)} م²</td><td>حجم المياه</td><td>${formatQty(quote.metrics.volume)} م³</td></tr>
      <tr><td>زمن التدوير</td><td>كل ${quote.metrics.turnoverHours} ساعات</td><td>التصريف المطلوب</td><td>${formatQty(quote.metrics.requiredFlow)} م³/س</td></tr>
      <tr><td>المضخات</td><td>${quote.metrics.pumpCount}</td><td>الفلاتر</td><td>${quote.metrics.filterCount}</td></tr>
      <tr><td>الإنشاء</td><td>${escapeHtml(CONSTRUCTION_LABELS[input.construction])}</td><td>نظام الدورة</td><td>${escapeHtml(CIRCULATION_LABELS[input.circulationSystem])}</td></tr>
      <tr><td>التشطيب</td><td>${escapeHtml(FINISH_LABELS[input.finish])}</td><td>المعدات</td><td>${escapeHtml(EQUIPMENT_LABELS[input.equipmentTier])}</td></tr>
      <tr><td>التسخين</td><td>${escapeHtml(HEATING_LABELS[input.heatingType])}${input.heaterCapacityKw > 0 ? ` (${formatQty(input.heaterCapacityKw)} kW)` : ''}</td><td>السخان المقترح</td><td>${formatQty(quote.metrics.suggestedHeaterKw)} kW</td></tr>
    </tbody>
  </table>

  <h2>البنود والكميات</h2>
  <table>
    <thead>
      <tr><th>البند</th><th>الكمية</th>${quote.priced ? '<th>سعر الوحدة</th><th>الإجمالي</th>' : ''}</tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>

  ${totals}

  <h2>ملاحظات التقدير</h2>
  <ul class="notes">${notes}</ul>

  <p class="note">${escapeHtml(pricing.notes)}<br />هذا المستند تقديري بناءً على إجابات العميل ويخضع لمعاينة الموقع قبل الاعتماد النهائي. للتواصل: 01091799665.</p>
</body>
</html>`;

    win.document.write(html);
    win.document.close();
    win.focus();
    window.setTimeout(() => win.print(), 400);
  };

  const message = useMemo(() => buildMessage(answers, input, quote), [answers, input, quote]);
  const QuestionIcon = (question && QUESTION_ICONS[question.id]) || Gauge;

  const answerRows = useMemo(() => {
    const rows: Array<{ label: string; value: string; edit?: string }> = [];
    const service = input.serviceType;

    rows.push({ label: 'المقاس', value: sizeText(answers), edit: sizeEditId(answers) });
    rows.push({ label: 'العمق', value: depthText(answers), edit: depthEditId(answers) });

    if (service !== 'maintenance') {
      const profile = profileText(answers);
      if (profile) rows.push({ label: 'طبيعة الاستخدام', value: profile, edit: 'useProfile' });
    }

    if (service === 'new_pool') {
      rows.push({ label: 'الإنشاء', value: CONSTRUCTION_LABELS[input.construction], edit: 'construction' });
    }

    if (service === 'new_pool' || service === 'renovation') {
      rows.push({ label: 'نظام الدورة', value: CIRCULATION_LABELS[input.circulationSystem], edit: 'circulation' });
      rows.push({ label: 'التشطيب', value: FINISH_LABELS[input.finish], edit: 'finish' });
    }

    if (service !== 'maintenance') {
      rows.push({ label: 'المعدات', value: EQUIPMENT_LABELS[input.equipmentTier], edit: 'equipment' });
      rows.push({
        label: 'التسخين',
        value: `${HEATING_LABELS[input.heatingType]}${input.heaterCapacityKw > 0 ? ` (${formatQty(input.heaterCapacityKw)} kW)` : ''}`,
        edit: 'heating',
      });
      const disinfection = disinfectionText(answers);
      if (disinfection) rows.push({ label: 'التعقيم', value: disinfection, edit: 'disinfection' });
    }

    if (service === 'renovation') {
      const issues = issuesText(answers);
      if (issues) rows.push({ label: 'مشاكل التجديد', value: issues, edit: 'renovationIssues' });
    }

    if (input.fenceLength > 0) {
      rows.push({ label: 'سور الحماية', value: `${formatQty(input.fenceLength)} م.ط`, edit: 'fenceLength' });
    }

    if (service === 'maintenance') {
      rows.push({ label: 'مدة العقد', value: `${input.maintenanceMonths} شهر`, edit: 'maintenanceMonths' });
    }

    const addons = selectedAddonLabels(answers, service);
    if (addons.length) rows.push({ label: 'الإضافات', value: addons.join('، '), edit: 'addons' });

    const timeline = timelineText(answers);
    if (timeline) rows.push({ label: 'موعد البدء', value: timeline, edit: 'timeline' });

    const budget = budgetText(answers);
    if (budget) rows.push({ label: 'الميزانية', value: budget, edit: 'budget' });

    return rows;
  }, [answers, input]);

  return (
    <section id="quote" className="section-pad relative overflow-hidden bg-navy-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_8%_10%,rgba(20,184,196,.18),transparent_34%),radial-gradient(circle_at_92%_88%,rgba(233,220,195,.1),transparent_34%)]" />
      <div className="hero-ripple pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
      <div className="shell relative grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div>
          <SectionEyebrow number="05" label="مساعد التصميم الذكي" tone="dark" />
          <h2 className="display-lg mt-6 max-w-[14ch]">
            مسبحك يبدأ <span className="text-primary-300">بأسئلة بسيطة</span>
          </h2>
          <p className="mt-6 max-w-md text-sm leading-8 text-white/55">
            أجب على الأسئلة كما تحب — كل إجابة تحدد السؤال التالي، فلا نطلب منك معلومة لا تحتاجها.
            في النهاية تحصل على مقاسات وحجم المياه والمعدات المقترحة وتقدير التكلفة، ويمكنك إرسال الطلب
            مباشرة لفريقنا.
          </p>

          <ul className="mt-6 space-y-2.5 text-xs text-white/60">
            {[
              'أسئلة تتكيّف مع اختياراتك (شكل المسبح، العمق، الخدمة…).',
              'مؤشرات محسوبة لحظيًا: المساحة، الحجم، التصريف، التدوير.',
              'تقدير مالي من نفس محرك الأسعار المعتمد — دون أرقام مخترعة.',
              'ملخص قابل للطباعة وإرسال عبر واتساب.',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-300" />
                <span className="leading-6">{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4" aria-live="polite">
            <p className="flex items-center gap-2 text-xs font-semibold text-primary-300">
              <Gauge className="h-4 w-4" />
              ملخص مباشر
            </p>
            {showLive ? (
              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-white/60">مساحة المياه</dt>
                  <dd className="mt-0.5 font-bold text-white">{formatQty(quote.metrics.waterSurface)} م²</dd>
                </div>
                <div>
                  <dt className="text-white/60">حجم المياه</dt>
                  <dd className="mt-0.5 font-bold text-white">{formatQty(quote.metrics.volume)} م³</dd>
                </div>
                <div>
                  <dt className="text-white/60">عمق متوسط</dt>
                  <dd className="mt-0.5 font-bold text-white">{formatQty(quote.metrics.avgDepth)} م</dd>
                </div>
                <div>
                  <dt className="text-white/60">تدوير المياه</dt>
                  <dd className="mt-0.5 font-bold text-white">كل {quote.metrics.turnoverHours} س</dd>
                </div>
                <div>
                  <dt className="text-white/60">التصريف المطلوب</dt>
                  <dd className="mt-0.5 font-bold text-white">{formatQty(quote.metrics.requiredFlow)} م³/س</dd>
                </div>
                <div>
                  <dt className="text-white/60">مضخات / فلاتر</dt>
                  <dd className="mt-0.5 font-bold text-white">{quote.metrics.pumpCount} / {quote.metrics.filterCount}</dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 flex items-start gap-2 text-xs leading-6 text-white/60">
                <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-300/70" />
                ابدأ بإخبارنا عن المسبح، وسيظهر هنا ملخص فوري للمقاسات والتصريف.
              </p>
            )}
            {input.heatingType !== 'none' && showLive && (
              <p className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
                <span className="text-white/60">السخان المقترح</span>
                <span className="font-bold text-white">{formatQty(quote.metrics.suggestedHeaterKw)} kW</span>
              </p>
            )}
            <p className="mt-3 border-t border-white/10 pt-3 text-xs leading-5 text-white/55">
              الأرقام تقديرية من إجاباتك، وتُعرض التكلفة في نهاية المسار حسب الأسعار المعتمدة.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-[2rem] bg-white text-ink shadow-float">
          <div
            className="h-1.5 bg-navy-900/[0.06]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            aria-label="تقدم مساعد التصميم"
          >
            <div className="h-full bg-primary-500 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>

          <div className="p-5 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-primary-600">
                  {currentId === RESULT_ID ? 'النتيجة' : `سؤال ${String(history.length + 1).padStart(2, '0')}`}
                </p>
                <h3 ref={headingRef} tabIndex={-1} className="mt-1 font-display text-xl font-bold text-navy-900 outline-none">
                  {currentId === RESULT_ID ? 'ملخص التصميم والتقدير' : question?.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={restart}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-navy-900/10 text-navy-900/45 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                  aria-label="إعادة تعيين المساعد"
                  title="إعادة التعيين"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
                  {currentId === RESULT_ID ? <ClipboardCheck className="h-5 w-5" /> : <QuestionIcon className="h-5 w-5" />}
                </span>
              </div>
            </div>

            <motion.div
              key={currentId}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {question && (
                <>
                  {question.subtitle && <p className="mb-4 text-xs leading-6 text-muted">{question.subtitle}</p>}

                  {question.kind === 'choice' && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {resolveOptions(question, answers).map((option, index) => {
                        const active = answers[question.id] === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateAnswer(question.id, option.value)}
                            className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-right transition ${
                              active
                                ? 'border-primary-500 bg-primary-50'
                                : 'border-navy-900/10 hover:border-primary-200 hover:bg-water'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                active ? 'bg-primary-600 text-white' : 'bg-water text-primary-600'
                              }`}
                            >
                              {active ? <Check className="h-3.5 w-3.5" /> : index + 1}
                            </span>
                            <span>
                              <span className="block text-sm font-bold text-navy-900">{option.label}</span>
                              {option.hint && <span className="mt-0.5 block text-xs leading-5 text-muted">{option.hint}</span>}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {question.kind === 'numbers' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {resolveFields(question, answers).map((field) => {
                        const value = answers[field.key];
                        return (
                          <label key={field.key} className="block">
                            <span className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-navy-900/70">
                              <span>{field.label}</span>
                              {field.suffix && <span className="text-xs font-normal text-muted">{field.suffix}</span>}
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min={field.min}
                              max={field.max}
                              step={field.step ?? '0.1'}
                              value={typeof value === 'number' ? String(value) : ''}
                              onChange={(event) => setNumber(field.key, event.target.value)}
                              placeholder={field.placeholder}
                              className="field"
                            />
                            {field.hint && <span className="mt-1 block text-xs leading-5 text-muted">{field.hint}</span>}
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {question.kind === 'multi' && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {resolveOptions(question, answers).map((option) => {
                        const selected = Array.isArray(answers[question.id]) && (answers[question.id] as string[]).includes(option.value);
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleAddon(option.value)}
                            className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-right transition ${
                              selected ? 'border-primary-500 bg-primary-50' : 'border-navy-900/10 hover:border-primary-200 hover:bg-water'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border ${
                                selected ? 'border-primary-600 bg-primary-600 text-white' : 'border-navy-900/20 bg-white'
                              }`}
                            >
                              {selected && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <span>
                              <span className="block text-xs font-bold text-navy-900">{option.label}</span>
                              {option.hint && <span className="mt-0.5 block text-xs leading-5 text-muted">{option.hint}</span>}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {question.kind === 'contact' && (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-2 block text-xs font-semibold text-navy-900/70">الاسم</span>
                          <input
                            type="text"
                            value={typeof answers.name === 'string' ? answers.name : ''}
                            onChange={(event) => updateAnswer('name', event.target.value)}
                            className="field"
                            placeholder="اسمك الكريم"
                            autoComplete="name"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-xs font-semibold text-navy-900/70">رقم الهاتف</span>
                          <input
                            type="tel"
                            inputMode="tel"
                            value={typeof answers.phone === 'string' ? answers.phone : ''}
                            onChange={(event) => updateAnswer('phone', event.target.value)}
                            className="field"
                            placeholder="01xxxxxxxxx"
                            autoComplete="tel"
                          />
                        </label>
                      </div>
                      <label className="block">
                        <span className="mb-2 block text-xs font-semibold text-navy-900/70">المدينة / المنطقة (اختياري)</span>
                        <input
                          type="text"
                          value={typeof answers.city === 'string' ? answers.city : ''}
                          onChange={(event) => updateAnswer('city', event.target.value)}
                          className="field"
                          placeholder="مثال: القاهرة الجديدة"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-2 block text-xs font-semibold text-navy-900/70">ملاحظات إضافية (اختياري)</span>
                        <textarea
                          rows={3}
                          value={typeof answers.notes === 'string' ? answers.notes : ''}
                          onChange={(event) => updateAnswer('notes', event.target.value)}
                          className="field resize-none"
                          placeholder="أي تفاصيل تساعدنا على فهم مشروعك"
                        />
                      </label>
                    </div>
                  )}
                </>
              )}

              {currentId === RESULT_ID && (
                <div className="space-y-5">
                  {!quote.enabled ? (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-sand-200 bg-sand-50 px-4 py-3 text-xs leading-6 text-navy-900/70">
                      <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-sand-500" />
                      <p>
                        الأسعار المالية قيد الاعتماد حاليًا. الملخص يعرض المقاسات والكميات والبنود المطلوبة،
                        وسيجهّز فريقنا عرض سعر رسميًا بعد مراجعة التفاصيل.
                      </p>
                    </div>
                  ) : !quote.priced ? (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-800">
                      <Info className="mt-0.5 h-4 w-4 flex-shrink-0" />
                      <p>
                        بعض بنود هذا المشروع لم تُسعّر بعد من الإدارة، لذلك لن نعرض رقمًا غير دقيق.
                        أرسل التفاصيل وسنعود إليك بعرض سعر مكتمل.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-primary-100 bg-primary-50/70 px-4 py-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700">الإجمالي التقديري</p>
                      <p className="mt-1 font-display text-3xl font-bold text-navy-900">{formatEGP(quote.total)}</p>
                      {quote.totalLow !== quote.total && (
                        <p className="mt-1 text-xs font-semibold text-navy-900/60">
                          النطاق التقديري: {formatEGP(quote.totalLow)} – {formatEGP(quote.totalHigh)}
                        </p>
                      )}
                      <p className="mt-2 text-xs leading-5 text-muted">
                        صلاحية العرض {pricing.validityDays} يوم — الأسعار تقديرية وتخضع لمعاينة الموقع.
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="mb-2 text-xs font-semibold text-navy-900/70">مؤشرات التصميم</p>
                    <div className="grid grid-cols-2 gap-2 rounded-2xl bg-water p-4 text-xs sm:grid-cols-4">
                      {[
                        { label: 'مساحة المياه', value: `${formatQty(quote.metrics.waterSurface)} م²` },
                        { label: 'حجم المياه', value: `${formatQty(quote.metrics.volume)} م³` },
                        { label: 'محيط الماء', value: `${formatQty(quote.metrics.perimeter)} م.ط` },
                        { label: 'عمق متوسط', value: `${formatQty(quote.metrics.avgDepth)} م` },
                        { label: 'زمن التدوير', value: `كل ${quote.metrics.turnoverHours} س` },
                        { label: 'التصريف المطلوب', value: `${formatQty(quote.metrics.requiredFlow)} م³/س` },
                        { label: 'مضخات / فلاتر', value: `${quote.metrics.pumpCount} / ${quote.metrics.filterCount}` },
                        { label: 'سكيمرات / مصارف', value: `${quote.metrics.skimmerCount} / ${quote.metrics.mainDrainCount}` },
                      ].map((metric) => (
                        <div key={metric.label}>
                          <p className="text-muted">{metric.label}</p>
                          <p className="mt-1 font-bold text-navy-900">{metric.value}</p>
                        </div>
                      ))}
                    </div>
                    {input.heatingType !== 'none' && (
                      <p className="mt-2 text-xs leading-6 text-muted">
                        السخان المقترح تقديريًا: <strong className="text-navy-900">{formatQty(quote.metrics.suggestedHeaterKw)} kW</strong>
                        {' '}— يحتاج حساب فقد حراري وبيانات كتالوج قبل الاعتماد.
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-navy-900/10 p-4">
                    <p className="flex items-center justify-between gap-2 text-xs font-semibold text-navy-900/70">
                      <span>إجاباتك</span>
                      <span className="text-xs font-normal text-muted">اضغط «تعديل» لتغيير أي إجابة</span>
                    </p>
                    <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                      {answerRows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-start justify-between gap-2 border-b border-navy-900/[0.06] pb-1.5"
                        >
                          <dt className="whitespace-nowrap text-muted">{row.label}</dt>
                          <dd className="flex items-center gap-1.5 text-left font-semibold text-navy-900">
                            <span>{row.value}</span>
                            {row.edit && (
                              <button
                                type="button"
                                onClick={() => jumpTo(row.edit as string)}
                                className="rounded-md px-1.5 py-0.5 text-xs font-bold text-primary-700 transition hover:bg-primary-50"
                                aria-label={`تعديل ${row.label}`}
                              >
                                تعديل
                              </button>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-navy-900/10">
                    <div className="max-h-[20rem] overflow-auto">
                      <table className="w-full min-w-[26rem] text-right text-xs">
                        <thead className="sticky top-0 bg-navy-950 text-white">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold">البند</th>
                            <th className="px-3 py-2.5 font-semibold">الكمية</th>
                            {quote.priced && <th className="px-3 py-2.5 font-semibold">الإجمالي</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {quote.lines.map((line) => (
                            <tr key={line.key} className="border-b border-navy-900/[0.06] last:border-b-0">
                              <td className="px-3 py-2.5">
                                <span className="block font-semibold text-navy-900">{line.label}</span>
                                <span className="text-xs text-muted">{CATEGORY_LABELS[line.category]}</span>
                              </td>
                              <td className="px-3 py-2.5 text-navy-900/70">
                                {formatQty(line.qty)} {line.unit}
                              </td>
                              {quote.priced && (
                                <td className="px-3 py-2.5 font-semibold text-navy-900">{formatEGP(line.total)}</td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-water px-4 py-3">
                    <p className="text-xs font-semibold text-navy-900/70">ملاحظات التقدير</p>
                    <ul className="mt-1.5 space-y-1 text-xs leading-5 text-muted">
                      {sizeNotes(answers).map((note) => (
                        <li key={note} className="flex items-start gap-1.5">
                          <Info className="mt-0.5 h-3 w-3 flex-shrink-0 text-primary-600" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {error && (
                    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                      {error}
                    </p>
                  )}

                  {prepared && (
                    <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                      تم تجهيز رسالة واتساب بالملخص — أكمل الإرسال داخل واتساب وسيتواصل معك فريقنا.
                    </p>
                  )}

                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <a
                      href={whatsappLink(message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleWhatsApp}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-700"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      أرسل الملخص على واتساب
                    </a>
                    <button
                      type="button"
                      onClick={printSummary}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy-900/15 px-4 py-3 text-sm font-bold text-navy-900 transition hover:border-primary-300 hover:bg-primary-50"
                    >
                      <Printer className="h-4 w-4" />
                      طباعة / PDF
                    </button>
                    <button
                      type="button"
                      onClick={copySummary}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy-900/15 px-4 py-3 text-sm font-bold text-navy-900 transition hover:border-primary-300 hover:bg-primary-50"
                    >
                      <Copy className="h-4 w-4" />
                      {copied ? 'تم النسخ' : 'نسخ الملخص'}
                    </button>
                  </div>

                  <a
                    href="/quote"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-700"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    أرسل طلب عرض سعر رسمي
                  </a>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={goBack}
                      disabled={history.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-primary-700 transition hover:bg-primary-50 disabled:opacity-40"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      تعديل الإجابات
                    </button>
                    <a href="/quote" className="rounded-lg px-2 py-1 font-semibold text-navy-900/60 transition hover:bg-water hover:text-navy-900">
                      اطلب تصميمًا هندسيًا أعمق ←
                    </a>
                  </div>
                </div>
              )}
            </motion.div>

            {question && (
              <>
                {error && (
                  <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {error}
                  </p>
                )}

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-navy-900/[0.08] pt-4">
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={history.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-navy-900/10 px-3 py-2 text-xs font-semibold text-navy-900/60 transition hover:border-primary-200 hover:bg-water disabled:opacity-40"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    السابق
                  </button>
                  <p className="hidden text-xs text-muted sm:block">
                    {question.id === 'contact' ? 'لن نشارك بياناتك مع أي جهة خارجية.' : 'يمكنك تغيير إجابتك لاحقًا.'}
                  </p>
                  <button
                    type="button"
                    onClick={goNext}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy-950 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-primary-700"
                  >
                    {question.ctaLabel ?? 'التالي'}
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
