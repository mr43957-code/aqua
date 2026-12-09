// lib/wizard/summary.ts — تحويل إجابات العميل إلى مدخلات محرك التسعير القائم
// لا نخترع أسعارًا: نستخدم نفس محرك calculateQuote، وكل الأرقام تُعلن كتقديرية.

import type {
  ConstructionType,
  EquipmentTier,
  FinishType,
  HeatingType,
  PoolUsage,
  QuoteAddons,
  QuoteInput,
  QuoteResult,
  QuoteServiceType,
} from '../quote/types';
import {
  CIRCULATION_LABELS,
  CONSTRUCTION_LABELS,
  EQUIPMENT_LABELS,
  FINISH_LABELS,
  HEATING_LABELS,
  SERVICE_LABELS,
  USAGE_LABELS,
  formatEGP,
  formatQty,
} from '../quote/pricing.ts';
import {
  BUDGET_LABELS,
  DISINFECTION_LABELS,
  ISSUE_LABELS,
  PROFILE_LABELS,
  TIMELINE_LABELS,
  allowedAddons,
  sizeClassArea,
} from './questions.ts';
import type { WizardAnswers } from './types';

type SizeNote =
  | 'circle'
  | 'oval'
  | 'freeform-area'
  | 'freeform-perimeter'
  | 'lshape-area'
  | 'lshape-perimeter'
  | 'size-class'
  | null;

function text(answers: WizardAnswers, key: string, fallback = ''): string {
  const value = answers[key];
  return typeof value === 'string' ? value : fallback;
}

