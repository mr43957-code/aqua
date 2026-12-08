// lib/engineering/pipes.ts
// حسابات المواسير: السرعة، Darcy-Weisbach، Colebrook-White، Hazen-Williams، الفواقد الموضعية، TDH.

import type {
  EquipmentLosses,
  PipeLineInput,
  PipeLineType,
  PipeResult,
  TdhMode,
  TdhModeResult,
} from './types.ts';
import { round } from './geometry.ts';

export const STANDARD_INTERNAL_DIAMETERS_MM = [
  16, 20, 25, 32, 40, 50, 63, 75, 90, 110, 125, 140, 160, 200, 225, 250, 315, 355, 400, 500, 630,
];

const G = 9.80665;
const KINEMATIC_VISCOSITY = 1.004e-6; // m²/s عند ~20°C

export const PIPE_TYPE_LABELS: Record<PipeLineType, string> = {
  suction: 'سحب (Suction)',
  discharge: 'طرد (Discharge)',
  return: 'رجوع (Return)',
  backwash: 'غسيل عكسي (Backwash)',
  drain: 'صرف (Drain)',
  feature: 'عنصر مائي (Feature)',
  vacuum: 'تنظيف بالشفط (Vacuum)',
  overflow: 'أوفرفلو (Overflow)',
};

export const PIPE_VELOCITY_LIMITS: Record<PipeLineType, number> = {
  suction: 1.2,
  discharge: 2.0,
  return: 2.5,
  backwash: 2.5,
  drain: 1.5,
  feature: 2.5,
  vacuum: 1.5,
  overflow: 1.0,
};

export const TDH_MODE_LABELS: Record<TdhMode, string> = {
  filtration: 'الفلترة',
  backwash: 'الغسيل العكسي',
  rinse: 'الشطف (Rinse)',
  heating: 'التسخين',
  features: 'العناصر المائية',
  vacuum: 'التنظيف بالشفط',
};

export function nearestStandardDiameter(targetMm: number, roundUp = true): number {
  if (!Number.isFinite(targetMm) || targetMm <= 0) return STANDARD_INTERNAL_DIAMETERS_MM[0];
  let best = STANDARD_INTERNAL_DIAMETERS_MM[0];
  for (const d of STANDARD_INTERNAL_DIAMETERS_MM) {
    if (roundUp ? d >= targetMm : d <= targetMm) best = d;
  }
  return best;
}

export function requiredDiameterMm(flowM3h: number, velocityMs: number): number {
  if (flowM3h <= 0 || velocityMs <= 0) return 0;
  const q = flowM3h / 3600;
  return Math.sqrt((4 * q) / (Math.PI * velocityMs)) * 1000;
}

export function frictionFactorColebrook(reynolds: number, relativeRoughness: number): number {
  if (!Number.isFinite(reynolds) || reynolds <= 0) return 0;
  if (reynolds < 2000) return 64 / reynolds;
  // بداية Swamee-Jain ثم تكرار Colebrook-White
  let f =
    0.25 /
    Math.log10(relativeRoughness / 3.7 + 5.74 / Math.pow(reynolds, 0.9)) ** 2;
  for (let i = 0; i < 30; i++) {
    const rhs = -2 * Math.log10(relativeRoughness / 3.7 + 2.51 / (reynolds * Math.sqrt(f)));
    const next = 1 / (rhs * rhs);
    if (Math.abs(next - f) < 1e-10) {
      f = next;
      break;
    }
    f = next;
  }
  return f;
}

