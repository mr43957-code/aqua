// lib/engineering/electrical.ts
// الأحمال الكهربائية الأولية. ليست تصميمًا كهربائيًا معتمدًا.

import type { DesignValue, ElectricalInput, ElectricalLoad, ElectricalResult, EngineeringWarning, Severity } from './types.ts';
import { round } from './geometry.ts';

export const DEFAULT_BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630];

export function nextBreaker(currentA: number, sizes: number[] = DEFAULT_BREAKERS): number {
  const target = Math.max(0, currentA) * 1.25;
  const sorted = [...sizes].filter((n) => n > 0).sort((a, b) => a - b);
  return sorted.find((n) => n >= target) ?? sorted[sorted.length - 1] ?? 0;
}

export function currentForLoad(powerKw: number, voltage: number, phases: 1 | 3, pf: number): number {
  if (powerKw <= 0 || voltage <= 0 || pf <= 0) return 0;
  const p = powerKw * 1000;
  return phases === 3 ? p / (Math.sqrt(3) * voltage * pf) : p / (voltage * pf);
}

function warn(warnings: EngineeringWarning[], id: string, severity: Severity, message: string, basis?: string): void {
  warnings.push({ id, section: 'electrical', severity, message, basis });
}

export function calculateElectrical(
  input: ElectricalInput,
  pumpElectricKw: number,
  heaterElectricKw: number
): ElectricalResult {
  const warnings: EngineeringWarning[] = [];
  const values: DesignValue[] = [];
  const pf = input.powerFactor > 0 && input.powerFactor <= 1 ? input.powerFactor : 0;
  const demand = Math.min(1, Math.max(0, input.demandFactor || 1));
  const sizes = input.breakerStandardSizes.length > 0 ? input.breakerStandardSizes : DEFAULT_BREAKERS;

  const lightKw = (Math.max(0, input.lights.count) * Math.max(0, input.lights.wattsEach)) / 1000;

  const raw: { key: string; label: string; kw: number; phases: 1 | 3 }[] = [
    { key: 'pump', label: 'مضخة الفلترة', kw: Math.max(0, pumpElectricKw), phases: input.phases },
    { key: 'heater', label: 'السخان الكهربائي / مصدر حرارة كهربائي', kw: Math.max(0, heaterElectricKw), phases: input.phases },
    { key: 'lights', label: `إضاءة مسبح (${input.lights.count} × ${input.lights.wattsEach} W)`, kw: lightKw, phases: 1 },
    { key: 'controls', label: 'لوحة تحكم وأجهزة قياس', kw: Math.max(0, input.controlsKw), phases: 1 },
    { key: 'disinfection', label: 'أجهزة تعقيم (UV/أوزون/كلور)', kw: Math.max(0, input.disinfectionKw), phases: 1 },
    { key: 'features', label: 'مضخات عناصر مائية / جاكوزي', kw: Math.max(0, input.featuresKw), phases: input.phases },
    { key: 'other', label: 'أحمال أخرى', kw: Math.max(0, input.otherKw), phases: input.phases },
  ];

  const loads: ElectricalLoad[] = raw
    .filter((r) => r.kw > 0)
    .map((r) => {
      const demandKw = r.kw * demand;
      const current = currentForLoad(demandKw, input.voltage, r.phases, pf);
      return {
        key: r.key,
        label: r.label,
        connectedKw: round(r.kw, 2),
        demandKw: round(demandKw, 2),
        currentA: round(current, 2),
        phases: r.phases,
        breakerA: nextBreaker(current, sizes),
      };
    });

  const connectedKw = loads.reduce((s, l) => s + l.connectedKw, 0);
  const demandKw = loads.reduce((s, l) => s + l.demandKw, 0);
  const totalCurrent = loads.reduce((s, l) => s + l.currentA, 0);

  if (input.voltage <= 0) warn(warnings, 'elec-voltage', 'critical', 'الجهد الكهربائي غير مدخل.');
  if (pf <= 0) warn(warnings, 'elec-pf', 'high', 'معامل القدرة غير مدخل؛ التيار غير محسوب.');
  if (input.lights.count > 0 && input.lights.wattsEach <= 0) warn(warnings, 'elec-light-w', 'medium', 'قدرة الكشاف غير مدخلة.');
  if (input.lights.count > 0 && !input.lights.protection) warn(warnings, 'elec-light-ip', 'medium', 'نوع حماية الكشاف (IP) غير مدخل.');
  warn(
    warnings,
    'elec-review',
    'high',
    'الأحمال والحمايات أولية. يلزم مراجعة مهندس كهرباء مؤهل وتطبيق IEC 60364-7-702 ومناطق الحماية والتأريض والربط المتساوي للجهد وRCD قبل التنفيذ.',
    'IEC 60364-7-702 — needs_review'
  );
  warn(warnings, 'elec-cable', 'medium', 'لم تُحسب مقاسات الكابلات: تحتاج طريقة التركيب، الطول، درجة الحرارة، وتجميع الكابلات من جداول معتمدة.');

  const push = (key: string, label: string, value: number | string, unit: string, provenance: DesignValue['provenance'], formula?: string) =>
    values.push({ key, label, value, unit, provenance, formula });

  push('connected', 'القدرة المركبة', round(connectedKw), 'kW', 'computed', 'Σ أحمال مركبة');
  push('demand', 'القدرة التشغيلية', round(demandKw), 'kW', 'computed', `Σ × demand factor ${demand}`);
  push('current', 'إجمالي التيار التقديري', round(totalCurrent), 'A', 'computed', 'I = P/(√3 V PF) أو P/(V PF)');
  push('lightsCount', 'عدد الكشافات', input.lights.count, 'عدد', 'input');
  push('lightsKw', 'قدرة الإضاءة', round(lightKw), 'kW', 'computed', 'N × W / 1000');

  return {
    connectedKw: round(connectedKw),
    demandKw: round(demandKw),
    totalCurrentA: round(totalCurrent),
    loads,
    lightCount: input.lights.count,
    lightConnectedKw: round(lightKw),
    values,
    warnings,
  };
}
