// lib/quote/pricing.ts — محرك تقدير المقاسات والتسعير
// كل الأرقام تُقرأ من إعدادات لوحة التحكم. الافتراضي: أسعار صفرية وغير مفعّلة.

import type {
  QuoteInput,
  QuoteLine,
  QuoteLineCategory,
  QuotePricing,
  QuoteResult,
  QuoteServiceType,
} from './types';

export const QUOTE_PRICING_KEY = 'quote_pricing';

export const DEFAULT_QUOTE_PRICING: QuotePricing = {
  version: 1,
  enabled: false,
  currency: 'EGP',
  updatedAt: null,
  notes: 'الأسعار تقديرية بناءً على البيانات المدخلة وتخضع لمعاينة الموقع قبل الاعتماد النهائي.',
  validityDays: 14,
  vatPercent: 0,
  contingencyPercent: 0,
  rangeLowPercent: 0,
  rangeHighPercent: 0,
  rates: {
    excavationPerM3: 0,
    disposalPerM3: 0,
    concretePerM3: 0,
    waterproofingPerM2: 0,
    plasterPerM2: 0,
    tilingStandardPerM2: 0,
    tilingPremiumPerM2: 0,
    tilingMosaicPerM2: 0,
    copingPerML: 0,
    deckPerM2: 0,
    fencePerML: 0,
    fiberglassPerM2: 0,
    linerPerM2: 0,
    overflowChannelPerML: 0,
    overflowPipingLump: 0,
    overflowExtraStructurePerM2: 0,
    overflowEdgeFinishPerML: 0,
    balanceTankInstallLump: 0,
    demolitionRepairLump: 0,
  },
  equipment: {
    pumpEconomy: 0,
    pumpStandard: 0,
    pumpPremium: 0,
    filterEconomy: 0,
    filterStandard: 0,
    filterPremium: 0,
    panelEconomy: 0,
    panelStandard: 0,
    panelPremium: 0,
    skimmer: 0,
    mainDrain: 0,
    returnInlet: 0,
    light: 0,
    saltSystem: 0,
    heater: 0,
    heatPump: 0,
    heaterPerKw: 0,
    heatPumpPerKw: 0,
    coverPerM2: 0,
    robotCleaner: 0,
    ladder: 0,
    installationPercent: 0,
  },
  extras: {
    jacuzzi: 0,
    waterFeature: 0,
    slide: 0,
    designFee: 0,
    mobilisation: 0,
    permitFee: 0,
  },
  maintenance: {
    monthlyBase: 0,
    monthlyPerM3: 0,
  },
};

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toNumber(value: unknown, fallback = 0, max = 100_000_000): number {
  const raw = typeof value === 'string' ? value.replace(/,/g, '').trim() : value;
  const n = typeof raw === 'number' ? raw : Number(raw ?? '');
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(n, max);
}

function toBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

function toText(value: unknown, fallback = '', max = 2000): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, max);
}

function numberBlock<T extends Record<string, number>>(
  defaults: T,
  value: unknown,
  max?: number
): T {
  const raw = asRecord(value);
  const out = {} as T;
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    out[key] = toNumber(raw[key as string], defaults[key], max) as T[keyof T];
  }
  return out;
}

/** يقرأ أي JSON قادم من قاعدة البيانات/لوحة التحكم ويُرجع إعدادات آمنة ومكتملة. */
export function parseQuotePricing(value: unknown): QuotePricing {
  const raw =
    typeof value === 'string'
      ? (() => {
          try {
            return asRecord(JSON.parse(value));
          } catch {
            return {};
          }
        })()
      : asRecord(value);

  // أسعار المعدات قد تتجاوز 100 (آلاف الجنيهات) — نقيّد نسبة التركيب فقط.
  const equipment = numberBlock(DEFAULT_QUOTE_PRICING.equipment, raw.equipment);
  equipment.installationPercent = toNumber(equipment.installationPercent, 0, 100);

  return {
    version: 1,
    enabled: toBoolean(raw.enabled, false),
    currency: 'EGP',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
    notes: toText(raw.notes, DEFAULT_QUOTE_PRICING.notes),
    validityDays: Math.round(toNumber(raw.validityDays, DEFAULT_QUOTE_PRICING.validityDays, 365)) || 14,
    vatPercent: toNumber(raw.vatPercent, 0, 100),
    contingencyPercent: toNumber(raw.contingencyPercent, 0, 100),
    rangeLowPercent: toNumber(raw.rangeLowPercent, 0, 100),
    rangeHighPercent: toNumber(raw.rangeHighPercent, 0, 100),
    rates: numberBlock(DEFAULT_QUOTE_PRICING.rates, raw.rates),
    equipment,
    extras: numberBlock(DEFAULT_QUOTE_PRICING.extras, raw.extras),
    maintenance: numberBlock(DEFAULT_QUOTE_PRICING.maintenance, raw.maintenance),
  };
}

