// lib/wizard/questions.ts — تعريف أسئلة مساعد التصميم ومسارها
// كل سؤال يمكنه تحديد السؤال التالي (next)، وبعض الأسئلة لا تظهر إلا حسب الإجابات (when).
// لإضافة سؤال جديد: أضفه إلى POOL_QUESTIONS في الموضع المناسب فقط — الواجهة تعمل تلقائيًا.

import type { QuoteAddons, QuoteServiceType } from '../quote/types';
import {
  CIRCULATION_LABELS,
  CONSTRUCTION_LABELS,
  EQUIPMENT_LABELS,
  FINISH_LABELS,
  HEATING_LABELS,
  SERVICE_LABELS,
  USAGE_LABELS,
} from '../quote/pricing.ts';
import { RESULT_ID } from './types.ts';
import type { WizardAnswers, WizardField, WizardOption, WizardQuestion } from './types';

export interface WizardAddon {
  key: keyof QuoteAddons;
  label: string;
  hint: string;
  services: QuoteServiceType[];
}

/** الإضافات المتاحة لكل خدمة — مطابقة لما يفهمه محرك التسعير */
export const POOL_ADDONS: WizardAddon[] = [
  { key: 'saltSystem', label: 'نظام كلور بالملح', hint: 'تشغيل أوتوماتيكي وأقل تهيجًا للعين.', services: ['new_pool', 'renovation', 'equipment'] },
  { key: 'cover', label: 'غطاء مسبح', hint: 'حماية وتقليل التبخر وفقد الحرارة.', services: ['new_pool', 'renovation', 'equipment'] },
  { key: 'robot', label: 'روبوت تنظيف', hint: 'تنظيف أوتوماتيكي لقاع المسبح.', services: ['new_pool', 'renovation', 'equipment'] },
  { key: 'ladder', label: 'سلم ستانلس', hint: 'سلالم دخول آمنة.', services: ['new_pool', 'renovation', 'equipment'] },
  { key: 'jacuzzi', label: 'جاكوزي / سبا', hint: 'منطقة استرخاء منفصلة.', services: ['new_pool', 'renovation'] },
  { key: 'waterFeature', label: 'شلال / عنصر مائي', hint: 'شكل جمالي وصوت مياه.', services: ['new_pool', 'renovation'] },
  { key: 'slide', label: 'زحليقة مائية', hint: 'للمسابح العائلية والمنتجعات.', services: ['new_pool', 'renovation'] },
  { key: 'design', label: 'تصميم هندسي', hint: 'مخططات وتفاصيل تنفيذية.', services: ['new_pool', 'renovation'] },
  { key: 'permit', label: 'رسوم وتراخيص', hint: 'استخراج التراخيص اللازمة.', services: ['new_pool'] },
  { key: 'replaceEquipment', label: 'استبدال المعدات القديمة', hint: 'غرفة معدات جديدة بالكامل.', services: ['renovation'] },
  { key: 'demolitionRepair', label: 'تكسير وترميم', hint: 'أعمال تحضيرية أو إصلاحات قبل التنفيذ.', services: ['new_pool', 'renovation'] },
];

export function allowedAddons(service: QuoteServiceType): WizardAddon[] {
  return POOL_ADDONS.filter((addon) => addon.services.includes(service));
}

function labelOptions(labels: Record<string, string>, hints?: Record<string, string>): WizardOption[] {
  return Object.keys(labels).map((value) => ({
    value,
    label: labels[value],
    hint: hints?.[value],
  }));
}

const SERVICE_HINTS: Record<QuoteServiceType, string> = {
  new_pool: 'تصميم وتنفيذ مسبح جديد من الحفر حتى التشغيل.',
  renovation: 'تجديد مسبح قائم: عزل، محارة، تشطيب، ومعدات.',
  maintenance: 'عقد صيانة دورية شهري يشمل الكيماويات والتنظيف والفحص.',
  equipment: 'توريد وتركيب معدات الفلترة والتشغيل.',
};

const USAGE_HINTS: Record<string, string> = {
  villa: 'الاستخدام العائلي المعتاد.',
  hotel: 'تدوير أسرع للمياه بسبب الحمل العالي.',
  resort: 'تدوير أسرع للمياه بسبب الحمل العالي.',
  commercial: 'تدوير أسرع للمياه بسبب الحمل العالي.',
  spa: 'مسبح صغير/سبا بتشغيل مكثف.',
  indoor: 'مسبح داخلي مغطى.',
  outdoor: 'مسبح خارجي مكشوف.',
  rooftop: 'مسبح على السطح — يحتاج مراجعة أحمال إنشائية.',
};

