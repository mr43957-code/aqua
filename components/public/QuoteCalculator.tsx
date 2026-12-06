// components/public/QuoteCalculator.tsx
// حاسبة مقاسات وعرض سعر لحظي — تعرض الكميات دائماً، والأرقام فقط عند اعتماد الأسعار من لوحة التحكم.
'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCheck,
  Gauge,
  Info,
  Layers,
  Printer,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sparkles,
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
  SERVICE_LABELS,
  USAGE_LABELS,
  calculateQuote,
  formatEGP,
  formatQty,
} from '@/lib/quote/pricing';
import type {
  CirculationSystem,
  HeatingType,
  QuoteAddons,
  QuoteInput,
  QuoteLineCategory,
  QuotePricing,
  QuoteServiceType,
} from '@/lib/quote/types';

const steps: { title: string; icon: LucideIcon }[] = [
  { title: 'نوع الخدمة', icon: Waves },
  { title: 'تفاصيل المشروع', icon: Sparkles },
  { title: 'المقاسات', icon: Ruler },
  { title: 'الإضافات', icon: Layers },
  { title: 'عرض السعر', icon: ClipboardCheck },
];

const SERVICE_HINTS: Record<QuoteServiceType, string> = {
  new_pool: 'تصميم وتنفيذ مسبح جديد من الحفر حتى التشغيل.',
  renovation: 'تجديد مسبح قائم: عزل، محارة، تشطيب، ومعدات.',
  maintenance: 'عقد صيانة دورية شهري يشمل الكيماويات والتنظيف والفحص.',
  equipment: 'توريد وتركيب معدات الفلترة والتشغيل.',
};

const ALL_ADDONS: { key: keyof QuoteAddons; label: string; hint: string }[] = [
  { key: 'saltSystem', label: 'نظام كلور بالملح', hint: 'تشغيل أوتوماتيكي وأقل تهيجاً للعين.' },
  { key: 'cover', label: 'غطاء مسبح', hint: 'حماية وتقليل التبخر.' },
  { key: 'robot', label: 'روبوت تنظيف', hint: 'تنظيف أوتوماتيكي لقاع المسبح.' },
  { key: 'ladder', label: 'سلم ستانلس', hint: 'سلالم دخول آمنة.' },
  { key: 'jacuzzi', label: 'جاكوزي / سبا', hint: 'منطقة استرخاء منفصلة.' },
  { key: 'waterFeature', label: 'شلال / عنصر مائي', hint: 'شكل جمالي وصوت مياه.' },
  { key: 'slide', label: 'زحليقة مائية', hint: 'للمسابح العائلية والمنتجعات.' },
  { key: 'design', label: 'تصميم هندسي', hint: 'مخططات وتفاصيل تنفيذية.' },
  { key: 'permit', label: 'رسوم وتراخيص', hint: 'استخراج التراخيص اللازمة.' },
  { key: 'replaceEquipment', label: 'استبدال المعدات القديمة', hint: 'غرفة معدات جديدة بالكامل.' },
  { key: 'demolitionRepair', label: 'تكسير وترميم', hint: 'أعمال تحضيرية أو إصلاحات قبل التنفيذ.' },
];

const ADDONS_BY_SERVICE: Record<QuoteServiceType, (keyof QuoteAddons)[]> = {
  new_pool: ['saltSystem', 'cover', 'robot', 'ladder', 'jacuzzi', 'waterFeature', 'slide', 'design', 'permit', 'demolitionRepair'],
  renovation: ['saltSystem', 'cover', 'robot', 'ladder', 'jacuzzi', 'waterFeature', 'slide', 'design', 'replaceEquipment', 'demolitionRepair'],
  maintenance: [],
  equipment: ['saltSystem', 'cover', 'robot', 'ladder'],
};

const CATEGORY_LABELS: Record<QuoteLineCategory, string> = {
  earthworks: 'أعمال الحفر والردم',
  structure: 'الأعمال الإنشائية',
  finishing: 'التشطيبات والمحيط',
  equipment: 'المعدات والتشغيل',
  extras: 'إضافات ورسوم',
  maintenance: 'الصيانة الدورية',
};

const initialInput: QuoteInput = {
  serviceType: 'new_pool',
  usage: 'villa',
  construction: 'concrete',
  finish: 'standard',
  equipmentTier: 'standard',
  circulationSystem: 'skimmer',
  heatingType: 'none',
  heaterCapacityKw: 0,
  length: 8,
  width: 4,
  shallowDepth: 1.2,
  deepDepth: 2,
  deckWidth: 1,
  fenceLength: 0,
  maintenanceMonths: 12,
  addons: {
    saltSystem: false,
    cover: false,
    robot: false,
    ladder: false,
    jacuzzi: false,
    waterFeature: false,
    slide: false,
    design: false,
    permit: false,
    replaceEquipment: false,
    demolitionRepair: false,
  },
  name: '',
  phone: '',
  city: '',
  notes: '',
};

