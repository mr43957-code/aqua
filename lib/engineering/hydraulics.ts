// lib/engineering/hydraulics.ts
// التصميم الهيدروليكي: زمن التدوير، التدفقات، السكيمرات، المصارف، خزان الموازنة.

import type {
  BalanceTankResult,
  DesignValue,
  EngineeringWarning,
  GeometryResult,
  HydraulicInput,
  HydraulicResult,
  PoolSystem,
  PoolUsage,
  Severity,
} from './types.ts';
import { round } from './geometry.ts';

export const SYSTEM_LABELS: Record<PoolSystem, string> = {
  skimmer: 'سكيمر (Skimmer)',
  overflow: 'أوفرفلو (Overflow)',
  infinity: 'إنفينيتي (Infinity)',
  indoor: 'مسبح داخلي (Indoor)',
  outdoor: 'مسبح خارجي (Outdoor)',
  heated: 'مسبح مُسخَّن (Heated)',
  cold_plunge: 'Cold Plunge',
  children: 'مسبح أطفال',
  spa: 'جاكوزي / سبا',
  competition: 'مسبح مسابقات',
  training: 'مسبح تدريب',
  multi_level: 'متعدد المناسيب',
  freeform: 'شكل حر (Freeform)',
  beach_entry: 'شاطئ مائي (Beach Entry)',
  balance_tank: 'خزان موازنة (Balance Tank)',
  water_features: 'عناصر مائية منفصلة',
};

/**
 * زمن تدوير مقترح (ساعات) كنقطة بداية تصميمية وليس اقتباسًا معياريًا.
 * يجب تأكيده من الكود المعتمد/الجهة المختصة ومن بيانات المعدات.
 */
export function recommendedTurnoverHours(system: PoolSystem, usage: PoolUsage): number {
  const bySystem: Record<PoolSystem, number> = {
    skimmer: 8,
    overflow: 6,
    infinity: 6,
    indoor: 6,
    outdoor: 8,
    heated: 6,
    cold_plunge: 4,
    children: 2,
    spa: 1,
    competition: 6,
    training: 6,
    multi_level: 6,
    freeform: 8,
    beach_entry: 6,
    balance_tank: 6,
    water_features: 6,
  };
  let hours = bySystem[system] ?? 8;
  if (usage === 'commercial' || usage === 'recreational') hours = Math.min(hours, 6);
  if (usage === 'therapeutic') hours = Math.min(hours, 4);
  return hours;
}

function warn(
  warnings: EngineeringWarning[],
  id: string,
  severity: Severity,
  message: string,
  basis?: string
): void {
  warnings.push({ id, section: 'hydraulics', severity, message, basis });
}

export interface HydraulicsOptions {
  backwashVolumeM3?: number;
  peakBathers?: number;
  usage?: PoolUsage;
}