const SHAPE_OPTIONS: WizardOption[] = [
  { value: 'rectangle', label: 'مستطيل', hint: 'الشكل الأكثر شيوعًا.' },
  { value: 'square', label: 'مربع', hint: 'طول = عرض.' },
  { value: 'circle', label: 'دائري', hint: 'نحتاج القطر فقط.' },
  { value: 'oval', label: 'بيضاوي', hint: 'طول وعرض.' },
  { value: 'freeform', label: 'حر / غير منتظم', hint: 'نحتاج المساحة التقريبية.' },
  { value: 'lshape', label: 'شكل L أو مركّب', hint: 'نحتاج المساحة والمحيط التقريبيين.' },
];

const FREEFORM_SHAPES = new Set(['freeform', 'lshape']);

/** تسميات تُستخدم في الملخص والرسائل */
export const PROFILE_LABELS: Record<string, string> = {
  family: 'عائلة وأطفال',
  fitness: 'سباحة للياقة',
  relax: 'استرخاء وسبا',
  sport: 'تدريب رياضي / مدارس',
  hosting: 'ضيوف ومناسبات',
};

export const TIMELINE_LABELS: Record<string, string> = {
  asap: 'في أسرع وقت — خلال شهر',
  quarter: 'خلال 3 أشهر',
  half: 'خلال 6 أشهر',
  planning: 'أخطط فقط الآن',
};

export const BUDGET_LABELS: Record<string, string> = {
  under_200k: 'أقل من 200 ألف جنيه',
  '200_500k': '200 – 500 ألف جنيه',
  '500_1m': '500 ألف – مليون جنيه',
  over_1m: 'أكثر من مليون جنيه',
  undecided: 'غير محدد بعد',
};

export const DISINFECTION_LABELS: Record<string, string> = {
  chlorine: 'كلور تقليدي',
  salt: 'نظام ملح',
  unsure: 'لم يُحدد بعد',
};

export const ISSUE_LABELS: Record<string, string> = {
  leak: 'تسريب أو نقص منسوب',
  finish: 'تشطيبات متآكلة',
  equipment: 'معدات قديمة أو معطلة',
  insulation: 'عزل تالف',
  electrical: 'إضاءة أو كهرباء ضعيفة',
  unknown: 'لا أعرف بعد',
};


const SIZE_CLASS_AREAS: Record<string, number> = {
  small: 15,
  medium: 30,
  large: 55,
  xlarge: 85,
};

export function sizeClassArea(value: string | undefined): number {
  return value ? SIZE_CLASS_AREAS[value] ?? 0 : 0;
}

const CONSTRUCTION_HINTS: Record<string, string> = {
  concrete: 'الخيار الأشهر في مصر — متين ويتحمل التشطيبات الثقيلة.',
  fiberglass: 'تنفيذ أسرع وهيكل جاهز.',
  liner: 'بانل مع لينر — اقتصادي وقابل للاستبدال.',
};

const FINISH_HINTS: Record<string, string> = {
  standard: 'سيراميك/بورسلين اقتصادي.',
  premium: 'بورسلين/سيراميك مميز.',
  mosaic: 'موزاييك — أعلى تكلفة وأفخم شكل.',
};

const EQUIPMENT_HINTS: Record<string, string> = {
  economy: 'أساسي يكفي الاستخدام العائلي.',
  standard: 'توازن بين السعر والكفاءة.',
  premium: 'أعلى كفاءة وعمر افتراضي.',
};

const HEATING_HINTS: Record<string, string> = {
  none: 'بدون تسخين — مناسب للمسابح الصيفية.',
  electric: 'تركيب أبسط، تشغيل أعلى تكلفة.',
  heat_pump: 'كفاءة أعلى واستهلاك أقل.',
};

const PROFILE_HINTS: Record<string, string> = {
  family: 'عمق ضحل آمن وعمق متوسط للعب.',
  fitness: 'مساحة سباحة أطول وعمق أكبر.',
  relax: 'أعماق أقل وراحة أكبر.',
  sport: 'أعماق أكبر لتدريب السباحة.',
  hosting: 'توازن بين الأمان والمساحة.',
};