function num(answers: WizardAnswers, key: string, fallback = 0): number {
  const value = answers[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function list(answers: WizardAnswers, key: string): string[] {
  const value = answers[key];
  return Array.isArray(value) ? value : [];
}

export interface SizeResult {
  length: number;
  width: number;
  areaSurface: number;
  note: SizeNote;
}

/** تحويل الشكل المختار إلى أبعاد مكافئة يفهمها محرك التسعير */
export function resolveSize(answers: WizardAnswers): SizeResult {
  const shape = text(answers, 'shape', 'rectangle');

  if (answers.sizeKnowledge === 'unknown') {
    const area = sizeClassArea(text(answers, 'sizeClass')) || 30;
    return { length: Math.sqrt(area * 2), width: Math.sqrt(area / 2), areaSurface: area, note: 'size-class' };
  }

  if (shape === 'square') {
    const side = num(answers, 'side', 5);
    return { length: side, width: side, areaSurface: side * side, note: null };
  }

  if (shape === 'circle') {
    const diameter = num(answers, 'diameter', 6);
    const width = (Math.PI * diameter) / 4;
    return { length: diameter, width, areaSurface: (Math.PI * diameter * diameter) / 4, note: 'circle' };
  }

  if (shape === 'oval') {
    const length = num(answers, 'ovalLength', 10);
    const minor = num(answers, 'ovalWidth', 5);
    const width = (Math.PI * minor) / 4;
    return { length, width, areaSurface: (Math.PI * length * minor) / 4, note: 'oval' };
  }

  if (shape === 'freeform' || shape === 'lshape') {
    const area = Math.max(num(answers, 'area', 30), 1);
    const perimeter = num(answers, 'perimeter', 0);
    const isL = shape === 'lshape';
    if (perimeter > 0) {
      const semi = perimeter / 2;
      const discriminant = semi * semi - 4 * area;
      if (discriminant >= 0) {
        const delta = Math.sqrt(discriminant);
        const length = (semi + delta) / 2;
        const width = area / length;
        if (length > 0 && width > 0) {
          return {
            length,
            width,
            areaSurface: area,
            note: isL ? 'lshape-perimeter' : 'freeform-perimeter',
          };
        }
      }
    }
    const side = Math.sqrt(area);
    return { length: side, width: side, areaSurface: area, note: isL ? 'lshape-area' : 'freeform-area' };
  }

  const length = num(answers, 'length', 8);
  const width = num(answers, 'width', 4);
  return { length, width, areaSurface: length * width, note: null };
}

export function resolveDepths(answers: WizardAnswers): { shallow: number; deep: number } {
  if (answers.service === 'maintenance' || answers.depthMode === 'uniform') {
    const depth = num(answers, 'depth', 1.5);
    return { shallow: depth, deep: depth };
  }
  const shallow = num(answers, 'shallowDepth', 1.2);
  const deep = Math.max(num(answers, 'deepDepth', 2), shallow);
  return { shallow, deep };
}

function buildAddons(answers: WizardAnswers, service: QuoteServiceType): QuoteAddons {
  const selected = new Set(list(answers, 'addons'));
  const addons: QuoteAddons = {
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
  };
  for (const addon of allowedAddons(service)) {
    if (selected.has(addon.key)) addons[addon.key] = true;
  }
  // أسئلة التعقيم والغطاء تُغذّي نفس بنود محرك التسعير دون تكرار
  if (answers.disinfection === 'salt') addons.saltSystem = true;
  if (answers.coverIntent === 'yes') addons.cover = true;
  return addons;
}

export function buildQuoteInput(answers: WizardAnswers): QuoteInput {
  const service = (text(answers, 'service', 'new_pool') as QuoteServiceType) || 'new_pool';
  const size = resolveSize(answers);
  const depths = resolveDepths(answers);

  return {
    serviceType: service,
    usage: (text(answers, 'usage', 'villa') as PoolUsage) || 'villa',
    construction: (text(answers, 'construction', 'concrete') as ConstructionType) || 'concrete',
    finish: (text(answers, 'finish', 'standard') as FinishType) || 'standard',
    equipmentTier: (text(answers, 'equipment', 'standard') as EquipmentTier) || 'standard',
    circulationSystem: text(answers, 'circulation', 'skimmer') === 'overflow' ? 'overflow' : 'skimmer',
    heatingType: (text(answers, 'heating', 'none') as HeatingType) || 'none',
    heaterCapacityKw: num(answers, 'heaterCapacityKw', 0),
    length: size.length,
    width: size.width,
    shallowDepth: depths.shallow,
    deepDepth: depths.deep,
    deckWidth: service === 'maintenance' || service === 'equipment' ? 0 : num(answers, 'deckWidth', 1.2),
    fenceLength:
      service === 'maintenance' || service === 'equipment' || answers.fenceNeeded !== 'yes'
        ? 0
        : num(answers, 'fenceLength', 0),
    maintenanceMonths: service === 'maintenance' ? num(answers, 'maintenanceMonths', 12) : 12,
    addons: buildAddons(answers, service),
    name: text(answers, 'name'),
    phone: text(answers, 'phone'),
    city: text(answers, 'city'),
    notes: text(answers, 'notes'),
  };
}

/** اقتراح قدرة السخان عند ترك العميل الحقل صفرًا */
export function withHeaterSuggestion(input: QuoteInput, suggestedKw: number): QuoteInput {
  if (input.heatingType !== 'none' && input.heaterCapacityKw <= 0 && suggestedKw > 0) {
    return { ...input, heaterCapacityKw: suggestedKw };
  }
  return input;
}

/** وصف المقاس كما اختاره العميل (لا الأبعاد المكافئة الداخلية) */
export function sizeText(answers: WizardAnswers): string {
  if (answers.sizeKnowledge === 'unknown') {
    const area = sizeClassArea(text(answers, 'sizeClass')) || 30;
    return `مساحة تقديرية ≈ ${formatQty(area)} م²`;
  }
  const shape = text(answers, 'shape', 'rectangle');
  if (shape === 'square') return `مربع بضلع ${formatQty(num(answers, 'side', 5))} م`;
  if (shape === 'circle') return `دائري بقطر ${formatQty(num(answers, 'diameter', 6))} م`;
  if (shape === 'oval') {
    return `بيضاوي ${formatQty(num(answers, 'ovalLength', 10))} × ${formatQty(num(answers, 'ovalWidth', 5))} م`;
  }
  if (shape === 'freeform') return `شكل حر بمساحة ≈ ${formatQty(num(answers, 'area', 30))} م²`;
  if (shape === 'lshape') return `شكل L/مركّب بمساحة ≈ ${formatQty(num(answers, 'area', 30))} م²`;
  return `${formatQty(num(answers, 'length', 8))} × ${formatQty(num(answers, 'width', 4))} م`;
}

/** نصوص مختصرة للأسئلة الجديدة تُستخدم في الملخص والرسائل */
export function profileText(answers: WizardAnswers): string {
  return PROFILE_LABELS[text(answers, 'useProfile')] ?? '';
}

export function timelineText(answers: WizardAnswers): string {
  return TIMELINE_LABELS[text(answers, 'timeline')] ?? '';
}

export function budgetText(answers: WizardAnswers): string {
  return BUDGET_LABELS[text(answers, 'budget')] ?? '';
}

export function disinfectionText(answers: WizardAnswers): string {
  return DISINFECTION_LABELS[text(answers, 'disinfection')] ?? '';
}

export function issuesText(answers: WizardAnswers): string {
  const labels = list(answers, 'renovationIssues')
    .map((value) => ISSUE_LABELS[value])
    .filter(Boolean);
  return labels.join('، ');
}

/** الإضافات المختارة فعليًا بعد دمج أسئلة الملح والغطاء */
export function selectedAddonLabels(answers: WizardAnswers, service: QuoteServiceType): string[] {
  const addons = buildAddons(answers, service);
  return allowedAddons(service)
    .filter((addon) => addons[addon.key])
    .map((addon) => addon.label);
}

/** السؤال الذي يعيد المستخدم لتعديل المقاس */
export function sizeEditId(answers: WizardAnswers): string {
  if (answers.sizeKnowledge === 'unknown') return 'sizeClass';
  const shape = text(answers, 'shape', 'rectangle');
  return shape === 'freeform' || shape === 'lshape' ? 'freeformSize' : 'dimensions';
}

/** السؤال الذي يعيد المستخدم لتعديل العمق */
export function depthEditId(answers: WizardAnswers): string {
  return answers.service === 'maintenance' || answers.depthMode === 'uniform' ? 'depthUniform' : 'depthRange';
}

export function depthText(answers: WizardAnswers): string {
  const depths = resolveDepths(answers);
  if (depths.shallow === depths.deep) return `${formatQty(depths.shallow)} م (ثابت)`;
  return `${formatQty(depths.shallow)} م إلى ${formatQty(depths.deep)} م`;
}

/** ملاحظات الشفافية التي تُعرض في النتائج والتقرير */
export function sizeNotes(answers: WizardAnswers): string[] {
  const size = resolveSize(answers);
  const notes: string[] = [];

  if (size.note === 'circle') {
    notes.push('الشكل الدائري حُوّل إلى مستطيل مكافئ بنفس المساحة لحساب الكميات؛ المحيط والبنود المعتمدة عليه تقديرية.');
  } else if (size.note === 'oval') {
    notes.push('الشكل البيضاوي حُوّل إلى مستطيل مكافئ بنفس المساحة؛ المحيط والبنود المعتمدة عليه تقديرية.');
  } else if (size.note === 'freeform-perimeter') {
    notes.push('تم اشتقاق أبعاد مكافئة من مساحة الشكل الحر ومحيطه المدخل.');
  } else if (size.note === 'freeform-area') {
    notes.push('لم يُدخل محيط الشكل الحر؛ اعتُبر مربعًا مكافئًا لنفس المساحة، وقد يقل تقدير الحواف والتشطيبات.');
  } else if (size.note === 'lshape-perimeter') {
    notes.push('شكل L/المركّب حُوّل إلى مستطيل مكافئ بنفس المساحة باستخدام المحيط المدخل؛ الزوايا الداخلية والحواف تُقدَّر بعد المعاينة.');
  } else if (size.note === 'lshape-area') {
    notes.push('لم يُدخل محيط الشكل L/المركّب؛ اعتُبر مربعًا مكافئًا لنفس المساحة، وقد يقل تقدير الحواف والتشطيبات.');
  } else if (size.note === 'size-class') {
    notes.push('المقاس مُقدَّر من فئة المساحة بنسبة 2:1، ويُصحح بعد معاينة الموقع.');
  }

  if (answers.heating && answers.heating !== 'none') {
    notes.push('قدرة السخان المعروضة تقديرية من حجم المياه، وتحتاج حساب فقد حراري وبيانات كتالوج قبل الاعتماد.');
  }

  if (answers.disinfection === 'unsure') {
    notes.push('لم يُحدد نظام التعقيم؛ نقارن الكلور التقليدي والملح بعد حساب الحجم، ولا يُضاف بند الملح تلقائيًا.');
  }

  if (answers.fenceNeeded === 'yes' && num(answers, 'fenceLength', 0) <= 0) {
    notes.push('اخترت سور حماية لكن الطول غير محدد؛ لن يُضاف بند السور حتى تحدد الطول.');
  }

  if (answers.service === 'renovation' && list(answers, 'renovationIssues').length > 0) {
    notes.push('مشاكل التجديد المحددة لا تضيف بنودًا تلقائيًا؛ تُراجع في المعاينة وتُضاف بنود التكسير/الاستبدال عند اختيارها.');
  }

  if (answers.timeline !== undefined || answers.budget !== undefined) {
    notes.push('الجدول الزمني والميزانية لا يدخلان في حساب الكميات أو التكلفة؛ يُستخدمان لترتيب المعاينة واقتراح البدائل.');
  }

  notes.push('هذه النتائج تقديرية بناءً على إجاباتك، وتحتاج معاينة الموقع قبل عرض السعر النهائي.');
  return notes;
}

/** رسالة واتساب الجاهزة من إجابات العميل */
export function buildMessage(answers: WizardAnswers, input: QuoteInput, quote: QuoteResult): string {
  const service = input.serviceType;
  const addonLabels = allowedAddons(service)
    .filter((addon) => input.addons[addon.key])
    .map((addon) => addon.label);

  const lines = [
    'مرحباً أكوا فيجن،',
    `أرغب في عرض سعر — ${SERVICE_LABELS[service]}`,
    '',
    `• الاستخدام: ${USAGE_LABELS[input.usage] ?? input.usage}`,
    service !== 'maintenance' && profileText(answers) ? `• طبيعة الاستخدام: ${profileText(answers)}` : '',
    `• المقاس: ${sizeText(answers)}`,
    `• العمق: ${depthText(answers)}`,
    `• مساحة المياه: ${formatQty(quote.metrics.waterSurface)} م² — الحجم: ${formatQty(quote.metrics.volume)} م³`,
    service === 'new_pool' ? `• الإنشاء: ${CONSTRUCTION_LABELS[input.construction]}` : '',
    service === 'new_pool' || service === 'renovation' ? `• نظام الدورة: ${CIRCULATION_LABELS[input.circulationSystem]}` : '',
    service === 'new_pool' || service === 'renovation' ? `• التشطيب: ${FINISH_LABELS[input.finish]}` : '',
    service !== 'maintenance' ? `• مستوى المعدات: ${EQUIPMENT_LABELS[input.equipmentTier]}` : '',
    service !== 'maintenance'
      ? `• التسخين: ${HEATING_LABELS[input.heatingType]}${input.heaterCapacityKw > 0 ? ` (${formatQty(input.heaterCapacityKw)} kW)` : ''}`
      : '',
    service !== 'maintenance' && disinfectionText(answers) ? `• نظام التعقيم: ${disinfectionText(answers)}` : '',
    service === 'renovation' && issuesText(answers) ? `• مشاكل التجديد: ${issuesText(answers)}` : '',
    input.fenceLength > 0 ? `• سور الحماية: ${formatQty(input.fenceLength)} م.ط` : '',
    service === 'maintenance' ? `• مدة العقد: ${input.maintenanceMonths} شهر` : '',
    service === 'maintenance'
      ? `• الصيانة الشهرية التقديرية: ${quote.priced ? formatEGP(quote.maintenanceMonthly) : 'قيد الاعتماد'}`
      : '',
    addonLabels.length ? `• إضافات: ${addonLabels.join('، ')}` : '',
    timelineText(answers) ? `• موعد البدء: ${timelineText(answers)}` : '',
    budgetText(answers) ? `• الميزانية التقريبية: ${budgetText(answers)}` : '',
    input.notes.trim() ? `• ملاحظات: ${input.notes.trim()}` : '',
    '',
    `• الاسم: ${input.name.trim()}`,
    `• الهاتف: ${input.phone.trim()}`,
    input.city.trim() ? `• المدينة: ${input.city.trim()}` : '',
    '',
    quote.priced
      ? `الإجمالي التقديري: ${formatEGP(quote.total)}${quote.totalLow !== quote.total ? ` (النطاق ${formatEGP(quote.totalLow)} – ${formatEGP(quote.totalHigh)})` : ''}`
      : 'الأسعار قيد الاعتماد — أرجو إرسال عرض سعر رسمي.',
    '',
    'المصدر: مساعد التصميم الذكي على الموقع — النتائج أولية وتحتاج معاينة.',
  ];

  return lines.filter(Boolean).join('\n');
}