export function calculateHydraulics(
  input: HydraulicInput,
  geometry: GeometryResult,
  options: HydraulicsOptions = {}
): HydraulicResult {
  const warnings: EngineeringWarning[] = [];
  const values: DesignValue[] = [];

  const volume = geometry.volumeM3;
  const surface = geometry.waterSurfaceM2;
  const recommended = recommendedTurnoverHours(input.system, options.usage ?? 'residential');
  const turnover = input.turnoverHours > 0 ? input.turnoverHours : recommended;
  const baseFlow = turnover > 0 ? volume / turnover : 0;
  const reserveFlow = baseFlow * (Math.max(0, input.flowReservePercent) / 100);
  const designFlow = baseFlow + reserveFlow;

  const mainShare = Math.min(100, Math.max(0, input.mainDrainSharePercent));
  const skimmerShare = Math.min(100, Math.max(0, input.skimmerSharePercent));
  if (Math.abs(mainShare + skimmerShare - 100) > 0.5) {
    warn(
      warnings,
      'hyd-share',
      'high',
      `مجموع نسب توزيع التدفق (${mainShare}% + ${skimmerShare}%) لا يساوي 100%. عدّل النسب قبل اعتماد التصميم.`
    );
  }

  const mainFlow = designFlow * (mainShare / 100);
  const skimmerFlow = designFlow * (skimmerShare / 100);

  let skimmerCount = 0;
  if (skimmerFlow > 0) {
    if (input.skimmerUnitFlowM3h <= 0 && input.skimmerMaxAreaPerUnitM2 <= 0) {
      warn(warnings, 'hyd-skimmer-data', 'high', 'لا توجد سعة سكيمر من الكتالوج ولا مساحة تغطية. تعذّر حساب عدد السكيمرات.');
    } else {
      const byFlow = input.skimmerUnitFlowM3h > 0 ? Math.ceil(skimmerFlow / input.skimmerUnitFlowM3h) : 0;
      const byArea = input.skimmerMaxAreaPerUnitM2 > 0 ? Math.ceil(surface / input.skimmerMaxAreaPerUnitM2) : 0;
      skimmerCount = Math.max(1, byFlow, byArea);
    }
  }
  const skimmerFlowEach = skimmerCount > 0 ? skimmerFlow / skimmerCount : 0;

  let mainDrainCount = 0;
  if (mainFlow > 0) {
    if (input.mainDrainMaxFlowM3h <= 0) {
      warn(warnings, 'hyd-drain-data', 'high', 'لا توجد سعة تصريف قصوى للغطاء من الكتالوج. عدد المصارف الرئيسية غير مؤكد.');
      mainDrainCount = 1;
    } else {
      mainDrainCount = Math.max(1, Math.ceil(mainFlow / input.mainDrainMaxFlowM3h));
    }
  }
  if (mainDrainCount === 1) {
    warn(
      warnings,
      'hyd-single-drain',
      'high',
      'مخرج سحب رئيسي واحد. تحقق من متطلبات الحماية من الانحشار؛ المعايير غالبًا تتطلب مخرجين على الأقل أو غطاء معتمدًا يمنع الانحشار.',
      'ISPSC/ANSI-APSP suction entrapment provisions — verify adopted edition'
    );
  }
  const mainDrainFlowEach = mainDrainCount > 0 ? mainFlow / mainDrainCount : 0;

  const returnCount = designFlow > 0 ? Math.max(2, Math.ceil(designFlow / Math.max(1, input.returnsPerFlowM3h))) : 0;

  const overflowSystem =
    input.system === 'overflow' ||
    input.system === 'infinity' ||
    input.system === 'balance_tank' ||
    input.system === 'water_features';
  const overflowEdgeLength = overflowSystem ? geometry.perimeterM : 0;

  let balanceTank: BalanceTankResult | null = null;
  if (input.balanceTankEnabled || overflowSystem) {
    const operating = designFlow * (Math.max(0, input.balanceTankBufferMinutes) / 60);
    const displacement = Math.max(0, input.displacementPerBatherM3) * Math.max(0, options.peakBathers ?? 0);
    const surge = surface * (Math.max(0, input.surgeDepthMm) / 1000);
    const backwash = Math.max(0, options.backwashVolumeM3 ?? input.backwashWaterM3);
    const dead = surface * (Math.max(0, input.balanceTankDeadDepthMm) / 1000);
    const subtotal = operating + displacement + surge + backwash + dead;
    const reserve = subtotal * (Math.max(0, input.balanceTankReservePercent) / 100);
    const total = subtotal + reserve;
    balanceTank = {
      operatingM3: round(operating, 2),
      displacementM3: round(displacement, 2),
      surgeM3: round(surge, 2),
      backwashM3: round(backwash, 2),
      deadM3: round(dead, 2),
      reserveM3: round(reserve, 2),
      totalM3: round(total, 2),
    };
    if (total <= 0) {
      warn(warnings, 'hyd-balance-zero', 'high', 'حجم خزان الموازنة صفر. راجع مكونات الطلب.');
    }
  } else if (overflowSystem) {
    warn(warnings, 'hyd-balance-missing', 'high', 'نظام أوفرفلو بدون خزان موازنة. يجب حساب سعة الخزان من مكونات الطلب.');
  }

  if (turnover <= 0) {
    warn(warnings, 'hyd-turnover', 'critical', 'زمن التدوير صفر. لا يمكن حساب التدفق.');
  }
  if (volume <= 0) {
    warn(warnings, 'hyd-volume', 'critical', 'حجم المياه صفر. أكمل بيانات الهندسة أولاً.');
  }
  if (input.system === 'spa' && turnover > 2) {
    warn(warnings, 'hyd-spa-turnover', 'medium', 'زمن التدوير للسبا أطول من المعتاد. راجع متطلبات السبا والجهة المختصة.');
  }

  const flows = [
    { key: 'main-drain', label: 'خطوط السحب الرئيسية (Main Drains)', flowM3h: round(mainFlow), note: `${mainShare}% من التدفق التصميمي` },
    { key: 'skimmer', label: input.system === 'overflow' || input.system === 'infinity' ? 'مجرى الأوفرفلو / الحافة' : 'السكيمرات', flowM3h: round(skimmerFlow), note: `${skimmerShare}% من التدفق التصميمي` },
    { key: 'returns', label: 'خطوط الرجوع (Returns)', flowM3h: round(designFlow), note: 'تدفق الفلترة الكامل موزع على فتحات الرجوع' },
  ];

  const push = (key: string, label: string, value: number | string, unit: string, provenance: DesignValue['provenance'], formula?: string, note?: string) => {
    values.push({ key, label, value, unit, provenance, formula, note });
  };

  push('turnover', 'زمن التدوير المستخدم', round(turnover, 2), 'h', input.turnoverHours > 0 ? 'input' : 'default', 'T', input.turnoverHours > 0 ? 'مدخل من المستخدم' : `قيمة افتراضية مقترحة (${recommended} h) — تحتاج تأكيدًا`);
  push('baseFlow', 'التدفق الأساسي', round(baseFlow), 'm³/h', 'computed', 'Q = V / T');
  push('reserveFlow', 'تدفق الاحتياطي', round(reserveFlow), 'm³/h', 'computed', `Q × ${input.flowReservePercent}%`);
  push('designFlow', 'التدفق التصميمي', round(designFlow), 'm³/h', 'computed', 'Q_design = Q_base + Q_reserve');
  push('designFlowLps', 'التدفق التصميمي', round(designFlow / 3.6, 2), 'L/s', 'computed', '1 m³/h = 0.2778 L/s');
  push('skimmerCount', 'عدد السكيمرات', skimmerCount, 'عدد', 'computed', 'N = max(⌈Q_skimmer/Q_unit⌉, ⌈A/A_unit⌉)');
  push('mainDrainCount', 'عدد المصارف الرئيسية', mainDrainCount, 'عدد', 'computed', 'N = ⌈Q_main / Q_outlet,max⌉');
  push('returnCount', 'عدد فتحات الرجوع', returnCount, 'عدد', 'computed', 'N = max(2, ⌈Q_design / Q_return⌉)');
  if (overflowEdgeLength > 0) push('overflowEdge', 'طول حافة الأوفرفلو', round(overflowEdgeLength), 'm', 'computed', 'محيط المسبح');
  if (balanceTank) {
    push('balanceTankTotal', 'سعة خزان الموازنة', balanceTank.totalM3, 'm³', 'computed', 'Σ (تشغيل + إزاحة + اندفاع + غسيل + ميت + احتياطي)');
  }

  return {
    recommendedTurnoverHours: recommended,
    turnoverHours: round(turnover, 2),
    designFlowM3h: round(designFlow, 2),
    designFlowLps: round(designFlow / 3.6, 2),
    baseFlowM3h: round(baseFlow, 2),
    reserveFlowM3h: round(reserveFlow, 2),
    flows,
    skimmerCount,
    mainDrainCount,
    returnCount,
    overflowEdgeLengthM: round(overflowEdgeLength, 2),
    mainDrainFlowEachM3h: round(mainDrainFlowEach, 2),
    skimmerFlowEachM3h: round(skimmerFlowEach, 2),
    balanceTank,
    values,
    warnings,
  };
}
