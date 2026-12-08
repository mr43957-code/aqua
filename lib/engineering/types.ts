// lib/engineering/types.ts
// أنواع محرك التصميم الهندسي لحمامات السباحة.
// كل نتيجة تحمل نوع مصدرها (مدخلة/محسوبة/كتالوج/افتراضية/تقديرية/تحتاج اعتماد مهندس).

export const ENGINE_VERSION = '1.0.0';

export type Provenance =
  | 'input' // قيمة أدخلها المستخدم
  | 'computed' // قيمة محسوبة رياضيًا
  | 'catalog' // قيمة من كتالوج/بيانات مصنع
  | 'default' // قيمة افتراضية تحتاج تأكيدًا
  | 'estimate' // قيمة تقديرية للتسعير
  | 'engineer'; // تتطلب اعتماد مهندس مختص

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export interface DesignValue {
  key: string;
  label: string;
  value: number | string;
  unit: string;
  provenance: Provenance;
  formula?: string;
  source?: string;
  note?: string;
}

export interface EngineeringWarning {
  id: string;
  section: string;
  severity: Severity;
  message: string;
  basis?: string;
}

export interface ReferenceStandard {
  id: string;
  name: string;
  issuer: string;
  version: string;
  clause?: string;
  scope: string;
  lastReviewed: string;
  status: 'verified' | 'needs_review';
  url?: string;
}

export type ProjectType = 'villa' | 'hotel' | 'resort' | 'club' | 'school' | 'public' | 'private';
export type PoolUsage = 'residential' | 'commercial' | 'sport' | 'recreational' | 'therapeutic';
export type PoolSystem =
  | 'skimmer'
  | 'overflow'
  | 'infinity'
  | 'indoor'
  | 'outdoor'
  | 'heated'
  | 'cold_plunge'
  | 'children'
  | 'spa'
  | 'competition'
  | 'training'
  | 'multi_level'
  | 'freeform'
  | 'beach_entry'
  | 'balance_tank'
  | 'water_features';
export type ConstructionType = 'concrete' | 'fiberglass' | 'liner' | 'other';
export type FinishLevel = 'economy' | 'standard' | 'premium';
export type Currency = 'EGP' | 'USD' | 'EUR' | 'SAR' | 'AED';
export type PoolShape = 'rectangle' | 'square' | 'circle' | 'oval' | 'polygon' | 'freeform' | 'composite';
export type FilterMedia = 'sand' | 'glass' | 'cartridge' | 'de';
export type HeaterType = 'none' | 'electric' | 'heat_pump' | 'gas' | 'heat_exchanger' | 'solar';

export interface ProjectInfo {
  name: string;
  client: string;
  code: string;
  country: string;
  city: string;
  projectType: ProjectType;
  usage: PoolUsage;
  usersPerDay: number;
  operatingHoursPerDay: number;
  operatingDaysPerWeek: number;
  indoor: boolean;
  covered: boolean;
  yearRound: boolean;
  heating: boolean;
  cooling: boolean;
  finish: FinishLevel;
  currency: Currency;
  notes: string;
}

export interface WaterConditions {
  waterTempC: number;
  targetTempC: number;
  airTempC: number;
  relativeHumidity: number; // 0..100
  windSpeedMs: number;
  altitudeM: number;
  waterSource: string;
  ph: number;
  taMgL: number;
  chMgL: number;
  tdsMgL: number;
  saltMgL: number;
  fcMgL: number;
  ccMgL: number;
  cyaMgL: number;
  peakBathers: number;
}

export interface Point {
  x: number;
  y: number;
  depthM?: number;
}

export interface PoolSection {
  id: string;
  label: string;
  shape: 'rectangle' | 'polygon';
  lengthM: number;
  widthM: number;
  shallowDepthM: number;
  deepDepthM: number;
  points: Point[];
  sharedWallDeductionM2: number;
}