const BUDGET_HINTS: Record<string, string> = {
  under_200k: 'نرتب الأولويات ونقترح البدائل الاقتصادية.',
  '200_500k': 'النطاق الأكثر شيوعًا للمسابح الخاصة.',
  '500_1m': 'يسمح بتشطيبات ومعدات أعلى.',
  over_1m: 'مسبح كبير أو مواصفات خاصة.',
  undecided: 'سنقترح نطاقًا بعد مراجعة التفاصيل.',
};

/** أعماق مقترحة حسب طريقة الاستخدام — افتراضية وقابلة للتعديل */
const PROFILE_DEPTHS: Record<string, { shallow: number; deep: number; uniform: number }> = {
  family: { shallow: 1.2, deep: 1.7, uniform: 1.4 },
  fitness: { shallow: 1.3, deep: 2.2, uniform: 1.8 },
  relax: { shallow: 1.1, deep: 1.5, uniform: 1.3 },
  sport: { shallow: 1.2, deep: 2.5, uniform: 1.8 },
  hosting: { shallow: 1.2, deep: 1.8, uniform: 1.5 },
};

function depthDefaults(answers: WizardAnswers) {
  const profile = typeof answers.useProfile === 'string' ? answers.useProfile : '';
  return PROFILE_DEPTHS[profile] ?? { shallow: 1.2, deep: 2, uniform: 1.5 };
}


const SHAPES_WITH_SIDES = new Set(['rectangle', 'oval']);

function dimensionFields(answers: WizardAnswers): WizardField[] {
  const shape = typeof answers.shape === 'string' ? answers.shape : 'rectangle';
  if (shape === 'square') {
    return [{ key: 'side', label: 'طول الضلع', suffix: 'متر', min: 1, max: 40, step: 0.1, defaultValue: 5 }];
  }
  if (shape === 'circle') {
    return [{ key: 'diameter', label: 'القطر', suffix: 'متر', min: 1, max: 40, step: 0.1, defaultValue: 6 }];
  }
  if (shape === 'oval') {
    return [
      { key: 'ovalLength', label: 'الطول (المحور الأكبر)', suffix: 'متر', min: 1, max: 60, step: 0.1, defaultValue: 10 },
      { key: 'ovalWidth', label: 'العرض (المحور الأصغر)', suffix: 'متر', min: 1, max: 40, step: 0.1, defaultValue: 5 },
    ];
  }
  if (SHAPES_WITH_SIDES.has(shape)) {
    return [
      { key: 'length', label: 'الطول', suffix: 'متر', min: 1, max: 60, step: 0.1, defaultValue: 8 },
      { key: 'width', label: 'العرض', suffix: 'متر', min: 1, max: 40, step: 0.1, defaultValue: 4 },
    ];
  }
  return [
    { key: 'length', label: 'الطول', suffix: 'متر', min: 1, max: 60, step: 0.1, defaultValue: 8 },
    { key: 'width', label: 'العرض', suffix: 'متر', min: 1, max: 40, step: 0.1, defaultValue: 4 },
  ];
}

/** هل لدى المستخدم مقاس مكتمل يمكن عرض مؤشرات مباشرة له؟ */
export function hasCompleteSize(answers: WizardAnswers): boolean {
  if (answers.sizeKnowledge === 'unknown') return sizeClassArea(typeof answers.sizeClass === 'string' ? answers.sizeClass : undefined) > 0;
  if (answers.sizeKnowledge !== 'known') return false;
  const shape = answers.shape;
  if (typeof shape !== 'string') return false;
  if (FREEFORM_SHAPES.has(shape)) return typeof answers.area === 'number' && answers.area > 0;
  if (shape === 'square') return typeof answers.side === 'number';
  if (shape === 'circle') return typeof answers.diameter === 'number';
  if (shape === 'oval') return typeof answers.ovalLength === 'number' && typeof answers.ovalWidth === 'number';
  return typeof answers.length === 'number' && typeof answers.width === 'number';
}

function serviceIs(...services: QuoteServiceType[]) {
  return (answers: WizardAnswers) => services.includes(answers.service as QuoteServiceType);
}

