// lib/engineering/geometry.ts
// محرك الهندسة: مساحات وأحجام الأشكال المنتظمة والحرة والمركبة.
// العمق المتغير يُعامَل كتغير خطي على المحور X (من الطرف الضحل إلى العميق).

import type {
  DesignValue,
  EngineeringWarning,
  GeometryInput,
  GeometryResult,
  Point,
  PoolSection,
  PoolSectionResult,
} from './types.ts';

const EPS = 1e-9;

export function round(value: number, digits = 2): number {
  if (!Number.isFinite(value)) return 0;
  const f = 10 ** digits;
  return Math.round((value + Number.EPSILON) * f) / f;
}

export function polygonArea(points: Point[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

export function polygonPerimeter(points: Point[]): number {
  if (points.length < 2) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return sum;
}

export function polygonCentroid(points: Point[]): Point {
  const area = polygonArea(points);
  if (points.length === 0) return { x: 0, y: 0 };
  if (area < EPS) {
    const sx = points.reduce((s, p) => s + p.x, 0);
    const sy = points.reduce((s, p) => s + p.y, 0);
    return { x: sx / points.length, y: sy / points.length };
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const cross = a.x * b.y - b.x * a.y;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }
  return { x: cx / (6 * area), y: cy / (6 * area) };
}

export function polygonBounds(points: Point[]): { minX: number; maxX: number; minY: number; maxY: number } {
  if (points.length === 0) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, maxX, minY, maxY };
}

export function rectanglePoints(lengthM: number, widthM: number): Point[] {
  return [
    { x: 0, y: 0 },
    { x: lengthM, y: 0 },
    { x: lengthM, y: widthM },
    { x: 0, y: widthM },
  ];
}

export function circlePoints(radiusM: number, segments = 180): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = (2 * Math.PI * i) / segments;
    pts.push({ x: radiusM + radiusM * Math.cos(angle), y: radiusM + radiusM * Math.sin(angle) });
  }
  return pts;
}

export function ellipsePerimeter(a: number, b: number): number {
  // تقريب رامانوجان الثاني
  const h = ((a - b) ** 2) / ((a + b) ** 2);
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

function constantDepth(input: GeometryInput): number {
  const d = input.shallowDepthM > 0 ? input.shallowDepthM : input.deepDepthM;
  return Math.max(0, d);
}

function linearDepthAtX(x: number, minX: number, maxX: number, d1: number, d2: number, varies: boolean): number {
  if (!varies || maxX - minX < EPS) return d1;
  const t = Math.min(1, Math.max(0, (x - minX) / (maxX - minX)));
  return d1 + (d2 - d1) * t;
}

interface FootprintGeometry {
  areaM2: number;
  perimeterM: number;
  volumeM3: number;
  floorAreaM2: number;
  wallAreaM2: number;
  minDepthM: number;
  maxDepthM: number;
  avgDepthM: number;
}

function polygonGeometry(
  points: Point[],
  shallowDepthM: number,
  deepDepthM: number,
  depthVaries: boolean
): FootprintGeometry {
  const area = polygonArea(points);
  const perimeter = polygonPerimeter(points);
  const bounds = polygonBounds(points);
  const d1 = Math.max(0, shallowDepthM);
  const d2 = Math.max(0, deepDepthM);
  const constant = d1 > 0 ? d1 : d2;
  const varies = depthVaries && Math.abs(d2 - d1) > EPS;
  const centroid = polygonCentroid(points);
  const centerDepth = linearDepthAtX(centroid.x, bounds.minX, bounds.maxX, d1, d2, varies);
  const volume = area * (varies ? centerDepth : constant);
  const run = bounds.maxX - bounds.minX;
  const slope = varies && run > EPS ? Math.abs(d2 - d1) / run : 0;
  const floorArea = area * Math.sqrt(1 + slope * slope);

  let wallArea = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const edge = Math.hypot(b.x - a.x, b.y - a.y);
    const da = linearDepthAtX(a.x, bounds.minX, bounds.maxX, d1, d2, varies);
    const db = linearDepthAtX(b.x, bounds.minX, bounds.maxX, d1, d2, varies);
    wallArea += edge * ((da + db) / 2);
  }

  return {
    areaM2: area,
    perimeterM: perimeter,
    volumeM3: volume,
    floorAreaM2: floorArea,
    wallAreaM2: wallArea,
    minDepthM: varies ? Math.min(d1, d2) : constant,
    maxDepthM: varies ? Math.max(d1, d2) : constant,
    avgDepthM: area > EPS ? volume / area : 0,
  };
}

function sectionGeometry(section: PoolSection): FootprintGeometry {
  if (section.shape === 'polygon' && section.points.length >= 3) {
    return polygonGeometry(section.points, section.shallowDepthM, section.deepDepthM, true);
  }
  const points = rectanglePoints(Math.max(0, section.lengthM), Math.max(0, section.widthM));
  return polygonGeometry(points, section.shallowDepthM, section.deepDepthM, true);
}

