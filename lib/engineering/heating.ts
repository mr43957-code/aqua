// lib/engineering/heating.ts
// التسخين والفقد الحراري: ASHRAE evaporation + convection + radiation + conduction + makeup.

import type {
  DesignValue,
  EngineeringWarning,
  GeometryResult,
  HeatLossBreakdown,
  HeatingInput,
  HeatingResult,
  Severity,
  WaterConditions,
} from './types.ts';
import { round } from './geometry.ts';

const SIGMA = 5.670374419e-8;

/** ضغط بخار التشبع للماء (kPa) — Tetens. */
export function saturationVaporPressureKpa(tempC: number): number {
  return 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
}

export function latentHeatKjKg(tempC: number): number {
  // تقريب خطي شائع في نطاق 0–100 °C
  return 2500.9 - 2.36 * tempC;
}

function warn(warnings: EngineeringWarning[], id: string, severity: Severity, message: string, basis?: string): void {
  warnings.push({ id, section: 'heating', severity, message, basis });
}

export function calculateHeating(
  input: HeatingInput,
  water: WaterConditions,
  geometry: GeometryResult,
  volumeM3: number,
  backwashWaterM3: number
): HeatingResult {
  const warnings: EngineeringWarning[] = [];
  const values: DesignValue[] = [];

  const deltaT = Math.max(0, water.targetTempC - water.waterTempC);
  const energyKwh = 1.163 * Math.max(0, volumeM3) * deltaT;
  const heatUpPower = input.heatUpHours > 0 ? energyKwh / input.heatUpHours : 0;
  if (input.heatUpHours <= 0) {
    warn(warnings, 'heat-hours', 'high', 'زمن التسخين غير مدخل. قدرة التسخين المطلوبة غير محسوبة.');
  }
  if (volumeM3 <= 0) {
    warn(warnings, 'heat-volume', 'critical', 'حجم المياه صفر. حسابات التسخين غير ممكنة.');
  }

  const area = Math.max(0, geometry.waterSurfaceM2);
  const tw = water.targetTempC > 0 ? water.targetTempC : water.waterTempC;
  const ta = water.airTempC;
  const rh = Math.min(100, Math.max(0, water.relativeHumidity)) / 100;
  const pvWater = saturationVaporPressureKpa(tw);
  const pvAir = rh * saturationVaporPressureKpa(ta);
  const deltaP = Math.max(0, pvWater - pvAir);
  const velocity = Math.max(0, water.windSpeedMs);
  const Y = input.latentHeatKjKg > 0 ? input.latentHeatKjKg : latentHeatKjKg(tw);
  const fa = Math.max(0.1, input.activityFactor || 1);

  // ASHRAE: w = (A/Y)(pw − pa)(0.089 + 0.0782 V) Fa  [kg/s]
  const evapKgS = (area / Y) * deltaP * (0.089 + 0.0782 * velocity) * fa;
  const evapKgH = evapKgS * 3600;
  const evapKw = evapKgS * Y;

  const hConv = input.convectionCoefficientWm2K > 0 ? input.convectionCoefficientWm2K : 3.1 + 4.1 * velocity;
  const convKw = (hConv * area * Math.max(0, tw - ta)) / 1000;

  const tSky = input.skyTempC !== 0 ? input.skyTempC : ta;
  const emissivity = input.emitterEmissivity > 0 ? input.emitterEmissivity : 0.95;
  const radKw =
    (emissivity * SIGMA * area * (Math.pow(tw + 273.15, 4) - Math.pow(tSky + 273.15, 4))) / 1000;

  const envelopeArea = geometry.floorAreaM2 + geometry.wallAreaM2;
  const condKw =
    input.envelopeUValueWm2K > 0
      ? (input.envelopeUValueWm2K * envelopeArea * Math.max(0, tw - (input.groundTempC || ta))) / 1000
      : 0;

  const pipeKw = Math.max(0, input.pipeLossKw);

  const makeupM3 = evapKgH * 24 / 1000 + Math.max(0, backwashWaterM3);
  const makeupKw = (makeupM3 * 1.163 * Math.max(0, tw - (input.makeupWaterTempC || ta))) / 24;

  const losses: HeatLossBreakdown[] = [
    { key: 'evaporation', label: 'التبخر (ASHRAE)', kw: evapKw, formula: 'w = (A/Y)(p_w − p_a)(0.089 + 0.0782V)F_a', note: `ΔP = ${round(deltaP, 3)} kPa، F_a = ${fa}` },
    { key: 'convection', label: 'الحمل الحراري من السطح', kw: convKw, formula: 'Q = h_c A (T_w − T_a)', note: `h_c = ${round(hConv, 2)} W/m²K` },
    { key: 'radiation', label: 'الإشعاع', kw: Math.max(0, radKw), formula: 'Q = ε σ A (T_w⁴ − T_sky⁴)', note: `T_sky = ${round(tSky)} °C` },
    { key: 'conduction', label: 'التوصيل عبر الجدران والقاع', kw: condKw, formula: 'Q = U A (T_w − T_ground)', note: input.envelopeUValueWm2K > 0 ? `U = ${input.envelopeUValueWm2K} W/m²K` : 'U غير مدخل — لم يُحسب' },
    { key: 'pipes', label: 'الأنابيب والمعدات', kw: pipeKw, formula: 'مدخل من تصميم الأنابيب/المعدات', note: pipeKw > 0 ? 'قيمة مدخلة' : 'غير مدخلة' },
    { key: 'makeup', label: 'مياه التعويض', kw: makeupKw, formula: 'V_makeup × 1.163 × ΔT / 24', note: `V_makeup ≈ ${round(makeupM3, 2)} m³/day` },
  ];

  const totalLossKw = losses.reduce((s, l) => s + l.kw, 0);
  const surfaceLoss = evapKw + convKw + Math.max(0, radKw);
  const otherLoss = totalLossKw - surfaceLoss;
  const coveredHours = Math.min(24, Math.max(0, input.coverHoursPerDay));
  const coverFactor = Math.min(1, Math.max(0, input.coverLossFactor || 0.2));
  const coveredLossKw = surfaceLoss * ((1 - coveredHours / 24) + (coveredHours / 24) * coverFactor) + otherLoss;
  const dailyLossKwh = totalLossKw * 24;
  const dailyCoveredKwh = coveredLossKw * 24;

  let installedKw = 0;
  if (input.heaterType === 'electric') {
    installedKw = input.heaterThermalKw > 0 ? input.heaterThermalKw : input.heaterElectricKw;
  } else if (input.heaterType === 'heat_pump') {
    installedKw =
      input.heaterThermalKw > 0
        ? input.heaterThermalKw
        : input.heatPumpElectricKw * Math.max(0, input.heatPumpCop);
  } else if (input.heaterType === 'gas') {
    installedKw = input.heaterThermalKw * Math.max(0, input.boilerEfficiency || 1);
  } else if (input.heaterType === 'heat_exchanger') {
    installedKw = input.heatExchangerCapacityKw;
  } else if (input.heaterType === 'solar') {
    installedKw = input.heaterThermalKw * (Math.max(0, input.solarFractionPercent) / 100);
  }

  const requiredKw = heatUpPower + totalLossKw;
  const heaterAdequate = installedKw > 0 && installedKw + 1e-6 >= requiredKw;

  if (input.heaterType !== 'none') {
    if (installedKw <= 0) {
      warn(warnings, 'heat-capacity-missing', 'high', 'قدرة السخان غير مدخلة من الكتالوج. لا يمكن التحقق من كفايته.');
    } else if (!heaterAdequate) {
      warn(warnings, 'heat-capacity-small', 'high', `القدرة المركبة ${round(installedKw)} kW أقل من المطلوب ${round(requiredKw)} kW (تسخين + فقد).`);
    }
    if (input.heaterType === 'heat_pump' && input.heatPumpCop <= 0) {
      warn(warnings, 'heat-cop', 'high', 'COP المضخة الحرارية غير مدخل عند ظروف التشغيل. لا يجوز استخدام COP اسمي عام.');
    }
    if (input.heaterType === 'gas' && input.boilerEfficiency <= 0) {
      warn(warnings, 'heat-boiler-eff', 'medium', 'كفاءة الغلاية غير مدخلة.');
    }
  }
  if (input.envelopeUValueWm2K <= 0) {
    warn(warnings, 'heat-uvalue', 'medium', 'معامل انتقال الحرارة U للجدران/القاع غير مدخل؛ فقد التوصيل غير محسوب.');
  }
  if (water.relativeHumidity <= 0) {
    warn(warnings, 'heat-rh', 'medium', 'الرطوبة النسبية غير مدخلة؛ التبخر غير موثوق.');
  }
  if (area <= 0) {
    warn(warnings, 'heat-area', 'critical', 'مساحة سطح المياه صفر؛ الفقد الحراري غير محسوب.');
  }

  const monthlySaving = (dailyLossKwh - dailyCoveredKwh) * 30;
  const payback =
    input.coverCostEgp > 0 && input.energyCostPerKwh > 0 && monthlySaving > 0
      ? input.coverCostEgp / (monthlySaving * input.energyCostPerKwh)
      : null;

  const push = (
    key: string,
    label: string,
    value: number | string,
    unit: string,
    provenance: DesignValue['provenance'],
    formula?: string,
    note?: string
  ) => values.push({ key, label, value, unit, provenance, formula, note });

  push('deltaT', 'فرق الحرارة المطلوب', round(deltaT), 'K', 'computed', 'T_target − T_current');
  push('heatEnergy', 'الطاقة اللازمة لرفع الحرارة', round(energyKwh), 'kWh', 'computed', 'E = 1.163 × V × ΔT');
  push('heatPower', 'القدرة اللازمة للتسخين', round(heatUpPower), 'kW', 'computed', 'P = E / t');
  push('evaporation', 'معدل التبخر', round(evapKgH, 2), 'kg/h', 'computed', 'ASHRAE evaporation equation');
  push('totalLoss', 'إجمالي الفقد الحراري', round(totalLossKw), 'kW', 'computed', 'Σ مكونات الفقد');
  push('requiredHeater', 'قدرة السخان المطلوبة', round(requiredKw), 'kW', 'computed', 'P_heat-up + P_loss');
  push('installedHeater', 'القدرة المركبة', round(installedKw), 'kW', installedKw > 0 ? 'catalog' : 'default');
  push('dailyLoss', 'الطاقة المفقودة يوميًا', round(dailyLossKwh), 'kWh/day', 'computed', 'P_loss × 24');
  push('dailyCovered', 'الطاقة المفقودة يوميًا بالغطاء', round(dailyCoveredKwh), 'kWh/day', 'computed', 'فقد السطح × ساعات الغطاء + الفقد الآخر');
  push('coverSaving', 'توفير الغطاء اليومي', round(dailyLossKwh - dailyCoveredKwh), 'kWh/day', 'estimate', 'الفرق بين الحالتين');
  push('coverSavingMonth', 'توفير الغطاء الشهري', round(monthlySaving), 'kWh/month', 'estimate', '× 30 يوم');
  if (payback !== null) push('coverPayback', 'فترة استرداد تكلفة الغطاء', round(payback, 1), 'شهر', 'estimate', 'تكلفة الغطاء / (توفير شهري × سعر kWh)');

  return {
    heatUpEnergyKwh: round(energyKwh),
    heatUpPowerKw: round(heatUpPower),
    evaporationKgH: round(evapKgH, 2),
    losses: losses.map((l) => ({ ...l, kw: round(l.kw) })),
    totalLossKw: round(totalLossKw),
    coveredLossKw: round(coveredLossKw),
    uncoveredLossKw: round(totalLossKw),
    dailyLossKwh: round(dailyLossKwh),
    dailyLossCoveredKwh: round(dailyCoveredKwh),
    requiredHeaterKw: round(requiredKw),
    installedHeaterKw: round(installedKw),
    heaterAdequate,
    heatPumpThermalKw: round(input.heatPumpElectricKw * Math.max(0, input.heatPumpCop)),
    coverSavingKwhPerDay: round(dailyLossKwh - dailyCoveredKwh),
    coverSavingKwhPerMonth: round(monthlySaving),
    coverPaybackMonths: payback === null ? null : round(payback, 1),
    values,
    warnings,
  };
}