export const POOL_QUESTIONS: WizardQuestion[] = [
  {
    id: 'service',
    kind: 'choice',
    title: 'ما الخدمة التي تحتاجها؟',
    subtitle: 'اختيارك يحدد بقية الأسئلة والمخرجات.',
    options: labelOptions(SERVICE_LABELS, SERVICE_HINTS),
  },
  {
    id: 'usage',
    kind: 'choice',
    title: 'أين سيُستخدم المسبح؟',
    subtitle: 'نوع الاستخدام يحدد سرعة تدوير المياه وكمية المعدات.',
    options: labelOptions(USAGE_LABELS, USAGE_HINTS),
  },
  {
    id: 'useProfile',
    kind: 'choice',
    title: 'كيف سيُستخدم المسبح غالبًا؟',
    subtitle: 'نضبط العمق المقترح حسب طريقة الاستخدام — يمكنك تعديله في الخطوة التالية.',
    when: (answers) => answers.service !== 'maintenance',
    options: labelOptions(PROFILE_LABELS, PROFILE_HINTS),
  },
  {
    id: 'sizeKnowledge',
    kind: 'choice',
    title: 'هل تعرف مقاسات المسبح؟',
    subtitle: 'لا مشكلة إن لم تكن متأكدًا — سنقدّر من فئة المساحة.',
    options: [
      { value: 'known', label: 'نعم، أعرف الطول والعرض', hint: 'أدق تقدير للمقاسات والتكلفة.' },
      { value: 'unknown', label: 'لا أعرف — قدّر لي', hint: 'سنسألك عن المساحة التقريبية فقط.' },
    ],
  },
  {
    id: 'sizeClass',
    kind: 'choice',
    title: 'ما المساحة التقريبية للمسبح؟',
    subtitle: 'تقدير تقريبي يكفي لعرض أولي، ويُصحح بعد المعاينة.',
    when: (answers) => answers.sizeKnowledge === 'unknown',
    options: [
      { value: 'small', label: 'صغير — أقل من 20 م²', hint: '≈ 15 م² (5.5 × 2.7 م)' },
      { value: 'medium', label: 'متوسط — 20 إلى 40 م²', hint: '≈ 30 م² (7.7 × 3.9 م)' },
      { value: 'large', label: 'كبير — 40 إلى 70 م²', hint: '≈ 55 م² (10.5 × 5.2 م)' },
      { value: 'xlarge', label: 'كبير جدًا — أكثر من 70 م²', hint: '≈ 85 م² (13 × 6.5 م)' },
    ],
    next: () => 'depthMode',
  },
  {
    id: 'shape',
    kind: 'choice',
    title: 'ما شكل المسبح؟',
    when: (answers) => answers.sizeKnowledge === 'known',
    options: SHAPE_OPTIONS,
    next: (answers) => (FREEFORM_SHAPES.has(typeof answers.shape === 'string' ? answers.shape : '') ? 'freeformSize' : 'dimensions'),
  },
  {
    id: 'dimensions',
    kind: 'numbers',
    title: 'ما مقاسات المسبح؟',
    subtitle: 'بالمتر. يمكنك تعديل الأرقام لاحقًا.',
    when: (answers) =>
      answers.sizeKnowledge === 'known' &&
      typeof answers.shape === 'string' &&
      !FREEFORM_SHAPES.has(answers.shape),
    fields: dimensionFields,
  },
  {
    id: 'freeformSize',
    kind: 'numbers',
    title: 'ما مساحة الشكل ومحيطه؟',
    subtitle: 'المحيط اختياري — إدخاله يحسّن تقدير الحواف والتشطيبات. للأشكال غير المنتظمة نستخدم مستطيلًا مكافئًا بنفس المساحة.',
    when: (answers) =>
      answers.sizeKnowledge === 'known' &&
      typeof answers.shape === 'string' &&
      FREEFORM_SHAPES.has(answers.shape),
    fields: [
      { key: 'area', label: 'مساحة المياه', suffix: 'م²', min: 1, max: 2000, step: 0.5, defaultValue: 30 },
      { key: 'perimeter', label: 'المحيط (اختياري)', suffix: 'متر طولي', min: 0, max: 400, step: 0.5, defaultValue: 0, hint: 'اتركه صفرًا إذا لم تعرفه.' },
    ],
  },
  {
    id: 'depthMode',
    kind: 'choice',
    title: 'هل العمق ثابت أم متغير؟',
    subtitle: 'المسبح المتدرج أكثر أمانًا للأطفال.',
    when: (answers) => answers.service !== 'maintenance',
    options: [
      { value: 'variable', label: 'متغير (ضحل ← عميق)', hint: 'مثال: 1.2 م إلى 2.0 م.' },
      { value: 'uniform', label: 'ثابت', hint: 'مثال: 1.5 م في كل المسبح.' },
    ],
    next: (answers) => (answers.depthMode === 'uniform' ? 'depthUniform' : 'depthRange'),
  },
  {
    id: 'depthUniform',
    kind: 'numbers',
    title: 'ما عمق المسبح؟',
    subtitle: 'العمق الثابت يبسّط التنفيذ — القيمة المقترحة حسب طريقة الاستخدام.',
    when: (answers) => answers.service === 'maintenance' || answers.depthMode === 'uniform',
    fields: (answers) => [
      { key: 'depth', label: 'العمق', suffix: 'متر', min: 0.5, max: 6, step: 0.05, defaultValue: depthDefaults(answers).uniform },
    ],
  },
  {
    id: 'depthRange',
    kind: 'numbers',
    title: 'ما العمق الضحل والعميق؟',
    subtitle: 'القيم المقترحة حسب طريقة الاستخدام — عدّلها كما تحتاج.',
    when: (answers) => answers.depthMode === 'variable',
    fields: (answers) => {
      const defaults = depthDefaults(answers);
      return [
        { key: 'shallowDepth', label: 'العمق الضحل', suffix: 'متر', min: 0.5, max: 4, step: 0.05, defaultValue: defaults.shallow },
        { key: 'deepDepth', label: 'العمق العميق', suffix: 'متر', min: 0.6, max: 6, step: 0.05, defaultValue: defaults.deep },
      ];
    },
  },
  {
    id: 'construction',
    kind: 'choice',
    title: 'ما نوع الإنشاء المطلوب؟',
    subtitle: 'يؤثر على بنود الحفر والخرسانة والهيكل.',
    when: serviceIs('new_pool'),
    options: labelOptions(CONSTRUCTION_LABELS, CONSTRUCTION_HINTS),
  },
  {
    id: 'circulation',
    kind: 'choice',
    title: 'ما نظام تدوير المياه؟',
    subtitle: 'الأوفرفلو يحتاج خزان توازن وبنودًا إضافية.',
    when: serviceIs('new_pool', 'renovation'),
    options: labelOptions(CIRCULATION_LABELS, {
      skimmer: 'الخيار الاقتصادي الأكثر شيوعًا.',
      overflow: 'حافة متدفقة — شكل أفخم ويشمل خزان توازن تقديري 10% من حجم المياه.',
    }),
  },
  {
    id: 'finish',
    kind: 'choice',
    title: 'ما مستوى التشطيب؟',
    subtitle: 'يحدد نوع البلاط وتكلفة الأسطح.',
    when: serviceIs('new_pool', 'renovation'),
    options: labelOptions(FINISH_LABELS, FINISH_HINTS),
  },
  {
    id: 'equipment',
    kind: 'choice',
    title: 'ما مستوى المعدات المطلوب؟',
    subtitle: 'المضخة والفلتر ولوحة التشغيل.',
    when: (answers) => answers.service !== 'maintenance',
    options: labelOptions(EQUIPMENT_LABELS, EQUIPMENT_HINTS),
  },
  {
    id: 'heating',
    kind: 'choice',
    title: 'هل تحتاج تسخينًا للمياه؟',
    subtitle: 'يُحسب التسخين والسخان المقترح حسب الحجم.',
    when: (answers) => answers.service !== 'maintenance',
    options: labelOptions(HEATING_LABELS, HEATING_HINTS),
    next: (answers) => (answers.heating === 'none' ? 'coverIntent' : 'heater'),
  },
  {
    id: 'heater',
    kind: 'numbers',
    title: 'قدرة السخان المطلوبة',
    subtitle: 'وضعنا اقتراحًا تقديريًا حسب حجم المياه — يمكنك تعديله.',
    when: (answers) => answers.service !== 'maintenance' && answers.heating !== 'none' && answers.heating !== undefined,
    fields: [{ key: 'heaterCapacityKw', label: 'القدرة', suffix: 'kW', min: 0, max: 500, step: 1, defaultValue: 0, hint: 'اتركها صفرًا لاستخدام الاقتراح التلقائي.' }],
  },
  {
    id: 'coverIntent',
    kind: 'choice',
    title: 'هل تريد غطاء للمسبح؟',
    subtitle: 'الغطاء يقلل التبخر وفقد الحرارة ويحافظ على نظافة المياه.',
    when: (answers) => answers.service !== 'maintenance',
    options: [
      { value: 'yes', label: 'نعم — أضف الغطاء', hint: 'يُضاف بند غطاء تقديري حسب مساحة المياه.' },
      { value: 'no', label: 'لا — لاحقًا', hint: 'لن يُضاف بند الغطاء الآن.' },
    ],
  },
  {
    id: 'disinfection',
    kind: 'choice',
    title: 'أي نظام تعقيم تفضّل؟',
    subtitle: 'يحدد بند نظام الملح ومتطلبات التشغيل — لا يؤثر على المقاسات.',
    when: (answers) => answers.service !== 'maintenance',
    options: [
      { value: 'chlorine', label: 'كلور تقليدي', hint: 'أبسط تشغيل وأقل تكلفة أولية.' },
      { value: 'salt', label: 'نظام ملح', hint: 'يُضاف بند نظام كلور بالملح إلى العرض.' },
      { value: 'unsure', label: 'لا أعرف — اقترح لي', hint: 'يُحدد بعد حساب الحجم ومقارنة التشغيل.' },
    ],
  },
  {
    id: 'renovationIssues',
    kind: 'multi',
    title: 'ما المشاكل الحالية في المسبح؟',
    subtitle: 'اختياري — تساعدنا في تجهيز المعاينة. لا تُضاف بنود تلقائيًا؛ اختر بنود التكسير/الاستبدال من الإضافات إن احتجتها.',
    optional: true,
    when: serviceIs('renovation'),
    options: [
      { value: 'leak', label: 'تسريب أو نقص منسوب', hint: 'يُفحص العزل والمواسير.' },
      { value: 'finish', label: 'تشطيبات متآكلة أو متسخة', hint: 'قد تحتاج سفعًا أو إعادة تشطيب.' },
      { value: 'equipment', label: 'معدات قديمة أو معطلة', hint: 'يمكن اختيار «استبدال المعدات» في الإضافات.' },
      { value: 'insulation', label: 'عزل تالف', hint: 'يُراجع في المعاينة.' },
      { value: 'electrical', label: 'إضاءة أو كهرباء ضعيفة', hint: 'يحتاج مراجعة كهربائية مختصة.' },
      { value: 'unknown', label: 'لا أعرف بعد', hint: 'نفحصها معك في المعاينة.' },
    ],
    ctaLabel: 'متابعة',
  },
  {
    id: 'addons',
    kind: 'multi',
    title: 'هل تريد أي إضافات؟',
    subtitle: 'اختياري — يمكنك المتابعة بدون إضافات.',
    optional: true,
    when: (answers) => allowedAddons(answers.service as QuoteServiceType).length > 0,
    options: (answers) => {
      const service = answers.service as QuoteServiceType;
      return allowedAddons(service)
        .filter((addon) => {
          if (addon.key === 'saltSystem' && answers.disinfection !== undefined) return false;
          if (addon.key === 'cover' && answers.coverIntent !== undefined) return false;
          return true;
        })
        .map((addon) => ({
          value: addon.key,
          label: addon.label,
          hint: addon.hint,
        }));
    },
    ctaLabel: 'متابعة',
  },
  {
    id: 'surroundings',
    kind: 'numbers',
    title: 'الأرضية المحيطة بالمسبح',
    subtitle: 'اختياري — عرض الأرضية يؤثر على بند التشطيب.',
    optional: true,
    when: serviceIs('new_pool', 'renovation'),
    fields: [
      { key: 'deckWidth', label: 'عرض الأرضية حول المسبح', suffix: 'متر', min: 0, max: 10, step: 0.1, defaultValue: 1.2 },
    ],
    ctaLabel: 'متابعة',
  },
  {
    id: 'fenceNeeded',
    kind: 'choice',
    title: 'هل تحتاج سور حماية حول المسبح؟',
    subtitle: 'مهم للمسابح العائلية — يُحسب طوله في بند منفصل.',
    when: serviceIs('new_pool', 'renovation'),
    options: [
      { value: 'yes', label: 'نعم — أضف سورًا', hint: 'سنطلب الطول التقريبي في الخطوة التالية.' },
      { value: 'no', label: 'لا — يوجد سور بالفعل', hint: 'لن يُضاف بند السور.' },
    ],
    next: (answers) => (answers.fenceNeeded === 'yes' ? 'fenceLength' : 'timeline'),
  },
  {
    id: 'fenceLength',
    kind: 'numbers',
    title: 'ما طول سور الحماية التقريبي؟',
    subtitle: 'عادةً يساوي محيط منطقة المسبح — يمكن تعديله بعد المعاينة.',
    when: (answers) => answers.fenceNeeded === 'yes',
    fields: [
      { key: 'fenceLength', label: 'طول السور', suffix: 'متر طولي', min: 0, max: 500, step: 1, defaultValue: 0, hint: 'اتركه صفرًا إن لم تعرف؛ لن يُضاف البند قبل تحديد الطول.' },
    ],
  },
  {
    id: 'maintenanceMonths',
    kind: 'numbers',
    title: 'مدة عقد الصيانة',
    subtitle: 'تُحسب قيمة الصيانة الشهرية من حجم المياه.',
    when: serviceIs('maintenance'),
    fields: [{ key: 'maintenanceMonths', label: 'المدة', suffix: 'شهر', min: 1, max: 60, step: 1, defaultValue: 12 }],
  },
  {
    id: 'timeline',
    kind: 'choice',
    title: 'متى تريد البدء؟',
    subtitle: 'يساعدنا في ترتيب فريق المعاينة والتنفيذ.',
    options: labelOptions(TIMELINE_LABELS),
  },
  {
    id: 'budget',
    kind: 'choice',
    title: 'ما الميزانية التقريبية للمشروع؟',
    subtitle: 'لا نستخدمها لحساب رقم تلقائي — تساعدنا في اقتراح البدائل المناسبة.',
    options: labelOptions(BUDGET_LABELS, BUDGET_HINTS),
  },
  {
    id: 'contact',
    kind: 'contact',
    title: 'بيانات التواصل',
    subtitle: 'لنرسل لك الملخص ونرتب معاينة مجانية.',
    ctaLabel: 'اعرض الملخص',
  },
];

