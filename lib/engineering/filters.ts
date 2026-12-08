// lib/engineering/filters.ts
// حساب مساحة الترشيح وعدد الوحدات والوسائط والغسيل العكسي.

import type { DesignValue, EngineeringWarning, FilterInput, FilterResult, FilterMedia, Severity } from './types.ts';
import { round } from './geometry.ts';

export const FILTER_LABELS: Record<FilterMedia, string> = {
  sand: 'فلتر رملي (Sand)',
  glass: 'فلتر وسائط زجاجية (Glass)',
  cartridge: 'فلتر كارتريدج (Cartridge)',
  de: 'فلتر DE',
};

function warn(warnings: EngineeringWarning[], id: string, severity: Severity, message: string, basis?: string): void {
  warnings.push({ id, section: 'filters', severity, message, basis });
}

export function calculateFilters(input: FilterInput, designFlowM3h: number): FilterResult {
  const warnings: EngineeringWarning[] = [];
  const values: DesignValue[] = [];

  const rate = Math.max(0, input.filtrationRateM3hM2);
  const requiredArea = rate > 0 ? designFlowM3h / rate : 0;

  let units = Math.max(1, Math.round(input.unitsOverride || 0));
  if (input.unitFilterAreaM2 > 0) {
    units = Math.max(units, Math.ceil(requiredArea / input.unitFilterAreaM2));
  }
  if (input.maxFlowPerUnitM3h > 0) {
    units = Math.max(units, Math.ceil(designFlowM3h / input.maxFlowPerUnitM3h));
  }
  if (units < 1) units = 1;

  const areaPerUnit =
    input.unitFilterAreaM2 > 0
      ? Math.max(input.unitFilterAreaM2, requiredArea / units)
      : requiredArea / units;
  const totalArea = areaPerUnit * units;
  const actualRate = totalArea > 0 ? designFlowM3h / totalArea : 0;
  const diameter = areaPerUnit > 0 ? Math.sqrt((4 * areaPerUnit) / Math.PI) : 0;

  const mediaApplicable = input.media === 'sand' || input.media === 'glass' || input.media === 'de';
  const mediaVolume = mediaApplicable ? totalArea * Math.max(0, input.mediaBedDepthM) : 0;
  const mediaMass = mediaVolume * Math.max(0, input.mediaBulkDensityKgM3);
  const backwashFlow = totalArea * Math.max(0, input.backwashRateM3hM2);
  const backwashWater = (backwashFlow * Math.max(0, input.backwashMinutes)) / 60;
  const maxFlowCapacity = totalArea * rate;

  if (designFlowM3h <= 0) {
    warn(warnings, 'filter-flow', 'critical', 'التدفق التصميمي صفر. لا يمكن حساب الفلتر.');
  }
  if (rate <= 0) {
    warn(warnings, 'filter-rate', 'critical', 'معدل الترشيح غير مدخل. خذه من كتالوج الفلتر أو المعيار المعتمد.');
  } else {
    warn(
      warnings,
      'filter-rate-source',
      'medium',
      `معدل الترشيح المستخدم ${rate} m³/h/m². تأكد أنه من كتالوج الفلتر/المعيار المعتمد وليس قيمة عامة.`
    );
  }
  if (input.unitFilterAreaM2 <= 0) {
    warn(warnings, 'filter-area', 'medium', 'مساحة الفلتر الواحد غير مدخلة من الكتالوج؛ عدد الوحدات مبني على المساحة المطلوبة فقط.');
  }
  if (input.maxFlowPerUnitM3h > 0 && designFlowM3h / units > input.maxFlowPerUnitM3h + 1e-9) {
    warn(warnings, 'filter-maxflow', 'critical', 'التدفق لكل فلتر يتجاوز أقصى تدفق مسموح من الكتالوج.');
  }
  if (mediaApplicable && input.mediaBedDepthM <= 0) {
    warn(warnings, 'filter-bed', 'high', 'عمق وسائط الترشيح غير مدخل؛ كمية الوسائط غير محسوبة.');
  }
  if (mediaApplicable && input.mediaBulkDensityKgM3 <= 0) {
    warn(warnings, 'filter-density', 'medium', 'كثافة الوسائط غير مدخلة؛ وزن الوسائط غير محسوب.');
  }
  if (backwashFlow <= 0) {
    warn(warnings, 'filter-backwash', 'high', 'معدل الغسيل العكسي غير مدخل؛ استهلاك المياه غير محسوب.');
  }
  if (input.operatingPressureBar <= 0) {
    warn(warnings, 'filter-pressure', 'low', 'ضغط التشغيل غير مدخل من الكتالوج.');
  }

  const push = (
    key: string,
    label: string,
    value: number | string,
    unit: string,
    provenance: DesignValue['provenance'],
    formula?: string,
    note?: string
  ) => values.push({ key, label, value, unit, provenance, formula, note });

  push('filterArea', 'مساحة الترشيح المطلوبة', round(requiredArea), 'm²', 'computed', 'A = Q / Filtration Rate');
  push('filterUnits', 'عدد وحدات الفلترة', units, 'عدد', input.unitFilterAreaM2 > 0 || input.maxFlowPerUnitM3h > 0 ? 'catalog' : 'computed');
  push('areaPerUnit', 'مساحة الفلتر الواحد', round(areaPerUnit), 'm²', 'computed');
  push('filterDiameter', 'القطر المكافئ للفلتر الواحد', round(diameter), 'm', 'computed', 'D = √(4A/π)');
  push('actualRate', 'معدل الترشيح الفعلي', round(actualRate), 'm³/h/m²', 'computed', 'Q / A_total');
  push('mediaVolume', 'حجم الوسائط', round(mediaVolume), 'm³', 'computed', 'A_total × bed depth');
  push('mediaMass', 'وزن الوسائط', round(mediaMass), 'kg', 'computed', 'V_media × bulk density');
  push('backwashFlow', 'تدفق الغسيل العكسي', round(backwashFlow), 'm³/h', 'computed', 'A_total × backwash rate');
  push('backwashWater', 'استهلاك الماء لكل غسيل', round(backwashWater), 'm³', 'computed', 'Q_backwash × t / 60');
  push('filterCapacity', 'أقصى تدفق للفلاتر', round(maxFlowCapacity), 'm³/h', 'computed', 'A_total × design rate');

  return {
    filterAreaM2: round(requiredArea),
    unitCount: units,
    areaPerUnitM2: round(areaPerUnit),
    diameterPerUnitM: round(diameter),
    mediaVolumeM3: round(mediaVolume),
    mediaMassKg: round(mediaMass),
    backwashFlowM3h: round(backwashFlow),
    backwashWaterPerCycleM3: round(backwashWater),
    actualFiltrationRateM3hM2: round(actualRate),
    maxFlowCapacityM3h: round(maxFlowCapacity),
    values,
    warnings,
  };
}