export interface GeometryInput {
  shape: PoolShape;
  lengthM: number;
  widthM: number;
  radiusM: number;
  semiMajorM: number;
  semiMinorM: number;
  depthVaries: boolean;
  shallowDepthM: number;
  deepDepthM: number;
  polygonPoints: Point[];
  sections: PoolSection[];
  stepsFinishAreaM2: number;
  stepsDisplacementM3: number;
  benchFinishAreaM2: number;
  benchDisplacementM3: number;
  beachEntryAreaM2: number;
  beachEntryMaxDepthM: number;
  beachEntrySlopeAreaM2: number;
  copingWidthM: number;
  deckWidthM: number;
  fenceLengthM: number;
  waterproofingDetailPercent: number;
  tileWidthMm: number;
  tileHeightMm: number;
  tileWastePercent: number;
  sharedWallDeductionM2: number;
}

export interface HydraulicInput {
  system: PoolSystem;
  turnoverHours: number; // 0 = use recommended default
  flowReservePercent: number;
  mainDrainSharePercent: number;
  skimmerSharePercent: number;
  skimmerUnitFlowM3h: number;
  skimmerMaxAreaPerUnitM2: number;
  mainDrainMaxFlowM3h: number;
  overflowEdgeFlowLpsPerM: number;
  displacementPerBatherM3: number;
  surgeDepthMm: number;
  balanceTankBufferMinutes: number;
  balanceTankDeadDepthMm: number;
  balanceTankReservePercent: number;
  balanceTankEnabled: boolean;
  returnsPerFlowM3h: number;
  backwashWaterM3: number;
}

export type PipeLineType = 'suction' | 'discharge' | 'return' | 'backwash' | 'drain' | 'feature' | 'vacuum' | 'overflow';
export type TdhMode = 'filtration' | 'backwash' | 'rinse' | 'heating' | 'features' | 'vacuum';

export interface PipeLineInput {
  id: string;
  name: string;
  type: PipeLineType;
  flowM3h: number;
  lengthM: number;
  internalDiameterMm: number;
  roughnessMm: number;
  material: string;
  fittingK: number;
  staticHeadM: number;
  modes: TdhMode[];
  hazenC: number;
}

export interface EquipmentLosses {
  filterCleanM: number;
  filterDirtyM: number;
  heaterM: number;
  chlorinatorM: number;
  otherM: number;
  backwashM: number;
  featureM: number;
}

export interface PumpCurvePoint {
  qM3h: number;
  headM: number;
}

export interface PumpCatalogEntry {
  id: string;
  manufacturer: string;
  model: string;
  ratedPowerKw: number;
  voltage: number;
  phases: 1 | 3;
  maxFlowM3h: number;
  shutoffHeadM: number;
  curve: PumpCurvePoint[];
  pumpEfficiency: number;
  motorEfficiency: number;
  npshrM: number;
  connectionMm: number;
  priceEGP: number;
  priceDate: string;
  catalogRef: string;
  sourceUrl?: string;
}

export interface PumpInput {
  selectedPumpId: string;
  curve: PumpCurvePoint[];
  pumpEfficiency: number;
  motorEfficiency: number;
  motorPowerKw: number;
  npshrM: number;
  suctionLiftM: number;
  suctionLineLossM: number;
  waterDensityKgM3: number;
  catalog: PumpCatalogEntry[];
}

export interface FilterInput {
  media: FilterMedia;
  filtrationRateM3hM2: number;
  backwashRateM3hM2: number;
  backwashMinutes: number;
  mediaBedDepthM: number;
  mediaBulkDensityKgM3: number;
  unitFilterAreaM2: number;
  maxFlowPerUnitM3h: number;
  unitsOverride: number;
  operatingPressureBar: number;
}

export interface ChemicalProduct {
  id: string;
  name: string;
  activeFraction: number; // 0.65 = 65%
  form: 'granular' | 'liquid' | 'tablet';
  densityKgL: number;
  caCo3GPerGProduct: number;
  cyaGPerGProduct: number;
  taGPerGProduct: number;
}

export interface ChemistryInput {
  productId: string;
  products: ChemicalProduct[];
  targetFcMgL: number;
  targetPh: number;
  targetTaMgL: number;
  targetChMgL: number;
  targetSaltMgL: number;
  saltPurity: number;
  acidDemandMlPer10m3: number;
  acidStrengthPercent: number;
  acidDensityKgL: number;
  targetWaterTempC: number;
}