export function getQuestion(id: string): WizardQuestion | undefined {
  return POOL_QUESTIONS.find((question) => question.id === id);
}

export function resolveOptions(question: WizardQuestion, answers: WizardAnswers): WizardOption[] {
  if (!question.options) return [];
  return typeof question.options === 'function' ? question.options(answers) : question.options;
}

export function resolveFields(question: WizardQuestion, answers: WizardAnswers): WizardField[] {
  if (!question.fields) return [];
  return typeof question.fields === 'function' ? question.fields(answers) : question.fields;
}

function isApplicable(question: WizardQuestion, answers: WizardAnswers): boolean {
  if (question.kind === 'multi' && resolveOptions(question, answers).length === 0) return false;
  return !question.when || question.when(answers);
}

/** يحسب السؤال التالي من السؤال الحالي والإجابات الحالية */
export function nextQuestionId(currentId: string, answers: WizardAnswers): string {
  const current = getQuestion(currentId);
  if (!current) return RESULT_ID;

  const currentIndex = POOL_QUESTIONS.indexOf(current);
  let startIndex = currentIndex + 1;

  if (current.next) {
    const targetId = current.next(answers);
    if (targetId === RESULT_ID) return RESULT_ID;
    const target = getQuestion(targetId);
    if (!target) return RESULT_ID;
    if (isApplicable(target, answers)) return target.id;
    // إن لم يكن السؤال المحدد منطبقًا، نكمل البحث بعده
    startIndex = Math.max(startIndex, POOL_QUESTIONS.indexOf(target));
  }

  for (let i = startIndex; i < POOL_QUESTIONS.length; i += 1) {
    if (isApplicable(POOL_QUESTIONS[i], answers)) return POOL_QUESTIONS[i].id;
  }
  return RESULT_ID;
}