export function calculatePipeLine(input: PipeLineInput): PipeResult {
  const dMm = Math.max(0, input.internalDiameterMm);
  const dM = dMm / 1000;
  const area = dM > 0 ? (Math.PI * dM * dM) / 4 : 0;
  const q = Math.max(0, input.flowM3h) / 3600;
  const velocity = area > 0 ? q / area : 0;
  const reynolds = dM > 0 ? (velocity * dM) / KINEMATIC_VISCOSITY : 0;
  const relRough = dM > 0 ? Math.max(0, input.roughnessMm) / dMm : 0;
  const f = frictionFactorColebrook(reynolds, relRough);
  const frictionLoss =
    dM > 0 && velocity > 0 ? f * (Math.max(0, input.lengthM) / dM) * ((velocity * velocity) / (2 * G)) : 0;
  const fittingLoss = Math.max(0, input.fittingK) * ((velocity * velocity) / (2 * G));
  const totalLoss = frictionLoss + fittingLoss;

  const hazen =
    dM > 0 && q > 0
      ? (10.67 * Math.max(0, input.lengthM) * Math.pow(q, 1.852)) /
        (Math.pow(Math.max(1, input.hazenC), 1.852) * Math.pow(dM, 4.87))
      : 0;

  const limit = PIPE_VELOCITY_LIMITS[input.type] ?? 2.0;
  const suggested = nearestStandardDiameter(requiredDiameterMm(Math.max(0, input.flowM3h), limit));

  return {
    input,
    areaM2: round(area, 5),
    velocityMs: round(velocity, 3),
    reynolds: Math.round(reynolds),
    frictionFactor: round(f, 5),
    frictionLossM: round(frictionLoss, 3),
    fittingLossM: round(fittingLoss, 3),
    totalLossM: round(totalLoss, 3),
    hazenWilliamsLossM: round(hazen, 3),
    velocityLimitMs: limit,
    velocityOk: velocity <= limit + 1e-9,
    suggestedDiameterMm: suggested,
  };
}

export function pipeWarnings(pipes: PipeResult[]): { id: string; severity: 'critical' | 'high' | 'medium' | 'low'; message: string }[] {
  const out: { id: string; severity: 'critical' | 'high' | 'medium' | 'low'; message: string }[] = [];
  for (const p of pipes) {
    if (p.input.internalDiameterMm <= 0) {
      out.push({ id: `pipe-zero-${p.input.id}`, severity: 'critical', message: `الخط «${p.input.name}»: القطر الداخلي صفر.` });
      continue;
    }
    if (p.input.flowM3h <= 0) {
      out.push({ id: `pipe-flow-${p.input.id}`, severity: 'medium', message: `الخط «${p.input.name}»: التدفق صفر؛ لم يُحسب فقد احتكاك.` });
    }
    if (!p.velocityOk) {
      out.push({
        id: `pipe-velocity-${p.input.id}`,
        severity: 'high',
        message: `الخط «${p.input.name}»: السرعة ${p.velocityMs} m/s تتجاوز الحد ${p.velocityLimitMs} m/s. اقترح قطرًا داخليًا ≥ ${p.suggestedDiameterMm} mm.`,
      });
    }
    if (p.velocityMs > 0 && p.velocityMs < 0.3) {
      out.push({
        id: `pipe-low-velocity-${p.input.id}`,
        severity: 'low',
        message: `الخط «${p.input.name}»: السرعة منخفضة (${p.velocityMs} m/s) وقد تسبب ترسيبًا. راجع التصميم.`,
      });
    }
  }
  return out;
}

export function calculateTdh(
  pipes: PipeResult[],
  equipment: EquipmentLosses
): { modes: TdhModeResult[]; filtrationTdhM: number } {
  const equipmentByMode: Record<TdhMode, number> = {
    filtration: equipment.filterDirtyM + equipment.heaterM + equipment.chlorinatorM + equipment.otherM,
    backwash: equipment.backwashM,
    rinse: equipment.backwashM,
    heating: equipment.filterDirtyM + equipment.heaterM + equipment.chlorinatorM,
    features: equipment.featureM,
    vacuum: equipment.filterDirtyM + equipment.otherM,
  };

  const modes: TdhModeResult[] = (Object.keys(TDH_MODE_LABELS) as TdhMode[]).map((mode) => {
    const active = pipes.filter((p) => p.input.modes.includes(mode));
    const lineLoss = active.reduce((s, p) => s + p.totalLossM, 0);
    const staticHead = active.reduce((s, p) => s + p.input.staticHeadM, 0);
    const equipmentLoss = equipmentByMode[mode] ?? 0;
    const tdh = lineLoss + staticHead + equipmentLoss;
    const pressureKpa = tdh * 9.80665;
    return {
      mode,
      label: TDH_MODE_LABELS[mode],
      lineLossM: round(lineLoss, 3),
      staticHeadM: round(staticHead, 3),
      equipmentLossM: round(equipmentLoss, 3),
      tdhM: round(tdh, 3),
      pressureKpa: round(pressureKpa, 2),
      pressureBar: round(pressureKpa / 100, 3),
    };
  });

  const filtration = modes.find((m) => m.mode === 'filtration');
  return { modes, filtrationTdhM: filtration?.tdhM ?? 0 };
}

