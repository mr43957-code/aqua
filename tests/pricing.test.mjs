// tests/pricing.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_QUOTE_PRICING,
  parseQuotePricing,
  calculateQuote,
  formatEGP,
  formatQty,
} from '../lib/quote/pricing.ts';

function makeInput(overrides = {}) {
  return {
    serviceType: 'new_pool',
    usage: 'villa',
    construction: 'concrete',
    finish: 'standard',
    equipmentTier: 'standard',
    circulationSystem: 'skimmer',
    heatingType: 'none',
    heaterCapacityKw: 0,
    length: 10,
    width: 5,
    shallowDepth: 1,
    deepDepth: 2,
    deckWidth: 1,
    fenceLength: 0,
    maintenanceMonths: 0,
    addons: {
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
    },
    name: 'عميل',
    phone: '01012345678',
    city: 'القاهرة',
    notes: '',
    ...overrides,
  };
}

test('الحسابات الهندسية الأساسية صحيحة', () => {
  const result = calculateQuote(makeInput(), DEFAULT_QUOTE_PRICING);
  assert.equal(result.metrics.waterSurface, 50);
  assert.equal(result.metrics.perimeter, 30);
  assert.equal(result.metrics.avgDepth, 1.5);
  assert.equal(result.metrics.volume, 75);
  assert.equal(result.metrics.wallSurface, 45);
  assert.equal(result.metrics.totalSurface, 95);
  assert.equal(result.metrics.turnoverHours, 6);
  assert.equal(result.metrics.requiredFlow, 12.5);
  assert.equal(result.metrics.pumpCount, 1);
  assert.equal(result.metrics.skimmerCount, 2);
  assert.equal(result.metrics.mainDrainCount, 1);
  assert.equal(result.metrics.returnCount, 4);
  assert.equal(result.metrics.lightCount, 3);
  assert.equal(result.metrics.balanceTankVolume, 7.5);
  assert.equal(result.metrics.suggestedHeaterKw, 25);
});

test('السبا يُعامل كاستخدام عالي الحمل في تدوير المياه', () => {
  const result = calculateQuote(makeInput({ usage: 'spa' }), DEFAULT_QUOTE_PRICING);
  assert.equal(result.metrics.turnoverHours, 4);
  assert.equal(result.metrics.requiredFlow, 18.8);
});

test('الأسعار الافتراضية معطّلة ولا تُنتج إجماليًا مدفوعًا', () => {
  const result = calculateQuote(makeInput(), DEFAULT_QUOTE_PRICING);
  assert.equal(result.enabled, false);
  assert.equal(result.priced, false);
  assert.equal(result.total, 0);
  assert.ok(result.missing.length > 0);
});

test('parseQuotePricing يدمج القيم ويقيّد النسب', () => {
  const parsed = parseQuotePricing({
    enabled: true,
    vatPercent: 500,
    validityDays: 999,
    equipment: { installationPercent: 400 },
  });
  assert.equal(parsed.enabled, true);
  assert.equal(parsed.currency, 'EGP');
  assert.equal(parsed.vatPercent, 100);
  assert.equal(parsed.validityDays, 365);
  assert.equal(parsed.equipment.installationPercent, 100);
});

test('parseQuotePricing يتعامل مع JSON غير صالح بأمان', () => {
  const parsed = parseQuotePricing('{not-json');
  assert.equal(parsed.enabled, false);
  assert.equal(parsed.version, 1);
  assert.equal(parsed.rates.excavationPerM3, 0);
});

test('parseQuotePricing يقرأ نص JSON صالحًا', () => {
  const parsed = parseQuotePricing(JSON.stringify({ enabled: true, rates: { concretePerM3: 1500 } }));
  assert.equal(parsed.enabled, true);
  assert.equal(parsed.rates.concretePerM3, 1500);
});

test('formatEGP و formatQty ينسّقان الأرقام', () => {
  assert.equal(formatEGP(1234.6), '1,235 ج.م');
  assert.equal(formatEGP(Number.NaN), '0 ج.م');
  assert.equal(formatQty(12.34), '12.3');
  assert.equal(formatQty(Number.NaN), '0');
});
