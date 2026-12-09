// lib/engineering/engine.ts
// المنسّق: يربط وحدات الحساب بترتيب تبعيات واضح ويعيد نتيجة واحدة قابلة للتقرير.

import type {
  EngineeringInput,
  EngineeringResult,
  GeometryResult,
  PipeResult,
} from './types.ts';
import { calculateGeometry } from './geometry.ts';
import { calculateHydraulics } from './hydraulics.ts';
import { buildDefaultPipes, calculatePipeLine, calculateTdh, PIPE_TYPE_LABELS } from './pipes.ts';
import { calculatePump } from './pumps.ts';
import { calculateFilters } from './filters.ts';
import { calculateChemistry } from './chemistry.ts';
import { calculateHeating } from './heating.ts';
import { calculateElectrical } from './electrical.ts';
import { calculateCivil } from './civil.ts';
import { buildBoq, type BoqSourceItem } from './boq.ts';
import { validateProject } from './validation.ts';
import { REFERENCE_STANDARDS } from './standards.ts';
import { ENGINE_VERSION } from './types.ts';

function hashString(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase();
}

function reportId(input: EngineeringInput): string {
  const date = new Date();
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `PE-${ymd}-${hashString(JSON.stringify(input)).slice(0, 6)}`;
}

export function calculateProject(input: EngineeringInput): EngineeringResult {
  const geometry = calculateGeometry(input.geometry);

  const firstHydraulics = calculateHydraulics(input.hydraulics, geometry, {
    usage: input.project.usage,
    peakBathers: input.water.peakBathers,
  });

  const filterResult = calculateFilters(input.filter, firstHydraulics.designFlowM3h);

  const hydraulics = calculateHydraulics(input.hydraulics, geometry, {
    usage: input.project.usage,
    peakBathers: input.water.peakBathers,
    backwashVolumeM3: filterResult.backwashWaterPerCycleM3,
  });

  const pipeInputs =
    input.pipes.length > 0
      ? input.pipes
      : buildDefaultPipes({
          designFlowM3h: hydraulics.designFlowM3h,
          backwashFlowM3h: filterResult.backwashFlowM3h,
          perimeterM: geometry.perimeterM,
          system: input.hydraulics.system,
        });

  const pipes: PipeResult[] = pipeInputs.map(calculatePipeLine);
  const tdh = calculateTdh(pipes, input.equipmentLosses);

  const filtrationStaticHeadM = tdh.modes.find((m) => m.mode === 'filtration')?.staticHeadM ?? 0;
  const pump = calculatePump(
    input.pump,
    hydraulics.designFlowM3h,
    tdh.filtrationTdhM,
    filtrationStaticHeadM,
    input.water.targetTempC || input.water.waterTempC,
    input.water.altitudeM,
    input.electrical.voltage,
    input.electrical.phases
  );

  const chemistry = calculateChemistry(input.chemistry, input.water, geometry.volumeM3);
  const heating = calculateHeating(input.heating, input.water, geometry, geometry.volumeM3, filterResult.backwashWaterPerCycleM3);

  let heaterElectricKw = 0;
  if (input.heating.heaterType === 'electric') {
    heaterElectricKw = input.heating.heaterElectricKw || heating.installedHeaterKw;
  } else if (input.heating.heaterType === 'heat_pump') {
    heaterElectricKw = input.heating.heatPumpElectricKw;
  }

  const electrical = calculateElectrical(input.electrical, pump.electricPowerKw, heaterElectricKw);
  const civil = calculateCivil(input.civil, geometry);

  const boqItems = buildBoqItems(input, geometry, hydraulics, pipes, pump, filterResult, heating, electrical, civil);
  const boq = buildBoq(boqItems, input.pricing);

  const validation = validateProject(input, {
    geometry,
    hydraulics,
    pipes,
    tdh,
    pump,
    filter: filterResult,
    chemistry,
    heating,
    electrical,
    civil,
    boq,
  });

  return {
    meta: {
      version: ENGINE_VERSION,
      generatedAt: new Date().toISOString(),
      reportId: reportId(input),
      currency: input.project.currency,
    },
    geometry,
    hydraulics,
    pipes,
    tdh,
    pump,
    filter: filterResult,
    chemistry,
    heating,
    electrical,
    civil,
    boq,
    warnings: validation.warnings,
    readiness: validation.readiness,
    references: REFERENCE_STANDARDS,
  };
}

