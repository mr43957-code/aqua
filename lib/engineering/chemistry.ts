// lib/engineering/chemistry.ts
// كيمياء المياه: LSI، تقييم جودة المياه، جرعات الكلور والملح وتعديل pH.

import type {
  ChemistryInput,
  ChemistryResult,
  DesignValue,
  DosingResult,
  EngineeringWarning,
  Severity,
  WaterConditions,
  WaterQualityStatus,
} from './types.ts';
import { round } from './geometry.ts';

export function temperatureFactor(tempC: number): number {
  const table: [number, number][] = [
    [0, 0.0],
    [3, 0.1],
    [8, 0.2],
    [12, 0.3],
    [16, 0.4],
    [19, 0.5],
    [24, 0.6],
    [29, 0.7],
    [34, 0.8],
    [40, 0.9],
    [53, 1.0],
  ];
  if (tempC <= table[0][0]) return table[0][1];
  if (tempC >= table[table.length - 1][0]) return table[table.length - 1][1];
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (tempC >= a[0] && tempC <= b[0]) {
      const t = (tempC - a[0]) / (b[0] - a[0]);
      return round(a[1] + (b[1] - a[1]) * t, 2);
    }
  }
  return 0;
}

/** CF ≈ log10(CH) − 0.4 وفق جدول MAHC (مقرّب لخانة عشرية). */
export function calciumFactor(chMgL: number): number {
  if (chMgL <= 0) return 0.3;
  return Math.min(3.0, Math.max(0.3, round(Math.log10(chMgL) - 0.4, 1)));
}

/** AF ≈ log10(TA) وفق جدول MAHC (مقرّب لخانة عشرية). */
export function alkalinityFactor(taMgL: number): number {
  if (taMgL <= 0) return 0.7;
  return Math.min(3.0, Math.max(0.7, round(Math.log10(taMgL), 1)));
}

export function tdsFactor(tdsMgL: number): number {
  if (tdsMgL < 1000) return 12.1;
  if (tdsMgL <= 1500) return 12.2;
  if (tdsMgL <= 2900) return 12.3;
  if (tdsMgL <= 5500) return 12.4;
  return 12.5;
}

export function langelierIndex(ph: number, tempC: number, chMgL: number, taMgL: number, tdsMgL: number): number {
  return round(ph + temperatureFactor(tempC) + calciumFactor(chMgL) + alkalinityFactor(taMgL) - tdsFactor(tdsMgL), 2);
}

function statusOf(value: number, min: number, max: number): WaterQualityStatus['status'] {
  if (!Number.isFinite(value) || value <= 0) return 'unknown';
  if (value < min) return 'low';
  if (value > max) return 'high';
  return 'ok';
}

function quality(
  key: string,
  label: string,
  measured: number,
  unit: string,
  min: number,
  max: number,
  note: string
): WaterQualityStatus {
  return { key, label, measured, unit, min, max, status: statusOf(measured, min, max), note };
}

function warn(warnings: EngineeringWarning[], id: string, severity: Severity, message: string, basis?: string): void {
  warnings.push({ id, section: 'chemistry', severity, message, basis });
}

