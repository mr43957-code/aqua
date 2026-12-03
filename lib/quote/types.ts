// lib/quote/types.ts — أنواع حاسبة المقاسات وعرض السعر
// ملاحظة: كل الأسعار هنا تُدار من لوحة التحكم (site_settings.quote_pricing)
// ولا توجد أي أسعار افتراضية مفعّلة حتى يعتمدها المسؤول.

export type QuoteServiceType = 'new_pool' | 'renovation' | 'maintenance' | 'equipment';
export type PoolUsage = 'villa' | 'hotel' | 'resort' | 'rooftop' | 'other';
export type ConstructionType = 'concrete' | 'fiberglass' | 'liner';
export type FinishType = 'standard' | 'premium' | 'mosaic';
export type EquipmentTier = 'economy' | 'standard' | 'premium';

export interface QuotePricing {
  version: number;
  enabled: boolean;
  currency: string;
  updatedAt: string | null;
  notes: string;
  validityDays: number;
  /** نسب مئوية كأرقام صحيحة: 14 = 14% */
  vatPercent: number;
  contingencyPercent: number;
  rangeLowPercent: number;
  rangeHighPercent: number;
  rates: {
    excavationPerM3: number;
    disposalPerM3: number;
    concretePerM3: number;
    waterproofingPerM2: number;
    plasterPerM2: number;
    tilingStandardPerM2: number;
    tilingPremiumPerM2: number;
    tilingMosaicPerM2: number;
    copingPerML: number;
    deckPerM2: number;
    fencePerML: number;
    fiberglassPerM2: number;
    linerPerM2: number;
  };
  equipment: {
    pumpEconomy: number;
    pumpStandard: number;
    pumpPremium: number;
    filterEconomy: number;
    filterStandard: number;
    filterPremium: number;
    panelEconomy: number;
    panelStandard: number;
    panelPremium: number;
    skimmer: number;
    mainDrain: number;
    returnInlet: number;
    light: number;
    saltSystem: number;
    heater: number;
    heatPump: number;
    coverPerM2: number;
    robotCleaner: number;
    ladder: number;
    /** نسبة تركيب المعدات من إجمالي المعدات (مثال 10 = 10%) */
    installationPercent: number;
  };
  extras: {
    jacuzzi: number;
    waterFeature: number;
    slide: number;
    designFee: number;
    mobilisation: number;
    permitFee: number;
  };
  maintenance: {
    monthlyBase: number;
    monthlyPerM3: number;
  };
}

export interface QuoteAddons {
  saltSystem: boolean;
  heater: boolean;
  heatPump: boolean;
  cover: boolean;
  robot: boolean;
  ladder: boolean;
  jacuzzi: boolean;
  waterFeature: boolean;
  slide: boolean;
  design: boolean;
  permit: boolean;
  replaceEquipment: boolean;
}

export interface QuoteInput {
  serviceType: QuoteServiceType;
  usage: PoolUsage;
  construction: ConstructionType;
  finish: FinishType;
  equipmentTier: EquipmentTier;
  length: number;
  width: number;
  shallowDepth: number;
  deepDepth: number;
  deckWidth: number;
  fenceLength: number;
  maintenanceMonths: number;
  addons: QuoteAddons;
  name: string;
  phone: string;
  city: string;
  notes: string;
}

export type QuoteLineCategory =
  | 'earthworks'
  | 'structure'
  | 'finishing'
  | 'equipment'
  | 'extras'
  | 'maintenance';

export interface QuoteLine {
  key: string;
  category: QuoteLineCategory;
  label: string;
  qty: number;
  unit: string;
  unitPrice: number;
  total: number;
}

export interface QuoteMetrics {
  volume: number;
  waterSurface: number;
  wallSurface: number;
  totalSurface: number;
  perimeter: number;
  avgDepth: number;
  turnoverHours: number;
  requiredFlow: number;
  pumpCount: number;
  filterCount: number;
  skimmerCount: number;
  mainDrainCount: number;
  returnCount: number;
  lightCount: number;
}

export interface QuoteResult {
  metrics: QuoteMetrics;
  lines: QuoteLine[];
  subtotal: number;
  contingency: number;
  vat: number;
  total: number;
  totalLow: number;
  totalHigh: number;
  /** true فقط عندما تكون الأسعار مفعّلة وكل البنود المطلوبة لها سعر */
  priced: boolean;
  enabled: boolean;
  missing: string[];
  maintenanceMonthly: number;
}