/** يعبّئ القيم الافتراضية للحقول الرقمية قبل التحقق والمتابعة */
export function applyDefaults(question: WizardQuestion, answers: WizardAnswers): WizardAnswers {
  if (question.kind !== 'numbers') return answers;
  let changed = false;
  const next = { ...answers };
  for (const field of resolveFields(question, answers)) {
    if (typeof next[field.key] !== 'number') {
      next[field.key] = field.defaultValue ?? field.min;
      changed = true;
    }
  }
  return changed ? next : answers;
}

/** أول سؤال في المسار */
export function firstQuestionId(answers: WizardAnswers = {}): string {
  const first = POOL_QUESTIONS.find((question) => isApplicable(question, answers));
  return first ? first.id : RESULT_ID;
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidPhone(value: string): boolean {
  const digits = digitsOnly(value);
  return digits.length >= 10 && digits.length <= 15;
}

/** التحقق من إجابة السؤال الحالي — يرجع رسالة خطأ أو null */
export function validateQuestion(question: WizardQuestion, answers: WizardAnswers): string | null {
  if (question.kind === 'choice') {
    const value = answers[question.id];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'اختر إجابة للمتابعة.';
    }
    const options = resolveOptions(question, answers);
    if (options.length > 0 && !options.some((option) => option.value === value)) {
      return 'الاختيار غير صالح، اختر من الخيارات المتاحة.';
    }
    return null;
  }

  if (question.kind === 'numbers') {
    const fields = resolveFields(question, answers);
    for (const field of fields) {
      const raw = answers[field.key];
      const value = typeof raw === 'number' ? raw : Number.NaN;
      const optionalField = field.key === 'perimeter' && (raw === 0 || raw === undefined);
      if (optionalField) continue;
      if (!Number.isFinite(value)) {
        return `أدخل ${field.label}.`;
      }
      if (value < field.min || value > field.max) {
        return `${field.label} يجب أن يكون بين ${field.min} و${field.max} ${field.suffix ?? ''}.`.trim();
      }
    }
    const shallow = answers.shallowDepth;
    const deep = answers.deepDepth;
    if (typeof shallow === 'number' && typeof deep === 'number' && deep < shallow) {
      return 'العمق العميق يجب أن يكون أكبر من أو يساوي العمق الضحل.';
    }
    return null;
  }

  if (question.kind === 'contact') {
    const name = answers.name;
    const phone = answers.phone;
    if (typeof name !== 'string' || name.trim().length < 2) {
      return 'أدخل اسمك (حرفان على الأقل).';
    }
    if (typeof phone !== 'string' || !isValidPhone(phone)) {
      return 'أدخل رقم هاتف صحيحًا (10 إلى 15 رقمًا).';
    }
    return null;
  }

  return null;
}