const LIMITS = {
  length: { min: 1, max: 100 },
  width: { min: 1, max: 100 },
  shallowDepth: { min: 0.3, max: 10 },
  deepDepth: { min: 0.3, max: 10 },
  deckWidth: { min: 0, max: 20 },
  fenceLength: { min: 0, max: 500 },
  maintenanceMonths: { min: 1, max: 60 },
  heaterCapacityKw: { min: 0, max: 1000 },
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function isValidPhone(value: string): boolean {
  const digits = digitsOnly(value);
  return digits.length >= 10 && digits.length <= 15;
}

function NumberField({
  label,
  suffix,
  value,
  step = '0.1',
  min = 0,
  max,
  onChange,
}: {
  label: string;
  suffix?: string;
  value: number;
  step?: string;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const [text, setText] = useState(value ? String(value) : '');
  const focused = useRef(false);

  // مزامنة القيمة عند تغيّرها من الخارج (مثل تغيير المقاسات أو اقتراح السخان)
  useEffect(() => {
    if (!focused.current) setText(value ? String(value) : '');
  }, [value]);

  const commit = (raw: string) => {
    if (raw.trim() === '') {
      onChange(min);
      return;
    }
    const parsed = Number(raw.replace(',', '.'));
    if (!Number.isFinite(parsed)) return;
    onChange(clamp(parsed, min, max ?? Number.POSITIVE_INFINITY));
  };

  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-navy-900/70">
        <span>{label}</span>
        {suffix && <span className="text-[10px] font-normal text-muted">{suffix}</span>}
      </span>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          commit(event.target.value);
        }}
        onFocus={() => {
          focused.current = true;
        }}
        onBlur={() => {
          focused.current = false;
          const parsed = Number(text.replace(',', '.'));
          const next = Number.isFinite(parsed)
            ? clamp(parsed, min, max ?? Number.POSITIVE_INFINITY)
            : min;
          onChange(next);
          setText(next ? String(next) : '');
        }}
        placeholder="0"
        className="field"
      />
    </label>
  );
}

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

