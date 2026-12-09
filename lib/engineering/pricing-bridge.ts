// lib/engineering/pricing-bridge.ts
// جسر بين إعدادات الأسعار الحالية (site_settings.quote_pricing) وكتاب أسعار المحرك.
// لا يغيّر المخطط ولا ينشئ أسعارًا؛ القيم الصفرية تبقى "غير مسعّرة".

import type { FinishLevel, HeaterType, PriceBookEntry } from './types.ts';
import type { QuotePricing } from '@/lib/quote/types';

export function priceBookFromQuotePricing(
  pricing: QuotePricing,
  finish: FinishLevel,
  heaterType: HeaterType
): PriceBookEntry[] {
  const date = pricing.updatedAt ? pricing.updatedAt.slice(0, 10) : '';
  const source = 'إعدادات الأسعار الحالية (quote_pricing)';
  const finishRate =
    finish === 'premium'
      ? pricing.rates.tilingPremiumPerM2
      : finish === 'economy'
        ? pricing.rates.tilingStandardPerM2
        : pricing.rates.tilingStandardPerM2;

  const rows: [string, number][] = [
    ['preliminaries_lump', 0],
    ['excavation_m3', pricing.rates.excavationPerM3],
    ['disposal_m3', pricing.rates.disposalPerM3],
    ['concrete_m3', pricing.rates.concretePerM3],
    ['rebar_kg', 0],
    ['waterproofing_m2', pricing.rates.waterproofingPerM2],
    ['primer_l', 0],
    ['membrane_kg', 0],
    ['mesh_m2', 0],
    ['waterstop_m', 0],
    ['tiling_m2', finishRate],
    ['adhesive_kg', 0],
    ['grout_kg', 0],
    ['coping_m', pricing.rates.copingPerML],
    ['deck_m2', pricing.rates.deckPerM2],
    ['fence_m', pricing.rates.fencePerML],
    ['pipe_m', 0],
    ['fittings_lump', 0],
    ['skimmer_each', pricing.equipment.skimmer],
    ['main_drain_each', pricing.equipment.mainDrain],
    ['return_each', pricing.equipment.returnInlet],
    ['filter_each', pricing.equipment.filterStandard],
    ['filter_media_kg', 0],
    ['pump_each', pricing.equipment.pumpStandard],
    ['disinfection_lump', pricing.equipment.saltSystem],
    ['heater_kw', heaterType === 'heat_pump' ? pricing.equipment.heatPumpPerKw : pricing.equipment.heaterPerKw],
    ['light_each', pricing.equipment.light],
    ['panel_each', pricing.equipment.panelStandard],
    ['controls_lump', 0],
    ['equipment_room_lump', 0],
    ['testing_lump', 0],
    ['logistics_lump', 0],
  ];

  return rows.map(([key, unitPrice]) => ({
    key,
    unitPrice: Math.max(0, unitPrice),
    currency: 'EGP',
    source,
    priceDate: date,
    notes: unitPrice > 0 ? '' : 'السعر يحتاج إلى تحديث',
  }));
}

export function indirectsFromQuotePricing(pricing: QuotePricing) {
  return {
    laborPercent: 0,
    equipmentPercent: 0,
    transportPercent: 0,
    adminPercent: 0,
    testingPercent: 0,
    contingencyPercent: pricing.contingencyPercent,
    marginPercent: 0,
    vatPercent: pricing.vatPercent,
  };
}
