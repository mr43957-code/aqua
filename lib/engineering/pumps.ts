// lib/engineering/pumps.ts
// اختيار المضخات: نقطة التشغيل على منحنى فعلي، القدرة، NPSH.

import type {
  DesignValue,
  EngineeringWarning,
  PumpCatalogEntry,
  PumpCurvePoint,
  PumpInput,
  PumpOperatingPoint,
  PumpResult,
  Severity,
} from './types.ts';
import { round } from './geometry.ts';

const G = 9.80665;

export function vaporPressureKpa(tempC: number): number {
  // Antoine (water, 1..100 °C) ثم تحويل mmHg → kPa
  const t = Math.min(100, Math.max(1, tempC));
  const mmHg = 10 ** (8.07131 - 1730.63 / (233.426 + t));
  return mmHg * 0.133322;
}

export function atmosphericPressureKpa(altitudeM: number): number {
  const z = Math.max(0, altitudeM);
  return 101.325 * Math.pow(1 - 2.25577e-5 * z, 5.25588);
}

function warn(warnings: EngineeringWarning[], id: string, severity: Severity, message: string, basis?: string): void {
  warnings.push({ id, section: 'pumps', severity, message, basis });
}

export function pumpHeadAt(curve: PumpCurvePoint[], flowM3h: number): number | null {
  const points = [...curve].filter((p) => Number.isFinite(p.qM3h) && Number.isFinite(p.headM)).sort((a, b) => a.qM3h - b.qM3h);
  if (points.length < 2) return null;
  if (flowM3h < points[0].qM3h || flowM3h > points[points.length - 1].qM3h) return null;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (flowM3h >= a.qM3h && flowM3h <= b.qM3h) {
      if (Math.abs(b.qM3h - a.qM3h) < 1e-9) return a.headM;
      const t = (flowM3h - a.qM3h) / (b.qM3h - a.qM3h);
      return a.headM + (b.headM - a.headM) * t;
    }
  }
  return null;
}

/** يقطع منحنى المضخة مع منحنى النظام H = H_static + k·Q². */
export function findOperatingPoint(
  curve: PumpCurvePoint[],
  staticHeadM: number,
  designFlowM3h: number,
  designHeadM: number
): PumpOperatingPoint | null {
  const points = [...curve].filter((p) => p.qM3h > 0 && p.headM > 0).sort((a, b) => a.qM3h - b.qM3h);
  if (points.length < 2 || designFlowM3h <= 0 || designHeadM <= 0) return null;
  const hs = Math.max(0, Math.min(staticHeadM, designHeadM - 0.1));
  const k = Math.max(1e-6, (designHeadM - hs) / (designFlowM3h * designFlowM3h));

  let best: PumpOperatingPoint | null = null;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (b.qM3h - a.qM3h < 1e-9) continue;
    const m = (b.headM - a.headM) / (b.qM3h - a.qM3h);
    const c0 = a.headM - m * a.qM3h;
    // k q² - m q + (hs - c0) = 0
    const A = k;
    const B = -m;
    const C = hs - c0;
    const disc = B * B - 4 * A * C;
    if (disc < 0) continue;
    const roots = [(-B + Math.sqrt(disc)) / (2 * A), (-B - Math.sqrt(disc)) / (2 * A)];
    for (const q of roots) {
      if (q >= a.qM3h - 1e-6 && q <= b.qM3h + 1e-6 && q > 0) {
        const h = hs + k * q * q;
        if (!best || q > best.flowM3h) best = { flowM3h: round(q, 2), headM: round(h, 2), onCurve: true };
      }
    }
  }
  return best;
}

function pumpHeadAtDesign(entry: PumpCatalogEntry, flowM3h: number): number | null {
  return pumpHeadAt(entry.curve, flowM3h);
}

