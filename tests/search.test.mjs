// tests/search.test.mjs
// اختبارات تطبيع البحث العربي: الهمزات، التاء المربوطة، التشكيل، و«ال» التعريف.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeArabic, searchNeedles } from '../lib/search.ts';

test('normalizeArabic يوحّد الهمزات والألف المقصورة', () => {
  assert.equal(normalizeArabic('أسباح'), 'اسباح');
  assert.equal(normalizeArabic('إضاءة'), 'اضاءه');
  assert.equal(normalizeArabic('مصطفى'), 'مصطفي');
  assert.equal(normalizeArabic('مسؤول'), 'مسوول');
});

test('normalizeArabic يحذف التشكيل والتطويل ويوحّد المسافات', () => {
  assert.equal(normalizeArabic('  فِلْتَر  '), 'فلتر');
  assert.equal(normalizeArabic('مـسـبـح'), 'مسبح');
  assert.equal(normalizeArabic('حمام   سباحة'), 'حمام سباحه');
});

test('normalizeArabic يتجاهل حالة الأحرف اللاتينية', () => {
  assert.equal(normalizeArabic('Pool PUMP'), 'pool pump');
});

test('searchNeedles يزيل «ال» التعريف ويحتفظ بالصيغة الأصلية', () => {
  assert.deepEqual(searchNeedles('الفلتر'), ['الفلتر', 'فلتر']);
  assert.deepEqual(searchNeedles('فلتر'), ['فلتر']);
  assert.deepEqual(searchNeedles('ال'), []);
});

test('searchNeedles يعالج الفراغ والنصوص القصيرة', () => {
  assert.deepEqual(searchNeedles('   '), []);
  assert.deepEqual(searchNeedles('الاب'), ['الاب', 'اب']);
});