function buildBoqItems(
  input: EngineeringInput,
  geometry: GeometryResult,
  hydraulics: ReturnType<typeof calculateHydraulics>,
  pipes: PipeResult[],
  pump: ReturnType<typeof calculatePump>,
  filter: ReturnType<typeof calculateFilters>,
  heating: ReturnType<typeof calculateHeating>,
  electrical: ReturnType<typeof calculateElectrical>,
  civil: ReturnType<typeof calculateCivil>
): BoqSourceItem[] {
  const items: BoqSourceItem[] = [];
  const add = (
    code: string,
    description: string,
    category: BoqSourceItem['category'],
    unit: string,
    netQty: number,
    wastePercent: number,
    priceKey: string,
    notes = ''
  ) => {
    if (netQty > 0) items.push({ code, description, category, unit, netQty, wastePercent, priceKey, notes });
  };

  add('P-01', 'تجهيز الموقع والتنظيم والمخططات التنفيذية', 'preliminaries', 'مقطوع', 1, 0, 'preliminaries_lump');
  add('E-01', 'حفر وردم حسب الأبعاد والمناسيب', 'earthworks', 'm³', civil.actualExcavationM3, 0, 'excavation_m3');
  add('E-02', 'نقل التربة الزائدة', 'earthworks', 'm³', civil.disposalSoilM3, 0, 'disposal_m3');
  add('C-01', 'خرسانة نظافة', 'concrete', 'm³', civil.blindingConcreteM3, 5, 'concrete_m3');
  add('C-02', 'خرسانة مسلحة للقاع والحوائط والكمرات والغرف', 'concrete', 'm³', civil.reinforcedConcreteM3, 5, 'concrete_m3');
  add('S-01', 'حديد تسليح (حصر مبدئي)', 'rebar', 'kg', civil.rebarTotalKg, 0, 'rebar_kg', 'يشمل الهالك والتراكبات المدخلة');
  add('W-01', 'عزل مائي للقاع والحوائط والتفاصيل', 'waterproofing', 'm²', civil.waterproofingAreaM2, 10, 'waterproofing_m2');
  add('W-02', 'برايمر عزل', 'waterproofing', 'L', civil.primerL, 5, 'primer_l');
  add('W-03', 'مادة العزل (طبقات × استهلاك)', 'waterproofing', 'kg', civil.membraneKg, 5, 'membrane_kg');
  add('W-04', 'شبك تقوية العزل', 'waterproofing', 'm²', civil.meshM2, 10, 'mesh_m2');
  add('W-05', 'Waterstop للفواصل', 'waterproofing', 'm', civil.waterstopM, 5, 'waterstop_m');
  add('F-01', 'تشطيبات السيراميك/الموزاييك', 'finishing', 'm²', civil.tileAreaM2, 10, 'tiling_m2');
  add('F-02', 'لاصق بلاط', 'finishing', 'kg', civil.tileAdhesiveKg, 5, 'adhesive_kg');
  add('F-03', 'جراوت', 'finishing', 'kg', civil.tileGroutKg, 5, 'grout_kg');
  add('F-04', 'حجر/بلاط الحافة Coping', 'finishing', 'm', civil.copingLengthM, 5, 'coping_m');
  add('F-05', 'أرضية محيطة بالمسبح', 'finishing', 'm²', civil.deckAreaM2, 5, 'deck_m2');
  add('F-06', 'سور حماية', 'finishing', 'm', civil.fenceLengthM, 5, 'fence_m');

  for (const p of pipes) {
    if (p.input.lengthM <= 0) continue;
    add(
      `PIPE-${p.input.id.toUpperCase()}`,
      `ماسورة ${PIPE_TYPE_LABELS[p.input.type]} — ${p.input.material} DN${p.input.internalDiameterMm}`,
      'piping',
      'm',
      p.input.lengthM,
      5,
      'pipe_m',
      `قطر داخلي ${p.input.internalDiameterMm} mm`
    );
    add(`FIT-${p.input.id.toUpperCase()}`, `وصلات ومحابس خط ${p.input.name}`, 'valves', 'مقطوع', 1, 0, 'fittings_lump');
  }

  add('H-01', `سكيمرات (${hydraulics.skimmerCount} وحدة)`, 'hydraulic', 'عدد', hydraulics.skimmerCount, 0, 'skimmer_each');
  add('H-02', `مصارف رئيسية (${hydraulics.mainDrainCount} وحدة)`, 'hydraulic', 'عدد', hydraulics.mainDrainCount, 0, 'main_drain_each');
  add('H-03', `فتحات رجوع (${hydraulics.returnCount} وحدة)`, 'hydraulic', 'عدد', hydraulics.returnCount, 0, 'return_each');
  if (hydraulics.overflowEdgeLengthM > 0) {
    add('H-04', 'مجرى أوفرفلو / حافة متدفقة', 'hydraulic', 'm', hydraulics.overflowEdgeLengthM, 5, 'coping_m');
  }

  add('FL-01', `وحدات فلترة (${filter.unitCount} وحدة)`, 'filters', 'عدد', filter.unitCount, 0, 'filter_each');
  add('FL-02', 'وسائط ترشيح', 'filters', 'kg', filter.mediaMassKg, 0, 'filter_media_kg');
  add('PU-01', `مضخة فلترة ${pump.selectedPump ? `${pump.selectedPump.manufacturer} ${pump.selectedPump.model}` : '(غير مختارة من الكتالوج)'}`, 'pumps', 'عدد', input.pump.curve.length >= 2 || pump.selectedPump ? 1 : 0, 0, 'pump_each');
  add('D-01', 'نظام تعقيم وكلورة', 'disinfection', 'مقطوع', 1, 0, 'disinfection_lump');

  if (input.heating.heaterType !== 'none' && heating.installedHeaterKw > 0) {
    add('HT-01', 'سخان / مصدر حرارة', 'heating', 'kW', heating.installedHeaterKw, 0, 'heater_kw');
  }

  add('EL-01', `كشافات إضاءة مائية (${electrical.lightCount})`, 'electrical', 'عدد', electrical.lightCount, 0, 'light_each');
  add('EL-02', 'لوحة تحكم وحماية', 'electrical', 'مقطوع', 1, 0, 'panel_each');
  add('EL-03', 'كابلات ومسارات وحمايات', 'electrical', 'مقطوع', 1, 0, 'controls_lump');
  add('ER-01', 'تجهيز غرفة معدات (تهوية/صرف/تركيب)', 'equipment_room', 'مقطوع', 1, 0, 'equipment_room_lump');
  add('CT-01', 'لوحة تحكم وربط أجهزة القياس', 'controls', 'مقطوع', 1, 0, 'controls_lump');
  add('T-01', 'اختبارات وتشغيل وتسليم', 'testing', 'مقطوع', 1, 0, 'testing_lump');
  add('L-01', 'نقل وتوريد ومعدات موقع', 'logistics', 'مقطوع', 1, 0, 'logistics_lump');

  return items;
}
