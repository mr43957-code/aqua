// lib/wizard/types.ts — أنواع محرك الأسئلة التفاعلي (واجهة العملاء)
// الأسئلة معرّفة كبيانات، وكل سؤال يمكنه تحديد السؤال التالي بنفسه.

export type WizardAnswerValue = string | number | string[];
export type WizardAnswers = Record<string, WizardAnswerValue | undefined>;

export interface WizardOption {
  value: string;
  label: string;
  hint?: string;
  tag?: string;
}

export interface WizardField {
  key: string;
  label: string;
  suffix?: string;
  min: number;
  max: number;
  step?: number;
  placeholder?: string;
  defaultValue?: number;
  hint?: string;
}

export type WizardQuestionKind = 'choice' | 'numbers' | 'multi' | 'contact';

export interface WizardQuestion {
  id: string;
  kind: WizardQuestionKind;
  /** نص السؤال كما يراه العميل */
  title: string;
  subtitle?: string;
  /** يمكن تخطي السؤال دون إجابة */
  optional?: boolean;
  options?: WizardOption[] | ((answers: WizardAnswers) => WizardOption[]);
  fields?: WizardField[] | ((answers: WizardAnswers) => WizardField[]);
  /** يظهر السؤال فقط إذا تحقق الشرط */
  when?: (answers: WizardAnswers) => boolean;
  /** السؤال التالي يعتمد على الإجابة الحالية */
  next?: (answers: WizardAnswers) => string;
  /** نص زر المتابعة */
  ctaLabel?: string;
}

export const RESULT_ID = 'result';