export default function QuoteCalculator({ pricing }: { pricing: QuotePricing }) {
  const [step, setStep] = useState(0);
  const [input, setInput] = useState<QuoteInput>(initialInput);
  const [error, setError] = useState('');
  const [prepared, setPrepared] = useState(false);
  const reduced = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstStepRender = useRef(true);

  const quote = useMemo(() => calculateQuote(input, pricing), [input, pricing]);

  const update = <K extends keyof QuoteInput>(key: K, value: QuoteInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: value }));
    setError('');
    setPrepared(false);
  };

  const toggleAddon = (key: keyof QuoteAddons) => {
    setInput((prev) => ({
      ...prev,
      addons: { ...prev.addons, [key]: !prev.addons[key] },
    }));
    setError('');
    setPrepared(false);
  };

  const chooseService = (service: QuoteServiceType) => {
    const allowed = ADDONS_BY_SERVICE[service];
    setInput((prev) => {
      const addons = { ...prev.addons };
      (Object.keys(addons) as (keyof QuoteAddons)[]).forEach((key) => {
        if (!allowed.includes(key)) addons[key] = false;
      });
      return { ...prev, serviceType: service, addons };
    });
    setError('');
    setPrepared(false);
  };

  const chooseHeating = (heatingType: HeatingType) => {
    setInput((prev) => ({
      ...prev,
      heatingType,
      heaterCapacityKw:
        heatingType === 'none'
          ? 0
          : prev.heaterCapacityKw > 0
            ? prev.heaterCapacityKw
            : quote.metrics.suggestedHeaterKw,
    }));
    setError('');
    setPrepared(false);
  };

  const reset = () => {
    if (!window.confirm('هل تريد إعادة تعيين الحاسبة والبدء من جديد؟')) return;
    setInput({ ...initialInput, addons: { ...initialInput.addons } });
    setStep(0);
    setError('');
    setPrepared(false);
  };

  // نقل التركيز لعنوان الخطوة لتحسين تجربة قارئ الشاشة والتنقل بالكيبورد
  useEffect(() => {
    if (firstStepRender.current) {
      firstStepRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const showConstruction = input.serviceType === 'new_pool';
  const showFinish = input.serviceType === 'new_pool' || input.serviceType === 'renovation';
  const showEquipmentTier = input.serviceType !== 'maintenance';
  const showDeck = input.serviceType === 'new_pool' || input.serviceType === 'renovation';
  // التجديد يحتاج نظام الدورة أيضاً لأن الأوفرفلو يضيف بنوداً إنشائية وتشطيبية
  const showCirculation =
    input.serviceType === 'new_pool' || input.serviceType === 'renovation';
  const addonKeys = ADDONS_BY_SERVICE[input.serviceType];

  const validateStep = () => {
    if (step === 1) {
      if (input.heatingType !== 'none') {
        if (input.heaterCapacityKw <= 0) {
          setError('حدد قدرة السخان المطلوبة (kW) أو اختر «بدون تسخين».');
          return false;
        }
        if (input.heaterCapacityKw > LIMITS.heaterCapacityKw.max) {
          setError(`قدرة السخان كبيرة جداً — الحد الأقصى ${LIMITS.heaterCapacityKw.max} kW.`);
          return false;
        }
      }
    }

    if (step === 2) {
      if (
        input.length < LIMITS.length.min ||
        input.length > LIMITS.length.max ||
        input.width < LIMITS.width.min ||
        input.width > LIMITS.width.max
      ) {
        setError(
          `أدخل طولاً وعرضاً بين ${LIMITS.length.min} و${LIMITS.length.max} متر.`
        );
        return false;
      }
      if (
        input.shallowDepth < LIMITS.shallowDepth.min ||
        input.shallowDepth > LIMITS.shallowDepth.max ||
        input.deepDepth < LIMITS.deepDepth.min ||
        input.deepDepth > LIMITS.deepDepth.max
      ) {
        setError(
          `أدخل عمقاً بين ${LIMITS.shallowDepth.min} و${LIMITS.shallowDepth.max} متر (الضحل والعميق).`
        );
        return false;
      }
      if (input.deepDepth < input.shallowDepth) {
        setError('العمق العميق يجب أن يكون أكبر من أو يساوي العمق الضحل.');
        return false;
      }
      if (input.deckWidth < LIMITS.deckWidth.min || input.deckWidth > LIMITS.deckWidth.max) {
        setError(`عرض الأرضية المحيطة يجب أن يكون بين 0 و${LIMITS.deckWidth.max} متر.`);
        return false;
      }
      if (input.fenceLength < LIMITS.fenceLength.min || input.fenceLength > LIMITS.fenceLength.max) {
        setError(`طول سور الحماية يجب أن يكون بين 0 و${LIMITS.fenceLength.max} متر.`);
        return false;
      }
      if (
        input.serviceType === 'maintenance' &&
        (input.maintenanceMonths < LIMITS.maintenanceMonths.min ||
          input.maintenanceMonths > LIMITS.maintenanceMonths.max)
      ) {
        setError(
          `مدة عقد الصيانة يجب أن تكون بين ${LIMITS.maintenanceMonths.min} و${LIMITS.maintenanceMonths.max} شهر.`
        );
        return false;
      }
    }
    setError('');
    return true;
  };

  const next = () => {
    if (!validateStep()) return;
    setStep((current) => Math.min(steps.length - 1, current + 1));
  };

  const back = () => {
    setError('');
    setStep((current) => Math.max(0, current - 1));
  };

  const goToStep = (index: number) => {
    if (index <= step) {
      setError('');
      setStep(index);
    }
  };

  const progress = ((step + 1) / steps.length) * 100;
  const selectedAddons = ALL_ADDONS.filter(
    (addon) => addonKeys.includes(addon.key) && input.addons[addon.key]
  );
  const hasRange = quote.totalLow !== quote.total || quote.totalHigh !== quote.total;
  const formatRange = () =>
    quote.priced && hasRange
      ? `${formatEGP(quote.totalLow)} – ${formatEGP(quote.totalHigh)}`
      : '';

  const buildMessage = () => {
    const range = formatRange();
    const lines = [
      'مرحباً أكوا فيجن،',
      `أرغب في عرض سعر — ${SERVICE_LABELS[input.serviceType]}`,
      '',
      `• الاستخدام: ${USAGE_LABELS[input.usage]}`,
      `• المقاس: ${formatQty(input.length)} × ${formatQty(input.width)} م — العمق ${formatQty(input.shallowDepth)} إلى ${formatQty(input.deepDepth)} م`,
      `• مساحة المياه: ${formatQty(quote.metrics.waterSurface)} م² — الحجم: ${formatQty(quote.metrics.volume)} م³`,
      showConstruction ? `• الإنشاء: ${CONSTRUCTION_LABELS[input.construction]}` : '',
      showCirculation ? `• نظام الدورة: ${CIRCULATION_LABELS[input.circulationSystem]}` : '',
      showFinish ? `• التشطيب: ${FINISH_LABELS[input.finish]}` : '',
      showEquipmentTier ? `• مستوى المعدات: ${EQUIPMENT_LABELS[input.equipmentTier]}` : '',
      showEquipmentTier ? `• التسخين: ${HEATING_LABELS[input.heatingType]}${input.heatingType !== 'none' && input.heaterCapacityKw > 0 ? ` (${formatQty(input.heaterCapacityKw)} kW)` : ''}` : '',
      input.serviceType === 'maintenance' ? `• مدة العقد: ${input.maintenanceMonths} شهر` : '',
      input.serviceType === 'maintenance' ? `• قيمة الصيانة الشهرية التقديرية: ${quote.priced ? formatEGP(quote.maintenanceMonthly) : 'قيد الاعتماد'}` : '',
      selectedAddons.length ? `• إضافات: ${selectedAddons.map((addon) => addon.label).join('، ')}` : '',
      input.notes.trim() ? `• ملاحظات: ${input.notes.trim()}` : '',
      '',
      `• الاسم: ${input.name.trim()}`,
      `• الهاتف: ${input.phone.trim()}`,
      input.city.trim() ? `• المدينة: ${input.city.trim()}` : '',
      '',
      quote.priced
        ? `الإجمالي التقديري: ${formatEGP(quote.total)}${range ? ` (النطاق ${range})` : ''}`
        : 'الأسعار قيد الاعتماد — أرجو إرسال عرض سعر رسمي.',
      'شكراً لكم.',
    ];
    return lines.filter(Boolean).join('\n');
  };

  const handleWhatsApp = (event: MouseEvent<HTMLAnchorElement>) => {
    if (input.name.trim().length < 2) {
      event.preventDefault();
      setError('أدخل اسمك (حرفان على الأقل) قبل إرسال الطلب.');
      document.getElementById('quote-contact')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!isValidPhone(input.phone)) {
      event.preventDefault();
      setError('أدخل رقم هاتف صحيحاً (10 إلى 15 رقماً).');
      document.getElementById('quote-contact')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setError('');
    setPrepared(true);
  };

  const printQuote = () => {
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

    const totals = quote.priced
      ? `
        <div class="totals">
          ${quote.contingency > 0 ? `<div><span>هامش احتياطي</span><strong>${formatEGP(quote.contingency)}</strong></div>` : ''}
          ${quote.vat > 0 ? `<div><span>ضريبة القيمة المضافة</span><strong>${formatEGP(quote.vat)}</strong></div>` : ''}
          <div class="grand"><span>الإجمالي التقديري</span><strong>${formatEGP(quote.total)}</strong></div>
          ${hasRange ? `<div><span>النطاق التقديري</span><strong>${formatEGP(quote.totalLow)} – ${formatEGP(quote.totalHigh)}</strong></div>` : ''}
        </div>`
      : `<p class="pending">الأسعار قيد الاعتماد. هذا المستند يوضح المقاسات والبنود المطلوبة فقط، وسيتم إرسال عرض السعر الرسمي بعد المراجعة.</p>`;

    const html = `<!doctype html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8" />
<title>عرض سعر تقديري — أكوا فيجن</title>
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
  .note { margin-top: 22px; font-size: 11px; color: #647a84; line-height: 1.9; border-top: 1px solid #e6eef1; padding-top: 12px; }
</style>
</head>
<body>
  <header>
    <div>
      <p class="brand">AQUA VISION — أكوا فيجن</p>
      <h1>عرض سعر تقديري</h1>
      <p class="meta">${escapeHtml(SERVICE_LABELS[input.serviceType])}</p>
    </div>
    <div class="meta">
      <div>التاريخ: ${new Date().toLocaleDateString('ar-EG')}</div>
      <div>صلاحية العرض: ${pricing.validityDays} يوم</div>
      <div>العميل: ${escapeHtml(input.name || '—')}</div>
      <div>الهاتف: ${escapeHtml(input.phone || '—')}</div>
    </div>
  </header>

  <h2>بيانات المشروع</h2>
  <table>
    <tbody>
      <tr><td>الاستخدام</td><td>${escapeHtml(USAGE_LABELS[input.usage])}</td><td>المقاس</td><td>${formatQty(input.length)} × ${formatQty(input.width)} م</td></tr>
      <tr><td>العمق</td><td>${formatQty(input.shallowDepth)} – ${formatQty(input.deepDepth)} م</td><td>مساحة المياه</td><td>${formatQty(quote.metrics.waterSurface)} م²</td></tr>
      <tr><td>حجم المياه</td><td>${formatQty(quote.metrics.volume)} م³</td><td>معدل التدوير</td><td>كل ${quote.metrics.turnoverHours} ساعات</td></tr>
      ${showConstruction ? `<tr><td>نوع الإنشاء</td><td>${escapeHtml(CONSTRUCTION_LABELS[input.construction])}</td><td>نظام الدورة</td><td>${escapeHtml(CIRCULATION_LABELS[input.circulationSystem])}</td></tr>` : showCirculation ? `<tr><td>نظام الدورة</td><td>${escapeHtml(CIRCULATION_LABELS[input.circulationSystem])}</td><td></td><td></td></tr>` : ''}
      ${showFinish || showEquipmentTier ? `<tr><td>التشطيب</td><td>${showFinish ? escapeHtml(FINISH_LABELS[input.finish]) : '—'}</td><td>التسخين</td><td>${showEquipmentTier ? escapeHtml(HEATING_LABELS[input.heatingType]) + (input.heatingType !== 'none' && input.heaterCapacityKw > 0 ? ' (' + formatQty(input.heaterCapacityKw) + ' kW)' : '') : '—'}</td></tr>` : ''}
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

  <p class="note">${escapeHtml(pricing.notes)}<br />هذا العرض تقديري بناءً على البيانات المدخلة ويخضع لمعاينة الموقع قبل الاعتماد النهائي. للتواصل: 01091799665.</p>
</body>
</html>`;

    win.document.write(html);
    win.document.close();
    win.focus();
    window.setTimeout(() => win.print(), 400);
  };

  return (
    <section id="quote" className="section-pad relative overflow-hidden bg-navy-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_8%_10%,rgba(20,184,196,.18),transparent_34%),radial-gradient(circle_at_92%_88%,rgba(233,220,195,.1),transparent_34%)]" />
      <div className="hero-ripple pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
      <div className="shell relative grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div>
          <SectionEyebrow number="05" label="حاسبة المقاسات" tone="dark" />
          <h2 className="display-lg mt-6 max-w-[13ch]">
            احسب مسبحك <span className="text-primary-300">في 5 خطوات</span>
          </h2>
          <p className="mt-6 max-w-md text-sm leading-8 text-white/55">
            أدخل تفاصيل مشروعك لتحصل على المقاسات والكميات وعرض سعر تفصيلي لحظي. الأرقام المالية
            تظهر فقط بعد اعتماد الأسعار، ويمكنك دائماً طلب عرض رسمي من فريقنا.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-5 lg:grid-cols-1">
            {steps.map((item, index) => {
              const active = index === step;
              const done = index < step;
              const Icon = item.icon;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => goToStep(index)}
                  disabled={index > step}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-right transition ${
                    active
                      ? 'border-primary-400/40 bg-primary-500/10 text-white'
                      : done
                        ? 'border-white/10 bg-white/[0.04] text-white/65'
                        : 'border-white/[0.07] bg-transparent text-white/35'
                  }`}
                  aria-current={active ? 'step' : undefined}
                >
                  <span
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      active
                        ? 'bg-primary-500 text-navy-950'
                        : done
                          ? 'bg-primary-500/20 text-primary-300'
                          : 'bg-white/[0.06] text-white/35'
                    }`}
                  >
                    {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </span>
                  <span className="text-xs font-semibold">{item.title}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4" aria-live="polite">
            <p className="flex items-center gap-2 text-[11px] font-semibold text-primary-300">
              <Gauge className="h-4 w-4" />
              ملخص لحظي
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-white/40">مساحة المياه</dt>
                <dd className="mt-0.5 font-bold text-white">{formatQty(quote.metrics.waterSurface)} م²</dd>
              </div>
              <div>
                <dt className="text-white/40">حجم المياه</dt>
                <dd className="mt-0.5 font-bold text-white">{formatQty(quote.metrics.volume)} م³</dd>
              </div>
              <div>
                <dt className="text-white/40">عمق متوسط</dt>
                <dd className="mt-0.5 font-bold text-white">{formatQty(quote.metrics.avgDepth)} م</dd>
              </div>
              <div>
                <dt className="text-white/40">تدوير المياه</dt>
                <dd className="mt-0.5 font-bold text-white">كل {quote.metrics.turnoverHours} س</dd>
              </div>
            </dl>
            <div className="mt-3 border-t border-white/10 pt-3">
              <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">الإجمالي التقديري</p>
              {quote.priced ? (
                <>
                  <p className="mt-1 font-display text-xl font-bold text-primary-300">{formatEGP(quote.total)}</p>
                  {formatRange() && (
                    <p className="mt-0.5 text-[10px] text-white/45">النطاق: {formatRange()}</p>
                  )}
                </>
              ) : (
                <p className="mt-1 text-xs font-semibold text-sand-200">قيد اعتماد الأسعار</p>
              )}
            </div>
            {input.serviceType === 'maintenance' && (
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-[11px]">
                <span className="text-white/40">الصيانة الشهرية التقديرية</span>
                <span className="font-bold text-white">
                  {quote.priced ? formatEGP(quote.maintenanceMonthly) : 'قيد الاعتماد'}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-[2rem] bg-white text-ink shadow-float">
          <div
            className="h-1.5 bg-navy-900/[0.06]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            aria-label="تقدم خطوات الحاسبة"
          >
            <div className="h-full bg-primary-500 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>

          <div className="p-5 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-primary-600">
                  STEP {String(step + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
                </p>
                <h3
                  ref={headingRef}
                  tabIndex={-1}
                  className="mt-1 font-display text-xl font-bold text-navy-900 outline-none"
                >
                  {steps[step].title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={reset}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-navy-900/10 text-navy-900/45 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                  aria-label="إعادة تعيين الحاسبة"
                  title="إعادة التعيين"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
                  {(() => {
                    const Icon = steps[step].icon;
                    return <Icon className="h-5 w-5" />;
                  })()}
                </span>
              </div>
            </div>

            <motion.div
              key={step}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
                {step === 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(Object.keys(SERVICE_LABELS) as QuoteServiceType[]).map((service) => (
                      <button
                        key={service}
                        type="button"
                        onClick={() => chooseService(service)}
                        className={`flex min-h-[5.5rem] flex-col items-start justify-center gap-1.5 rounded-2xl border px-4 py-3 text-right transition ${
                          input.serviceType === service
                            ? 'border-primary-500 bg-primary-50 text-navy-900'
                            : 'border-navy-900/10 bg-white text-navy-900/70 hover:border-primary-200 hover:bg-water'
                        }`}
                      >
                        <span className="flex items-center gap-2 text-sm font-bold">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full ${
                              input.serviceType === service
                                ? 'bg-primary-500 text-white'
                                : 'bg-water text-primary-600'
                            }`}
                          >
                            <Waves className="h-3.5 w-3.5" />
                          </span>
                          {SERVICE_LABELS[service]}
                        </span>
                        <span className="text-[11px] leading-5 text-muted">{SERVICE_HINTS[service]}</span>
                      </button>
                    ))}
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-5">
                    <div>
                      <p className="mb-2 text-xs font-semibold text-navy-900/70">طبيعة الاستخدام</p>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {(Object.keys(USAGE_LABELS) as QuoteInput['usage'][]).map((usage) => (
                          <button
                            key={usage}
                            type="button"
                            onClick={() => update('usage', usage)}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                              input.usage === usage
                                ? 'border-primary-500 bg-primary-50 text-navy-900'
                                : 'border-navy-900/10 text-navy-900/60 hover:border-primary-200'
                            }`}
                          >
                            {USAGE_LABELS[usage]}
                          </button>
                        ))}
                      </div>
                      {['hotel', 'resort', 'commercial', 'spa'].includes(input.usage) && (
                        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-primary-700">
                          <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                          الاستخدام التجاري يرفع معدل تدوير المياه إلى مرة كل {quote.metrics.turnoverHours} ساعات.
                        </p>
                      )}
                    </div>

                    {showConstruction && (
                      <div>
                        <p className="mb-2 text-xs font-semibold text-navy-900/70">نوع الإنشاء</p>
                        <div className="grid gap-2 sm:grid-cols-3">
                          {(Object.keys(CONSTRUCTION_LABELS) as QuoteInput['construction'][]).map((construction) => (
                            <button
                              key={construction}
                              type="button"
                              onClick={() => update('construction', construction)}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                                input.construction === construction
                                  ? 'border-primary-500 bg-primary-50 text-navy-900'
                                  : 'border-navy-900/10 text-navy-900/60 hover:border-primary-200'
                              }`}
                            >
                              {CONSTRUCTION_LABELS[construction]}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {showCirculation && (
                      <div>
                        <p className="mb-2 text-xs font-semibold text-navy-900/70">نظام الدورة</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {(Object.keys(CIRCULATION_LABELS) as CirculationSystem[]).map((sys) => (
                            <button
                              key={sys}
                              type="button"
                              onClick={() => update('circulationSystem', sys)}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                                input.circulationSystem === sys
                                  ? 'border-primary-500 bg-primary-50 text-navy-900'
                                  : 'border-navy-900/10 text-navy-900/60 hover:border-primary-200'
                              }`}
                            >
                              {CIRCULATION_LABELS[sys]}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {showFinish && (
                      <div>
                        <p className="mb-2 text-xs font-semibold text-navy-900/70">مستوى التشطيب</p>
                        <div className="grid gap-2 sm:grid-cols-3">
                          {(Object.keys(FINISH_LABELS) as QuoteInput['finish'][]).map((finish) => (
                            <button
                              key={finish}
                              type="button"
                              onClick={() => update('finish', finish)}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                                input.finish === finish
                                  ? 'border-primary-500 bg-primary-50 text-navy-900'
                                  : 'border-navy-900/10 text-navy-900/60 hover:border-primary-200'
                              }`}
                            >
                              {FINISH_LABELS[finish]}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {showEquipmentTier && (
                      <>
                        <div>
                          <p className="mb-2 text-xs font-semibold text-navy-900/70">مستوى المعدات</p>
                          <div className="grid gap-2 sm:grid-cols-3">
                            {(Object.keys(EQUIPMENT_LABELS) as QuoteInput['equipmentTier'][]).map((tier) => (
                              <button
                                key={tier}
                                type="button"
                                onClick={() => update('equipmentTier', tier)}
                                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                                  input.equipmentTier === tier
                                    ? 'border-primary-500 bg-primary-50 text-navy-900'
                                    : 'border-navy-900/10 text-navy-900/60 hover:border-primary-200'
                                }`}
                              >
                                {EQUIPMENT_LABELS[tier]}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="mb-2 text-xs font-semibold text-navy-900/70">التسخين</p>
                          <div className="grid gap-2 sm:grid-cols-3">
                            {(Object.keys(HEATING_LABELS) as HeatingType[]).map((ht) => (
                              <button
                                key={ht}
                                type="button"
                                onClick={() => chooseHeating(ht)}
                                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                                  input.heatingType === ht
                                    ? 'border-primary-500 bg-primary-50 text-navy-900'
                                    : 'border-navy-900/10 text-navy-900/60 hover:border-primary-200'
                                }`}
                              >
                                {HEATING_LABELS[ht]}
                              </button>
                            ))}
                          </div>
                          {input.heatingType !== 'none' && (
                            <div className="mt-3">
                              <NumberField
                                label="قدرة السخان (kW)"
                                suffix="kW"
                                value={input.heaterCapacityKw}
                                step="1"
                                min={LIMITS.heaterCapacityKw.min}
                                max={LIMITS.heaterCapacityKw.max}
                                onChange={(value) => update('heaterCapacityKw', value)}
                              />
                              <p className="mt-1 text-[10px] text-muted">
                                اقتراح تقريبي: {quote.metrics.suggestedHeaterKw || 0} kW (حسب الحجم {formatQty(quote.metrics.volume)} م³ ومساحة السطح {formatQty(quote.metrics.waterSurface)} م²). يمكنك تعديله.
                              </p>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <NumberField
                        label="الطول"
                        suffix="متر"
                        value={input.length}
                        min={LIMITS.length.min}
                        max={LIMITS.length.max}
                        onChange={(value) => update('length', value)}
                      />
                      <NumberField
                        label="العرض"
                        suffix="متر"
                        value={input.width}
                        min={LIMITS.width.min}
                        max={LIMITS.width.max}
                        onChange={(value) => update('width', value)}
                      />
                      <NumberField
                        label="العمق الضحل"
                        suffix="متر"
                        value={input.shallowDepth}
                        min={LIMITS.shallowDepth.min}
                        max={LIMITS.shallowDepth.max}
                        onChange={(value) => update('shallowDepth', value)}
                      />
                      <NumberField
                        label="العمق العميق"
                        suffix="متر"
                        value={input.deepDepth}
                        min={LIMITS.deepDepth.min}
                        max={LIMITS.deepDepth.max}
                        onChange={(value) => update('deepDepth', value)}
                      />
                    </div>

                    {showDeck && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <NumberField
                          label="عرض الأرضية المحيطة"
                          suffix="متر"
                          value={input.deckWidth}
                          min={LIMITS.deckWidth.min}
                          max={LIMITS.deckWidth.max}
                          onChange={(value) => update('deckWidth', value)}
                        />
                        <NumberField
                          label="طول سور الحماية"
                          suffix="متر طولي"
                          value={input.fenceLength}
                          min={LIMITS.fenceLength.min}
                          max={LIMITS.fenceLength.max}
                          onChange={(value) => update('fenceLength', value)}
                        />
                      </div>
                    )}

                    {input.serviceType === 'maintenance' && (
                      <NumberField
                        label="مدة عقد الصيانة"
                        suffix="شهر"
                        step="1"
                        value={input.maintenanceMonths}
                        min={LIMITS.maintenanceMonths.min}
                        max={LIMITS.maintenanceMonths.max}
                        onChange={(value) => update('maintenanceMonths', value)}
                      />
                    )}

                    <div className="grid grid-cols-2 gap-2 rounded-2xl bg-water p-4 text-[11px] sm:grid-cols-4">
                      <div>
                        <p className="text-muted">مساحة المياه</p>
                        <p className="mt-1 font-bold text-navy-900">{formatQty(quote.metrics.waterSurface)} م²</p>
                      </div>
                      <div>
                        <p className="text-muted">المحيط</p>
                        <p className="mt-1 font-bold text-navy-900">{formatQty(quote.metrics.perimeter)} م.ط</p>
                      </div>
                      <div>
                        <p className="text-muted">حجم المياه</p>
                        <p className="mt-1 font-bold text-navy-900">{formatQty(quote.metrics.volume)} م³</p>
                      </div>
                      <div>
                        <p className="text-muted">التصريف المطلوب</p>
                        <p className="mt-1 font-bold text-navy-900">{formatQty(quote.metrics.requiredFlow)} م³/س</p>
                      </div>
                      {input.circulationSystem === 'overflow' && (
                        <div className="col-span-2 sm:col-span-4">
                          <p className="text-muted">خزان توازن (10%):</p>
                          <p className="mt-1 font-bold text-navy-900">{formatQty(quote.metrics.balanceTankVolume)} م³ (تقريبي)</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-3">
                    {addonKeys.length === 0 ? (
                      <div className="rounded-2xl bg-water px-4 py-5 text-center text-xs leading-6 text-navy-900/60">
                        عقد الصيانة لا يحتاج إضافات. سنقوم بفحص المسبح وتحديد خطة الصيانة المناسبة بعد التواصل.
                      </div>
                    ) : (
                      <>
                        <p className="text-xs leading-6 text-muted">
                          اختر ما تحتاجه فقط. يمكنك تخطي هذه الخطوة والمتابعة بعرض السعر الأساسي.
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {ALL_ADDONS.filter((addon) => addonKeys.includes(addon.key)).map((addon) => {
                            const active = input.addons[addon.key];
                            return (
                              <button
                                key={addon.key}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggleAddon(addon.key)}
                                className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-right transition ${
                                  active
                                    ? 'border-primary-500 bg-primary-50'
                                    : 'border-navy-900/10 hover:border-primary-200 hover:bg-water'
                                }`}
                              >
                                <span
                                  className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border ${
                                    active ? 'border-primary-500 bg-primary-500 text-white' : 'border-navy-900/20 bg-white'
                                  }`}
                                >
                                  {active && <Check className="h-3.5 w-3.5" />}
                                </span>
                                <span>
                                  <span className="block text-xs font-bold text-navy-900">{addon.label}</span>
                                  <span className="mt-0.5 block text-[10px] leading-5 text-muted">{addon.hint}</span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-5">
                    {!quote.enabled ? (
                      <div className="flex items-start gap-2.5 rounded-2xl border border-sand-200 bg-sand-50 px-4 py-3 text-xs leading-6 text-navy-900/70">
                        <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-sand-500" />
                        <p>
                          الأسعار المالية قيد الاعتماد حالياً. الحاسبة تعرض لك المقاسات والكميات والبنود
                          المطلوبة، ويجهّز فريقنا عرض سعر رسمياً بعد مراجعة التفاصيل.
                        </p>
                      </div>
                    ) : !quote.priced ? (
                      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-800">
                        <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                        <p>
                          بعض بنود هذا المشروع لم تُسعّر بعد من الإدارة، لذلك لن نعرض رقماً غير دقيق.
                          أرسل التفاصيل وسنعود إليك بعرض سعر مكتمل.
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-primary-100 bg-primary-50/70 px-4 py-4">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary-700">الإجمالي التقديري</p>
                        <p className="mt-1 font-display text-3xl font-bold text-navy-900">{formatEGP(quote.total)}</p>
                        {formatRange() && (
                          <p className="mt-1 text-xs font-semibold text-navy-900/60">النطاق التقديري: {formatRange()}</p>
                        )}
                        <p className="mt-2 text-[10px] leading-5 text-muted">
                          صلاحية العرض {pricing.validityDays} يوم — الأسعار تقديرية وتخضع لمعاينة الموقع.
                        </p>
                      </div>
                    )}

                    <div className="overflow-hidden rounded-2xl border border-navy-900/10">
                      <div className="max-h-[22rem] overflow-auto">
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
                                  <span className="text-[10px] text-muted">{CATEGORY_LABELS[line.category]}</span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-navy-900/70">
                                  {formatQty(line.qty)} {line.unit}
                                </td>
                                {quote.priced && (
                                  <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-navy-900">{formatEGP(line.total)}</td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {quote.priced && (quote.contingency > 0 || quote.vat > 0) && (
                      <div className="space-y-1.5 rounded-2xl bg-water px-4 py-3 text-xs">
                        <div className="flex justify-between text-muted">
                          <span>إجمالي البنود</span>
                          <span className="font-semibold text-navy-900">{formatEGP(quote.subtotal)}</span>
                        </div>
                        {quote.contingency > 0 && (
                          <div className="flex justify-between text-muted">
                            <span>هامش احتياطي</span>
                            <span className="font-semibold text-navy-900">{formatEGP(quote.contingency)}</span>
                          </div>
                        )}
                        {quote.vat > 0 && (
                          <div className="flex justify-between text-muted">
                            <span>ضريبة القيمة المضافة</span>
                            <span className="font-semibold text-navy-900">{formatEGP(quote.vat)}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div id="quote-contact" className="grid gap-4 border-t border-navy-900/[0.07] pt-5 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-2 block text-xs font-semibold text-navy-900/70">الاسم</span>
                        <input
                          name="name"
                          value={input.name}
                          onChange={(event) => update('name', event.target.value)}
                          placeholder="اسمك الكريم"
                          autoComplete="name"
                          maxLength={80}
                          aria-required="true"
                          className="field"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-2 block text-xs font-semibold text-navy-900/70">رقم الهاتف</span>
                        <input
                          name="phone"
                          value={input.phone}
                          onChange={(event) => update('phone', event.target.value)}
                          placeholder="01xxxxxxxxx"
                          inputMode="tel"
                          autoComplete="tel"
                          maxLength={20}
                          aria-required="true"
                          dir="ltr"
                          className="field"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-2 block text-xs font-semibold text-navy-900/70">المدينة / المنطقة</span>
                        <input
                          name="city"
                          value={input.city}
                          onChange={(event) => update('city', event.target.value)}
                          placeholder="القاهرة الجديدة…"
                          maxLength={120}
                          className="field"
                        />
                      </label>
                      <label className="block sm:col-span-2">
                        <span className="mb-2 block text-xs font-semibold text-navy-900/70">
                          ملاحظات إضافية <span className="font-normal text-muted">(اختياري)</span>
                        </span>
                        <textarea
                          name="notes"
                          value={input.notes}
                          onChange={(event) => update('notes', event.target.value)}
                          placeholder="أي تفاصيل تساعدنا في فهم مشروعك..."
                          rows={3}
                          maxLength={1000}
                          className="field resize-none"
                        />
                      </label>
                    </div>
                  </div>
                )}
            </motion.div>

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-600" role="alert" aria-live="polite">
                {error}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-navy-900/[0.07] pt-5">
              <button
                type="button"
                onClick={back}
                disabled={step === 0}
                className="btn btn-outline !min-h-11 !px-4 !text-xs disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowRight className="h-4 w-4" />
                السابق
              </button>

              {step < steps.length - 1 ? (
                <button type="button" onClick={next} className="btn btn-dark !min-h-11 !px-5 !text-xs">
                  {step === steps.length - 2 ? 'اعرض السعر' : 'التالي'}
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={printQuote} className="btn btn-outline !min-h-11 !px-4 !text-xs">
                    <Printer className="h-4 w-4" />
                    طباعة
                  </button>
                  <a
                    href={whatsappLink(buildMessage())}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleWhatsApp}
                    className="btn btn-primary !min-h-11 !px-5 !text-xs"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    إرسال الطلب
                  </a>
                </div>
              )}
            </div>

            {prepared && step === 4 && (
              <p className="mt-3 text-center text-[11px] font-medium text-primary-700" role="status">
                تم تجهيز ملخص طلبك — أكمل الإرسال من نافذة واتساب.
              </p>
            )}

            <p className="mt-4 flex items-start gap-1.5 text-[10px] leading-5 text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-primary-600" />
              لا نحتفظ ببياناتك في هذه الحاسبة؛ يتم تجهيز رسالة واتساب فقط، أو يمكنك طباعة العرض وحفظه.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