function fillMissing(question: WizardQuestion, answers: WizardAnswers): WizardAnswers {
  if (question.kind === 'contact') {
    return {
      ...answers,
      name: typeof answers.name === 'string' && answers.name.trim() ? answers.name : 'عميل',
      phone: typeof answers.phone === 'string' && isValidPhone(answers.phone) ? answers.phone : '01000000000',
    };
  }
  if (question.kind === 'numbers') {
    const next = { ...answers };
    for (const field of resolveFields(question, answers)) {
      if (typeof next[field.key] !== 'number') {
        next[field.key] = field.defaultValue ?? field.min;
      }
    }
    return next;
  }
  if (question.kind === 'multi') {
    return Array.isArray(answers[question.id]) ? answers : { ...answers, [question.id]: [] };
  }
  const options = resolveOptions(question, answers);
  if (typeof answers[question.id] !== 'string' && options[0]) {
    return { ...answers, [question.id]: options[0].value };
  }
  return answers;
}

/** تقدير عدد الأسئلة المتبقية (لمؤشر التقدم) بمحاكاة المسار بالقيم الافتراضية */
export function estimateRemainingSteps(currentId: string, answers: WizardAnswers): number {
  let id = currentId;
  let simulated = { ...answers };
  let steps = 0;
  const visited = new Set<string>();

  while (id !== RESULT_ID && steps < 40 && !visited.has(id)) {
    visited.add(id);
    const question = getQuestion(id);
    if (!question) break;
    simulated = fillMissing(question, simulated);
    steps += 1;
    id = nextQuestionId(id, simulated);
  }

  return steps;
}

/** مسار كامل من البداية حتى النتيجة (للتشخيص والاختبارات) */
export function buildPath(answers: WizardAnswers): string[] {
  const path: string[] = [];
  let id = firstQuestionId(answers);
  let simulated = { ...answers };
  const visited = new Set<string>();

  while (id !== RESULT_ID && path.length < 40 && !visited.has(id)) {
    visited.add(id);
    path.push(id);
    const question = getQuestion(id);
    if (!question) break;
    simulated = fillMissing(question, simulated);
    id = nextQuestionId(id, simulated);
  }

  return path;
}