export function selectPumpCatalog(
  catalog: PumpCatalogEntry[],
  designFlowM3h: number,
  designHeadM: number,
  npshaM: number,
  voltage: number,
  phases: 1 | 3
): { selected: PumpCatalogEntry | null; alternatives: PumpCatalogEntry[]; notes: string[] } {
  const notes: string[] = [];
  const viable: { entry: PumpCatalogEntry; margin: number }[] = [];

  for (const entry of catalog) {
    if (!entry.curve || entry.curve.length < 2) continue;
    if (entry.maxFlowM3h > 0 && entry.maxFlowM3h < designFlowM3h) continue;
    if (entry.shutoffHeadM > 0 && entry.shutoffHeadM < designHeadM) continue;
    if (entry.voltage > 0 && Math.abs(entry.voltage - voltage) > 1) continue;
    if (entry.phases && entry.phases !== phases) continue;
    const headAt = pumpHeadAtDesign(entry, designFlowM3h);
    if (headAt !== null && headAt < designHeadM) continue;
    if (entry.npshrM > 0 && entry.npshrM > npshaM) continue;
    const margin = headAt !== null ? headAt - designHeadM : 0;
    viable.push({ entry, margin });
  }

  viable.sort((a, b) => a.margin - b.margin || b.entry.pumpEfficiency - a.entry.pumpEfficiency);
  if (viable.length === 0) {
    notes.push('لا يوجد في كتالوج المضخات المُدخل موديل يحقق التدفق والرفع وNPSH والشروط الكهربائية.');
  }
  return {
    selected: viable[0]?.entry ?? null,
    alternatives: viable.slice(1, 4).map((v) => v.entry),
    notes,
  };
}