export interface HeatingInput {
  heaterType: HeaterType;
  heatUpHours: number;
  heaterElectricKw: number;
  heaterThermalKw: number;
  heatPumpCop: number;
  heatPumpElectricKw: number;
  boilerEfficiency: number;
  heatExchangerCapacityKw: number;
  solarFractionPercent: number;
  coverHoursPerDay: number;
  coverLossFactor: number;
  activityFactor: number;
  latentHeatKjKg: number;
  convectionCoefficientWm2K: number;
  envelopeUValueWm2K: number;
  groundTempC: number;
  pipeLossKw: number;
  makeupWaterTempC: number;
  emitterEmissivity: number;
  skyTempC: number;
  coverCostEgp: number;
  energyCostPerKwh: number;
}

export interface LightInput {
  count: number;
  wattsEach: number;
  voltage: number;
  protection: string;
}

export interface ElectricalInput {
  voltage: number;
  phases: 1 | 3;
  powerFactor: number;
  demandFactor: number;
  lights: LightInput;
  controlsKw: number;
  disinfectionKw: number;
  featuresKw: number;
  otherKw: number;
  breakerStandardSizes: number[];
}

export interface RebarSpec {
  diameterMm: number;
  spacingMm: number;
  layers: number;
  anchorageM: number;
  lapPercent: number;
  wastePercent: number;
}

export interface CivilInput {
  construction: ConstructionType;
  workingAllowanceM: number;
  excavationDepthAllowanceM: number;
  sideSlopeHToV: number;
  soilReusePercent: number;
  soilSwellPercent: number;
  blindingThicknessM: number;
  floorThicknessM: number;
  wallThicknessM: number;
  freeboardM: number;
  topBeamWidthM: number;
  topBeamDepthM: number;
  stepsConcreteM3: number;
  equipmentRoomLengthM: number;
  equipmentRoomWidthM: number;
  equipmentRoomHeightM: number;
  equipmentRoomWallThicknessM: number;
  equipmentRoomFloorThicknessM: number;
  balanceTankLengthM: number;
  balanceTankWidthM: number;
  balanceTankHeightM: number;
  balanceTankWallThicknessM: number;
  balanceTankFloorThicknessM: number;
  floorRebar: RebarSpec;
  wallRebar: RebarSpec;
  beamRebar: RebarSpec;
  primerRateLPerM2: number;
  membraneRateKgPerM2: number;
  membraneLayers: number;
  meshRateM2PerM2: number;
  waterstopLengthM: number;
  protectionLayerKgPerM2: number;
  tileAdhesiveKgPerM2: number;
  tileGroutKgPerM2: number;
  tileWidthMm: number;
  tileHeightMm: number;
  tileWastePercent: number;
  copingWidthM: number;
  deckWidthM: number;
  fenceLengthM: number;
}

export interface PriceBookEntry {
  key: string;
  unitPrice: number;
  currency: Currency;
  source: string;
  priceDate: string;
  supplier?: string;
  notes?: string;
}

export interface BoqIndirects {
  laborPercent: number;
  equipmentPercent: number;
  transportPercent: number;
  adminPercent: number;
  testingPercent: number;
  contingencyPercent: number;
  marginPercent: number;
  vatPercent: number;
}

export interface PricingInput {
  enabled: boolean;
  priceBook: PriceBookEntry[];
  indirects: BoqIndirects;
  scenarioMultipliers: { economy: number; standard: number; premium: number };
  validityDays: number;
}

export interface EngineeringInput {
  project: ProjectInfo;
  water: WaterConditions;
  geometry: GeometryInput;
  hydraulics: HydraulicInput;
  pipes: PipeLineInput[];
  equipmentLosses: EquipmentLosses;
  pump: PumpInput;
  filter: FilterInput;
  chemistry: ChemistryInput;
  heating: HeatingInput;
  electrical: ElectricalInput;
  civil: CivilInput;
  pricing: PricingInput;
}

