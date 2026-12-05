// tests/validation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  phoneSchema,
  optionalEmailSchema,
  optionalUuidSchema,
  quoteRequestSchema,
  contactRequestSchema,
  checkoutCustomerSchema,
  cartItemsSchema,
  firstZodError,
} from '../lib/utils/validation.ts';

const UUID = '11111111-1111-4111-8111-111111111111';

test('phoneSchema يقبل الأرقام ويرفض القصير', () => {
  assert.equal(phoneSchema.parse('01012345678'), '01012345678');
  assert.equal(phoneSchema.safeParse('123').success, false);
  assert.equal(phoneSchema.safeParse('abc').success, false);
});

test('optionalEmailSchema يقبل الفراغ ويرفض البريد غير الصالح', () => {
  assert.equal(optionalEmailSchema.parse(''), '');
  assert.equal(optionalEmailSchema.parse(undefined), '');
  assert.equal(optionalEmailSchema.parse('a@b.com'), 'a@b.com');
  assert.equal(optionalEmailSchema.safeParse('not-an-email').success, false);
});

test('optionalUuidSchema يحوّل الفراغ إلى null', () => {
  assert.equal(optionalUuidSchema.parse(''), null);
  assert.equal(optionalUuidSchema.parse(undefined), null);
  assert.equal(optionalUuidSchema.parse(UUID), UUID);
  assert.equal(optionalUuidSchema.safeParse('abc').success, false);
});

test('quoteRequestSchema يقبل طلبًا صالحًا ويرفض الاسم القصير', () => {
  const ok = quoteRequestSchema.safeParse({
    name: 'أحمد',
    phone: '01012345678',
    email: '',
    service_id: '',
    budget: '',
    timeline: '',
    details: '',
  });
  assert.equal(ok.success, true);

  const bad = quoteRequestSchema.safeParse({ name: 'أ', phone: '01012345678' });
  assert.equal(bad.success, false);
});

test('contactRequestSchema يتطلب بريدًا صالحًا ورسالة كافية', () => {
  const ok = contactRequestSchema.safeParse({
    name: 'أحمد',
    email: 'a@b.com',
    message: 'رسالة كافية الطول',
  });
  assert.equal(ok.success, true);

  assert.equal(
    contactRequestSchema.safeParse({ name: 'أحمد', email: 'bad', message: 'رسالة كافية' }).success,
    false
  );
});

test('checkoutCustomerSchema يتحقق من العنوان والهاتف', () => {
  const ok = checkoutCustomerSchema.safeParse({
    name: 'أحمد',
    phone: '01012345678',
    address: 'القاهرة، مدينة نصر',
  });
  assert.equal(ok.success, true);

  assert.equal(
    checkoutCustomerSchema.safeParse({ name: 'أحمد', phone: '1', address: 'x' }).success,
    false
  );
});

test('cartItemsSchema يرفض السلة الفارغة والكميات غير الصحيحة', () => {
  assert.equal(cartItemsSchema.safeParse([]).success, false);
  assert.equal(cartItemsSchema.safeParse([{ productId: UUID, quantity: 1 }]).success, true);
  assert.equal(cartItemsSchema.safeParse([{ productId: 'bad', quantity: 1 }]).success, false);
  assert.equal(cartItemsSchema.safeParse([{ productId: UUID, quantity: 0 }]).success, false);
  assert.equal(cartItemsSchema.safeParse([{ productId: UUID, quantity: 100 }]).success, false);
});

test('firstZodError يعيد أول رسالة عربية', () => {
  const result = quoteRequestSchema.safeParse({ name: 'أ', phone: '01012345678' });
  assert.equal(result.success, false);
  const message = firstZodError(result.error);
  assert.equal(typeof message, 'string');
  assert.ok(message.length > 0);
});
