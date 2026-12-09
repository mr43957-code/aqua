// lib/engineering/civil.ts
// الحصر المدني: حفر، خرسانة، حديد، عزل، تشطيبات. حصر مبدئي وليس تصميمًا إنشائيًا.

import type {
  CivilInput,
  CivilResult,
  DesignValue,
  EngineeringWarning,
  GeometryResult,
  RebarBreakdown,
  RebarSpec,
  Severity,
} from './types.ts';
import { round } from './geometry.ts';

function warn(warnings: EngineeringWarning[], id: string, severity: Severity, message: string, basis?: string): void {
  warnings.push({ id, section: 'civil', severity, message, basis });
}

export function rebarWeightKg(totalLengthM: number, diameterMm: number, lapPercent = 0, wastePercent = 0): number {
  if (totalLengthM <= 0 || diameterMm <= 0) return 0;
  const kgPerM = (diameterMm * diameterMm) / 162;
  return totalLengthM * kgPerM * (1 + Math.max(0, lapPercent) / 100) * (1 + Math.max(0, wastePercent) / 100);
}

function slabRebar(label: string, sideM: number, spec: RebarSpec): RebarBreakdown {
  const spacing = Math.max(0.05, spec.spacingMm / 1000);
  const barsPerDirection = sideM > 0 ? Math.ceil(sideM / spacing) + 1 : 0;
  const lengthPerBar = sideM + 2 * Math.max(0, spec.anchorageM);
  const directions = 2;
  const totalLength = barsPerDirection * lengthPerBar * directions * Math.max(1, spec.layers);
  return {
    key: label,
    label,
    diameterMm: spec.diameterMm,
    totalLengthM: round(totalLength),
    weightKg: round(rebarWeightKg(totalLength, spec.diameterMm, spec.lapPercent, spec.wastePercent)),
  };
}

function wallRebar(perimeterM: number, heightM: number, spec: RebarSpec): RebarBreakdown {
  const spacing = Math.max(0.05, spec.spacingMm / 1000);
  const verticalCount = perimeterM > 0 ? Math.ceil(perimeterM / spacing) + 1 : 0;
  const verticalLength = verticalCount * (heightM + 2 * Math.max(0, spec.anchorageM)) * Math.max(1, spec.layers);
  const horizontalCount = heightM > 0 ? Math.ceil(heightM / spacing) : 0;
  const horizontalLength = horizontalCount * perimeterM * 2;
  const totalLength = verticalLength + horizontalLength;
  return {
    key: 'wall',
    label: 'حديد الحوائط',
    diameterMm: spec.diameterMm,
    totalLengthM: round(totalLength),
    weightKg: round(rebarWeightKg(totalLength, spec.diameterMm, spec.lapPercent, spec.wastePercent)),
  };
}

function beamRebar(perimeterM: number, beamWidthM: number, beamDepthM: number, spec: RebarSpec): RebarBreakdown {
  const longitudinal = 4 * perimeterM;
  const stirrupSpacing = Math.max(0.05, spec.spacingMm / 1000);
  const stirrupCount = perimeterM > 0 ? Math.ceil(perimeterM / stirrupSpacing) : 0;
  const stirrupLength = 2 * (beamWidthM + beamDepthM) + 0.2;
  const totalLength = longitudinal + stirrupCount * stirrupLength;
  return {
    key: 'beam',
    label: 'حديد الكمرات',
    diameterMm: spec.diameterMm,
    totalLengthM: round(totalLength),
    weightKg: round(rebarWeightKg(totalLength, spec.diameterMm, spec.lapPercent, spec.wastePercent)),
  };
}

