// components/admin/QuotePricingEditor.tsx
'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { saveQuotePricingAction } from '@/app/admin/quote-pricing/actions';
import { DEFAULT_QUOTE_PRICING } from '@/lib/quote/pricing';
import type { QuotePricing } from '@/lib/quote/types';

type Field = { path: string; label: string; hint?: string; percent?: boolean };
type Group = { title: string; note?: string; fields: Field[] };

const GENERAL_PERCENT_FIELDS: Field[] = [
  { path: 'vatPercent', label: 'ضريبة القيمة المضافة (VAT)', percent: true },
  { path: 'contingencyPercent', label: 'هامش احتياطي للطوارئ', percent: true },
  { path: 'rangeLowPercent', label: 'هامش أقل من الإجمالي', percent: true },
  { path: 'rangeHighPercent', label: 'هامش أعلى من الإجمالي', percent: true },
];

const GROUPS: Group[] = [
  {
    title: 'أعمال الحفر والهيكل',
    note: 'أسعار الوحدات تُستخدم في حاسبة الإنشاء الجديد والتجديد.',
    fields: [
      { path: 'rates.excavationPerM3', label: 'حفر وردم — م³' },
      { path: 'rates.disposalPerM3', label: 'نقل مخلفات — م³' },
      { path: 'rates.concretePerM3', label: 'خرسانة مسلحة — م³' },
      { path: 'rates.waterproofingPerM2', label: 'عزل مائي — م²' },
      { path: 'rates.plasterPerM2', label: 'محارة وتجهيز أسطح — م²' },
      { path: 'rates.fiberglassPerM2', label: 'هيكل فيبرجلاس — م²' },
      { path: 'rates.linerPerM2', label: 'بانل + لينر — م²' },
    ],
  },
  {
    title: 'نظام أوفرفلو (حافة متدفقة) وبنود إضافية',
    note: 'تُضاف عند اختيار نظام أوفرفلو أو عند تفعيل بنود إضافية.',
    fields: [
      { path: 'rates.overflowChannelPerML', label: 'خرسانة مجرى أوفرفلو — م.ط' },
      { path: 'rates.overflowPipingLump', label: 'مواسير وشبكات صرف إضافية — مقطوع' },
      { path: 'rates.overflowExtraStructurePerM2', label: 'أعمال خرسانية وعزل إضافية للأوفرفلو — م²' },
      { path: 'rates.overflowEdgeFinishPerML', label: 'تشطيب حافة/بلاط إضافي — م.ط' },
      { path: 'rates.balanceTankInstallLump', label: 'تركيب خزان توازن (10% من الحجم) — مقطوع' },
      { path: 'rates.demolitionRepairLump', label: 'تكسير وترميم — مقطوع' },
    ],
  },
  {
    title: 'التشطيبات والمحيط',
    fields: [
      { path: 'rates.tilingStandardPerM2', label: 'تشطيب اقتصادي — م²' },
      { path: 'rates.tilingPremiumPerM2', label: 'تشطيب مميز — م²' },
      { path: 'rates.tilingMosaicPerM2', label: 'موزاييك — م²' },
      { path: 'rates.copingPerML', label: 'حجر/بلاط الحافة — م.ط' },
      { path: 'rates.deckPerM2', label: 'أرضية حول المسبح — م²' },
      { path: 'rates.fencePerML', label: 'سور حماية — م.ط' },
    ],
  },
  {
    title: 'المعدات والتشغيل',
    note: 'الأسعار لكل وحدة. تُضاف نسبة التركيب على إجمالي المعدات.',
    fields: [
      { path: 'equipment.pumpEconomy', label: 'مضخة — اقتصادي' },
      { path: 'equipment.pumpStandard', label: 'مضخة — قياسي' },
      { path: 'equipment.pumpPremium', label: 'مضخة — متقدم' },
      { path: 'equipment.filterEconomy', label: 'فلتر — اقتصادي' },
      { path: 'equipment.filterStandard', label: 'فلتر — قياسي' },
      { path: 'equipment.filterPremium', label: 'فلتر — متقدم' },
      { path: 'equipment.panelEconomy', label: 'لوحة تحكم — اقتصادي' },
      { path: 'equipment.panelStandard', label: 'لوحة تحكم — قياسي' },
      { path: 'equipment.panelPremium', label: 'لوحة تحكم — متقدم' },
      { path: 'equipment.skimmer', label: 'سكيمر سطح' },
      { path: 'equipment.mainDrain', label: 'مصرف رئيسي' },
      { path: 'equipment.returnInlet', label: 'فتحة رجوع مياه' },
      { path: 'equipment.light', label: 'كشاف LED مائي' },
      { path: 'equipment.saltSystem', label: 'نظام كلور بالملح' },
      { path: 'equipment.heaterPerKw', label: 'سخان كهربائي — سعر لكل kW' },
      { path: 'equipment.heatPumpPerKw', label: 'هيت بامب — سعر لكل kW' },
      { path: 'equipment.coverPerM2', label: 'غطاء مسبح — م²' },
      { path: 'equipment.robotCleaner', label: 'روبوت تنظيف' },
      { path: 'equipment.ladder', label: 'سلم ستانلس' },
      { path: 'equipment.installationPercent', label: 'نسبة التركيب من المعدات', percent: true },
    ],
  },
  {
    title: 'إضافات ورسوم',
    fields: [
      { path: 'extras.jacuzzi', label: 'جاكوزي / سبا' },
      { path: 'extras.waterFeature', label: 'شلال / عنصر مائي' },
      { path: 'extras.slide', label: 'زحليقة مائية' },
      { path: 'extras.designFee', label: 'تصميم هندسي' },
      { path: 'extras.mobilisation', label: 'تجهيز الموقع ونقل معدات' },
      { path: 'extras.permitFee', label: 'رسوم وتراخيص' },
    ],
  },
  {
    title: 'الصيانة الدورية',
    note: 'يُحسب عقد الصيانة = قيمة ثابتة شهرياً + سعر المتر المكعب × حجم المسبح.',
    fields: [
      { path: 'maintenance.monthlyBase', label: 'قيمة ثابتة شهرياً' },
      { path: 'maintenance.monthlyPerM3', label: 'سعر م³ شهرياً' },
    ],
  },
];

