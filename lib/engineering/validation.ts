// lib/engineering/validation.ts
// محرك التحقق: يجمع تنبيهات الوحدات ويضيف فحوصًا متقاطعة ويحدد الجاهزية.

import type {
  BoqResult,
  ChemistryResult,
  CivilResult,
  ElectricalResult,
  EngineeringInput,
  EngineeringWarning,
  FilterResult,
  GeometryResult,
  HeatingResult,
  HydraulicResult,
  PumpResult,
  Readiness,
  Severity,
  TdhResult,
} from './types.ts';
import { pipeWarnings } from './pipes.ts';
import type { PipeResult } from './types.ts';

export interface ValidationContext {
  geometry: GeometryResult;
  hydraulics: HydraulicResult;
  pipes: PipeResult[];
  tdh: TdhResult;
  pump: PumpResult;
  filter: FilterResult;
  chemistry: ChemistryResult;
  heating: HeatingResult;
  electrical: ElectricalResult;
  civil: CivilResult;
  boq: BoqResult;
}

function add(
  out: EngineeringWarning[],
  id: string,
  section: string,
  severity: Severity,
  message: string,
  basis?: string
): void {
  out.push({ id, section, severity, message, basis });
}

export function validateProject(input: EngineeringInput, ctx: ValidationContext): { warnings: EngineeringWarning[]; readiness: Readiness } {
  const out: EngineeringWarning[] = [];

  for (const w of [
    ...ctx.geometry.warnings,
    ...ctx.hydraulics.warnings,
    ...pipeWarnings(ctx.pipes).map((w) => ({ ...w, section: 'pipes' })),
    ...ctx.pump.warnings,
    ...ctx.filter.warnings,
    ...ctx.chemistry.warnings,
    ...ctx.heating.warnings,
    ...ctx.electrical.warnings,
    ...ctx.civil.warnings,
  ]) {
    out.push(w);
  }

  if (ctx.filter.maxFlowCapacityM3h > 0 && ctx.filter.maxFlowCapacityM3h + 1e-6 < ctx.hydraulics.designFlowM3h) {
    add(
      out,
      'x-filter-capacity',
      'cross-check',
      'critical',
      `قدرة الفلاتر (${ctx.filter.maxFlowCapacityM3h} m³/h) أقل من التدفق التصميمي (${ctx.hydraulics.designFlowM3h} m³/h).`
    );
  }
  if (ctx.tdh.filtrationTdhM <= 0) {
    add(out, 'x-tdh-zero', 'cross-check', 'high', 'TDH للفلترة صفر أو غير محسوب. راجع أطوال المواسير والفواقد.');
  }
  if (ctx.pump.curveAvailable && ctx.pump.operatingPoint && Math.abs(ctx.pump.operatingPoint.headM - ctx.tdh.filtrationTdhM) > 0.5) {
    add(
      out,
      'x-pump-head',
      'cross-check',
      'medium',
      `رفع نقطة التشغيل (${ctx.pump.operatingPoint.headM} m) يختلف عن TDH المحسوب (${ctx.tdh.filtrationTdhM} m). راجع منحنى النظام.`
    );
  }
  if (input.heating.heaterType !== 'none' && !ctx.heating.heaterAdequate && ctx.heating.requiredHeaterKw > 0) {
    add(out, 'x-heater', 'cross-check', 'high', 'قدرة السخان المركبة لا تكفي زمن التسخين مع الفقد الحراري المحسوب.');
  }
  if (input.hydraulics.turnoverHours <= 0) {
    add(out, 'x-turnover-default', 'cross-check', 'medium', 'زمن التدوير المستخدم قيمة افتراضية. ثبّته حسب الكود/الجهة المختصة.');
  }
  if (input.filter.filtrationRateM3hM2 > 0 && input.filter.unitFilterAreaM2 <= 0) {
    add(out, 'x-filter-catalog', 'cross-check', 'medium', 'بيانات الفلتر غير مربوطة بكتالوج مصنع (مساحة/أقصى تدفق).');
  }
  if (!input.pump.curve.length && !input.pump.selectedPumpId) {
    add(out, 'x-pump-curve', 'cross-check', 'critical', 'لا يوجد منحنى مضخة فعلي ولا موديل مختار من الكتالوج.');
  }
  if (ctx.boq.unpricedCount > 0) {
    add(
      out,
      'x-boq-unpriced',
      'cross-check',
      'high',
      `${ctx.boq.unpricedCount} بندًا في BOQ بلا سعر موثوق. لا تعرض إجمالًا نهائيًا قبل التسعير.`
    );
  }
  if (!input.pricing.enabled) {
    add(out, 'x-pricing-disabled', 'cross-check', 'medium', 'التسعير غير مفعّل في إعدادات الأسعار. النتائج المالية غير معتمدة.');
  }
  if (input.pricing.priceBook.length === 0) {
    add(out, 'x-pricebook-empty', 'cross-check', 'medium', 'كتاب الأسعار فارغ. أضف أسعارًا موثقة بتاريخ ومصدر.');
  }
  if (ctx.boq.completenessPercent < 100) {
    add(out, 'x-boq-complete', 'cross-check', 'medium', `اكتمال التسعير ${ctx.boq.completenessPercent}% فقط.`);
  }
  if (input.civil.construction === 'concrete' && ctx.civil.rebarTotalKg <= 0) {
    add(out, 'x-rebar-zero', 'cross-check', 'critical', 'الخرسانة المسلحة بلا حديد تسليح محسوب. راجع تفاصيل التسليح.');
  }
  if (ctx.heating.totalLossKw <= 0) {
    add(out, 'x-heat-loss', 'cross-check', 'medium', 'الفقد الحراري صفر/غير محسوب. راجع بيانات الطقس والسطح.');
  }
  if (ctx.pump.electricPowerKw > 0 && input.electrical.powerFactor <= 0) {
    add(out, 'x-pf', 'cross-check', 'high', 'لا يمكن حساب التيار بدون معامل قدرة.');
  }

  // إزالة التكرار مع الاحتفاظ بأشد تكرار
  const rank: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  const map = new Map<string, EngineeringWarning>();
  for (const w of out) {
    const prev = map.get(w.id);
    if (!prev || rank[w.severity] < rank[prev.severity]) map.set(w.id, w);
  }
  const warnings = [...map.values()].sort((a, b) => rank[a.severity] - rank[b.severity]);

  const checks = [
    ctx.geometry.volumeM3 > 0,
    ctx.geometry.waterSurfaceM2 > 0,
    ctx.hydraulics.designFlowM3h > 0,
    ctx.pipes.length > 0 && ctx.pipes.every((p) => p.input.internalDiameterMm > 0),
    ctx.pump.curveAvailable,
    ctx.pump.electricPowerKw > 0,
    input.filter.filtrationRateM3hM2 > 0,
    ctx.chemistry.quality.some((q) => q.key === 'ph' && q.status !== 'unknown'),
    input.heating.heaterType === 'none' || ctx.heating.installedHeaterKw > 0,
    input.electrical.voltage > 0 && input.electrical.powerFactor > 0,
    ctx.civil.totalConcreteM3 > 0 || input.civil.construction !== 'concrete',
    ctx.boq.completenessPercent >= 100,
  ];
  const completionPercent = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const w of warnings) counts[w.severity]++;

  return {
    warnings,
    readiness: {
      canApprove: counts.critical === 0,
      completionPercent,
      ...counts,
    },
  };
}