export const SERVICE_LABELS: Record<QuoteServiceType, string> = {
  new_pool: 'إنشاء مسبح جديد',
  renovation: 'تجديد مسبح قائم',
  maintenance: 'صيانة دورية',
  equipment: 'توريد وتركيب معدات',
};

export const USAGE_LABELS: Record<QuoteInput['usage'], string> = {
  indoor: 'مسبح داخلي',
  outdoor: 'مسبح خارجي',
  villa: 'فيلا / منزل خاص',
  hotel: 'فندق',
  resort: 'منتجع',
  rooftop: 'سطح / روف',
  spa: 'جاكوزي / سبا',
  commercial: 'مسبح تجاري',
  other: 'أخرى',
};

export const CONSTRUCTION_LABELS: Record<QuoteInput['construction'], string> = {
  concrete: 'خرسانة مسلحة',
  fiberglass: 'فيبرجلاس',
  liner: 'بانل + لينر',
};

export const FINISH_LABELS: Record<QuoteInput['finish'], string> = {
  standard: 'سيراميك / بورسلين اقتصادي',
  premium: 'بورسلين / سيراميك مميز',
  mosaic: 'موزاييك',
};

export const EQUIPMENT_LABELS: Record<QuoteInput['equipmentTier'], string> = {
  economy: 'اقتصادي',
  standard: 'قياسي',
  premium: 'متقدم',
};

export const CIRCULATION_LABELS: Record<QuoteInput['circulationSystem'], string> = {
  skimmer: 'سكيمر',
  overflow: 'أوفرفلو (حافة متدفقة)',
};