export function calculateCivil(input: CivilInput, geometry: GeometryResult): CivilResult {
  const warnings: EngineeringWarning[] = [];
  const values: DesignValue[] = [];

  const isConcrete = input.construction === 'concrete';
  const footprint = Math.max(0, geometry.footprintAreaM2);
  const perimeter = Math.max(0, geometry.perimeterM);
  const avgDepth = Math.max(0, geometry.avgDepthM);
  const maxDepth = Math.max(0, geometry.maxDepthM);

  const allowance = Math.max(0, input.workingAllowanceM);
  const depth = maxDepth + Math.max(0, input.blindingThicknessM) + Math.max(0, input.floorThicknessM) + Math.max(0, input.excavationDepthAllowanceM);
  const bottomArea = footprint + perimeter * allowance + Math.PI * allowance ** 2;
  const bottomPerimeter = perimeter + 2 * Math.PI * allowance;
  const slope = Math.max(0, input.sideSlopeHToV) * depth;
  const topArea = bottomArea + bottomPerimeter * slope + Math.PI * slope ** 2;
  const theoretical = footprint * depth;
  const actual =
    depth > 0 ? (depth / 3) * (bottomArea + topArea + Math.sqrt(Math.max(0, bottomArea * topArea))) : 0;
  const reusable = actual * (Math.max(0, Math.min(100, input.soilReusePercent)) / 100);
  const disposal = (actual - reusable) * (1 + Math.max(0, input.soilSwellPercent) / 100);

  const wallHeight = avgDepth + Math.max(0, input.freeboardM);
  const blinding = isConcrete ? bottomArea * Math.max(0, input.blindingThicknessM) : 0;
  const floorConcrete = isConcrete ? footprint * Math.max(0, input.floorThicknessM) : 0;
  const wallConcrete = isConcrete ? perimeter * wallHeight * Math.max(0, input.wallThicknessM) : 0;
  const beamConcrete = isConcrete
    ? perimeter * Math.max(0, input.topBeamWidthM) * Math.max(0, input.topBeamDepthM)
    : 0;
  const stepsConcrete = isConcrete ? Math.max(0, input.stepsConcreteM3) : 0;

  const roomFloor = isConcrete
    ? Math.max(0, input.equipmentRoomLengthM) * Math.max(0, input.equipmentRoomWidthM) * Math.max(0, input.equipmentRoomFloorThicknessM)
    : 0;
  const roomWalls = isConcrete
    ? 2 *
      (Math.max(0, input.equipmentRoomLengthM) + Math.max(0, input.equipmentRoomWidthM)) *
      Math.max(0, input.equipmentRoomHeightM) *
      Math.max(0, input.equipmentRoomWallThicknessM)
    : 0;

  const tankFloor = isConcrete
    ? Math.max(0, input.balanceTankLengthM) * Math.max(0, input.balanceTankWidthM) * Math.max(0, input.balanceTankFloorThicknessM)
    : 0;
  const tankWalls = isConcrete
    ? 2 *
      (Math.max(0, input.balanceTankLengthM) + Math.max(0, input.balanceTankWidthM)) *
      Math.max(0, input.balanceTankHeightM) *
      Math.max(0, input.balanceTankWallThicknessM)
    : 0;

  const reinforced = floorConcrete + wallConcrete + beamConcrete + stepsConcrete + roomFloor + roomWalls + tankFloor + tankWalls;
  const totalConcrete = blinding + reinforced;

  const side = Math.sqrt(footprint);
  const rebar: RebarBreakdown[] = isConcrete
    ? [
        slabRebar('حديد القاع', side, input.floorRebar),
        wallRebar(perimeter, wallHeight, input.wallRebar),
        beamRebar(perimeter, input.topBeamWidthM, input.topBeamDepthM, input.beamRebar),
      ]
    : [];
  const rebarTotal = rebar.reduce((s, r) => s + r.weightKg, 0);

  const wpArea = Math.max(0, geometry.waterproofingAreaM2);
  const primerL = wpArea * Math.max(0, input.primerRateLPerM2);
  const membraneKg = wpArea * Math.max(1, input.membraneLayers) * Math.max(0, input.membraneRateKgPerM2);
  const meshM2 = wpArea * Math.max(0, input.meshRateM2PerM2);
  const waterstopM = Math.max(0, input.waterstopLengthM);
  const protectionKg = wpArea * Math.max(0, input.protectionLayerKgPerM2);

  const tileArea = Math.max(0, geometry.finishAreaM2);
  const tileW = Math.max(0.01, input.tileWidthMm / 1000);
  const tileH = Math.max(0.01, input.tileHeightMm / 1000);
  const tileCount = Math.ceil(tileArea / (tileW * tileH)) * (1 + Math.max(0, input.tileWastePercent) / 100);
  const adhesive = tileArea * Math.max(0, input.tileAdhesiveKgPerM2);
  const grout = tileArea * Math.max(0, input.tileGroutKgPerM2);

  const deckWidth = Math.max(0, input.deckWidthM);
  const deckArea = perimeter * deckWidth + 4 * deckWidth * deckWidth;
  const coping = perimeter;

  if (footprint <= 0) warn(warnings, 'civil-footprint', 'critical', 'مساحة المسبح صفر. الحصر المدني غير ممكن.');
  if (!isConcrete) {
    warn(warnings, 'civil-not-concrete', 'medium', 'نوع الإنشاء ليس خرسانة مسلحة؛ بنود الخرسانة والحديد لا تُحسب.');
  }
  warn(
    warnings,
    'civil-structural',
    'high',
    'الحصر الإنشائي مبدئي. سماكات الخرسانة وتفاصيل التسليح يجب أن تأتي من تصميم إنشائي معتمد وفق الكود المصري/الكود المعتمد.',
    'التصميم الإنشائي خارج نطاق هذا المحرك'
  );
  if (input.floorRebar.diameterMm <= 0 || input.wallRebar.diameterMm <= 0) {
    warn(warnings, 'civil-rebar', 'high', 'قطر أو تفاصيل حديد التسليح غير مدخلة؛ الحديد غير محسوب بدقة.');
  }
  if (input.membraneRateKgPerM2 <= 0) {
    warn(warnings, 'civil-membrane', 'high', 'معدل استهلاك مادة العزل غير مدخل من كتالوج المنتج.');
  }
  if (input.tileAdhesiveKgPerM2 <= 0 || input.tileGroutKgPerM2 <= 0) {
    warn(warnings, 'civil-tile-materials', 'medium', 'معدلات اللاصق/الجراوت غير مدخلة من كتالوج المنتج.');
  }
  if (allowance <= 0) {
    warn(warnings, 'civil-working', 'low', 'مساحة العمل حول المنشأ صفر؛ حجم الحفر الفعلي قد يكون أقل من الواقع.');
  }

  const push = (key: string, label: string, value: number, unit: string, provenance: DesignValue['provenance'], formula?: string, note?: string) =>
    values.push({ key, label, value, unit, provenance, formula, note });

  push('excavationTheoretical', 'الحفر النظري', round(theoretical), 'm³', 'computed', 'A_plan × depth');
  push('excavationActual', 'الحفر الفعلي', round(actual), 'm³', 'estimate', 'حجم Prismoid مع مساحة عمل وميول');
  push('reusable', 'تربة صالحة لإعادة الاستخدام', round(reusable), 'm³', 'computed', `× ${input.soilReusePercent}%`);
  push('disposal', 'تربة للنقل', round(disposal), 'm³', 'computed', `(فعلي − مستخدم) × (1 + ${input.soilSwellPercent}%)`);
  push('concreteBlinding', 'خرسانة النظافة', round(blinding), 'm³', 'computed', 'A × thickness');
  push('concreteReinforced', 'الخرسانة المسلحة', round(reinforced), 'm³', 'computed', 'قاع + حوائط + كمرات + سلالم + غرف');
  push('concreteTotal', 'إجمالي الخرسانة', round(totalConcrete), 'm³', 'computed');
  push('rebarTotal', 'إجمالي حديد التسليح', round(rebarTotal), 'kg', 'estimate', 'Σ طول × d²/162 × (1+lap) × (1+waste)');
  push('waterproofingArea', 'مساحة العزل', round(wpArea), 'm²', 'computed');
  push('membraneKg', 'مادة العزل', round(membraneKg), 'kg', 'computed', 'A × layers × rate');
  push('primerL', 'البرايمر', round(primerL), 'L', 'computed', 'A × rate');
  push('meshM2', 'شبك التسليح للعزل', round(meshM2), 'm²', 'computed');
  push('waterstopM', 'Waterstop', round(waterstopM), 'm', 'input');
  push('tileArea', 'مساحة التشطيبات', round(tileArea), 'm²', 'computed');
  push('tileCount', 'عدد البلاطات', Math.ceil(tileCount), 'عدد', 'estimate', 'A/(tile area) × (1 + waste)');
  push('adhesiveKg', 'لاصق البلاط', round(adhesive), 'kg', 'computed', 'A × rate');
  push('groutKg', 'الجراوت', round(grout), 'kg', 'computed', 'A × rate');
  push('copingM', 'طول الحافة / Coping', round(coping), 'm', 'computed');
  push('deckArea', 'الأرضية المحيطة', round(deckArea), 'm²', 'estimate', 'P × deck + 4 × deck²');
  push('fenceM', 'سور الحماية', round(Math.max(0, input.fenceLengthM)), 'm', 'input');

  return {
    theoreticalExcavationM3: round(theoretical),
    actualExcavationM3: round(actual),
    reusableSoilM3: round(reusable),
    disposalSoilM3: round(disposal),
    blindingConcreteM3: round(blinding),
    reinforcedConcreteM3: round(reinforced),
    totalConcreteM3: round(totalConcrete),
    rebarTotalKg: round(rebarTotal),
    rebar,
    waterproofingAreaM2: round(wpArea),
    primerL: round(primerL),
    membraneKg: round(membraneKg),
    meshM2: round(meshM2),
    waterstopM: round(waterstopM),
    protectionKg: round(protectionKg),
    tileAreaM2: round(tileArea),
    tileCount: Math.ceil(tileCount),
    tileAdhesiveKg: round(adhesive),
    tileGroutKg: round(grout),
    copingLengthM: round(coping),
    deckAreaM2: round(deckArea),
    fenceLengthM: round(Math.max(0, input.fenceLengthM)),
    values,
    warnings,
  };
}
