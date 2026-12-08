// tests/engineering.test.mjs
// اختبارات محرك التصميم الهندسي — الحالات العشر المطلوبة في مواصفات المشروع.
import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultInput } from '../lib/engineering/defaults.ts';
import { calculateGeometry } from '../lib/engineering/geometry.ts';
import { calculateHydraulics } from '../lib/engineering/hydraulics.ts';
import { calculatePipeLine, pipeWarnings } from '../lib/engineering/pipes.ts';
import { calculatePump } from '../lib/engineering/pumps.ts';
import { calculateFilters } from '../lib/engineering/filters.ts';
import { calculateChemistry } from '../lib/engineering/chemistry.ts';
import { calculateHeating } from '../lib/engineering/heating.ts';
import { buildBoq } from '../lib/engineering/boq.ts';
import { calculateProject } from '../lib/engineering/engine.ts';

function close(actual, expected, tolerance = 1e-2) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected} ± ${tolerance}, got ${actual}`
  );
}

function geometryInput(overrides = {}) {
  return { ...createDefaultInput().geometry, ...overrides };
}

test('1) مستطيل 10×5×1.5 m: المساحة والحجم', () => {
  const g = calculateGeometry(
    geometryInput({
      shape: 'rectangle',
      lengthM: 10,
      widthM: 5,
      depthVaries: false,
      shallowDepthM: 1.5,
      deepDepthM: 1.5,
    })
  );
  close(g.waterSurfaceM2, 50);
  close(g.volumeM3, 75);
  close(g.avgDepthM, 1.5);
  assert.equal(g.warnings.filter((w) => w.severity === 'critical').length, 0);
});

test('2) عمق متغير خطي 1→2 m: V = A × (D1+D2)/2', () => {
  const g = calculateGeometry(
    geometryInput({
      shape: 'rectangle',
      lengthM: 10,
      widthM: 5,
      depthVaries: true,
      shallowDepthM: 1,
      deepDepthM: 2,
    })
  );
  close(g.waterSurfaceM2, 50);
  close(g.volumeM3, 75);
  close(g.avgDepthM, 1.5);
});

test('3) مسبح مركب من ثلاثة قطاعات: مجموع الأحجام', () => {
  const g = calculateGeometry(
    geometryInput({
      shape: 'composite',
      sections: [
        { id: 's1', label: 'قطاع 1', shape: 'rectangle', lengthM: 4, widthM: 5, shallowDepthM: 1.2, deepDepthM: 1.2, points: [], sharedWallDeductionM2: 0 },
        { id: 's2', label: 'قطاع 2', shape: 'rectangle', lengthM: 3, widthM: 5, shallowDepthM: 1.2, deepDepthM: 1.8, points: [], sharedWallDeductionM2: 0 },
        { id: 's3', label: 'قطاع 3', shape: 'rectangle', lengthM: 3, widthM: 5, shallowDepthM: 1.8, deepDepthM: 1.8, points: [], sharedWallDeductionM2: 0 },
      ],
    })
  );
  close(g.sections[0].volumeM3, 24);
  close(g.sections[1].volumeM3, 22.5);
  close(g.sections[2].volumeM3, 27);
  close(g.volumeM3, 73.5);
});

test('4) التدفق: Q = V / T مع احتياطي صفر', () => {
  const base = createDefaultInput();
  const g = calculateGeometry(
    geometryInput({ shape: 'rectangle', lengthM: 10, widthM: 5, depthVaries: false, shallowDepthM: 1, deepDepthM: 1 })
  );
  close(g.volumeM3, 50);
  const h = calculateHydraulics(
    { ...base.hydraulics, turnoverHours: 6, flowReservePercent: 0 },
    g
  );
  close(h.baseFlowM3h, 50 / 6);
  close(h.designFlowM3h, 50 / 6);
  close(h.designFlowLps, 50 / 6 / 3.6);
});

test('5) التسخين: E = 1.163 × V × ΔT والقدرة عند 24 ساعة', () => {
  const base = createDefaultInput();
  const g = calculateGeometry(
    geometryInput({ shape: 'rectangle', lengthM: 10, widthM: 5, depthVaries: false, shallowDepthM: 1, deepDepthM: 1 })
  );
  const water = { ...base.water, waterTempC: 20, targetTempC: 28, airTempC: 30, relativeHumidity: 55 };
  const heat = calculateHeating({ ...base.heating, heatUpHours: 24 }, water, g, 50, 0);
  close(heat.heatUpEnergyKwh, 1.163 * 50 * 8);
  close(heat.heatUpPowerKw, (1.163 * 50 * 8) / 24);
});

test('6) المواسير: السرعة و Darcy-Weisbach و Hazen-Williams', () => {
  const pipe = calculatePipeLine({
    id: 'test',
    name: 'خط اختبار',
    type: 'discharge',
    flowM3h: 10,
    lengthM: 10,
    internalDiameterMm: 50,
    roughnessMm: 0.0015,
    material: 'PVC-U',
    fittingK: 0,
    staticHeadM: 0,
    modes: ['filtration'],
    hazenC: 150,
  });
  const area = (Math.PI * 0.05 * 0.05) / 4;
  close(pipe.velocityMs, 10 / 3600 / area, 0.002);
  assert.ok(pipe.reynolds > 4000, 'يجب أن يكون التدفق مضطربًا');
  assert.ok(pipe.frictionLossM > 0);
  assert.ok(pipe.hazenWilliamsLossM > 0);
  close(pipe.totalLossM, pipe.frictionLossM, 1e-6);
});

test('7) الفلاتر: مساحة الترشيح وعدد الوحدات', () => {
  const base = createDefaultInput();
  const f = calculateFilters(
    { ...base.filter, filtrationRateM3hM2: 20, unitFilterAreaM2: 0.5, maxFlowPerUnitM3h: 0, unitsOverride: 0 },
    10
  );
  close(f.filterAreaM2, 0.5);
  assert.equal(f.unitCount, 1);
  close(f.areaPerUnitM2, 0.5);
  close(f.actualFiltrationRateM3hM2, 20);
});

test('8) الجرعات: 50 m³ ورفع 1 mg/L = 50 g مادة فعالة', () => {
  const base = createDefaultInput();
  const water = { ...base.water, fcMgL: 1, ph: 7.4, taMgL: 100, chMgL: 300, tdsMgL: 800, saltMgL: 0, cyaMgL: 30 };
  const chem = calculateChemistry(
    { ...base.chemistry, productId: 'cal-hypo-65', targetFcMgL: 2, targetPh: 7.4, targetSaltMgL: 0 },
    water,
    50
  );
  const dose = chem.dosings.find((d) => d.key === 'chlorine');
  assert.ok(dose, 'يجب أن تُحسب جرعة الكلور');
  close(dose.activeGrams, 50);
  close(dose.productGrams, 50 / 0.65);
});

test('9) التكاليف: الكمية الصافية والهالك وسعر الوحدة والإجمالي', () => {
  const pricing = {
    enabled: true,
    priceBook: [
      { key: 'item', unitPrice: 100, currency: 'EGP', source: 'عرض سعر اختبار', priceDate: '2026-12-07' },
    ],
    indirects: {
      laborPercent: 0,
      equipmentPercent: 0,
      transportPercent: 0,
      adminPercent: 0,
      testingPercent: 0,
      contingencyPercent: 0,
      marginPercent: 0,
      vatPercent: 0,
    },
    scenarioMultipliers: { economy: 1, standard: 1, premium: 1 },
    validityDays: 14,
  };
  const boq = buildBoq(
    [{ code: 'T-01', description: 'بند اختبار', category: 'testing', unit: 'm', netQty: 10, wastePercent: 10, priceKey: 'item' }],
    pricing
  );
  assert.equal(boq.items[0].netQty, 10);
  assert.equal(boq.items[0].purchaseQty, 11);
  assert.equal(boq.items[0].total, 1100);
  assert.equal(boq.total, 1100);
  assert.equal(boq.completenessPercent, 100);
});

test('10) المدخلات غير الصحيحة يجب أن تُنتج تنبيهات حرجة لا نتائج مضللة', () => {
  const g = calculateGeometry(
    geometryInput({
      shape: 'rectangle',
      lengthM: 0,
      widthM: 0,
      depthVaries: false,
      shallowDepthM: 0,
      deepDepthM: 0,
    })
  );
  assert.equal(g.volumeM3, 0);
  assert.ok(g.warnings.some((w) => w.severity === 'critical'));

  const zeroPipe = calculatePipeLine({
    id: 'zero',
    name: 'قطر صفر',
    type: 'suction',
    flowM3h: 10,
    lengthM: 5,
    internalDiameterMm: 0,
    roughnessMm: 0.0015,
    material: 'PVC-U',
    fittingK: 0,
    staticHeadM: 0,
    modes: ['filtration'],
    hazenC: 150,
  });
  assert.equal(zeroPipe.velocityMs, 0);
  assert.ok(pipeWarnings([zeroPipe]).some((w) => w.severity === 'critical'));

  const base = createDefaultInput();
  const pump = calculatePump(base.pump, 10, 12, 0, 26, 20, 380, 3);
  assert.equal(pump.curveAvailable, false);
  assert.ok(pump.warnings.some((w) => w.severity === 'critical' && w.id === 'pump-curve'));
});

test('تكامل: مشروع افتراضي لا يُعتبر جاهزًا للتنفيذ لوجود أخطاء حرجة', () => {
  const result = calculateProject(createDefaultInput());
  assert.ok(result.geometry.volumeM3 > 0);
  assert.ok(result.hydraulics.designFlowM3h > 0);
  assert.ok(result.readiness.critical > 0);
  assert.equal(result.readiness.canApprove, false);
  assert.ok(result.boq.items.length > 0);
  assert.ok(result.warnings.some((w) => w.severity === 'critical'));
});