export function calculatePump(
  input: PumpInput,
  designFlowM3h: number,
  designHeadM: number,
  staticHeadM: number,
  waterTempC: number,
  altitudeM: number,
  voltage: number,
  phases: 1 | 3
): PumpResult {
  const warnings: EngineeringWarning[] = [];
  const values: DesignValue[] = [];

  let curve = [...input.curve];
  let selectedPump: PumpCatalogEntry | null = null;
  if (input.selectedPumpId) {
    selectedPump = input.catalog.find((p) => p.id === input.selectedPumpId) ?? null;
    if (selectedPump && curve.length < 2) curve = [...selectedPump.curve];
  }
  const curveAvailable = curve.length >= 2;

  if (!curveAvailable) {
    warn(warnings, 'pump-curve', 'critical', 'لا يوجد منحنى أداء فعلي للمضخة (نقطتان على الأقل). لا يمكن وصف المضخة بأنها مختارة هندسيًا.');
  }

  // فرق المنسوب يأتي من TDH المحسوب لكل وضع تشغيل، ولا يُفترض كنسبة من الرفع.
  const staticHead = Math.max(0, staticHeadM);
  const operatingPoint = curveAvailable ? findOperatingPoint(curve, staticHead, designFlowM3h, designHeadM) : null;
  if (curveAvailable && !operatingPoint) {
    warn(warnings, 'pump-operating', 'high', 'لا تتقاطع منحنى المضخة مع منحنى النظام داخل نطاق المنحنى المُدخل. راجع TDH أو المنحنى.');
  }

  const rho = Math.max(900, input.waterDensityKgM3 || 1000);
  const q = designFlowM3h / 3600;
  const hydraulicKw = designFlowM3h > 0 && designHeadM > 0 ? (rho * G * q * designHeadM) / 1000 : 0;
  const pumpEff = input.pumpEfficiency > 0 && input.pumpEfficiency < 1 ? input.pumpEfficiency : 0;
  const motorEff = input.motorEfficiency > 0 && input.motorEfficiency <= 1 ? input.motorEfficiency : 0;
  const shaftKw = pumpEff > 0 ? hydraulicKw / pumpEff : 0;
  const electricKw = pumpEff > 0 && motorEff > 0 ? hydraulicKw / (pumpEff * motorEff) : 0;

  if (pumpEff <= 0) {
    warn(warnings, 'pump-efficiency', 'high', 'كفاءة المضخة غير مدخلة. القدرة على العمود والكهربائية غير محسوبة.');
  }
  if (motorEff <= 0) {
    warn(warnings, 'motor-efficiency', 'high', 'كفاءة الموتور غير مدخلة. القدرة الكهربائية غير محسوبة.');
  }
  if (input.motorPowerKw > 0 && shaftKw > 0 && input.motorPowerKw < shaftKw) {
    warn(warnings, 'pump-motor-small', 'critical', `قدرة الموتور المدخلة ${input.motorPowerKw} kW أقل من القدرة المطلوبة على العمود ${round(shaftKw)} kW.`);
  }
  if (input.motorPowerKw <= 0) {
    warn(warnings, 'pump-motor-missing', 'high', 'قدرة الموتور غير مدخلة. اختر قدرة من كتالوج المصنع بعد تحديد نقطة التشغيل.');
  }

  const pv = vaporPressureKpa(waterTempC);
  const patm = atmosphericPressureKpa(altitudeM);
  const npsha = (patm - pv) * 1000 / (rho * G) + input.suctionLiftM - Math.max(0, input.suctionLineLossM);
  const npshr = Math.max(0, input.npshrM);
  const npshOk = npshr > 0 ? npsha > npshr : false;
  if (npshr <= 0) {
    warn(warnings, 'pump-npshr', 'high', 'NPSHr غير متوفر من كتالوج المضخة. لا يمكن التحقق من خطر التكهف.');
  } else if (!npshOk) {
    warn(warnings, 'pump-npsh', 'critical', `NPSHa (${round(npsha)} m) أقل من NPSHr (${npshr} m). خطر تكهف.`);
  }

  const selection = selectPumpCatalog(input.catalog, designFlowM3h, designHeadM, npsha, voltage, phases);
  if (!selectedPump && selection.selected) selectedPump = selection.selected;
  if (!selectedPump && input.catalog.length > 0) {
    warn(warnings, 'pump-catalog-none', 'high', selection.notes[0] ?? 'لا يوجد موديل مناسب في الكتالوج.');
  }
  if (input.catalog.length === 0) {
    warn(warnings, 'pump-catalog-empty', 'medium', 'كتالوج المضخات فارغ. أضف منحنيات المصنع المعتمدة أو أدخل المنحنى يدويًا.');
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

  push('designFlow', 'تدفق التصميم', round(designFlowM3h), 'm³/h', 'computed', 'من قسم الهيدروليك');
  push('designHead', 'TDH التصميمي', round(designHeadM), 'm', 'computed', 'من قسم المواسير');
  push('staticHead', 'فرق المنسوب في وضع الفلترة', round(staticHead), 'm', 'computed', 'من جدول TDH لكل وضع تشغيل');
  push('hydraulicPower', 'القدرة الهيدروليكية', round(hydraulicKw), 'kW', 'computed', 'P_h = ρgQH/1000');
  push('shaftPower', 'القدرة على العمود', round(shaftKw), 'kW', 'computed', 'P_shaft = P_h / η_pump');
  push('electricPower', 'القدرة الكهربائية', round(electricKw), 'kW', 'computed', 'P_e = P_h/(η_pump × η_motor)');
  push('electricHp', 'القدرة الكهربائية', round(electricKw / 0.7457), 'HP', 'computed', '1 HP = 0.7457 kW');
  if (operatingPoint) {
    push('opFlow', 'تدفق نقطة التشغيل', operatingPoint.flowM3h, 'm³/h', 'computed', 'تقاطع منحنى المضخة مع منحنى النظام');
    push('opHead', 'رفع نقطة التشغيل', operatingPoint.headM, 'm', 'computed', 'تقاطع منحنى المضخة مع منحنى النظام');
  }
  push('npsha', 'NPSHa', round(npsha), 'm', 'computed', '(P_atm − P_v)/(ρg) + H_s − h_f,suction');
  push('npshr', 'NPSHr', round(npshr), 'm', npshr > 0 ? 'catalog' : 'default', undefined, npshr > 0 ? 'من كتالوج المضخة' : 'غير متوفر');
  if (selectedPump) {
    push('pumpModel', 'المضخة المختارة', `${selectedPump.manufacturer} ${selectedPump.model}`, '', 'catalog', undefined, selectedPump.catalogRef);
  }

  return {
    operatingPoint,
    designFlowM3h: round(designFlowM3h),
    designHeadM: round(designHeadM),
    hydraulicPowerKw: round(hydraulicKw),
    shaftPowerKw: round(shaftKw),
    electricPowerKw: round(electricKw),
    electricPowerHp: round(electricKw / 0.7457),
    npshaM: round(npsha),
    npshrM: round(npshr),
    npshOk,
    selectedPump,
    alternatives: selection.alternatives,
    curveAvailable,
    vaporPressureKpa: round(pv),
    atmosphericPressureKpa: round(patm),
    values,
    warnings,
  };
}