export function calculateGeometry(input: GeometryInput): GeometryResult {
  const warnings: EngineeringWarning[] = [];
  const values: DesignValue[] = [];
  const sections: PoolSectionResult[] = [];

  let area = 0;
  let perimeter = 0;
  let volume = 0;
  let floorArea = 0;
  let wallArea = 0;
  let minDepth = Infinity;
  let maxDepth = 0;

  if (input.shape === 'composite') {
    for (const section of input.sections) {
      const g = sectionGeometry(section);
      area += g.areaM2;
      perimeter += g.perimeterM;
      volume += g.volumeM3;
      floorArea += g.floorAreaM2;
      wallArea += Math.max(0, g.wallAreaM2 - section.sharedWallDeductionM2);
      minDepth = Math.min(minDepth, g.minDepthM);
      maxDepth = Math.max(maxDepth, g.maxDepthM);
      sections.push({
        id: section.id,
        label: section.label,
        areaM2: round(g.areaM2, 3),
        shallowDepthM: section.shallowDepthM,
        deepDepthM: section.deepDepthM,
        volumeM3: round(g.volumeM3, 3),
        sharePercent: 0,
      });
    }
  } else {
    let points: Point[] = [];
    if (input.shape === 'rectangle' || input.shape === 'square') {
      points = rectanglePoints(Math.max(0, input.lengthM), Math.max(0, input.widthM));
    } else if (input.shape === 'polygon' || input.shape === 'freeform') {
      points = input.polygonPoints;
    }

    if (input.shape === 'circle') {
      const r = Math.max(0, input.radiusM);
      area = Math.PI * r * r;
      perimeter = 2 * Math.PI * r;
      const d1 = constantDepth(input);
      const varies = input.depthVaries && Math.abs(input.deepDepthM - input.shallowDepthM) > EPS;
      const avg = varies ? (input.shallowDepthM + input.deepDepthM) / 2 : d1;
      volume = area * avg;
      const slope = varies && r > EPS ? Math.abs(input.deepDepthM - input.shallowDepthM) / (2 * r) : 0;
      floorArea = area * Math.sqrt(1 + slope * slope);
      wallArea = perimeter * avg;
      minDepth = varies ? Math.min(input.shallowDepthM, input.deepDepthM) : d1;
      maxDepth = varies ? Math.max(input.shallowDepthM, input.deepDepthM) : d1;
    } else if (input.shape === 'oval') {
      const a = Math.max(0, input.semiMajorM);
      const b = Math.max(0, input.semiMinorM);
      area = Math.PI * a * b;
      perimeter = ellipsePerimeter(a, b);
      const d1 = constantDepth(input);
      const varies = input.depthVaries && Math.abs(input.deepDepthM - input.shallowDepthM) > EPS;
      const avg = varies ? (input.shallowDepthM + input.deepDepthM) / 2 : d1;
      volume = area * avg;
      const slope = varies && a > EPS ? Math.abs(input.deepDepthM - input.shallowDepthM) / (2 * a) : 0;
      floorArea = area * Math.sqrt(1 + slope * slope);
      wallArea = perimeter * avg;
      minDepth = varies ? Math.min(input.shallowDepthM, input.deepDepthM) : d1;
      maxDepth = varies ? Math.max(input.shallowDepthM, input.deepDepthM) : d1;
    } else {
      const g = polygonGeometry(points, input.shallowDepthM, input.deepDepthM, input.depthVaries);
      area = g.areaM2;
      perimeter = g.perimeterM;
      volume = g.volumeM3;
      floorArea = g.floorAreaM2;
      wallArea = g.wallAreaM2;
      minDepth = g.minDepthM;
      maxDepth = g.maxDepthM;
    }
  }

  wallArea = Math.max(0, wallArea - Math.max(0, input.sharedWallDeductionM2));

  const beachArea = Math.max(0, input.beachEntryAreaM2);
  const beachDepth = Math.max(0, input.beachEntryMaxDepthM);
  const beachVolume = beachArea * beachDepth * 0.5; // إسفين خطي من 0 إلى أقصى عمق
  const beachFloor = input.beachEntrySlopeAreaM2 > 0 ? input.beachEntrySlopeAreaM2 : beachArea;

  const stepsArea = Math.max(0, input.stepsFinishAreaM2);
  const benchArea = Math.max(0, input.benchFinishAreaM2);
  const displacement = Math.max(0, input.stepsDisplacementM3) + Math.max(0, input.benchDisplacementM3);

  const waterSurface = area + beachArea;
  const totalVolume = Math.max(0, volume - displacement + beachVolume);
  const avgDepth = waterSurface > EPS ? totalVolume / waterSurface : 0;
  const finishArea = floorArea + wallArea + stepsArea + benchArea + beachFloor;
  const waterproofingArea = finishArea * (1 + Math.max(0, input.waterproofingDetailPercent) / 100);
  const copingLength = perimeter;
  const deckArea = perimeter * Math.max(0, input.deckWidthM) + 4 * Math.max(0, input.deckWidthM) ** 2;

  const totalSectionVolume = sections.reduce((s, x) => s + x.volumeM3, 0);
  for (const s of sections) {
    s.sharePercent = totalSectionVolume > EPS ? round((s.volumeM3 / totalSectionVolume) * 100, 1) : 0;
  }

  if (waterSurface <= 0) {
    warnings.push({ id: 'geom-area', section: 'geometry', severity: 'critical', message: 'مساحة سطح المياه صفر. أدخل أبعادًا صحيحة قبل المتابعة.' });
  }
  if (totalVolume <= 0) {
    warnings.push({ id: 'geom-volume', section: 'geometry', severity: 'critical', message: 'حجم المياه صفر أو سالب. راجع الأبعاد والأعماق وإزاحة السلالم.' });
  }
  if (beachArea > 0 && input.beachEntrySlopeAreaM2 <= 0) {
    warnings.push({ id: 'geom-beach', section: 'geometry', severity: 'medium', message: 'مساحة سطح الشاطئ المائي مساوية لمسقطه الأفقي. أدخل مساحة السطح المائل من المخطط لنتيجة تشطيب أدق.' });
  }
  if (input.shape === 'composite' && input.sharedWallDeductionM2 <= 0) {
    warnings.push({ id: 'geom-shared', section: 'geometry', severity: 'medium', message: 'المسبح مركب: لم تُخصم مساحة الحوائط المشتركة بين القطاعات. أدخل الخصم لتجنب تكرار حصر التشطيبات.' });
  }
  if (input.shape === 'polygon' && input.polygonPoints.length < 3) {
    warnings.push({ id: 'geom-polygon', section: 'geometry', severity: 'high', message: 'أدخل 3 نقاط على الأقل لحدود المسبح الحر.' });
  }

  const push = (key: string, label: string, value: number, unit: string, formula?: string, note?: string) => {
    values.push({ key, label, value, unit, provenance: 'computed', formula, note });
  };

  push('waterSurface', 'مساحة سطح المياه', round(waterSurface), 'm²', 'A = مساحة المسقط + مساحة الشاطئ');
  push('volume', 'حجم المياه الصافي', round(totalVolume), 'm³', 'V = V_plan − V_displacement + V_beach', 'بعد خصم إزاحة السلالم والجلسات وإضافة إسفين الشاطئ');
  push('avgDepth', 'متوسط العمق', round(avgDepth), 'm', 'd̄ = V / A');
  push('minDepth', 'أقل عمق', round(Number.isFinite(minDepth) ? minDepth : 0), 'm', 'من المدخلات');
  push('maxDepth', 'أقصى عمق', round(maxDepth), 'm', 'من المدخلات');
  push('perimeter', 'محيط المسبح', round(perimeter), 'm', 'طول الحافة الخارجية');
  push('floorArea', 'مساحة القاع', round(floorArea), 'm²', 'A_floor = A_plan × √(1 + slope²)');
  push('wallArea', 'مساحة الحوائط', round(wallArea), 'm²', 'Σ طول الضلع × متوسط عمقه');
  push('finishArea', 'إجمالي مساحة التشطيبات', round(finishArea), 'm²', 'القاع + الحوائط + السلالم + الجلسات + الشاطئ');
  push('waterproofingArea', 'مساحة العزل المائي', round(waterproofingArea), 'm²', 'Finish Area × (1 + detail %)');
  push('copingLength', 'طول الحافة / Coping', round(copingLength), 'm', 'محيط المسبح');
  push('deckArea', 'مساحة الأرضية المحيطة (تقديرية)', round(deckArea), 'm²', 'P × deck + 4 × deck²', 'تقدير هندسي؛ راجع المخطط المعماري');

  return {
    waterSurfaceM2: round(waterSurface, 3),
    floorAreaM2: round(floorArea, 3),
    wallAreaM2: round(wallArea, 3),
    stepsFinishAreaM2: round(stepsArea, 3),
    benchFinishAreaM2: round(benchArea, 3),
    beachEntryAreaM2: round(beachArea, 3),
    waterproofingAreaM2: round(waterproofingArea, 3),
    finishAreaM2: round(finishArea, 3),
    perimeterM: round(perimeter, 3),
    avgDepthM: round(avgDepth, 3),
    minDepthM: round(Number.isFinite(minDepth) ? minDepth : 0, 3),
    maxDepthM: round(maxDepth, 3),
    volumeM3: round(totalVolume, 3),
    footprintAreaM2: round(area, 3),
    copingLengthM: round(copingLength, 3),
    deckAreaM2: round(deckArea, 3),
    sections,
    values,
    warnings,
  };
}