export interface DefaultPipeContext {
  designFlowM3h: number;
  backwashFlowM3h: number;
  perimeterM: number;
  system: string;
}

export function buildDefaultPipes(ctx: DefaultPipeContext): PipeLineInput[] {
  const flow = Math.max(0, ctx.designFlowM3h);
  if (flow <= 0) return [];
  const suctionMm = nearestStandardDiameter(requiredDiameterMm(flow, PIPE_VELOCITY_LIMITS.suction));
  const dischargeMm = nearestStandardDiameter(requiredDiameterMm(flow, PIPE_VELOCITY_LIMITS.discharge));
  const returnMm = nearestStandardDiameter(requiredDiameterMm(flow, PIPE_VELOCITY_LIMITS.return));
  const backwashMm = nearestStandardDiameter(requiredDiameterMm(Math.max(0, ctx.backwashFlowM3h), PIPE_VELOCITY_LIMITS.backwash));

  const base: PipeLineInput[] = [
    {
      id: 'suction',
      name: 'خط السحب الرئيسي',
      type: 'suction',
      flowM3h: round(flow, 2),
      lengthM: 8,
      internalDiameterMm: suctionMm,
      roughnessMm: 0.0015,
      material: 'PVC-U',
      fittingK: 6,
      staticHeadM: 0,
      modes: ['filtration', 'heating', 'vacuum'],
      hazenC: 150,
    },
    {
      id: 'discharge',
      name: 'خط الطرد إلى الفلتر',
      type: 'discharge',
      flowM3h: round(flow, 2),
      lengthM: 12,
      internalDiameterMm: dischargeMm,
      roughnessMm: 0.0015,
      material: 'PVC-U',
      fittingK: 10,
      staticHeadM: 0,
      modes: ['filtration', 'heating', 'vacuum'],
      hazenC: 150,
    },
    {
      id: 'return',
      name: 'خط الرجوع إلى المسبح',
      type: 'return',
      flowM3h: round(flow, 2),
      lengthM: 25,
      internalDiameterMm: returnMm,
      roughnessMm: 0.0015,
      material: 'PVC-U',
      fittingK: 8,
      staticHeadM: 0,
      modes: ['filtration', 'heating'],
      hazenC: 150,
    },
    {
      id: 'backwash',
      name: 'خط الغسيل العكسي',
      type: 'backwash',
      flowM3h: round(Math.max(0, ctx.backwashFlowM3h), 2),
      lengthM: 8,
      internalDiameterMm: backwashMm,
      roughnessMm: 0.0015,
      material: 'PVC-U',
      fittingK: 5,
      staticHeadM: 1,
      modes: ['backwash', 'rinse'],
      hazenC: 150,
    },
  ];

  if (ctx.system === 'overflow' || ctx.system === 'infinity' || ctx.system === 'balance_tank') {
    base.push({
      id: 'overflow',
      name: 'خط الأوفرفلو إلى خزان الموازنة',
      type: 'overflow',
      flowM3h: round(flow, 2),
      lengthM: Math.max(5, round(ctx.perimeterM * 0.15, 2)),
      internalDiameterMm: nearestStandardDiameter(requiredDiameterMm(flow, PIPE_VELOCITY_LIMITS.overflow)),
      roughnessMm: 0.0015,
      material: 'PVC-U',
      fittingK: 6,
      staticHeadM: 0,
      modes: ['filtration'],
      hazenC: 150,
    });
  }

  return base;
}