export const HEATING_LABELS: Record<QuoteInput['heatingType'], string> = {
  none: 'بدون تسخين',
  electric: 'سخان كهربائي',
  heat_pump: 'هيت بامب',
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function finishRate(pricing: QuotePricing, finish: QuoteInput['finish']): number {
  if (finish === 'premium') return pricing.rates.tilingPremiumPerM2;
  if (finish === 'mosaic') return pricing.rates.tilingMosaicPerM2;
  return pricing.rates.tilingStandardPerM2;
}

function tierPrice(
  block: { pumpEconomy: number; pumpStandard: number; pumpPremium: number },
  tier: QuoteInput['equipmentTier']
): number {
  if (tier === 'economy') return block.pumpEconomy;
  if (tier === 'premium') return block.pumpPremium;
  return block.pumpStandard;
}

/**
 * يحسب المقاسات والكميات وعرض السعر.
 * إذا كانت الأسعار غير مفعّلة أو ناقصة، يرجع الكميات فقط مع priced=false.
 */
export function calculateQuote(input: QuoteInput, pricing: QuotePricing): QuoteResult {
  const length = Math.min(Math.max(input.length || 0, 0), 100);
  const width = Math.min(Math.max(input.width || 0, 0), 100);
  const shallow = Math.min(Math.max(input.shallowDepth || 0, 0), 10);
  const deep = Math.min(Math.max(input.deepDepth || 0, 0), 10);
  const depthFrom = Math.min(shallow, deep);
  const depthTo = Math.max(shallow, deep);
  const avgDepth = (depthFrom + depthTo) / 2 || 0;

  const waterSurface = length * width;
  const perimeter = 2 * (length + width);
  const wallSurface = perimeter * avgDepth;
  const totalSurface = waterSurface + wallSurface;
  const volume = waterSurface * avgDepth;

  // الاستخدامات عالية الحمل (فنادق/منتجعات/تجاري/سبا) تحتاج تدويراً أسرع للمياه
  const highUse =
    input.usage === 'hotel' ||
    input.usage === 'resort' ||
    input.usage === 'commercial' ||
    input.usage === 'spa';
  const turnoverHours = highUse ? 4 : 6;
  const requiredFlow = turnoverHours > 0 ? volume / turnoverHours : 0;
  const pumpCount = Math.min(4, Math.max(1, Math.ceil(requiredFlow / 40)));
  const filterCount = pumpCount;
  const skimmerCount = volume > 0 ? Math.max(2, Math.ceil(volume / 50)) : 0;
  const mainDrainCount = volume > 0 ? (volume > 80 ? 2 : 1) : 0;
  const returnCount = waterSurface > 0 ? Math.max(2, Math.ceil(waterSurface / 15)) : 0;
  const lightCount = waterSurface > 0 ? Math.max(2, Math.ceil(waterSurface / 20)) : 0;
  const balanceTankVolume = Math.round(volume * 0.1 * 10) / 10;
  // تقدير واقعي لقدرة التسخين: ~0.3 kW لكل م³ + مساهمة بسيطة من مساحة السطح
  const suggestedHeaterKw = volume > 0 ? Math.ceil(volume * 0.3 + waterSurface * 0.05) : 0;

  const lines: QuoteLine[] = [];
  const add = (
    key: string,
    category: QuoteLineCategory,
    label: string,
    qty: number,
    unit: string,
    unitPrice: number
  ) => {
    if (!Number.isFinite(qty) || qty <= 0) return;
    const price = Math.max(0, Number.isFinite(unitPrice) ? unitPrice : 0);
    // نستخدم الكمية المعروضة (مقرّبة لخانة واحدة) حتى يطابق الإجمالي ما يراه العميل
    const displayQty = round1(qty);
    const displayPrice = Math.round(price);
    lines.push({
      key,
      category,
      label,
      qty: displayQty,
      unit,
      unitPrice: displayPrice,
      total: Math.round(displayQty * displayPrice),
    });
  };

  const addEquipment = () => {
    const eq = pricing.equipment;
    if (volume <= 0) return;

    add(
      'pump',
      'equipment',
      `مضخة فلترة (${pumpCount} × ${EQUIPMENT_LABELS[input.equipmentTier]})`,
      pumpCount,
      'عدد',
      tierPrice(eq, input.equipmentTier)
    );
    add(
      'filter',
      'equipment',
      `فلتر رملي (${filterCount} × ${EQUIPMENT_LABELS[input.equipmentTier]})`,
      filterCount,
      'عدد',
      tierPrice(
        {
          pumpEconomy: eq.filterEconomy,
          pumpStandard: eq.filterStandard,
          pumpPremium: eq.filterPremium,
        },
        input.equipmentTier
      )
    );
    add(
      'panel',
      'equipment',
      `لوحة تحكم وتشغيل (${EQUIPMENT_LABELS[input.equipmentTier]})`,
      pumpCount,
      'عدد',
      tierPrice(
        {
          pumpEconomy: eq.panelEconomy,
          pumpStandard: eq.panelStandard,
          pumpPremium: eq.panelPremium,
        },
        input.equipmentTier
      )
    );
    if (input.circulationSystem === 'skimmer') {
      add('skimmer', 'equipment', 'سكيمر سطح', skimmerCount, 'عدد', eq.skimmer);
    }
    add('main-drain', 'equipment', 'مصرف رئيسي', mainDrainCount, 'عدد', eq.mainDrain);
    add('return', 'equipment', 'فتحة رجوع مياه', returnCount, 'عدد', eq.returnInlet);
    add('light', 'equipment', 'كشاف ليد مائي', lightCount, 'عدد', eq.light);

    if (input.addons.saltSystem) add('salt', 'equipment', 'نظام كلور بالملح', 1, 'نظام', eq.saltSystem);
    if (input.heatingType === 'electric' && input.heaterCapacityKw > 0) {
      add('heater', 'equipment', `سخان كهربائي (${formatQty(input.heaterCapacityKw)} kW)`, input.heaterCapacityKw, 'kW', eq.heaterPerKw);
    }
    if (input.heatingType === 'heat_pump' && input.heaterCapacityKw > 0) {
      add('heat-pump', 'equipment', `هيت بامب (${formatQty(input.heaterCapacityKw)} kW)`, input.heaterCapacityKw, 'kW', eq.heatPumpPerKw);
    }
    if (input.addons.cover && waterSurface > 0) add('cover', 'equipment', 'غطاء مسبح', waterSurface, 'م²', eq.coverPerM2);
    if (input.addons.robot) add('robot', 'equipment', 'روبوت تنظيف', 1, 'عدد', eq.robotCleaner);
    if (input.addons.ladder) add('ladder', 'equipment', 'سلم ستانلس', 1, 'عدد', eq.ladder);
  };

  const addInstallation = () => {
    const equipmentSubtotal = lines
      .filter((l) => l.category === 'equipment')
      .reduce((sum, l) => sum + l.total, 0);
    const percent = pricing.equipment.installationPercent;
    if (equipmentSubtotal > 0 && percent > 0) {
      add('installation', 'equipment', 'تركيب وتشغيل المعدات', 1, 'مقطوع', Math.round((equipmentSubtotal * percent) / 100));
    }
  };

  const addExtras = (includeDesign: boolean, includePermit: boolean) => {
    if (includeDesign && input.addons.design && pricing.extras.designFee > 0) {
      add('design', 'extras', 'تصميم هندسي وتفاصيل تنفيذية', 1, 'مقطوع', pricing.extras.designFee);
    }
    if (includePermit && input.addons.permit && pricing.extras.permitFee > 0) {
      add('permit', 'extras', 'رسوم وتراخيص', 1, 'مقطوع', pricing.extras.permitFee);
    }
    if (input.addons.jacuzzi) add('jacuzzi', 'extras', 'جاكوزي / منطقة سبا', 1, 'عدد', pricing.extras.jacuzzi);
    if (input.addons.waterFeature) add('water-feature', 'extras', 'شلال / عنصر مائي', 1, 'عدد', pricing.extras.waterFeature);
    if (input.addons.slide) add('slide', 'extras', 'زحليقة مائية', 1, 'عدد', pricing.extras.slide);
    if (pricing.extras.mobilisation > 0) {
      add('mobilisation', 'extras', 'تجهيز الموقع ونقل المعدات', 1, 'مقطوع', pricing.extras.mobilisation);
    }
  };

  if (input.serviceType === 'maintenance') {
    const monthly = pricing.maintenance.monthlyBase + pricing.maintenance.monthlyPerM3 * volume;
    add('maintenance', 'maintenance', 'عقد صيانة دورية شهري', Math.max(1, input.maintenanceMonths), 'شهر', monthly);
  } else if (input.serviceType === 'equipment') {
    addEquipment();
    addInstallation();
  } else if (input.serviceType === 'renovation') {
    add('waterproofing', 'structure', 'عزل مائي', totalSurface + perimeter * 0.3, 'م²', pricing.rates.waterproofingPerM2);
    add('plaster', 'structure', 'محارة وتجهيز الأسطح', totalSurface, 'م²', pricing.rates.plasterPerM2);
    add('tiling', 'finishing', `تشطيب ${FINISH_LABELS[input.finish]}`, totalSurface + perimeter * 0.3, 'م²', finishRate(pricing, input.finish));
    add('coping', 'finishing', 'حجر/بلاط الحافة', perimeter, 'م.ط', pricing.rates.copingPerML);
    if (input.deckWidth > 0) add('deck', 'finishing', 'أرضية حول المسبح', perimeter * input.deckWidth, 'م²', pricing.rates.deckPerM2);
    if (input.fenceLength > 0) add('fence', 'extras', 'سور حماية', input.fenceLength, 'م.ط', pricing.rates.fencePerML);
    if (input.circulationSystem === 'overflow') {
      add('overflow-channel', 'structure', 'خرسانة مجرى أوفرفلو بجوار الحمام', perimeter, 'م.ط', pricing.rates.overflowChannelPerML);
      add('overflow-piping', 'structure', 'مواسير وشبكات صرف إضافية (أوفرفلو)', 1, 'مقطوع', pricing.rates.overflowPipingLump);
      add('overflow-extra', 'structure', 'أعمال خرسانية وعزل إضافية للأوفرفلو', perimeter * 0.5, 'م²', pricing.rates.overflowExtraStructurePerM2);
      add('overflow-edge', 'finishing', 'تشطيب حافة/بلاط إضافي للأوفرفلو', perimeter, 'م.ط', pricing.rates.overflowEdgeFinishPerML);
      add('balance-tank', 'structure', `خزان توازن (10% من حجم المياه ≈ ${formatQty(balanceTankVolume)} م³)`, 1, 'مقطوع', pricing.rates.balanceTankInstallLump);
    }
    if (input.addons.replaceEquipment) {
      addEquipment();
      addInstallation();
    }
    if (input.addons.demolitionRepair) add('demo-repair', 'extras', 'تكسير وترميم', 1, 'مقطوع', pricing.rates.demolitionRepairLump);
    addExtras(true, false);
  } else {
    // new_pool
    if (input.construction === 'concrete') {
      const excavationQty = (length + 1) * (width + 1) * (avgDepth + 0.35);
      const concreteQty = waterSurface * 0.25 + perimeter * avgDepth * 0.25;
      add('excavation', 'earthworks', 'حفر وردم', excavationQty, 'م³', pricing.rates.excavationPerM3);
      add('disposal', 'earthworks', 'نقل مخلفات', excavationQty, 'م³', pricing.rates.disposalPerM3);
      add('concrete', 'structure', 'خرسانة مسلحة', concreteQty, 'م³', pricing.rates.concretePerM3);
      add('waterproofing', 'structure', 'عزل مائي', totalSurface + perimeter * 0.3, 'م²', pricing.rates.waterproofingPerM2);
      add('plaster', 'structure', 'محارة وتجهيز الأسطح', totalSurface, 'م²', pricing.rates.plasterPerM2);
    } else if (input.construction === 'fiberglass') {
      add('shell', 'structure', 'هيكل فيبرجلاس جاهز', waterSurface, 'م²', pricing.rates.fiberglassPerM2);
    } else {
      add('shell', 'structure', 'بانل + لينر', totalSurface, 'م²', pricing.rates.linerPerM2);
    }

    add('tiling', 'finishing', `تشطيب ${FINISH_LABELS[input.finish]}`, totalSurface + perimeter * 0.3, 'م²', finishRate(pricing, input.finish));
    add('coping', 'finishing', 'حجر/بلاط الحافة', perimeter, 'م.ط', pricing.rates.copingPerML);
    if (input.deckWidth > 0) add('deck', 'finishing', 'أرضية حول المسبح', perimeter * input.deckWidth, 'م²', pricing.rates.deckPerM2);
    if (input.fenceLength > 0) add('fence', 'extras', 'سور حماية', input.fenceLength, 'م.ط', pricing.rates.fencePerML);
    if (input.circulationSystem === 'overflow') {
      add('overflow-channel', 'structure', 'خرسانة مجرى أوفرفلو بجوار الحمام', perimeter, 'م.ط', pricing.rates.overflowChannelPerML);
      add('overflow-piping', 'structure', 'مواسير وشبكات صرف إضافية (أوفرفلو)', 1, 'مقطوع', pricing.rates.overflowPipingLump);
      add('overflow-extra', 'structure', 'أعمال خرسانية وعزل إضافية للأوفرفلو', perimeter * 0.5, 'م²', pricing.rates.overflowExtraStructurePerM2);
      add('overflow-edge', 'finishing', 'تشطيب حافة/بلاط إضافي للأوفرفلو', perimeter, 'م.ط', pricing.rates.overflowEdgeFinishPerML);
      add('balance-tank', 'structure', `خزان توازن (10% من حجم المياه ≈ ${formatQty(balanceTankVolume)} م³)`, 1, 'مقطوع', pricing.rates.balanceTankInstallLump);
    }

    addEquipment();
    addInstallation();
    if (input.addons.demolitionRepair) add('demo-repair', 'extras', 'تكسير وترميم', 1, 'مقطوع', pricing.rates.demolitionRepairLump);
    addExtras(true, true);
  }

  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
  const contingency = Math.round((subtotal * pricing.contingencyPercent) / 100);
  const vat = Math.round(((subtotal + contingency) * pricing.vatPercent) / 100);
  const total = subtotal + contingency + vat;
  const totalLow = Math.round(total * (1 - pricing.rangeLowPercent / 100));
  const totalHigh = Math.round(total * (1 + pricing.rangeHighPercent / 100));

  const missing = Array.from(
    new Set(lines.filter((line) => line.unitPrice <= 0).map((line) => line.label))
  );
  const priced = pricing.enabled && lines.length > 0 && missing.length === 0;

  return {
    metrics: {
      volume: round1(volume),
      waterSurface: round1(waterSurface),
      wallSurface: round1(wallSurface),
      totalSurface: round1(totalSurface),
      perimeter: round1(perimeter),
      avgDepth: round1(avgDepth),
      turnoverHours,
      requiredFlow: round1(requiredFlow),
      pumpCount,
      filterCount,
      skimmerCount,
      mainDrainCount,
      returnCount,
      lightCount,
      balanceTankVolume,
      suggestedHeaterKw,
    },
    lines,
    subtotal,
    contingency,
    vat,
    total,
    totalLow,
    totalHigh,
    priced,
    enabled: pricing.enabled,
    missing,
    maintenanceMonthly: Math.round(pricing.maintenance.monthlyBase + pricing.maintenance.monthlyPerM3 * volume),
  };
}

/** أسماء البنود المعروضة في الملخص ورسالة واتساب */
export function serviceLabel(service: QuoteServiceType): string {
  return SERVICE_LABELS[service];
}

/** تنسيق رقم بالجنيه المصري */
export function formatEGP(value: number): string {
  const n = Number.isFinite(value) ? Math.round(value) : 0;
  return `${new Intl.NumberFormat('en-US').format(n)} ج.م`;
}

/** تنسيق كمية بدون كسور زائدة */
export function formatQty(value: number): string {
  const n = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(n);
}