export interface SectionResultBase {
  values: DesignValue[];
  warnings: EngineeringWarning[];
}

export interface SectionResult extends SectionResultBase {
  id: string;
  label: string;
}

export interface PoolSectionResult {
  id: string;
  label: string;
  areaM2: number;
  shallowDepthM: number;
  deepDepthM: number;
  volumeM3: number;
  sharePercent: number;
}

export interface GeometryResult extends SectionResultBase {
  waterSurfaceM2: number;
  floorAreaM2: number;
  wallAreaM2: number;
  stepsFinishAreaM2: number;
  benchFinishAreaM2: number;
  beachEntryAreaM2: number;
  waterproofingAreaM2: number;
  finishAreaM2: number;
  perimeterM: number;
  avgDepthM: number;
  minDepthM: number;
  maxDepthM: number;
  volumeM3: number;
  footprintAreaM2: number;
  copingLengthM: number;
  deckAreaM2: number;
  sections: PoolSectionResult[];
}

export interface FlowAllocation {
  key: string;
  label: string;
  flowM3h: number;
  note: string;
}

export interface BalanceTankResult {
  operatingM3: number;
  displacementM3: number;
  surgeM3: number;
  backwashM3: number;
  deadM3: number;
  reserveM3: number;
  totalM3: number;
}

export interface HydraulicResult extends SectionResultBase {
  recommendedTurnoverHours: number;
  turnoverHours: number;
  designFlowM3h: number;
  designFlowLps: number;
  baseFlowM3h: number;
  reserveFlowM3h: number;
  flows: FlowAllocation[];
  skimmerCount: number;
  mainDrainCount: number;
  returnCount: number;
  overflowEdgeLengthM: number;
  mainDrainFlowEachM3h: number;
  skimmerFlowEachM3h: number;
  balanceTank: BalanceTankResult | null;
}

export interface PipeResult {
  input: PipeLineInput;
  areaM2: number;
  velocityMs: number;
  reynolds: number;
  frictionFactor: number;
  frictionLossM: number;
  fittingLossM: number;
  totalLossM: number;
  hazenWilliamsLossM: number;
  velocityLimitMs: number;
  velocityOk: boolean;
  suggestedDiameterMm: number;
}

export interface TdhModeResult {
  mode: TdhMode;
  label: string;
  lineLossM: number;
  staticHeadM: number;
  equipmentLossM: number;
  tdhM: number;
  pressureKpa: number;
  pressureBar: number;
}

export interface TdhResult {
  modes: TdhModeResult[];
  filtrationTdhM: number;
}

export interface PumpOperatingPoint {
  flowM3h: number;
  headM: number;
  onCurve: boolean;
}

export interface PumpResult extends SectionResultBase {
  operatingPoint: PumpOperatingPoint | null;
  designFlowM3h: number;
  designHeadM: number;
  hydraulicPowerKw: number;
  shaftPowerKw: number;
  electricPowerKw: number;
  electricPowerHp: number;
  npshaM: number;
  npshrM: number;
  npshOk: boolean;
  selectedPump: PumpCatalogEntry | null;
  alternatives: PumpCatalogEntry[];
  curveAvailable: boolean;
  vaporPressureKpa: number;
  atmosphericPressureKpa: number;
}

export interface FilterResult extends SectionResultBase {
  filterAreaM2: number;
  unitCount: number;
  areaPerUnitM2: number;
  diameterPerUnitM: number;
  mediaVolumeM3: number;
  mediaMassKg: number;
  backwashFlowM3h: number;
  backwashWaterPerCycleM3: number;
  actualFiltrationRateM3hM2: number;
  maxFlowCapacityM3h: number;
}

export interface WaterQualityStatus {
  key: string;
  label: string;
  measured: number;
  unit: string;
  min: number;
  max: number;
  status: 'low' | 'ok' | 'high' | 'unknown';
  note: string;
}

export interface DosingResult {
  key: string;
  label: string;
  productName: string;
  activeGrams: number;
  productGrams: number;
  productLitres: number;
  note: string;
}

