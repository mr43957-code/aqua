// tests/helpers.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  slugify,
  uniqueSlug,
  truncate,
  formatFileSize,
  classNames,
} from '../lib/utils/helpers.ts';

test('slugify يحوّل العربية إلى لاتينية ويحذف الرموز', () => {
  assert.equal(slugify('حمام سباحة'), 'hmam-sbaha');
  assert.equal(slugify('  Hello World!!  '), 'hello-world');
  assert.equal(slugify('---'), '');
});

test('uniqueSlug يبني بادئة صحيحة ويضيف لاحقة', () => {
  const slug = uniqueSlug('Test Pool');
  assert.ok(slug.startsWith('test-pool-'));
  assert.ok(slug.length > 'test-pool-'.length);
});

test('truncate يقطع النص ويضيف ثلاث نقاط', () => {
  assert.equal(truncate('abcdef', 3), 'abc...');
  assert.equal(truncate('abc', 10), 'abc');
  assert.equal(truncate(null), '');
});

test('formatFileSize يحوّل الوحدات', () => {
  assert.equal(formatFileSize(0), '—');
  assert.equal(formatFileSize(512), '512.0 B');
  assert.equal(formatFileSize(1024), '1.0 KB');
  assert.equal(formatFileSize(1024 * 1024), '1.0 MB');
});

test('classNames يدمج القيم الصحيحة فقط', () => {
  assert.equal(classNames('a', false, null, undefined, 'b'), 'a b');
  assert.equal(classNames(), '');
});