function clonePricing(pricing: QuotePricing): QuotePricing {
  return JSON.parse(JSON.stringify(pricing)) as QuotePricing;
}

function getNumber(pricing: QuotePricing, path: string): number {
  const parts = path.split('.');
  let current: unknown = pricing;
  for (const part of parts) {
    if (current === null || typeof current !== 'object') return 0;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'number' && Number.isFinite(current) ? current : 0;
}

function setValue(pricing: QuotePricing, path: string, value: number): QuotePricing {
  const next = clonePricing(pricing);
  const parts = path.split('.');
  let target: Record<string, unknown> = next as unknown as Record<string, unknown>;
  for (let i = 0; i < parts.length - 1; i += 1) {
    target = target[parts[i]] as Record<string, unknown>;
  }
  target[parts[parts.length - 1]] = value;
  return next;
}

const PRICE_FIELDS = GROUPS.flatMap((group) => group.fields).filter((field) => !field.percent);

export default function QuotePricingEditor({
  initial,
  canEdit,
}: {
  initial: QuotePricing;
  canEdit: boolean;
}) {
  const [pricing, setPricing] = useState<QuotePricing>(() => clonePricing(initial));
  const [resetKey, setResetKey] = useState(0);
  const [pending, startTransition] = useTransition();

  const missingCount = useMemo(
    () => PRICE_FIELDS.filter((field) => getNumber(pricing, field.path) <= 0).length,
    [pricing]
  );
  const ready = pricing.enabled && missingCount === 0;

  const updateNumber = (path: string, raw: string) => {
    const value = raw === '' ? 0 : Number(raw);
    setPricing((prev) => setValue(prev, path, Number.isFinite(value) ? Math.max(0, value) : 0));
  };

  const save = () => {
    startTransition(async () => {
      const result = await saveQuotePricingAction(pricing);
      if (!result.success) {
        toast.error(result.error ?? 'تعذّر حفظ الأسعار.');
        return;
      }
      if (result.pricing) setPricing(clonePricing(result.pricing));
      setResetKey((k) => k + 1);
      toast.success('تم حفظ الأسعار وتحديث الحاسبة.');
    });
  };

  const reset = () => {
    setPricing(clonePricing(DEFAULT_QUOTE_PRICING));
    setResetKey((k) => k + 1);
    toast.message('تمت إعادة الحقول للقيم الافتراضية — لم يتم الحفظ بعد.');
  };

  return (
    <div className="max-w-6xl space-y-6">
      <div className="rounded-2xl border border-primary-100 bg-primary-50/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white text-primary-600 shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-gray-900">أسعار حاسبة المقاسات وعرض السعر</h2>
              <p className="mt-1 max-w-2xl text-xs leading-6 text-gray-600">
                لن تظهر أي أرقام مالية للزوار إلا بعد تفعيل الأسعار واكتمال كل البنود المستخدمة.
                الكميات والمقاسات تظهر دائماً، وإذا نقص أي سعر يطلب الزائر عرض سعر رسمي.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/quote"
              target="_blank"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              <ExternalLink className="h-4 w-4" />
              معاينة الحاسبة
            </Link>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
            <span>
              <span className="block text-xs font-bold text-gray-800">تفعيل الأسعار</span>
              <span className="mt-0.5 block text-[11px] text-gray-500">
                {pricing.enabled ? 'الأسعار ظاهرة للزوار' : 'الحاسبة تعرض المقاسات فقط'}
              </span>
            </span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-primary-600"
              checked={pricing.enabled}
              onChange={(e) => setPricing((prev) => ({ ...prev, enabled: e.target.checked }))}
              disabled={!canEdit}
            />
          </label>

          <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
            <p className="text-xs font-bold text-gray-800">حالة التسعير</p>
            <p className={`mt-1 flex items-center gap-1.5 text-[11px] font-semibold ${ready ? 'text-green-600' : 'text-amber-600'}`}>
              {ready ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {ready ? 'جاهز ومكتمل' : missingCount > 0 ? `${missingCount} بند بدون سعر` : 'غير مفعّل'}
            </p>
          </div>

          <label className="block rounded-xl border border-gray-200 bg-white px-4 py-3">
            <span className="block text-xs font-bold text-gray-800">مدة صلاحية العرض (يوم)</span>
            <input
              key={`validity-${resetKey}`}
              type="number"
              min={1}
              max={365}
              defaultValue={pricing.validityDays}
              onChange={(e) => updateNumber('validityDays', e.target.value)}
              disabled={!canEdit}
              className="mt-1.5 w-full rounded-lg border border-gray-200 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
            />
          </label>
        </div>

        <label className="mt-3 block">
          <span className="mb-1.5 block text-xs font-semibold text-gray-700">ملاحظة تظهر أسفل عرض السعر</span>
          <textarea
            rows={2}
            value={pricing.notes}
            onChange={(e) => setPricing((prev) => ({ ...prev, notes: e.target.value }))}
            disabled={!canEdit}
            className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
          <Info className="h-4 w-4 text-primary-600" />
          النسب العامة
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GENERAL_PERCENT_FIELDS.map((field) => (
            <label key={field.path} className="block">
              <span className="mb-1.5 block text-xs font-semibold text-gray-600">{field.label}</span>
              <div className="relative">
                <input
                  key={`${field.path}-${resetKey}`}
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  defaultValue={getNumber(pricing, field.path) || ''}
                  onChange={(e) => updateNumber(field.path, e.target.value)}
                  disabled={!canEdit}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 pl-8 text-sm focus:border-primary-500 focus:outline-none"
                />
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">%</span>
              </div>
            </label>
          ))}
        </div>
      </div>

      {GROUPS.map((group) => (
        <div key={group.title} className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-gray-900">{group.title}</h3>
            {group.note && <p className="mt-1 text-[11px] leading-5 text-gray-500">{group.note}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {group.fields.map((field) => (
              <label key={field.path} className="block">
                <span className="mb-1.5 block text-xs font-semibold text-gray-600">
                  {field.label}
                  {field.percent && <span className="text-gray-400"> (%)</span>}
                </span>
                <input
                  key={`${field.path}-${resetKey}`}
                  type="number"
                  min={0}
                  step="1"
                  defaultValue={getNumber(pricing, field.path) || ''}
                  onChange={(e) => updateNumber(field.path, e.target.value)}
                  placeholder="0"
                  disabled={!canEdit}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none disabled:bg-gray-50"
                />
              </label>
            ))}
          </div>
        </div>
      ))}

      {!canEdit && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-700">
          لديك صلاحية عرض فقط. تعديل الأسعار متاح للمسؤول (Admin) أو المسؤول الأعلى (Super Admin).
        </p>
      )}

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white/95 p-4 shadow-soft backdrop-blur">
        <p className="text-xs text-gray-500">
          {pricing.enabled
            ? missingCount > 0
              ? `الأسعار مفعّلة لكن ${missingCount} بند بدون سعر — لن تظهر الأرقام حتى تكتمل.`
              : 'كل البنود مسعّرة والأرقام ستظهر للزوار.'
            : 'الحاسبة غير مفعّلة مالياً — تعرض المقاسات والكميات فقط.'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reset}
            disabled={!canEdit || pending}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" />
            إعادة ضبط
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!canEdit || pending}
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-primary-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {pending ? 'جارٍ الحفظ…' : 'حفظ الأسعار'}
          </button>
        </div>
      </div>
    </div>
  );
}
