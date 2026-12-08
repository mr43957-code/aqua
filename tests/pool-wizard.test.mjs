// tests/pool-wizard.test.mjs — اختبارات محرك أسئلة مساعد التصميم
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  POOL_QUESTIONS,
  applyDefaults,
  buildPath,
  estimateRemainingSteps,
  firstQuestionId,
  getQuestion,
  nextQuestionId,
  validateQuestion,
} from '../lib/wizard/questions.ts';
import {
  buildQuoteInput,
  resolveSize,
  sizeNotes,
  withHeaterSuggestion,
} from '../lib/wizard/summary.ts';
import { DEFAULT_QUOTE_PRICING, calculateQuote } from '../lib/quote/pricing.ts';

const contact = { name: 'أحمد', phone: '01012345678' };

test('1) المسار يبدأ بسؤال الخدمة ويصل إلى النتيجة', () => {
  assert.equal(firstQuestionId({}), 'service');
  const path = buildPath({ ...contact });
  assert.equal(path[0], 'service');
  assert.ok(path.includes('usage'));
  assert.ok(path.length > 3);
});

test('2) "لا أعرف المقاس" يتخطى الشكل والأبعاد ويسأل فئة المساحة', () => {
  const answers = {
    service: 'new_pool',
    usage: 'villa',
    sizeKnowledge: 'unknown',
    sizeClass: 'medium',
    ...contact,
  };
  const path = buildPath(answers);
  assert.ok(path.includes('sizeClass'));
  assert.ok(!path.includes('shape'));
  assert.ok(!path.includes('dimensions'));

  const input = buildQuoteInput(answers);
  assert.ok(input.length > 0 && input.width > 0);
  assert.ok(Math.abs(input.length * input.width - 30) < 0.001);
});

test('3) الشكل الحر يذهب إلى سؤال المساحة لا إلى الأبعاد', () => {
  const path = buildPath({
    service: 'new_pool',
    usage: 'villa',
    sizeKnowledge: 'known',
    shape: 'freeform',
    area: 40,
    ...contact,
  });
  assert.ok(path.includes('shape'));
  assert.ok(path.includes('freeformSize'));
  assert.ok(!path.includes('dimensions'));
});

test('4) الدائرة تُحوَّل إلى مستطيل مكافئ بنفس المساحة', () => {
  const size = resolveSize({ sizeKnowledge: 'known', shape: 'circle', diameter: 6 });
  assert.ok(Math.abs(size.length * size.width - (Math.PI * 36) / 4) < 1e-9);
  assert.equal(size.note, 'circle');
});

test('5) العمق المتغير يولد سؤال العمق الضحل/العميق، والثابت لا', () => {
  const variable = buildPath({
    service: 'new_pool',
    usage: 'villa',
    sizeKnowledge: 'known',
    shape: 'rectangle',
    length: 10,
    width: 5,
    depthMode: 'variable',
    ...contact,
  });
  assert.ok(variable.includes('depthRange'));
  assert.ok(!variable.includes('depthUniform'));

  const uniform = buildPath({
    service: 'new_pool',
    usage: 'villa',
    sizeKnowledge: 'known',
    shape: 'rectangle',
    length: 10,
    width: 5,
    depthMode: 'uniform',
    ...contact,
  });
  assert.ok(uniform.includes('depthUniform'));
  assert.ok(!uniform.includes('depthRange'));
});

test('6) اختيار التسخين يحدد السؤال التالي', () => {
  assert.equal(nextQuestionId('heating', { service: 'new_pool', heating: 'electric' }), 'heater');
  assert.equal(nextQuestionId('heating', { service: 'new_pool', heating: 'none' }), 'addons');
});

test('7) الصيانة تتخطى أسئلة الإنشاء والتشطيب والمعدات', () => {
  const path = buildPath({
    service: 'maintenance',
    usage: 'villa',
    sizeKnowledge: 'unknown',
    sizeClass: 'small',
    ...contact,
  });
  assert.ok(path.includes('maintenanceMonths'));
  assert.ok(!path.includes('construction'));
  assert.ok(!path.includes('finish'));
  assert.ok(!path.includes('equipment'));
  assert.ok(!path.includes('surroundings'));

  const input = buildQuoteInput({
    service: 'maintenance',
    maintenanceMonths: 6,
    sizeKnowledge: 'unknown',
    sizeClass: 'small',
  });
  assert.equal(input.deckWidth, 0);
  assert.equal(input.fenceLength, 0);
  assert.equal(input.maintenanceMonths, 6);
});

test('8) الأوفرفلو يضيف بند خزان التوازن في محرك التسعير', () => {
  const input = buildQuoteInput({
    service: 'new_pool',
    usage: 'villa',
    sizeKnowledge: 'known',
    shape: 'rectangle',
    length: 10,
    width: 5,
    depthMode: 'variable',
    shallowDepth: 1.2,
    deepDepth: 2,
    construction: 'concrete',
    circulation: 'overflow',
    finish: 'standard',
    equipment: 'standard',
    heating: 'none',
  });
  const quote = calculateQuote(input, DEFAULT_QUOTE_PRICING);
  assert.ok(quote.lines.some((line) => line.key === 'balance-tank'));
  assert.ok(quote.metrics.balanceTankVolume > 0);
});