export interface ChemistryResult extends SectionResultBase {
  lsi: number | null;
  lsiStatus: string;
  correctedTaMgL: number;
  quality: WaterQualityStatus[];
  dosings: DosingResult[];
  saltKg: number;
}

export interface HeatLossBreakdown {
  key: string;
  label: string;
  kw: number;
  formula: string;
  note: string;
}

export interface HeatingResult extends SectionResultBase {
  heatUpEnergyKwh: number;
  heatUpPowerKw: number;
  evaporationKgH: number;
  losses: HeatLossBreakdown[];
  totalLossKw: number;
  coveredLossKw: number;
  uncoveredLossKw: number;
  dailyLossKwh: number;
  dailyLossCoveredKwh: number;
  requiredHeaterKw: number;
  installedHeaterKw: number;
  heaterAdequate: boolean;
  heatPumpThermalKw: number;
  coverSavingKwhPerDay: number;
  coverSavingKwhPerMonth: number;
  coverPaybackMonths: number | null;
}

export interface ElectricalLoad {
  key: string;
  label: string;
  connectedKw: number;
  demandKw: number;
  currentA: number;
  phases: 1 | 3;
  breakerA: number;
}

export interface ElectricalResult extends SectionResultBase {
  connectedKw: number;
  demandKw: number;
  totalCurrentA: number;
  loads: ElectricalLoad[];
  lightCount: number;
  lightConnectedKw: number;
}

export interface RebarBreakdown {
  key: string;
  label: string;
  diameterMm: number;
  totalLengthM: number;
  weightKg: number;
}

export interface CivilResult extends SectionResultBase {
  theoreticalExcavationM3: number;
  actualExcavationM3: number;
  reusableSoilM3: number;
  disposalSoilM3: number;
  blindingConcreteM3: number;
  reinforcedConcreteM3: number;
  totalConcreteM3: number;
  rebarTotalKg: number;
  rebar: RebarBreakdown[];
  waterproofingAreaM2: number;
  primerL: number;
  membraneKg: number;
  meshM2: number;
  waterstopM: number;
  protectionKg: number;
  tileAreaM2: number;
  tileCount: number;
  tileAdhesiveKg: number;
  tileGroutKg: number;
  copingLengthM: number;
  deckAreaM2: number;
  fenceLengthM: number;
}

export type BoqCategory =
  | 'preliminaries'
  | 'earthworks'
  | 'concrete'
  | 'rebar'
  | 'waterproofing'
  | 'finishing'
  | 'piping'
  | 'valves'
  | 'hydraulic'
  | 'filters'
  | 'pumps'
  | 'disinfection'
  | 'heating'
  | 'electrical'
  | 'equipment_room'
  | 'controls'
  | 'testing'
  | 'logistics'
  | 'labor';

export interface BoqItem {
  code: string;
  description: string;
  category: BoqCategory;
  unit: string;
  netQty: number;
  wastePercent: number;
  purchaseQty: number;
  unitPrice: number;
  total: number;
  priced: boolean;
  priceSource: string;
  priceDate: string;
  notes: string;
}

export interface BoqIndirectLine {
  key: string;
  label: string;
  percent: number;
  amount: number;
}

export interface BoqResult {
  items: BoqItem[];
  subtotal: number;
  pricedSubtotal: number;
  unpricedCount: number;
  completenessPercent: number;
  indirectLines: BoqIndirectLine[];
  total: number;
  scenarios: { key: string; label: string; multiplier: number; total: number }[];
  currency: Currency;
}

export interface Readiness {
  canApprove: boolean;
  completionPercent: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface EngineeringResult {
  meta: {
    version: string;
    generatedAt: string;
    reportId: string;
    currency: Currency;
  };
  geometry: GeometryResult;
  hydraulics: HydraulicResult;
  pipes: PipeResult[];
  tdh: TdhResult;
  pump: PumpResult;
  filter: FilterResult;
  chemistry: ChemistryResult;
  heating: HeatingResult;
  electrical: ElectricalResult;
  civil: CivilResult;
  boq: BoqResult;
  warnings: EngineeringWarning[];
  readiness: Readiness;
  references: ReferenceStandard[];
}
