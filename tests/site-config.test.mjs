// tests/site-config.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PHONE_DISPLAY,
  PHONE_TEL,
  SITE_NAME,
  WHATSAPP_NUMBER,
  normalizePhone,
  whatsappLink,
} from '../lib/site-config.ts';

test('بيانات الموقع الأساسية موجودة', () => {
  assert.equal(typeof SITE_NAME, 'string');
  assert.ok(SITE_NAME.length > 0);
  assert.match(PHONE_DISPLAY, /^[0-9]+$/);
  assert.equal(PHONE_TEL, `+${WHATSAPP_NUMBER}`);
});

test('normalizePhone يعيد القيمة أو الرقم الافتراضي', () => {
  assert.equal(normalizePhone('01012345678'), '01012345678');
  assert.equal(normalizePhone(''), PHONE_DISPLAY);
  assert.equal(normalizePhone(null), PHONE_DISPLAY);
  assert.equal(normalizePhone(undefined), PHONE_DISPLAY);
});

test('whatsappLink يبني رابط واتساب صحيحًا', () => {
  const plain = whatsappLink();
  assert.ok(plain.startsWith(`https://wa.me/${WHATSAPP_NUMBER}`));

  const withText = whatsappLink('مرحبًا');
  assert.ok(withText.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`));
  assert.ok(withText.includes(encodeURIComponent('مرحبًا')));
});