test('9) اقتراح السخان يُطبَّق عندما يتركه العميل صفرًا', () => {
  const base = buildQuoteInput({
    service: 'new_pool',
    usage: 'villa',
    sizeKnowledge: 'known',
    shape: 'rectangle',
    length: 8,
    width: 4,
    depthMode: 'uniform',
    depth: 1.5,
    heating: 'heat_pump',
    heaterCapacityKw: 0,
  });
  const baseQuote = calculateQuote(base, DEFAULT_QUOTE_PRICING);
  assert.ok(baseQuote.metrics.suggestedHeaterKw > 0);

  const resolved = withHeaterSuggestion(base, baseQuote.metrics.suggestedHeaterKw);
  assert.equal(resolved.heaterCapacityKw, baseQuote.metrics.suggestedHeaterKw);

  const untouched = withHeaterSuggestion(base, 0);
  assert.equal(untouched.heaterCapacityKw, 0);
});

test('10) التحقق يرفض بيانات ناقصة أو غير منطقية', () => {
  const contactQuestion = getQuestion('contact');
  assert.ok(contactQuestion);
  assert.match(validateQuestion(contactQuestion, { name: 'أ', phone: '' }) ?? '', /اسم/);
  assert.match(validateQuestion(contactQuestion, { name: 'أحمد', phone: '123' }) ?? '', /هاتف/);
  assert.equal(validateQuestion(contactQuestion, { name: 'أحمد', phone: '01012345678' }), null);

  const depthQuestion = getQuestion('depthRange');
  assert.ok(depthQuestion);
  const problem = validateQuestion(depthQuestion, { shallowDepth: 2, deepDepth: 1.2 });
  assert.match(problem ?? '', /العمق العميق/);

  const serviceQuestion = getQuestion('service');
  assert.ok(serviceQuestion);
  assert.match(validateQuestion(serviceQuestion, {}) ?? '', /اختر/);
  assert.equal(validateQuestion(serviceQuestion, { service: 'new_pool' }), null);
});

test('11) القيم الافتراضية تُعبّأ مرة واحدة دون كائن جديد عند الاكتمال', () => {
  const question = getQuestion('depthRange');
  assert.ok(question);
  const filled = applyDefaults(question, {});
  assert.equal(filled.shallowDepth, 1.2);
  assert.equal(filled.deepDepth, 2);
  assert.equal(applyDefaults(question, filled), filled);

  const filledAgain = applyDefaults(question, { shallowDepth: 1.2 });
  assert.equal(filledAgain.deepDepth, 2);
});

test('12) ملاحظات الشفافية تظهر عند الأشكال غير المستطيلة', () => {
  const notes = sizeNotes({ sizeKnowledge: 'known', shape: 'circle', diameter: 6 });
  assert.ok(notes.some((note) => note.includes('الدائري')));
  assert.ok(notes.some((note) => note.includes('تقديرية')));

  const unknownNotes = sizeNotes({ sizeKnowledge: 'unknown', sizeClass: 'large' });
  assert.ok(unknownNotes.some((note) => note.includes('فئة المساحة')));
});

test('13) تقدير الخطوات المتبقية ينتهي ولا يدور بلا نهاية', () => {
  for (const question of POOL_QUESTIONS) {
    const remaining = estimateRemainingSteps(question.id, {
      service: 'new_pool',
      usage: 'hotel',
      sizeKnowledge: 'known',
      shape: 'rectangle',
      length: 12,
      width: 6,
      depthMode: 'variable',
      shallowDepth: 1.2,
      deepDepth: 2.4,
      construction: 'concrete',
      circulation: 'skimmer',
      finish: 'premium',
      equipment: 'premium',
      heating: 'electric',
      heaterCapacityKw: 20,
      ...contact,
    });
    assert.ok(remaining >= 0 && remaining <= 40, `سؤال ${question.id} أعطى ${remaining}`);
  }
});

test('14) تكامل: إجابات كاملة تنتج حجومًا وبندا صالحة', () => {
  const input = buildQuoteInput({
    service: 'new_pool',
    usage: 'villa',
    sizeKnowledge: 'known',
    shape: 'rectangle',
    length: 10,
    width: 5,
    depthMode: 'variable',
    shallowDepth: 1.2,
    deepDepth: 2,
    construction: 'concrete',
    circulation: 'skimmer',
    finish: 'standard',
    equipment: 'standard',
    heating: 'none',
    addons: ['saltSystem', 'cover'],
    deckWidth: 1.2,
    fenceLength: 0,
    ...contact,
  });
  const quote = calculateQuote(input, DEFAULT_QUOTE_PRICING);
  assert.ok(quote.metrics.volume > 0);
  assert.ok(quote.metrics.requiredFlow > 0);
  assert.ok(quote.lines.length > 0);
  assert.ok(quote.lines.some((line) => line.key === 'salt'));
  assert.ok(quote.lines.some((line) => line.key === 'cover'));
  assert.equal(input.name, 'أحمد');
});