export function calculateChemistry(
  input: ChemistryInput,
  water: WaterConditions,
  volumeM3: number
): ChemistryResult {
  const warnings: EngineeringWarning[] = [];
  const values: DesignValue[] = [];
  const dosings: DosingResult[] = [];

  const product = input.products.find((p) => p.id === input.productId) ?? input.products[0] ?? null;
  const correctedTa = Math.max(0, water.taMgL - Math.max(0, water.cyaMgL) / 3);
  const lsi =
    volumeM3 > 0 && water.ph > 0 && water.chMgL > 0 && water.taMgL > 0
      ? langelierIndex(water.ph, water.targetTempC || water.waterTempC, water.chMgL, correctedTa, water.tdsMgL)
      : null;

  const qualityRows: WaterQualityStatus[] = [
    quality('fc', 'Free Chlorine', water.fcMgL, 'mg/L', 1, 3, 'نطاق تشغيلي شائع؛ أكده حسب الكود المحلي.'),
    quality('cc', 'Combined Chlorine', water.ccMgL, 'mg/L', 0, 0.2, 'ارتفاعه يشير إلى كلورامينات ويستدعي صدمة/تهوية.'),
    quality('ph', 'pH', water.ph, '', 7.2, 7.8, 'نطاق شائع للمسابح العامة.'),
    quality('ta', 'Total Alkalinity', correctedTa, 'mg/L', 60, 180, 'مصحّح بخصم CYA/3 وفق MAHC.'),
    quality('ch', 'Calcium Hardness', water.chMgL, 'mg/L', 150, 400, 'نطاق شائع؛ قد يختلف حسب نوع التشطيب.'),
    quality('cya', 'Cyanuric Acid', water.cyaMgL, 'mg/L', 0, 50, 'الحد الأعلى للتشغيل الخارجي؛ راجع الكود.'),
    quality('tds', 'TDS', water.tdsMgL, 'mg/L', 0, water.saltMgL > 1000 ? 3000 : 1500, 'الحد الأعلى قد يرتفع في مسابح الملح.'),
  ];
  if (input.targetSaltMgL > 0) {
    qualityRows.push(
      quality('salt', 'Salt', water.saltMgL, 'mg/L', input.targetSaltMgL - 300, input.targetSaltMgL + 300, 'نطاق حول الهدف حسب جهاز الكلور بالملح.')
    );
  }
  if (lsi !== null) {
    qualityRows.push(quality('lsi', 'Langelier Saturation Index', lsi, '', -0.3, 0.3, 'سالب = ماء عدواني، موجب = قابل للترسيب.'));
  }

  if (volumeM3 <= 0) {
    warn(warnings, 'chem-volume', 'critical', 'حجم المياه صفر. لا يمكن حساب الجرعات.');
  }
  if (water.ph <= 0) {
    warn(warnings, 'chem-ph', 'high', 'pH غير مدخل؛ LSI وتعديل pH غير محسوبين.');
  }
  if (water.taMgL <= 0 || water.chMgL <= 0) {
    warn(warnings, 'chem-balance', 'high', 'القلوية أو عسر الكالسيوم غير مدخل؛ LSI غير موثوق.');
  }
  if (!product) {
    warn(warnings, 'chem-product', 'critical', 'لا يوجد منتج كلور محدد. أدخل بيانات المنتج (تركيز المادة الفعالة).');
  } else if (product.activeFraction <= 0) {
    warn(warnings, 'chem-product-active', 'critical', `المنتج «${product.name}» بلا تركيز مادة فعالة. لا يمكن حساب الجرعة.`);
  }

  if (product && product.activeFraction > 0 && volumeM3 > 0 && input.targetFcMgL > water.fcMgL) {
    const delta = input.targetFcMgL - water.fcMgL;
    const activeG = delta * volumeM3;
    const productG = activeG / product.activeFraction;
    const productL = product.form === 'liquid' ? productG / Math.max(0.1, product.densityKgL * 1000) : 0;
    const caG = productG * Math.max(0, product.caCo3GPerGProduct);
    const cyaG = productG * Math.max(0, product.cyaGPerGProduct);
    const taG = productG * Math.max(0, product.taGPerGProduct);
    const notes: string[] = [
      `يرفع FC بمقدار ${round(delta, 2)} mg/L في ${round(volumeM3)} m³.`,
      caG > 0 ? `يضيف عسر كالسيوم مكافئ ≈ ${round(caG)} g CaCO₃.` : '',
      cyaG > 0 ? `يضيف CYA ≈ ${round(cyaG)} g.` : '',
      taG > 0 ? `يضيف قلوية ≈ ${round(taG)} g.` : '',
      product.form === 'liquid' ? `الكثافة المستخدمة ${product.densityKgL} kg/L.` : '',
      'أعد الاختبار بعد 30–60 دقيقة ولا تخلط المنتجات.',
    ].filter(Boolean);
    dosings.push({
      key: 'chlorine',
      label: 'رفع الكلور الحر إلى الهدف',
      productName: product.name,
      activeGrams: round(activeG, 2),
      productGrams: round(productG, 2),
      productLitres: round(productL, 3),
      note: notes.join(' '),
    });
  }

  if (input.targetSaltMgL > water.saltMgL && volumeM3 > 0 && input.saltPurity > 0) {
    const delta = input.targetSaltMgL - water.saltMgL;
    const saltKg = (volumeM3 * delta) / 1000 / input.saltPurity;
    dosings.push({
      key: 'salt',
      label: 'رفع ملوحة الماء إلى الهدف',
      productName: 'ملح مسبح نقي',
      activeGrams: 0,
      productGrams: round(saltKg * 1000, 0),
      productLitres: 0,
      note: `كتلة ${round(saltKg)} kg عند نقاوة ${round(input.saltPurity * 100)}%. أضف على دفعات مع التشغيل. التبخر يرفع الملوحة؛ راقبها قبل الإضافة.`,
    });
  }

  if (input.acidDemandMlPer10m3 > 0 && volumeM3 > 0 && input.acidStrengthPercent > 0) {
    const baseL = (input.acidDemandMlPer10m3 * (volumeM3 / 10)) / 1000;
    const scale = 31.45 / input.acidStrengthPercent;
    dosings.push({
      key: 'acid',
      label: 'خفض pH وفق نتيجة Acid Demand',
      productName: `حمض هيدروكلوريك ${round(input.acidStrengthPercent)}%`,
      activeGrams: 0,
      productGrams: round(baseL * scale * input.acidDensityKgL * 1000, 0),
      productLitres: round(baseL * scale, 3),
      note: 'الجرعة مبنية على اختبار Acid Demand وليست على فرق pH وحده. أضف ببطء مع الدوران وأعد الاختبار.',
    });
  } else if (water.ph > input.targetPh && input.targetPh > 0) {
    warn(
      warnings,
      'chem-acid-demand',
      'high',
      'pH أعلى من الهدف لكن لا توجد نتيجة Acid Demand. لا تُحسب جرعة الحمض من فرق pH وحده.',
      'يتطلب اختبار Acid Demand أو جدول معايرة معتمد'
    );
  }

  for (const row of qualityRows) {
    if (row.status === 'high' && row.key === 'cc') {
      warn(warnings, 'chem-cc', 'high', `الكلور المرتبط ${row.measured} mg/L أعلى من الحد. يلزم صدمة/تهوية ومراجعة الحمل العضوي.`);
    }
    if (row.status === 'high' && row.key === 'cya') {
      warn(warnings, 'chem-cya', 'high', 'CYA مرتفع؛ قد يقلل فعالية الكلور. جزء من الماء يجب استبداله.');
    }
    if (row.status === 'high' && row.key === 'tds') {
      warn(warnings, 'chem-tds', 'medium', 'TDS مرتفع؛ راجع معدل استبدال الماء والتوصيلات.');
    }
    if (row.status !== 'ok' && row.status !== 'unknown' && row.key === 'lsi') {
      warn(
        warnings,
        'chem-lsi',
        row.status === 'high' ? 'high' : 'medium',
        `LSI = ${lsi}. ${row.status === 'high' ? 'ماء قابل للترسيب.' : 'ماء عدواني.'} عدّل pH/القلوية/العسر بالتدريج.`
      );
    }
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

  push('correctedTa', 'القلوية المصححة (بعد CYA/3)', round(correctedTa), 'mg/L', 'computed', 'TA − CYA/3');
  if (lsi !== null) {
    push('lsi', 'Langelier Saturation Index', lsi, '', 'computed', 'pH + TF + CF + AF − TDSF', lsi < -0.3 ? 'عدواني' : lsi > 0.3 ? 'قابل للترسيب' : 'متوازن');
  }
  for (const d of dosings) {
    push(`dose-${d.key}`, d.label, d.productGrams / 1000, 'kg', 'computed', 'm_active = ΔC × V؛ m_product = m_active/fraction', d.note);
  }

  const saltKg = dosings.find((d) => d.key === 'salt')?.productGrams ? (dosings.find((d) => d.key === 'salt')!.productGrams / 1000) : 0;

  return {
    lsi,
    lsiStatus: lsi === null ? 'غير محسوب' : lsi < -0.3 ? 'عدواني (Corrosive)' : lsi > 0.3 ? 'قابل للترسيب (Scaling)' : 'متوازن',
    correctedTaMgL: round(correctedTa, 2),
    quality: qualityRows,
    dosings,
    saltKg: round(saltKg),
    values,
    warnings,
  };
}
