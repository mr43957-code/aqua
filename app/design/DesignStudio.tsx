'use client';

// app/design/DesignStudio.tsx
// واجهة استوديو التصميم الهندسي. كل المعادلات موجودة في lib/engineering وليس هنا.
// الواجهة تجمع المدخلات، تستدعي calculateProject، وتعرض النتائج/التحقق/التقرير.

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  FolderOpen,
  Printer,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  DesignValue,
  EngineeringInput,
  EngineeringWarning,
  PipeLineInput,
  PipeLineType,
  Point,
  PoolSection,
  Provenance,
  PumpCurvePoint,
  TdhMode,
} from '@/lib/engineering/types';
import { calculateProject } from '@/lib/engineering/engine';
import { createDefaultInput, CURRENCY_LABELS, POOL_SYSTEM_LABELS, PRODUCT_LIBRARY } from '@/lib/engineering/defaults';
import { PIPE_TYPE_LABELS, TDH_MODE_LABELS } from '@/lib/engineering/pipes';
import { FILTER_LABELS } from '@/lib/engineering/filters';
import { buildBoqCsv, buildReportHtml } from '@/lib/engineering/report';
import { indirectsFromQuotePricing, priceBookFromQuotePricing } from '@/lib/engineering/pricing-bridge';
import type { QuotePricing } from '@/lib/quote/types';

const STORAGE_KEY = 'aqua-engineering-draft-v1';

const STAGES = [
  { key: 'project', label: 'بيانات المشروع' },
  { key: 'geometry', label: 'هندسة المسبح' },
  { key: 'operating', label: 'ظروف التشغيل والمياه' },
  { key: 'hydraulics', label: 'التصميم الهيدروليكي' },
  { key: 'equipment', label: 'المضخات والفلاتر' },
  { key: 'chemistry', label: 'معالجة المياه' },
  { key: 'heating', label: 'التسخين والطاقة' },
  { key: 'civil', label: 'الأعمال المدنية' },
  { key: 'electrical', label: 'الكهرباء والإضاءة' },
  { key: 'boq', label: 'الكميات والتسعير' },
  { key: 'validation', label: 'التحقق الهندسي' },
  { key: 'report', label: 'التقرير' },
] as const;

const PROVENANCE_LABELS: Record<Provenance, string> = {
  input: 'مدخلة',
  computed: 'محسوبة',
  catalog: 'كتالوج',
  default: 'افتراضية',
  estimate: 'تقديرية',
  engineer: 'اعتماد مهندس',
};

const PROVENANCE_STYLE: Record<Provenance, string> = {
  input: 'bg-slate-100 text-slate-700 border-slate-200',
  computed: 'bg-sky-50 text-sky-700 border-sky-200',
  catalog: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  default: 'bg-amber-50 text-amber-800 border-amber-200',
  estimate: 'bg-violet-50 text-violet-700 border-violet-200',
  engineer: 'bg-rose-50 text-rose-700 border-rose-200',
};

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'bg-red-600 text-white',
  high: 'bg-orange-600 text-white',
  medium: 'bg-yellow-600 text-white',
  low: 'bg-teal-600 text-white',
};

const SEVERITY_LABEL: Record<string, string> = {
  critical: 'حرج',
  high: 'عالي',
  medium: 'متوسط',
  low: 'منخفض',
};

const ALL_TDH_MODES = Object.keys(TDH_MODE_LABELS) as TdhMode[];
const PIPE_TYPES = Object.keys(PIPE_TYPE_LABELS) as PipeLineType[];

function migrate(raw: unknown): EngineeringInput {
  const base = createDefaultInput();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<EngineeringInput>;
  return {
    ...base,
    ...src,
    project: { ...base.project, ...(src.project ?? {}) },
    water: { ...base.water, ...(src.water ?? {}) },
    geometry: { ...base.geometry, ...(src.geometry ?? {}) },
    hydraulics: { ...base.hydraulics, ...(src.hydraulics ?? {}) },
    equipmentLosses: { ...base.equipmentLosses, ...(src.equipmentLosses ?? {}) },
    pump: { ...base.pump, ...(src.pump ?? {}) },
    filter: { ...base.filter, ...(src.filter ?? {}) },
    chemistry: { ...base.chemistry, ...(src.chemistry ?? {}) },
    heating: { ...base.heating, ...(src.heating ?? {}) },
    electrical: {
      ...base.electrical,
      ...(src.electrical ?? {}),
      lights: { ...base.electrical.lights, ...(src.electrical?.lights ?? {}) },
    },
    civil: {
      ...base.civil,
      ...(src.civil ?? {}),
      floorRebar: { ...base.civil.floorRebar, ...(src.civil?.floorRebar ?? {}) },
      wallRebar: { ...base.civil.wallRebar, ...(src.civil?.wallRebar ?? {}) },
      beamRebar: { ...base.civil.beamRebar, ...(src.civil?.beamRebar ?? {}) },
    },
    pricing: {
      ...base.pricing,
      ...(src.pricing ?? {}),
      indirects: { ...base.pricing.indirects, ...(src.pricing?.indirects ?? {}) },
      scenarioMultipliers: { ...base.pricing.scenarioMultipliers, ...(src.pricing?.scenarioMultipliers ?? {}) },
    },
    pipes: Array.isArray(src.pipes) ? src.pipes : base.pipes,
  };
}

function fmt(value: number | string, digits = 2): string {
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(value);
}

function Num({
  label,
  value,
  onChange,
  unit,
  step = 1,
  min,
  max,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  step?: number;
  min?: number;
  max?: number;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-700">{label}</span>
      <span className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-primary-400">
        <input
          type="number"
          value={Number.isFinite(value) ? value : 0}
          step={step}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
          className="w-full px-3 py-2 text-sm outline-none"
          dir="ltr"
        />
        {unit ? <span className="whitespace-nowrap border-r border-slate-100 bg-slate-50 px-2 py-2 text-[11px] text-slate-500">{unit}</span> : null}
      </span>
      {hint ? <span className="mt-1 block text-[11px] leading-4 text-slate-400">{hint}</span> : null}
    </label>
  );
}

function Txt({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-700">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-400"
      />
      {hint ? <span className="mt-1 block text-[11px] leading-4 text-slate-400">{hint}</span> : null}
    </label>
  );
}

function Sel<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-400"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint ? <span className="mt-1 block text-[11px] leading-4 text-slate-400">{hint}</span> : null}
    </label>
  );
}

function Check({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
      <span>
        <span className="block text-sm font-medium text-slate-700">{label}</span>
        {hint ? <span className="block text-[11px] leading-4 text-slate-400">{hint}</span> : null}
      </span>
    </label>
  );
}

function Card({ title, desc, children, actions }: { title: string; desc?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          {desc ? <p className="mt-1 text-xs leading-5 text-slate-500">{desc}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function Grid({ children, cols = 3 }: { children: React.ReactNode; cols?: 2 | 3 | 4 }) {
  const map = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' } as const;
  return <div className={`grid grid-cols-1 gap-3 ${map[cols]}`}>{children}</div>;
}

function ValueTable({ values }: { values: DesignValue[] }) {
  if (values.length === 0) return <p className="text-sm text-slate-400">لا توجد نتائج محسوبة.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-right text-xs">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-2 pl-2">البند</th>
            <th className="py-2">القيمة</th>
            <th className="py-2">الوحدة</th>
            <th className="py-2">المصدر</th>
            <th className="py-2 pr-2">المعادلة / ملاحظة</th>
          </tr>
        </thead>
        <tbody>
          {values.map((v, i) => (
            <tr key={`${v.key}-${i}`} className="border-b border-slate-100 align-top">
              <td className="py-2 pl-2 font-medium text-slate-700">{v.label}</td>
              <td className="py-2 font-mono text-slate-900" dir="ltr">
                {fmt(v.value, 3)}
              </td>
              <td className="py-2 text-slate-500">{v.unit}</td>
              <td className="py-2">
                <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] ${PROVENANCE_STYLE[v.provenance]}`}>
                  {PROVENANCE_LABELS[v.provenance]}
                </span>
              </td>
              <td className="py-2 pr-2 text-[11px] leading-4 text-slate-400">
                {v.formula}
                {v.note ? <span className="block">{v.note}</span> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Warnings({ warnings }: { warnings: EngineeringWarning[] }) {
  if (warnings.length === 0) {
    return <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">لا توجد تنبيهات في هذا النطاق.</div>;
  }
  return (
    <div className="space-y-2">
      {warnings.map((w) => (
        <div key={w.id} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <span className={`mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${SEVERITY_STYLE[w.severity]}`}>
            {SEVERITY_LABEL[w.severity]}
          </span>
          <div className="min-w-0">
            <p className="text-sm leading-6 text-slate-700">{w.message}</p>
            <p className="text-[11px] text-slate-400">
              {w.section}
              {w.basis ? ` — ${w.basis}` : ''}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function Badge({ children, tone = 'slate' }: { children: React.ReactNode; tone?: 'slate' | 'teal' | 'red' | 'amber' | 'green' }) {
  const map = {
    slate: 'bg-slate-100 text-slate-600',
    teal: 'bg-primary-50 text-primary-700',
    red: 'bg-red-50 text-red-700',
    amber: 'bg-amber-50 text-amber-800',
    green: 'bg-emerald-50 text-emerald-700',
  } as const;
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${map[tone]}`}>{children}</span>;
}

function parsePoints(text: string): Point[] {
  return text
    .split(/\n|;/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [x, y] = line.split(/[, \t]+/).map(Number);
      return { x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0 };
    });
}

function pointsToText(points: Point[]): string {
  return points.map((p) => `${p.x}, ${p.y}`).join('\n');
}

function parseCurve(text: string): PumpCurvePoint[] {
  return text
    .split(/\n|;/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [q, h] = line.split(/[, \t]+/).map(Number);
      return { qM3h: Number.isFinite(q) ? q : 0, headM: Number.isFinite(h) ? h : 0 };
    })
    .filter((p) => p.qM3h > 0 && p.headM > 0);
}

function PoolPreview({ shape, lengthM, widthM, radiusM, semiMajorM, semiMinorM, polygonPoints, sections }: EngineeringInput['geometry']) {
  const shapes: { points: Point[]; offsetX: number }[] = [];
  let cursor = 0;
  if (shape === 'composite') {
    for (const s of sections) {
      if (s.shape === 'polygon' && s.points.length >= 3) {
        shapes.push({ points: s.points.map((p) => ({ ...p, x: p.x + cursor })), offsetX: cursor });
        cursor += Math.max(...s.points.map((p) => p.x)) || s.lengthM;
      } else {
        shapes.push({
          points: [
            { x: cursor, y: 0 },
            { x: cursor + Math.max(0, s.lengthM), y: 0 },
            { x: cursor + Math.max(0, s.lengthM), y: Math.max(0, s.widthM) },
            { x: cursor, y: Math.max(0, s.widthM) },
          ],
          offsetX: cursor,
        });
        cursor += Math.max(0, s.lengthM);
      }
    }
  } else if (shape === 'circle') {
    const r = Math.max(0.1, radiusM);
    shapes.push({
      points: Array.from({ length: 72 }, (_, i) => {
        const a = (2 * Math.PI * i) / 72;
        return { x: r + r * Math.cos(a), y: r + r * Math.sin(a) };
      }),
      offsetX: 0,
    });
  } else if (shape === 'oval') {
    const a = Math.max(0.1, semiMajorM);
    const b = Math.max(0.1, semiMinorM);
    shapes.push({
      points: Array.from({ length: 72 }, (_, i) => {
        const t = (2 * Math.PI * i) / 72;
        return { x: a + a * Math.cos(t), y: b + b * Math.sin(t) };
      }),
      offsetX: 0,
    });
  } else if (shape === 'polygon' || shape === 'freeform') {
    shapes.push({ points: polygonPoints.length >= 3 ? polygonPoints : [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }, { x: 0, y: 5 }], offsetX: 0 });
  } else {
    shapes.push({
      points: [
        { x: 0, y: 0 },
        { x: Math.max(0, lengthM), y: 0 },
        { x: Math.max(0, lengthM), y: Math.max(0, widthM) },
        { x: 0, y: Math.max(0, widthM) },
      ],
      offsetX: 0,
    });
  }

  const all = shapes.flatMap((s) => s.points);
  const minX = Math.min(...all.map((p) => p.x), 0);
  const maxX = Math.max(...all.map((p) => p.x), 1);
  const minY = Math.min(...all.map((p) => p.y), 0);
  const maxY = Math.max(...all.map((p) => p.y), 1);
  const pad = 24;
  const vw = 640;
  const vh = 320;
  const scale = Math.min((vw - pad * 2) / (maxX - minX || 1), (vh - pad * 2) / (maxY - minY || 1));
  const ox = pad - minX * scale + (vw - pad * 2 - (maxX - minX) * scale) / 2;
  const oy = pad - minY * scale + (vh - pad * 2 - (maxY - minY) * scale) / 2;

  return (
    <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-sky-50 to-cyan-50 p-2">
      <svg viewBox={`0 0 ${vw} ${vh}`} className="h-auto w-full" role="img" aria-label="معاينة هندسية للمسبح">
        <defs>
          <pattern id="waterGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#bae6fd" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={vw} height={vh} fill="url(#waterGrid)" opacity="0.6" />
        {shapes.map((s, i) => (
          <polygon
            key={i}
            points={s.points.map((p) => `${ox + p.x * scale},${oy + p.y * scale}`).join(' ')}
            fill="#67e8f9"
            fillOpacity="0.55"
            stroke="#0891b2"
            strokeWidth="2"
          />
        ))}
        <text x={vw - 12} y={vh - 12} textAnchor="end" fontSize="11" fill="#0e7490">
          معاينة تخطيطية — ليست مخططًا تنفيذيًا
        </text>
      </svg>
    </div>
  );
}

export default function DesignStudio({ quotePricing }: { quotePricing: QuotePricing }) {
  const [input, setInput] = useState<EngineeringInput>(() => createDefaultInput());
  const [stage, setStage] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [showAllWarnings, setShowAllWarnings] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setInput(migrate(JSON.parse(raw)));
    } catch {
      // تجاهل مسودة تالفة والبدء بالقيم الافتراضية
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
      setSavedAt(new Date().toLocaleTimeString('ar-EG'));
    } catch {
      // قد يكون التخزين ممتلئًا/معطلًا
    }
  }, [input, loaded]);

  const result = useMemo(() => calculateProject(input), [input]);
  const criticalCount = result.warnings.filter((w) => w.severity === 'critical').length;

  const completed = useMemo(() => {
    const g = result.geometry;
    const h = result.hydraulics;
    return [
      Boolean(input.project.name.trim()),
      g.volumeM3 > 0 && g.waterSurfaceM2 > 0,
      input.water.ph > 0 && input.water.taMgL > 0 && input.water.chMgL > 0,
      h.designFlowM3h > 0 && h.mainDrainCount > 0,
      result.filter.filterAreaM2 > 0 && result.pump.curveAvailable,
      result.chemistry.quality.some((q) => q.key === 'ph' && q.status !== 'unknown'),
      input.heating.heaterType === 'none' || result.heating.installedHeaterKw > 0,
      input.civil.construction !== 'concrete' || result.civil.totalConcreteM3 > 0,
      input.electrical.voltage > 0 && input.electrical.powerFactor > 0,
      input.pricing.enabled && input.pricing.priceBook.length > 0,
      criticalCount === 0,
      true,
    ];
  }, [input, result, criticalCount]);

  const completion = Math.round((completed.filter(Boolean).length / completed.length) * 100);

  const patch = <K extends keyof EngineeringInput>(key: K, value: EngineeringInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));

  const patchProject = (v: Partial<EngineeringInput['project']>) => setInput((p) => ({ ...p, project: { ...p.project, ...v } }));
  const patchWater = (v: Partial<EngineeringInput['water']>) => setInput((p) => ({ ...p, water: { ...p.water, ...v } }));
  const patchGeometry = (v: Partial<EngineeringInput['geometry']>) => setInput((p) => ({ ...p, geometry: { ...p.geometry, ...v } }));
  const patchHydraulics = (v: Partial<EngineeringInput['hydraulics']>) => setInput((p) => ({ ...p, hydraulics: { ...p.hydraulics, ...v } }));
  const patchFilter = (v: Partial<EngineeringInput['filter']>) => setInput((p) => ({ ...p, filter: { ...p.filter, ...v } }));
  const patchPump = (v: Partial<EngineeringInput['pump']>) => setInput((p) => ({ ...p, pump: { ...p.pump, ...v } }));
  const patchChemistry = (v: Partial<EngineeringInput['chemistry']>) => setInput((p) => ({ ...p, chemistry: { ...p.chemistry, ...v } }));
  const patchHeating = (v: Partial<EngineeringInput['heating']>) => setInput((p) => ({ ...p, heating: { ...p.heating, ...v } }));
  const patchElectrical = (v: Partial<EngineeringInput['electrical']>) => setInput((p) => ({ ...p, electrical: { ...p.electrical, ...v } }));
  const patchCivil = (v: Partial<EngineeringInput['civil']>) => setInput((p) => ({ ...p, civil: { ...p.civil, ...v } }));
  const patchPricing = (v: Partial<EngineeringInput['pricing']>) => setInput((p) => ({ ...p, pricing: { ...p.pricing, ...v } }));

  const reset = () => {
    if (!window.confirm('سيتم حذف المسودة المحلية والعودة إلى القيم الافتراضية. هل تريد المتابعة؟')) return;
    const fresh = createDefaultInput();
    setInput(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const loadPrices = () => {
    const book = priceBookFromQuotePricing(quotePricing, input.project.finish, input.heating.heaterType);
    setInput((p) => ({
      ...p,
      pricing: {
        ...p.pricing,
        enabled: quotePricing.enabled,
        priceBook: book,
        indirects: indirectsFromQuotePricing(quotePricing),
        validityDays: quotePricing.validityDays || p.pricing.validityDays,
      },
    }));
  };

  const openReport = () => {
    const html = buildReportHtml(input, result);
    const w = window.open('', '_blank');
    if (!w) {
      window.alert('المتصفح منع فتح نافذة التقرير. اسمح بالنوافذ المنبثقة ثم أعد المحاولة.');
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
  };

  const downloadCsv = () => {
    const csv = buildBoqCsv(result);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BOQ-${result.meta.reportId}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const downloadDraft = () => {
    const blob = new Blob([JSON.stringify(input, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AQUA-design-${input.project.code || 'draft'}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const importDraft = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setInput(migrate(JSON.parse(String(reader.result))));
      } catch {
        window.alert('ملف المشروع غير صالح.');
      }
    };
    reader.readAsText(file);
  };

  const addPipe = () => {
    const pipe: PipeLineInput = {
      id: `line-${Date.now()}`,
      name: 'خط جديد',
      type: 'discharge',
      flowM3h: result.hydraulics.designFlowM3h,
      lengthM: 10,
      internalDiameterMm: 63,
      roughnessMm: 0.0015,
      material: 'PVC-U',
      fittingK: 4,
      staticHeadM: 0,
      modes: ['filtration'],
      hazenC: 150,
    };
    patch('pipes', [...input.pipes, pipe]);
  };

  const updatePipe = (index: number, v: Partial<PipeLineInput>) =>
    setInput((p) => ({ ...p, pipes: p.pipes.map((pipe, i) => (i === index ? { ...pipe, ...v } : pipe)) }));

  const removePipe = (index: number) =>
    setInput((p) => ({ ...p, pipes: p.pipes.filter((_, i) => i !== index) }));

  const addSection = () => {
    const s: PoolSection = {
      id: `section-${Date.now()}`,
      label: `قطاع ${input.geometry.sections.length + 1}`,
      shape: 'rectangle',
      lengthM: 3,
      widthM: 5,
      shallowDepthM: 1.2,
      deepDepthM: 1.8,
      points: [],
      sharedWallDeductionM2: 0,
    };
    patchGeometry({ sections: [...input.geometry.sections, s] });
  };

  const updateSection = (index: number, v: Partial<PoolSection>) =>
    setInput((p) => ({
      ...p,
      geometry: { ...p.geometry, sections: p.geometry.sections.map((s, i) => (i === index ? { ...s, ...v } : s)) },
    }));

  const removeSection = (index: number) =>
    setInput((p) => ({ ...p, geometry: { ...p.geometry, sections: p.geometry.sections.filter((_, i) => i !== index) } }));

  const stageWarnings = (section: string) => result.warnings.filter((w) => w.section === section);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8" dir="rtl">
      {/* رأس الصفحة */}
      <div className="mb-6 overflow-hidden rounded-3xl border border-primary-100 bg-gradient-to-l from-primary-50 via-white to-cyan-50 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wide text-primary-600">AQUA VISION — ENGINEERING STUDIO</p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">استوديو التصميم الهندسي للمسابح</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              تصميم أولي متكامل: هندسة وحجوم، هيدروليك ومواسير وTDH، مضخات وفلاتر، كيمياء مياه، تسخين، كهرباء، حصر مدني، مقايسة،
              ومراجعة هندسية. كل رقم مصنّف بمصدره، والنتائج النهائية تحتاج اعتماد مهندس مختص.
            </p>
          </div>
          <div className="flex flex-col items-stretch gap-2">
            <div className="flex items-center gap-2">
              <Badge tone={criticalCount > 0 ? 'red' : 'green'}>
                {criticalCount > 0 ? `${criticalCount} خطأ حرج` : 'لا أخطاء حرجة'}
              </Badge>
              <Badge tone="teal">اكتمال {completion}%</Badge>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-500">
              <div className="flex items-center gap-1">
                <Save className="h-3.5 w-3.5" /> حفظ محلي تلقائي
                {savedAt ? <span className="text-slate-400">— {savedAt}</span> : null}
              </div>
              <div className="mt-1">إصدار المحرك {result.meta.version} — {result.meta.reportId}</div>
            </div>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/70">
          <div className="h-full rounded-full bg-gradient-to-l from-primary-500 to-cyan-400 transition-all" style={{ width: `${completion}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        {/* شريط المراحل */}
        <aside className="lg:sticky lg:top-4 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            <ol className="grid grid-cols-2 gap-1 lg:grid-cols-1">
              {STAGES.map((s, i) => {
                const done = completed[i];
                return (
                  <li key={s.key}>
                    <button
                      onClick={() => setStage(i)}
                      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-right text-xs font-semibold transition ${
                        stage === i ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                          done ? 'bg-emerald-500 text-white' : stage === i ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                      </span>
                      <span className="flex-1">{s.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-3 text-[11px] text-slate-500 shadow-sm">
            <div className="mb-1 font-bold text-slate-700">إجراءات المشروع</div>
            <div className="grid gap-1.5">
              <button onClick={downloadDraft} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-1.5 hover:bg-slate-50">
                <Download className="h-3.5 w-3.5" /> تصدير المسودة JSON
              </button>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-1.5 hover:bg-slate-50">
                <FolderOpen className="h-3.5 w-3.5" /> استيراد مسودة
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) importDraft(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <button onClick={reset} className="flex items-center gap-1.5 rounded-lg border border-red-200 px-2 py-1.5 text-red-600 hover:bg-red-50">
                <Trash2 className="h-3.5 w-3.5" /> مسح المسودة
              </button>
            </div>
          </div>
        </aside>

        {/* المحتوى */}
        <main className="min-w-0 space-y-5">
          {stage === 0 && (
            <>
              <Card title="بيانات المشروع" desc="بيانات التعريف والاستخدام تحدد زمن التدوير، مستوى التشطيب، والعملة. الحقول الفارغة مسموحة لكنها تُقلل دقة النتائج.">
                <Grid cols={3}>
                  <Txt label="اسم المشروع" value={input.project.name} onChange={(v) => patchProject({ name: v })} />
                  <Txt label="اسم العميل" value={input.project.client} onChange={(v) => patchProject({ client: v })} />
                  <Txt label="رقم المشروع" value={input.project.code} onChange={(v) => patchProject({ code: v })} />
                  <Txt label="الدولة" value={input.project.country} onChange={(v) => patchProject({ country: v })} />
                  <Txt label="المدينة" value={input.project.city} onChange={(v) => patchProject({ city: v })} />
                  <Sel
                    label="نوع المشروع"
                    value={input.project.projectType}
                    onChange={(v) => patchProject({ projectType: v })}
                    options={[
                      { value: 'villa', label: 'فيلا' },
                      { value: 'hotel', label: 'فندق' },
                      { value: 'resort', label: 'منتجع' },
                      { value: 'club', label: 'نادي' },
                      { value: 'school', label: 'مدرسة' },
                      { value: 'public', label: 'عام' },
                      { value: 'private', label: 'خاص' },
                    ]}
                  />
                  <Sel
                    label="نوع الاستخدام"
                    value={input.project.usage}
                    onChange={(v) => patchProject({ usage: v })}
                    options={[
                      { value: 'residential', label: 'سكني' },
                      { value: 'commercial', label: 'تجاري' },
                      { value: 'sport', label: 'رياضي' },
                      { value: 'recreational', label: 'ترفيهي' },
                      { value: 'therapeutic', label: 'علاجي' },
                    ]}
                  />
                  <Num label="عدد المستخدمين المتوقع يوميًا" value={input.project.usersPerDay} onChange={(v) => patchProject({ usersPerDay: v })} unit="شخص" min={0} />
                  <Num label="ساعات التشغيل اليومية" value={input.project.operatingHoursPerDay} onChange={(v) => patchProject({ operatingHoursPerDay: v })} unit="h" min={0} step={0.5} />
                  <Num label="أيام التشغيل أسبوعيًا" value={input.project.operatingDaysPerWeek} onChange={(v) => patchProject({ operatingDaysPerWeek: v })} unit="يوم" min={1} />
                  <Sel
                    label="مستوى التشطيب"
                    value={input.project.finish}
                    onChange={(v) => patchProject({ finish: v })}
                    options={[
                      { value: 'economy', label: 'اقتصادي' },
                      { value: 'standard', label: 'متوسط' },
                      { value: 'premium', label: 'مرتفع الجودة' },
                    ]}
                  />
                  <Sel
                    label="العملة"
                    value={input.project.currency}
                    onChange={(v) => patchProject({ currency: v })}
                    options={Object.entries(CURRENCY_LABELS).map(([value, label]) => ({ value: value as EngineeringInput['project']['currency'], label }))}
                  />
                  <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-1">
                    <Check label="داخلي" value={input.project.indoor} onChange={(v) => patchProject({ indoor: v })} />
                    <Check label="مغطى" value={input.project.covered} onChange={(v) => patchProject({ covered: v })} />
                    <Check label="طوال العام" value={input.project.yearRound} onChange={(v) => patchProject({ yearRound: v })} />
                    <Check label="تسخين" value={input.project.heating} onChange={(v) => patchProject({ heating: v })} />
                  </div>
                </Grid>
                <div className="mt-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">ملاحظات المشروع</span>
                    <textarea
                      value={input.project.notes}
                      onChange={(e) => patchProject({ notes: e.target.value })}
                      rows={3}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-400"
                    />
                  </label>
                </div>
              </Card>
              <Card title="فحص سريع" desc="مشروع افتراضي كامل البيانات لا يعني تصميمًا معتمدًا؛ راجع التنبيهات.">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['حجم المياه', `${fmt(result.geometry.volumeM3, 1)} m³`],
                    ['سطح المياه', `${fmt(result.geometry.waterSurfaceM2, 1)} m²`],
                    ['التدفق التصميمي', `${fmt(result.hydraulics.designFlowM3h, 1)} m³/h`],
                    ['TDH الفلترة', `${fmt(result.tdh.filtrationTdhM, 1)} m`],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-[11px] text-slate-500">{label}</div>
                      <div className="mt-1 text-lg font-bold text-slate-900" dir="ltr">{value}</div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {stage === 1 && (
            <>
              <Card
                title="هندسة المسبح"
                desc="العمق المتغير يُحسب بتغير خطي على كامل المسقط. للمسبح المركب أضف القطاعات وحدد خصم الحوائط المشتركة لتجنب تكرار التشطيبات."
                actions={<Badge tone={result.geometry.volumeM3 > 0 ? 'green' : 'red'}>{fmt(result.geometry.volumeM3, 2)} m³</Badge>}
              >
                <Grid cols={4}>
                  <Sel
                    label="شكل المسبح"
                    value={input.geometry.shape}
                    onChange={(v) => patchGeometry({ shape: v })}
                    options={[
                      { value: 'rectangle', label: 'مستطيل' },
                      { value: 'square', label: 'مربع' },
                      { value: 'circle', label: 'دائري' },
                      { value: 'oval', label: 'بيضاوي' },
                      { value: 'polygon', label: 'متعدد الأضلاع' },
                      { value: 'freeform', label: 'شكل حر' },
                      { value: 'composite', label: 'مركب / قطاعات' },
                    ]}
                  />
                  {(input.geometry.shape === 'rectangle' || input.geometry.shape === 'square' || input.geometry.shape === 'polygon' || input.geometry.shape === 'freeform') && (
                    <>
                      <Num label="الطول" value={input.geometry.lengthM} onChange={(v) => patchGeometry({ lengthM: v })} unit="m" min={0} step={0.1} />
                      <Num label="العرض" value={input.geometry.widthM} onChange={(v) => patchGeometry({ widthM: v })} unit="m" min={0} step={0.1} />
                    </>
                  )}
                  {input.geometry.shape === 'circle' && <Num label="نصف القطر" value={input.geometry.radiusM} onChange={(v) => patchGeometry({ radiusM: v })} unit="m" min={0} step={0.1} />}
                  {input.geometry.shape === 'oval' && (
                    <>
                      <Num label="نصف المحور الأكبر" value={input.geometry.semiMajorM} onChange={(v) => patchGeometry({ semiMajorM: v })} unit="m" min={0} step={0.1} />
                      <Num label="نصف المحور الأصغر" value={input.geometry.semiMinorM} onChange={(v) => patchGeometry({ semiMinorM: v })} unit="m" min={0} step={0.1} />
                    </>
                  )}
                  <Num label="أقل عمق" value={input.geometry.shallowDepthM} onChange={(v) => patchGeometry({ shallowDepthM: v })} unit="m" min={0} step={0.1} />
                  <Num label="أقصى عمق" value={input.geometry.deepDepthM} onChange={(v) => patchGeometry({ deepDepthM: v })} unit="m" min={0} step={0.1} />
                  <Check label="العمق متغير" value={input.geometry.depthVaries} onChange={(v) => patchGeometry({ depthVaries: v })} hint="تغير خطي من الطرف الضحل إلى العميق" />
                  <Num label="إزاحة السلالم" value={input.geometry.stepsDisplacementM3} onChange={(v) => patchGeometry({ stepsDisplacementM3: v })} unit="m³" min={0} step={0.1} />
                  <Num label="مساحة تشطيب السلالم" value={input.geometry.stepsFinishAreaM2} onChange={(v) => patchGeometry({ stepsFinishAreaM2: v })} unit="m²" min={0} />
                  <Num label="مساحة الجلسات المغمورة" value={input.geometry.benchFinishAreaM2} onChange={(v) => patchGeometry({ benchFinishAreaM2: v })} unit="m²" min={0} />
                  <Num label="مساحة الشاطئ المائي" value={input.geometry.beachEntryAreaM2} onChange={(v) => patchGeometry({ beachEntryAreaM2: v })} unit="m²" min={0} />
                  <Num label="أقصى عمق للشاطئ" value={input.geometry.beachEntryMaxDepthM} onChange={(v) => patchGeometry({ beachEntryMaxDepthM: v })} unit="m" min={0} step={0.1} />
                  <Num label="مساحة سطح الشاطئ المائل" value={input.geometry.beachEntrySlopeAreaM2} onChange={(v) => patchGeometry({ beachEntrySlopeAreaM2: v })} unit="m²" min={0} />
                  <Num label="عرض الأرضية المحيطة" value={input.geometry.deckWidthM} onChange={(v) => patchGeometry({ deckWidthM: v })} unit="m" min={0} step={0.1} />
                  <Num label="خصم الحوائط المشتركة" value={input.geometry.sharedWallDeductionM2} onChange={(v) => patchGeometry({ sharedWallDeductionM2: v })} unit="m²" min={0} />
                  <Num label="زيادة تفاصيل العزل" value={input.geometry.waterproofingDetailPercent} onChange={(v) => patchGeometry({ waterproofingDetailPercent: v })} unit="%" min={0} />
                </Grid>
                {(input.geometry.shape === 'polygon' || input.geometry.shape === 'freeform') && (
                  <div className="mt-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold text-slate-700">نقاط الحدود (سطر لكل نقطة: x, y بالمتر)</span>
                      <textarea
                        dir="ltr"
                        rows={6}
                        value={pointsToText(input.geometry.polygonPoints)}
                        onChange={(e) => patchGeometry({ polygonPoints: parsePoints(e.target.value) })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-primary-400"
                      />
                    </label>
                  </div>
                )}
                <div className="mt-4">
                  <PoolPreview {...input.geometry} />
                </div>
                <div className="mt-4">
                  <ValueTable values={result.geometry.values} />
                </div>
              </Card>

              {input.geometry.shape === 'composite' && (
                <Card
                  title="قطاعات المسبح"
                  desc="كل قطاع مستطيل (أو متعدد أضلاع بنقاط) بعمق مستقل. خصم الحوائط المشتركة يمنع تكرار مساحة التشطيب."
                  actions={
                    <button onClick={addSection} className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-primary-700">
                      + إضافة قطاع
                    </button>
                  }
                >
                  <div className="space-y-3">
                    {input.geometry.sections.map((s, i) => (
                      <div key={s.id} className="rounded-xl border border-slate-200 p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <input
                            value={s.label}
                            onChange={(e) => updateSection(i, { label: e.target.value })}
                            className="w-40 rounded-lg border border-slate-200 px-2 py-1 text-sm font-semibold"
                          />
                          <button onClick={() => removeSection(i)} className="text-red-500 hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <Grid cols={4}>
                          <Num label="الطول" value={s.lengthM} onChange={(v) => updateSection(i, { lengthM: v })} unit="m" step={0.1} min={0} />
                          <Num label="العرض" value={s.widthM} onChange={(v) => updateSection(i, { widthM: v })} unit="m" step={0.1} min={0} />
                          <Num label="عمق 1" value={s.shallowDepthM} onChange={(v) => updateSection(i, { shallowDepthM: v })} unit="m" step={0.1} min={0} />
                          <Num label="عمق 2" value={s.deepDepthM} onChange={(v) => updateSection(i, { deepDepthM: v })} unit="m" step={0.1} min={0} />
                          <Num label="خصم حوائط مشتركة" value={s.sharedWallDeductionM2} onChange={(v) => updateSection(i, { sharedWallDeductionM2: v })} unit="m²" min={0} />
                        </Grid>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[480px] text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2">القطاع</th>
                          <th>المساحة m²</th>
                          <th>الحجم m³</th>
                          <th>النسبة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.geometry.sections.map((s) => (
                          <tr key={s.id} className="border-b border-slate-100">
                            <td className="py-2 font-medium text-slate-700">{s.label}</td>
                            <td className="font-mono">{fmt(s.areaM2)}</td>
                            <td className="font-mono">{fmt(s.volumeM3)}</td>
                            <td className="font-mono">{fmt(s.sharePercent, 1)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}

              <Card title="تنبيهات الهندسة">
                <Warnings warnings={stageWarnings('geometry')} />
              </Card>
            </>
          )}

          {stage === 2 && (
            <>
              <Card
                title="نظام التدوير"
                desc="زمن التدوير قيمة تصميمية وليست ثابتة. اتركه صفرًا لاستخدام اقتراح المحرك (يظهر كقيمة افتراضية تحتاج تأكيدًا)."
              >
                <Grid cols={3}>
                  <Sel
                    label="نوع نظام المسبح"
                    value={input.hydraulics.system}
                    onChange={(v) => patchHydraulics({ system: v })}
                    options={(Object.keys(POOL_SYSTEM_LABELS) as (keyof typeof POOL_SYSTEM_LABELS)[]).map((value) => ({ value, label: POOL_SYSTEM_LABELS[value] }))}
                  />
                  <Num label="زمن التدوير" value={input.hydraulics.turnoverHours} onChange={(v) => patchHydraulics({ turnoverHours: v })} unit="h" min={0} step={0.5} hint={`المقترح: ${result.hydraulics.recommendedTurnoverHours} h`} />
                  <Num label="احتياطي التدفق" value={input.hydraulics.flowReservePercent} onChange={(v) => patchHydraulics({ flowReservePercent: v })} unit="%" min={0} />
                  <Num label="نسبة خطوط السحب" value={input.hydraulics.mainDrainSharePercent} onChange={(v) => patchHydraulics({ mainDrainSharePercent: v })} unit="%" min={0} />
                  <Num label="نسبة السكيمرات/الأوفرفلو" value={input.hydraulics.skimmerSharePercent} onChange={(v) => patchHydraulics({ skimmerSharePercent: v })} unit="%" min={0} />
                  <Num label="سعة السكيمر الواحد" value={input.hydraulics.skimmerUnitFlowM3h} onChange={(v) => patchHydraulics({ skimmerUnitFlowM3h: v })} unit="m³/h" min={0} hint="من كتالوج الشركة المصنعة" />
                  <Num label="مساحة التغطية للسكيمر" value={input.hydraulics.skimmerMaxAreaPerUnitM2} onChange={(v) => patchHydraulics({ skimmerMaxAreaPerUnitM2: v })} unit="m²" min={0} hint="من تعليمات التصميم" />
                  <Num label="أقصى تدفق لمخرج سحب" value={input.hydraulics.mainDrainMaxFlowM3h} onChange={(v) => patchHydraulics({ mainDrainMaxFlowM3h: v })} unit="m³/h" min={0} hint="من كتالوج الغطاء المعتمد" />
                  <Num label="تدفق فتخة الرجوع" value={input.hydraulics.returnsPerFlowM3h} onChange={(v) => patchHydraulics({ returnsPerFlowM3h: v })} unit="m³/h" min={1} />
                  <Num label="إزاحة الشخص" value={input.hydraulics.displacementPerBatherM3} onChange={(v) => patchHydraulics({ displacementPerBatherM3: v })} unit="m³/شخص" min={0} step={0.005} />
                  <Num label="عمق الاندفاع" value={input.hydraulics.surgeDepthMm} onChange={(v) => patchHydraulics({ surgeDepthMm: v })} unit="mm" min={0} />
                  <Num label="زمن مخزون التشغيل" value={input.hydraulics.balanceTankBufferMinutes} onChange={(v) => patchHydraulics({ balanceTankBufferMinutes: v })} unit="min" min={0} />
                  <Num label="عمق ميت بخزان الموازنة" value={input.hydraulics.balanceTankDeadDepthMm} onChange={(v) => patchHydraulics({ balanceTankDeadDepthMm: v })} unit="mm" min={0} />
                  <Num label="احتياطي خزان الموازنة" value={input.hydraulics.balanceTankReservePercent} onChange={(v) => patchHydraulics({ balanceTankReservePercent: v })} unit="%" min={0} />
                  <Check label="خزان موازنة" value={input.hydraulics.balanceTankEnabled} onChange={(v) => patchHydraulics({ balanceTankEnabled: v })} hint="يُفعّل تلقائيًا مع الأوفرفلو/الإنفينيتي" />
                </Grid>
              </Card>

              <Card title="ظروف المياه والمناخ" desc="تُستخدم في الفقد الحراري وLSI. القيم غير المعروفة تُظهر تحذيرات ولا تُخترع.">
                <Grid cols={4}>
                  <Num label="حرارة المياه الحالية" value={input.water.waterTempC} onChange={(v) => patchWater({ waterTempC: v })} unit="°C" step={0.5} />
                  <Num label="الحرارة المطلوبة" value={input.water.targetTempC} onChange={(v) => patchWater({ targetTempC: v })} unit="°C" step={0.5} />
                  <Num label="حرارة الهواء التصميمية" value={input.water.airTempC} onChange={(v) => patchWater({ airTempC: v })} unit="°C" step={0.5} />
                  <Num label="الرطوبة النسبية" value={input.water.relativeHumidity} onChange={(v) => patchWater({ relativeHumidity: v })} unit="%" min={0} />
                  <Num label="سرعة الرياح" value={input.water.windSpeedMs} onChange={(v) => patchWater({ windSpeedMs: v })} unit="m/s" min={0} step={0.05} />
                  <Num label="الارتفاع عن سطح البحر" value={input.water.altitudeM} onChange={(v) => patchWater({ altitudeM: v })} unit="m" min={0} />
                  <Txt label="مصدر المياه" value={input.water.waterSource} onChange={(v) => patchWater({ waterSource: v })} />
                  <Num label="مستخدمون في الذروة" value={input.water.peakBathers} onChange={(v) => patchWater({ peakBathers: v })} unit="شخص" min={0} />
                </Grid>
                <div className="my-4 border-t border-slate-100" />
                <h3 className="mb-2 text-sm font-bold text-slate-800">قياسات كيمياء المياه</h3>
                <Grid cols={4}>
                  <Num label="pH" value={input.water.ph} onChange={(v) => patchWater({ ph: v })} step={0.05} min={0} />
                  <Num label="Total Alkalinity" value={input.water.taMgL} onChange={(v) => patchWater({ taMgL: v })} unit="mg/L" min={0} />
                  <Num label="Calcium Hardness" value={input.water.chMgL} onChange={(v) => patchWater({ chMgL: v })} unit="mg/L" min={0} />
                  <Num label="TDS" value={input.water.tdsMgL} onChange={(v) => patchWater({ tdsMgL: v })} unit="mg/L" min={0} />
                  <Num label="Salt" value={input.water.saltMgL} onChange={(v) => patchWater({ saltMgL: v })} unit="mg/L" min={0} />
                  <Num label="Free Chlorine" value={input.water.fcMgL} onChange={(v) => patchWater({ fcMgL: v })} unit="mg/L" min={0} step={0.1} />
                  <Num label="Combined Chlorine" value={input.water.ccMgL} onChange={(v) => patchWater({ ccMgL: v })} unit="mg/L" min={0} step={0.05} />
                  <Num label="Cyanuric Acid" value={input.water.cyaMgL} onChange={(v) => patchWater({ cyaMgL: v })} unit="mg/L" min={0} />
                </Grid>
              </Card>
              <Card title="تنبيهات التشغيل">
                <Warnings warnings={[...stageWarnings('hydraulics'), ...result.chemistry.warnings.filter((w) => w.section === 'chemistry')]} />
              </Card>
            </>
          )}

          {stage === 3 && (
            <>
              <Card title="نتائج التصميم الهيدروليكي" desc="التدفقات موزعة على الدوائر مع توضيح النسب. راجع توازن النسب قبل الاعتماد.">
                <Grid cols={4}>
                  {[
                    ['التدفق التصميمي', `${fmt(result.hydraulics.designFlowM3h, 2)} m³/h`],
                    ['باللتر/ثانية', `${fmt(result.hydraulics.designFlowLps, 2)} L/s`],
                    ['السكيمرات', `${result.hydraulics.skimmerCount}`],
                    ['المصارف الرئيسية', `${result.hydraulics.mainDrainCount}`],
                    ['فتحات الرجوع', `${result.hydraulics.returnCount}`],
                    ['حافة الأوفرفلو', `${fmt(result.hydraulics.overflowEdgeLengthM, 1)} m`],
                    ['تدفق كل سكيمر', `${fmt(result.hydraulics.skimmerFlowEachM3h, 2)} m³/h`],
                    ['تدفق كل مصرف', `${fmt(result.hydraulics.mainDrainFlowEachM3h, 2)} m³/h`],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-[11px] text-slate-500">{label}</div>
                      <div className="mt-1 text-lg font-bold text-slate-900" dir="ltr">{value}</div>
                    </div>
                  ))}
                </Grid>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2">الدائرة</th>
                        <th>التدفق m³/h</th>
                        <th>ملاحظة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.hydraulics.flows.map((f) => (
                        <tr key={f.key} className="border-b border-slate-100">
                          <td className="py-2 font-medium text-slate-700">{f.label}</td>
                          <td className="font-mono">{fmt(f.flowM3h)}</td>
                          <td className="text-slate-500">{f.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {result.hydraulics.balanceTank && (
                  <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50 p-4">
                    <h3 className="mb-2 text-sm font-bold text-cyan-900">خزان الموازنة — {fmt(result.hydraulics.balanceTank.totalM3)} m³</h3>
                    <div className="grid grid-cols-2 gap-2 text-xs text-cyan-900 sm:grid-cols-3">
                      {Object.entries({
                        'حجم التشغيل': result.hydraulics.balanceTank.operatingM3,
                        'إزاحة الأشخاص': result.hydraulics.balanceTank.displacementM3,
                        'الاندفاع': result.hydraulics.balanceTank.surgeM3,
                        'الغسيل العكسي': result.hydraulics.balanceTank.backwashM3,
                        'الحجم الميت': result.hydraulics.balanceTank.deadM3,
                        'الاحتياطي': result.hydraulics.balanceTank.reserveM3,
                      }).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2 rounded-lg bg-white/70 px-2 py-1">
                          <span>{k}</span>
                          <span className="font-mono">{fmt(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="mt-4">
                  <ValueTable values={result.hydraulics.values} />
                </div>
              </Card>

              <Card
                title="شبكة المواسير وحساب TDH"
                desc="إن تركت القائمة فارغة يولد المحرك خطوطًا مبدئية من التدفق. أي خط تضيفه يستخدم Darcy-Weisbach + Colebrook مع Hazen-Williams للمقارنة."
                actions={
                  <button onClick={addPipe} className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-primary-700">
                    + إضافة خط
                  </button>
                }
              >
                <div className="space-y-3">
                  {input.pipes.length === 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      لا توجد خطوط مدخلة. تُستخدم الخطوط المولدة تلقائيًا أدناه، وهي تقديرية حتى تُدخل الأطوال والقطاعات الفعلية.
                    </div>
                  )}
                  {input.pipes.map((pipe, i) => (
                    <div key={pipe.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <input
                          value={pipe.name}
                          onChange={(e) => updatePipe(i, { name: e.target.value })}
                          className="flex-1 rounded-lg border border-slate-200 px-2 py-1 text-sm font-semibold"
                        />
                        <button onClick={() => removePipe(i)} className="text-red-500 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <Grid cols={4}>
                        <Sel label="نوع الخط" value={pipe.type} onChange={(v) => updatePipe(i, { type: v })} options={PIPE_TYPES.map((t) => ({ value: t, label: PIPE_TYPE_LABELS[t] }))} />
                        <Num label="التدفق" value={pipe.flowM3h} onChange={(v) => updatePipe(i, { flowM3h: v })} unit="m³/h" min={0} />
                        <Num label="الطول" value={pipe.lengthM} onChange={(v) => updatePipe(i, { lengthM: v })} unit="m" min={0} />
                        <Num label="القطر الداخلي" value={pipe.internalDiameterMm} onChange={(v) => updatePipe(i, { internalDiameterMm: v })} unit="mm" min={0} />
                        <Num label="الخشونة" value={pipe.roughnessMm} onChange={(v) => updatePipe(i, { roughnessMm: v })} unit="mm" step={0.0001} min={0} />
                        <Num label="معامل الفواقد K" value={pipe.fittingK} onChange={(v) => updatePipe(i, { fittingK: v })} min={0} />
                        <Num label="فرق المنسوب" value={pipe.staticHeadM} onChange={(v) => updatePipe(i, { staticHeadM: v })} unit="m" />
                        <Num label="Hazen C" value={pipe.hazenC} onChange={(v) => updatePipe(i, { hazenC: v })} min={1} />
                        <Txt label="المادة" value={pipe.material} onChange={(v) => updatePipe(i, { material: v })} />
                        <label className="block sm:col-span-2">
                          <span className="mb-1 block text-xs font-semibold text-slate-700">أوضاع التشغيل</span>
                          <div className="flex flex-wrap gap-1">
                            {ALL_TDH_MODES.map((m) => {
                              const active = pipe.modes.includes(m);
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => updatePipe(i, { modes: active ? pipe.modes.filter((x) => x !== m) : [...pipe.modes, m] })}
                                  className={`rounded-full border px-2 py-0.5 text-[10px] ${active ? 'border-primary-300 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-500'}`}
                                >
                                  {TDH_MODE_LABELS[m]}
                                </button>
                              );
                            })}
                          </div>
                        </label>
                      </Grid>
                    </div>
                  ))}
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[720px] text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2">الخط</th>
                        <th>Q m³/h</th>
                        <th>L m</th>
                        <th>D mm</th>
                        <th>v m/s</th>
                        <th>h_f m</th>
                        <th>h_m m</th>
                        <th>الإجمالي m</th>
                        <th>السرعة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.pipes.map((p) => (
                        <tr key={p.input.id} className="border-b border-slate-100">
                          <td className="py-2 font-medium text-slate-700">{p.input.name}</td>
                          <td className="font-mono">{fmt(p.input.flowM3h)}</td>
                          <td className="font-mono">{fmt(p.input.lengthM)}</td>
                          <td className="font-mono">{fmt(p.input.internalDiameterMm, 0)}</td>
                          <td className="font-mono">{fmt(p.velocityMs, 3)}</td>
                          <td className="font-mono">{fmt(p.frictionLossM, 3)}</td>
                          <td className="font-mono">{fmt(p.fittingLossM, 3)}</td>
                          <td className="font-mono font-bold">{fmt(p.totalLossM, 3)}</td>
                          <td>{p.velocityOk ? <span className="text-emerald-600">OK</span> : <span className="font-bold text-red-600">تجاوز</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[600px] text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2">وضع التشغيل</th>
                        <th>فواقد المواسير m</th>
                        <th>فرق المنسوب m</th>
                        <th>فواقد المعدات m</th>
                        <th>TDH m</th>
                        <th>kPa</th>
                        <th>bar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.tdh.modes.map((m) => (
                        <tr key={m.mode} className="border-b border-slate-100">
                          <td className="py-2 font-medium text-slate-700">{m.label}</td>
                          <td className="font-mono">{fmt(m.lineLossM, 3)}</td>
                          <td className="font-mono">{fmt(m.staticHeadM, 3)}</td>
                          <td className="font-mono">{fmt(m.equipmentLossM, 3)}</td>
                          <td className="font-mono font-bold">{fmt(m.tdhM, 3)}</td>
                          <td className="font-mono">{fmt(m.pressureKpa, 1)}</td>
                          <td className="font-mono">{fmt(m.pressureBar, 3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4">
                  <h3 className="mb-2 text-sm font-bold text-slate-800">فواقد المعدات (من الكتالوج)</h3>
                  <Grid cols={4}>
                    <Num label="فلتر نظيف" value={input.equipmentLosses.filterCleanM} onChange={(v) => patch('equipmentLosses', { ...input.equipmentLosses, filterCleanM: v })} unit="m" min={0} step={0.1} />
                    <Num label="فلتر متسخ" value={input.equipmentLosses.filterDirtyM} onChange={(v) => patch('equipmentLosses', { ...input.equipmentLosses, filterDirtyM: v })} unit="m" min={0} step={0.1} />
                    <Num label="السخان" value={input.equipmentLosses.heaterM} onChange={(v) => patch('equipmentLosses', { ...input.equipmentLosses, heaterM: v })} unit="m" min={0} step={0.1} />
                    <Num label="التعقيم" value={input.equipmentLosses.chlorinatorM} onChange={(v) => patch('equipmentLosses', { ...input.equipmentLosses, chlorinatorM: v })} unit="m" min={0} step={0.1} />
                    <Num label="الغسيل العكسي" value={input.equipmentLosses.backwashM} onChange={(v) => patch('equipmentLosses', { ...input.equipmentLosses, backwashM: v })} unit="m" min={0} step={0.1} />
                    <Num label="العناصر المائية" value={input.equipmentLosses.featureM} onChange={(v) => patch('equipmentLosses', { ...input.equipmentLosses, featureM: v })} unit="m" min={0} step={0.1} />
                    <Num label="أخرى" value={input.equipmentLosses.otherM} onChange={(v) => patch('equipmentLosses', { ...input.equipmentLosses, otherM: v })} unit="m" min={0} step={0.1} />
                  </Grid>
                </div>
              </Card>
              <Card title="تنبيهات المواسير والهيدروليك">
                <Warnings warnings={[...stageWarnings('pipes'), ...stageWarnings('hydraulics')]} />
              </Card>
            </>
          )}

          {stage === 4 && (
            <>
              <Card title="الفلاتر والترشيح" desc="معدل الترشيح يجب أن يأتي من كتالوج الفلتر أو المعيار المعتمد، ولا يُفترض ثابتًا لكل المشاريع.">
                <Grid cols={3}>
                  <Sel label="نوع الوسائط" value={input.filter.media} onChange={(v) => patchFilter({ media: v })} options={(Object.keys(FILTER_LABELS) as (keyof typeof FILTER_LABELS)[]).map((value) => ({ value, label: FILTER_LABELS[value] }))} />
                  <Num label="معدل الترشيح" value={input.filter.filtrationRateM3hM2} onChange={(v) => patchFilter({ filtrationRateM3hM2: v })} unit="m³/h/m²" min={0} step={0.5} />
                  <Num label="مساحة الفلتر الواحد" value={input.filter.unitFilterAreaM2} onChange={(v) => patchFilter({ unitFilterAreaM2: v })} unit="m²" min={0} step={0.05} hint="اتركها صفرًا إن لم تتوفر من الكتالوج" />
                  <Num label="أقصى تدفق للفلتر" value={input.filter.maxFlowPerUnitM3h} onChange={(v) => patchFilter({ maxFlowPerUnitM3h: v })} unit="m³/h" min={0} />
                  <Num label="عدد الوحدات اليدوي" value={input.filter.unitsOverride} onChange={(v) => patchFilter({ unitsOverride: v })} unit="عدد" min={0} />
                  <Num label="معدل الغسيل العكسي" value={input.filter.backwashRateM3hM2} onChange={(v) => patchFilter({ backwashRateM3hM2: v })} unit="m³/h/m²" min={0} step={0.5} />
                  <Num label="مدة الغسيل" value={input.filter.backwashMinutes} onChange={(v) => patchFilter({ backwashMinutes: v })} unit="min" min={0} />
                  <Num label="عمق الوسائط" value={input.filter.mediaBedDepthM} onChange={(v) => patchFilter({ mediaBedDepthM: v })} unit="m" min={0} step={0.05} />
                  <Num label="كثافة الوسائط" value={input.filter.mediaBulkDensityKgM3} onChange={(v) => patchFilter({ mediaBulkDensityKgM3: v })} unit="kg/m³" min={0} />
                  <Num label="ضغط التشغيل" value={input.filter.operatingPressureBar} onChange={(v) => patchFilter({ operatingPressureBar: v })} unit="bar" min={0} step={0.1} />
                </Grid>
                <div className="mt-4">
                  <ValueTable values={result.filter.values} />
                </div>
              </Card>

              <Card title="المضخة" desc="لا تُختار المضخة من حجم المسبح. يجب إدخال منحنى أداء فعلي وكفاءة وNPSHr من كتالوج المصنع.">
                <Grid cols={3}>
                  <Num label="كفاءة المضخة" value={input.pump.pumpEfficiency} onChange={(v) => patchPump({ pumpEfficiency: v })} unit="0–1" min={0} step={0.01} hint="مثال: 0.72" />
                  <Num label="كفاءة الموتور" value={input.pump.motorEfficiency} onChange={(v) => patchPump({ motorEfficiency: v })} unit="0–1" min={0} step={0.01} hint="مثال: 0.88" />
                  <Num label="قدرة الموتور" value={input.pump.motorPowerKw} onChange={(v) => patchPump({ motorPowerKw: v })} unit="kW" min={0} step={0.1} />
                  <Num label="NPSHr" value={input.pump.npshrM} onChange={(v) => patchPump({ npshrM: v })} unit="m" min={0} step={0.1} />
                  <Num label="ارتفاع السحب" value={input.pump.suctionLiftM} onChange={(v) => patchPump({ suctionLiftM: v })} unit="m" step={0.1} />
                  <Num label="فقد خط السحب" value={input.pump.suctionLineLossM} onChange={(v) => patchPump({ suctionLineLossM: v })} unit="m" min={0} step={0.1} />
                  <Num label="كثافة المياه" value={input.pump.waterDensityKgM3} onChange={(v) => patchPump({ waterDensityKgM3: v })} unit="kg/m³" min={900} />
                </Grid>
                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">منحنى المضخة (سطر لكل نقطة: Q m³/h, H m)</span>
                    <textarea
                      dir="ltr"
                      rows={6}
                      value={input.pump.curve.map((p) => `${p.qM3h}, ${p.headM}`).join('\n')}
                      onChange={(e) => patchPump({ curve: parseCurve(e.target.value) })}
                      placeholder={'0, 18\n5, 15\n10, 10\n15, 4'}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-primary-400"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">كتالوج المضخات (JSON اختياري)</span>
                    <textarea
                      dir="ltr"
                      rows={6}
                      value={JSON.stringify(input.pump.catalog, null, 2) === '[]' ? '' : JSON.stringify(input.pump.catalog, null, 2)}
                      onChange={(e) => {
                        try {
                          const parsed = e.target.value.trim() ? JSON.parse(e.target.value) : [];
                          if (Array.isArray(parsed)) patchPump({ catalog: parsed });
                        } catch {}
                      }}
                      placeholder='[{"id":"p1","manufacturer":"...","model":"...","curve":[...]}]'
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-[10px] outline-none focus:border-primary-400"
                    />
                  </label>
                </div>
                {input.pump.catalog.length > 0 && (
                  <div className="mt-3">
                    <Sel
                      label="المضخة المختارة يدويًا"
                      value={input.pump.selectedPumpId}
                      onChange={(v) => patchPump({ selectedPumpId: v })}
                      options={[{ value: '', label: 'اختيار تلقائي من الكتالوج' }, ...input.pump.catalog.map((p) => ({ value: p.id, label: `${p.manufacturer} ${p.model}` }))]}
                    />
                  </div>
                )}
                <div className="mt-4">
                  <ValueTable values={result.pump.values} />
                </div>
                {result.pump.selectedPump && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    مختارة من الكتالوج: <b>{result.pump.selectedPump.manufacturer} {result.pump.selectedPump.model}</b> — {result.pump.selectedPump.catalogRef}
                  </div>
                )}
              </Card>
              <Card title="تنبيهات المعدات">
                <Warnings warnings={[...stageWarnings('filters'), ...stageWarnings('pumps')]} />
              </Card>
            </>
          )}

          {stage === 5 && (
            <>
              <Card title="معالجة المياه والجرعات" desc="الجرعة تعتمد على تركيز المادة الفعالة وحالة المياه. لا تُستخدم جرعة موحدة لكل المنتجات.">
                <Grid cols={3}>
                  <Sel
                    label="منتج الكلور"
                    value={input.chemistry.productId}
                    onChange={(v) => patchChemistry({ productId: v })}
                    options={PRODUCT_LIBRARY.map((p) => ({ value: p.id, label: p.name }))}
                  />
                  <Num label="FC المستهدف" value={input.chemistry.targetFcMgL} onChange={(v) => patchChemistry({ targetFcMgL: v })} unit="mg/L" min={0} step={0.1} />
                  <Num label="pH المستهدف" value={input.chemistry.targetPh} onChange={(v) => patchChemistry({ targetPh: v })} step={0.05} min={0} />
                  <Num label="TA المستهدف" value={input.chemistry.targetTaMgL} onChange={(v) => patchChemistry({ targetTaMgL: v })} unit="mg/L" min={0} />
                  <Num label="CH المستهدف" value={input.chemistry.targetChMgL} onChange={(v) => patchChemistry({ targetChMgL: v })} unit="mg/L" min={0} />
                  <Num label="الملوحة المستهدفة" value={input.chemistry.targetSaltMgL} onChange={(v) => patchChemistry({ targetSaltMgL: v })} unit="mg/L" min={0} />
                  <Num label="نقاوة الملح" value={input.chemistry.saltPurity} onChange={(v) => patchChemistry({ saltPurity: v })} unit="0–1" min={0} step={0.01} />
                  <Num label="Acid Demand" value={input.chemistry.acidDemandMlPer10m3} onChange={(v) => patchChemistry({ acidDemandMlPer10m3: v })} unit="mL/10m³" min={0} hint="من اختبار الماء" />
                  <Num label="تركيز الحمض" value={input.chemistry.acidStrengthPercent} onChange={(v) => patchChemistry({ acidStrengthPercent: v })} unit="%" min={0} step={0.05} />
                  <Num label="كثافة الحمض" value={input.chemistry.acidDensityKgL} onChange={(v) => patchChemistry({ acidDensityKgL: v })} unit="kg/L" min={0} step={0.01} />
                </Grid>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2">القياس</th>
                        <th>القيمة</th>
                        <th>الوحدة</th>
                        <th>النطاق</th>
                        <th>الحالة</th>
                        <th>ملاحظة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.chemistry.quality.map((q) => (
                        <tr key={q.key} className="border-b border-slate-100">
                          <td className="py-2 font-medium text-slate-700">{q.label}</td>
                          <td className="font-mono">{fmt(q.measured)}</td>
                          <td className="text-slate-500">{q.unit}</td>
                          <td className="font-mono text-slate-500">{fmt(q.min)} – {fmt(q.max)}</td>
                          <td>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${q.status === 'ok' ? 'bg-emerald-50 text-emerald-700' : q.status === 'unknown' ? 'bg-slate-100 text-slate-500' : 'bg-red-50 text-red-700'}`}>
                              {q.status === 'ok' ? 'مطابق' : q.status === 'low' ? 'منخفض' : q.status === 'high' ? 'مرتفع' : 'غير معروف'}
                            </span>
                          </td>
                          <td className="text-slate-500">{q.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4">
                  <h3 className="mb-2 text-sm font-bold text-slate-800">الجرعات المحسوبة</h3>
                  {result.chemistry.dosings.length === 0 ? (
                    <p className="text-sm text-slate-400">لا توجد جرعات مطلوبة أو لا توجد بيانات كافية.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-right text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2">الغرض</th>
                            <th>المنتج</th>
                            <th>مادة فعالة g</th>
                            <th>كتلة المنتج</th>
                            <th>الحجم</th>
                            <th>ملاحظة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.chemistry.dosings.map((d) => (
                            <tr key={d.key} className="border-b border-slate-100 align-top">
                              <td className="py-2 font-medium text-slate-700">{d.label}</td>
                              <td>{d.productName}</td>
                              <td className="font-mono">{fmt(d.activeGrams, 1)}</td>
                              <td className="font-mono">{fmt(d.productGrams / 1000, 3)} kg</td>
                              <td className="font-mono">{d.productLitres > 0 ? `${fmt(d.productLitres, 3)} L` : '—'}</td>
                              <td className="text-slate-500">{d.note}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                <div className="mt-4">
                  <ValueTable values={result.chemistry.values} />
                </div>
              </Card>
              <Card title="تنبيهات كيمياء المياه">
                <Warnings warnings={stageWarnings('chemistry')} />
              </Card>
            </>
          )}

          {stage === 6 && (
            <>
              <Card title="التسخين والفقد الحراري" desc="يُحسب رفع الحرارة منفصلًا عن الفقد. التبخر بطريقة ASHRAE، والحمل والإشعاع والتوصيل والتعويض كلٌّ على حدة.">
                <Grid cols={3}>
                  <Sel
                    label="نوع السخان"
                    value={input.heating.heaterType}
                    onChange={(v) => patchHeating({ heaterType: v })}
                    options={[
                      { value: 'none', label: 'بدون تسخين' },
                      { value: 'electric', label: 'كهربائي' },
                      { value: 'heat_pump', label: 'مضخة حرارية' },
                      { value: 'gas', label: 'غاز' },
                      { value: 'heat_exchanger', label: 'مبادل حراري' },
                      { value: 'solar', label: 'طاقة شمسية' },
                    ]}
                  />
                  <Num label="زمن التسخين المطلوب" value={input.heating.heatUpHours} onChange={(v) => patchHeating({ heatUpHours: v })} unit="h" min={0} />
                  <Num label="قدرة السخان الحرارية" value={input.heating.heaterThermalKw} onChange={(v) => patchHeating({ heaterThermalKw: v })} unit="kW" min={0} step={0.1} hint="من كتالوج المصنع" />
                  <Num label="القدرة الكهربائية للسخان" value={input.heating.heaterElectricKw} onChange={(v) => patchHeating({ heaterElectricKw: v })} unit="kW" min={0} step={0.1} />
                  <Num label="COP المضخة الحرارية" value={input.heating.heatPumpCop} onChange={(v) => patchHeating({ heatPumpCop: v })} min={0} step={0.1} hint="عند ظروف التشغيل الفعلية" />
                  <Num label="قدرة المضخة الحرارية الكهربائية" value={input.heating.heatPumpElectricKw} onChange={(v) => patchHeating({ heatPumpElectricKw: v })} unit="kW" min={0} step={0.1} />
                  <Num label="كفاءة الغلاية" value={input.heating.boilerEfficiency} onChange={(v) => patchHeating({ boilerEfficiency: v })} unit="0–1" min={0} step={0.01} />
                  <Num label="قدرة المبادل الحراري" value={input.heating.heatExchangerCapacityKw} onChange={(v) => patchHeating({ heatExchangerCapacityKw: v })} unit="kW" min={0} step={0.1} />
                  <Num label="نسبة الشمسية" value={input.heating.solarFractionPercent} onChange={(v) => patchHeating({ solarFractionPercent: v })} unit="%" min={0} />
                  <Num label="ساعات الغطاء يوميًا" value={input.heating.coverHoursPerDay} onChange={(v) => patchHeating({ coverHoursPerDay: v })} unit="h" min={0} max={24} />
                  <Num label="معامل فقد مع الغطاء" value={input.heating.coverLossFactor} onChange={(v) => patchHeating({ coverLossFactor: v })} unit="0–1" min={0} step={0.05} />
                  <Num label="معامل النشاط" value={input.heating.activityFactor} onChange={(v) => patchHeating({ activityFactor: v })} min={0.1} step={0.1} hint="ASHRAE activity factor" />
                  <Num label="U للجدران والقاع" value={input.heating.envelopeUValueWm2K} onChange={(v) => patchHeating({ envelopeUValueWm2K: v })} unit="W/m²K" min={0} step={0.05} />
                  <Num label="حرارة الأرض" value={input.heating.groundTempC} onChange={(v) => patchHeating({ groundTempC: v })} unit="°C" step={0.5} />
                  <Num label="فقد الأنابيب" value={input.heating.pipeLossKw} onChange={(v) => patchHeating({ pipeLossKw: v })} unit="kW" min={0} step={0.1} />
                  <Num label="حرارة مياه التعويض" value={input.heating.makeupWaterTempC} onChange={(v) => patchHeating({ makeupWaterTempC: v })} unit="°C" step={0.5} />
                  <Num label="تكلفة الغطاء" value={input.heating.coverCostEgp} onChange={(v) => patchHeating({ coverCostEgp: v })} unit="EGP" min={0} />
                  <Num label="سعر kWh" value={input.heating.energyCostPerKwh} onChange={(v) => patchHeating({ energyCostPerKwh: v })} unit="EGP/kWh" min={0} step={0.01} />
                </Grid>
                <div className="mt-4">
                  <ValueTable values={result.heating.values} />
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2">مكوّن الفقد</th>
                        <th>kW</th>
                        <th>الطريقة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.heating.losses.map((l) => (
                        <tr key={l.key} className="border-b border-slate-100 align-top">
                          <td className="py-2 font-medium text-slate-700">{l.label}</td>
                          <td className="font-mono">{fmt(l.kw)}</td>
                          <td className="text-[11px] text-slate-500">{l.formula}<span className="block text-slate-400">{l.note}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
              <Card title="تنبيهات التسخين">
                <Warnings warnings={stageWarnings('heating')} />
              </Card>
            </>
          )}

          {stage === 7 && (
            <>
              <Card title="الحصر المدني" desc="حصر مبدئي للأعمال المدنية. سماكات الخرسانة وتفاصيل التسليح يجب أن تأتي من تصميم إنشائي معتمد، وليست بديلًا عنه.">
                <Grid cols={3}>
                  <Sel
                    label="نوع الإنشاء"
                    value={input.civil.construction}
                    onChange={(v) => patchCivil({ construction: v })}
                    options={[
                      { value: 'concrete', label: 'خرسانة مسلحة' },
                      { value: 'fiberglass', label: 'فايبر جلاس' },
                      { value: 'liner', label: 'لينر' },
                      { value: 'other', label: 'أخرى' },
                    ]}
                  />
                  <Num label="مساحة العمل حول المنشأ" value={input.civil.workingAllowanceM} onChange={(v) => patchCivil({ workingAllowanceM: v })} unit="m" min={0} step={0.1} />
                  <Num label="زيادة عمق الحفر" value={input.civil.excavationDepthAllowanceM} onChange={(v) => patchCivil({ excavationDepthAllowanceM: v })} unit="m" min={0} step={0.05} />
                  <Num label="ميل جوانب الحفر H:V" value={input.civil.sideSlopeHToV} onChange={(v) => patchCivil({ sideSlopeHToV: v })} min={0} step={0.1} />
                  <Num label="نسبة إعادة استخدام التربة" value={input.civil.soilReusePercent} onChange={(v) => patchCivil({ soilReusePercent: v })} unit="%" min={0} />
                  <Num label="معامل الانتفاش" value={input.civil.soilSwellPercent} onChange={(v) => patchCivil({ soilSwellPercent: v })} unit="%" min={0} />
                  <Num label="خرسانة النظافة" value={input.civil.blindingThicknessM} onChange={(v) => patchCivil({ blindingThicknessM: v })} unit="m" min={0} step={0.05} />
                  <Num label="سماكة القاع" value={input.civil.floorThicknessM} onChange={(v) => patchCivil({ floorThicknessM: v })} unit="m" min={0} step={0.05} />
                  <Num label="سماكة الحوائط" value={input.civil.wallThicknessM} onChange={(v) => patchCivil({ wallThicknessM: v })} unit="m" min={0} step={0.05} />
                  <Num label="ارتفاع Freeboard" value={input.civil.freeboardM} onChange={(v) => patchCivil({ freeboardM: v })} unit="m" min={0} step={0.05} />
                  <Num label="عرض الكمرة العلوية" value={input.civil.topBeamWidthM} onChange={(v) => patchCivil({ topBeamWidthM: v })} unit="m" min={0} step={0.05} />
                  <Num label="عمق الكمرة العلوية" value={input.civil.topBeamDepthM} onChange={(v) => patchCivil({ topBeamDepthM: v })} unit="m" min={0} step={0.05} />
                  <Num label="خرسانة السلالم" value={input.civil.stepsConcreteM3} onChange={(v) => patchCivil({ stepsConcreteM3: v })} unit="m³" min={0} step={0.1} />
                  <Num label="حافة المسبح" value={input.civil.copingWidthM} onChange={(v) => patchCivil({ copingWidthM: v })} unit="m" min={0} step={0.05} />
                  <Num label="الأرضية المحيطة" value={input.civil.deckWidthM} onChange={(v) => patchCivil({ deckWidthM: v })} unit="m" min={0} step={0.1} />
                  <Num label="طول السور" value={input.civil.fenceLengthM} onChange={(v) => patchCivil({ fenceLengthM: v })} unit="m" min={0} />
                </Grid>

                <h3 className="mb-2 mt-5 text-sm font-bold text-slate-800">تفاصيل التسليح</h3>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                  {([
                    ['floorRebar', 'القاع'],
                    ['wallRebar', 'الحوائط'],
                    ['beamRebar', 'الكمرات'],
                  ] as const).map(([key, label]) => (
                    <div key={key} className="rounded-xl border border-slate-200 p-3">
                      <div className="mb-2 text-xs font-bold text-slate-700">حديد {label}</div>
                      <Grid cols={2}>
                        <Num label="القطر" value={input.civil[key].diameterMm} onChange={(v) => patchCivil({ [key]: { ...input.civil[key], diameterMm: v } })} unit="mm" min={0} />
                        <Num label="التباعد" value={input.civil[key].spacingMm} onChange={(v) => patchCivil({ [key]: { ...input.civil[key], spacingMm: v } })} unit="mm" min={0} />
                        <Num label="عدد الطبقات" value={input.civil[key].layers} onChange={(v) => patchCivil({ [key]: { ...input.civil[key], layers: v } })} min={1} />
                        <Num label="التراكب" value={input.civil[key].lapPercent} onChange={(v) => patchCivil({ [key]: { ...input.civil[key], lapPercent: v } })} unit="%" min={0} />
                        <Num label="الهالك" value={input.civil[key].wastePercent} onChange={(v) => patchCivil({ [key]: { ...input.civil[key], wastePercent: v } })} unit="%" min={0} />
                        <Num label="التثبيت" value={input.civil[key].anchorageM} onChange={(v) => patchCivil({ [key]: { ...input.civil[key], anchorageM: v } })} unit="m" min={0} step={0.05} />
                      </Grid>
                    </div>
                  ))}
                </div>

                <h3 className="mb-2 mt-5 text-sm font-bold text-slate-800">العزل والتشطيبات</h3>
                <Grid cols={3}>
                  <Num label="استهلاك البرايمر" value={input.civil.primerRateLPerM2} onChange={(v) => patchCivil({ primerRateLPerM2: v })} unit="L/m²" min={0} step={0.01} />
                  <Num label="استهلاك العزل" value={input.civil.membraneRateKgPerM2} onChange={(v) => patchCivil({ membraneRateKgPerM2: v })} unit="kg/m²" min={0} step={0.05} />
                  <Num label="عدد طبقات العزل" value={input.civil.membraneLayers} onChange={(v) => patchCivil({ membraneLayers: v })} min={1} />
                  <Num label="شبك العزل" value={input.civil.meshRateM2PerM2} onChange={(v) => patchCivil({ meshRateM2PerM2: v })} unit="m²/m²" min={0} step={0.1} />
                  <Num label="Waterstop" value={input.civil.waterstopLengthM} onChange={(v) => patchCivil({ waterstopLengthM: v })} unit="m" min={0} />
                  <Num label="طبقة الحماية" value={input.civil.protectionLayerKgPerM2} onChange={(v) => patchCivil({ protectionLayerKgPerM2: v })} unit="kg/m²" min={0} step={0.05} />
                  <Num label="مقاس البلاطة عرض" value={input.civil.tileWidthMm} onChange={(v) => patchCivil({ tileWidthMm: v })} unit="mm" min={1} />
                  <Num label="مقاس البلاطة ارتفاع" value={input.civil.tileHeightMm} onChange={(v) => patchCivil({ tileHeightMm: v })} unit="mm" min={1} />
                  <Num label="هالك البلاط" value={input.civil.tileWastePercent} onChange={(v) => patchCivil({ tileWastePercent: v })} unit="%" min={0} />
                  <Num label="لاصق البلاط" value={input.civil.tileAdhesiveKgPerM2} onChange={(v) => patchCivil({ tileAdhesiveKgPerM2: v })} unit="kg/m²" min={0} step={0.1} />
                  <Num label="الجراوت" value={input.civil.tileGroutKgPerM2} onChange={(v) => patchCivil({ tileGroutKgPerM2: v })} unit="kg/m²" min={0} step={0.05} />
                </Grid>
                <div className="mt-4">
                  <ValueTable values={result.civil.values} />
                </div>
              </Card>
              <Card title="تنبيهات الحصر المدني">
                <Warnings warnings={stageWarnings('civil')} />
              </Card>
            </>
          )}

          {stage === 8 && (
            <>
              <Card title="الأحمال الكهربائية والإضاءة" desc="حساب أولي للتيار والقواطع فقط. تصميم الكابلات ومناطق الحماية والتأريض يحتاج مهندس كهرباء ومخططات معتمدة.">
                <Grid cols={3}>
                  <Num label="الجهد" value={input.electrical.voltage} onChange={(v) => patchElectrical({ voltage: v })} unit="V" min={0} />
                  <Sel
                    label="الأطوار"
                    value={String(input.electrical.phases) as '1' | '3'}
                    onChange={(v) => patchElectrical({ phases: Number(v) as 1 | 3 })}
                    options={[
                      { value: '1', label: '1 Phase' },
                      { value: '3', label: '3 Phase' },
                    ]}
                  />
                  <Num label="معامل القدرة" value={input.electrical.powerFactor} onChange={(v) => patchElectrical({ powerFactor: v })} min={0} step={0.01} />
                  <Num label="معامل الطلب" value={input.electrical.demandFactor} onChange={(v) => patchElectrical({ demandFactor: v })} min={0} step={0.05} />
                  <Num label="أحمال تحكم" value={input.electrical.controlsKw} onChange={(v) => patchElectrical({ controlsKw: v })} unit="kW" min={0} step={0.1} />
                  <Num label="أحمال تعقيم" value={input.electrical.disinfectionKw} onChange={(v) => patchElectrical({ disinfectionKw: v })} unit="kW" min={0} step={0.1} />
                  <Num label="أحمال عناصر مائية" value={input.electrical.featuresKw} onChange={(v) => patchElectrical({ featuresKw: v })} unit="kW" min={0} step={0.1} />
                  <Num label="أحمال أخرى" value={input.electrical.otherKw} onChange={(v) => patchElectrical({ otherKw: v })} unit="kW" min={0} step={0.1} />
                </Grid>
                <h3 className="mb-2 mt-5 text-sm font-bold text-slate-800">الإضاءة</h3>
                <Grid cols={4}>
                  <Num label="عدد الكشافات" value={input.electrical.lights.count} onChange={(v) => patchElectrical({ lights: { ...input.electrical.lights, count: v } })} min={0} />
                  <Num label="قدرة الكشاف" value={input.electrical.lights.wattsEach} onChange={(v) => patchElectrical({ lights: { ...input.electrical.lights, wattsEach: v } })} unit="W" min={0} />
                  <Num label="جهد الإضاءة" value={input.electrical.lights.voltage} onChange={(v) => patchElectrical({ lights: { ...input.electrical.lights, voltage: v } })} unit="V" min={0} />
                  <Txt label="درجة الحماية IP" value={input.electrical.lights.protection} onChange={(v) => patchElectrical({ lights: { ...input.electrical.lights, protection: v } })} />
                </Grid>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2">الحمل</th>
                        <th>مركبة kW</th>
                        <th>تشغيلية kW</th>
                        <th>تيار A</th>
                        <th>الأطوار</th>
                        <th>قاطع A</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.electrical.loads.map((l) => (
                        <tr key={l.key} className="border-b border-slate-100">
                          <td className="py-2 font-medium text-slate-700">{l.label}</td>
                          <td className="font-mono">{fmt(l.connectedKw)}</td>
                          <td className="font-mono">{fmt(l.demandKw)}</td>
                          <td className="font-mono">{fmt(l.currentA)}</td>
                          <td>{l.phases}</td>
                          <td className="font-mono">{l.breakerA}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4">
                  <ValueTable values={result.electrical.values} />
                </div>
              </Card>
              <Card title="تنبيهات الكهرباء">
                <Warnings warnings={stageWarnings('electrical')} />
              </Card>
            </>
          )}

          {stage === 9 && (
            <>
              <Card
                title="كتاب الأسعار"
                desc="كل سعر يحتاج مصدرًا وتاريخًا. تحميل أسعار الإعدادات يستبدل الكتاب الحالي. الأسعار الصفرية تظهر كبنود غير مسعّرة ولا تُخترع."
                actions={
                  <button onClick={loadPrices} className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-primary-700">
                    <RefreshCw className="h-3.5 w-3.5" /> تحميل أسعار الإعدادات
                  </button>
                }
              >
                <Grid cols={4}>
                  <Check label="تفعيل التسعير" value={input.pricing.enabled} onChange={(v) => patchPricing({ enabled: v })} />
                  <Num label="صلاحية العرض" value={input.pricing.validityDays} onChange={(v) => patchPricing({ validityDays: v })} unit="يوم" min={0} />
                  <Num label="معامل اقتصادي" value={input.pricing.scenarioMultipliers.economy} onChange={(v) => patchPricing({ scenarioMultipliers: { ...input.pricing.scenarioMultipliers, economy: v } })} step={0.05} min={0} />
                  <Num label="معامل متوسط" value={input.pricing.scenarioMultipliers.standard} onChange={(v) => patchPricing({ scenarioMultipliers: { ...input.pricing.scenarioMultipliers, standard: v } })} step={0.05} min={0} />
                  <Num label="معامل مرتفع" value={input.pricing.scenarioMultipliers.premium} onChange={(v) => patchPricing({ scenarioMultipliers: { ...input.pricing.scenarioMultipliers, premium: v } })} step={0.05} min={0} />
                </Grid>

                <div className="mt-4 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800">بنود الأسعار ({input.pricing.priceBook.length})</h3>
                  <button
                    onClick={() => patchPricing({ priceBook: [...input.pricing.priceBook, { key: `custom_${Date.now()}`, unitPrice: 0, currency: input.project.currency, source: 'إدخال يدوي', priceDate: new Date().toISOString().slice(0, 10) }] })}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    + إضافة سعر
                  </button>
                </div>
                <div className="mt-2 max-h-96 space-y-2 overflow-y-auto pr-1">
                  {input.pricing.priceBook.map((entry, i) => (
                    <div key={`${entry.key}-${i}`} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-2 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <input
                          value={entry.key}
                          onChange={(e) => patchPricing({ priceBook: input.pricing.priceBook.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)) })}
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-[11px]"
                          dir="ltr"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          type="number"
                          value={entry.unitPrice}
                          onChange={(e) => patchPricing({ priceBook: input.pricing.priceBook.map((x, j) => (j === i ? { ...x, unitPrice: Number(e.target.value) || 0 } : x)) })}
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs"
                          dir="ltr"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          value={entry.source}
                          onChange={(e) => patchPricing({ priceBook: input.pricing.priceBook.map((x, j) => (j === i ? { ...x, source: e.target.value } : x)) })}
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs"
                          placeholder="المصدر"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          value={entry.priceDate}
                          onChange={(e) => patchPricing({ priceBook: input.pricing.priceBook.map((x, j) => (j === i ? { ...x, priceDate: e.target.value } : x)) })}
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs"
                          placeholder="YYYY-MM-DD"
                          dir="ltr"
                        />
                      </div>
                      <div className="flex justify-end sm:col-span-2">
                        <button
                          onClick={() => patchPricing({ priceBook: input.pricing.priceBook.filter((_, j) => j !== i) })}
                          className="rounded-lg border border-red-200 px-2 py-1 text-red-600 hover:bg-red-50"
                          aria-label="حذف السعر"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {input.pricing.priceBook.length === 0 && (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      كتاب الأسعار فارغ. استخدم «تحميل أسعار الإعدادات» أو أضف أسعارًا موثقة يدويًا. لن يُعرض إجمالي نهائي بدون تسعير كامل.
                    </p>
                  )}
                </div>

                <h3 className="mb-2 mt-5 text-sm font-bold text-slate-800">التكاليف غير المباشرة</h3>
                <Grid cols={4}>
                  {([
                    ['laborPercent', 'العمالة والتركيب'],
                    ['equipmentPercent', 'المعدات والآليات'],
                    ['transportPercent', 'النقل والتوريد'],
                    ['adminPercent', 'مصاريف إدارية'],
                    ['testingPercent', 'اختبارات وتشغيل'],
                    ['contingencyPercent', 'احتياطي'],
                    ['marginPercent', 'هامش ربح'],
                    ['vatPercent', 'ضريبة القيمة المضافة'],
                  ] as const).map(([key, label]) => (
                    <Num
                      key={key}
                      label={label}
                      value={input.pricing.indirects[key]}
                      onChange={(v) => patchPricing({ indirects: { ...input.pricing.indirects, [key]: v } })}
                      unit="%"
                      min={0}
                      step={0.5}
                    />
                  ))}
                </Grid>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
                  {[
                    ['إجمالي المسعّر', `${fmt(result.boq.pricedSubtotal)} ${result.boq.currency}`],
                    ['اكتمال التسعير', `${fmt(result.boq.completenessPercent, 1)}%`],
                    ['بنود غير مسعّرة', `${result.boq.unpricedCount}`],
                    ['الإجمالي (المسعّر)', `${fmt(result.boq.total)} ${result.boq.currency}`],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-[11px] text-slate-500">{label}</div>
                      <div className="mt-1 text-lg font-bold text-slate-900" dir="ltr">{value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button onClick={downloadCsv} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                    <Download className="h-4 w-4" /> تصدير BOQ Excel/CSV
                  </button>
                  <button onClick={openReport} className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-900">
                    <Printer className="h-4 w-4" /> فتح التقرير للطباعة
                  </button>
                </div>
                {result.boq.unpricedCount > 0 && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    يوجد {result.boq.unpricedCount} بندًا بلا سعر. الإجمالي المعروض لا يمثل تكلفة المشروع الكاملة.
                  </p>
                )}
              </Card>

              <Card title="مقايسة BOQ التفصيلية" desc="الكمية الصافية منفصلة عن الهالك، وكمية الشراء = الصافي × (1 + الهالك).">
                <div className="max-h-[560px] overflow-auto">
                  <table className="w-full min-w-[900px] text-right text-xs">
                    <thead className="sticky top-0 bg-white">
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2">الكود</th>
                        <th>الوصف</th>
                        <th>الوحدة</th>
                        <th>الصافي</th>
                        <th>الهالك %</th>
                        <th>الشراء</th>
                        <th>سعر الوحدة</th>
                        <th>الإجمالي</th>
                        <th>المصدر/التاريخ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.boq.items.map((i) => (
                        <tr key={i.code} className="border-b border-slate-100 align-top">
                          <td className="py-1.5 font-mono text-[10px]">{i.code}</td>
                          <td className="py-1.5">{i.description}</td>
                          <td className="text-slate-500">{i.unit}</td>
                          <td className="font-mono">{fmt(i.netQty, 3)}</td>
                          <td className="font-mono">{fmt(i.wastePercent, 1)}%</td>
                          <td className="font-mono">{fmt(i.purchaseQty, 3)}</td>
                          <td className="font-mono">{i.priced ? fmt(i.unitPrice) : '—'}</td>
                          <td className="font-mono">{i.priced ? fmt(i.total) : <span className="text-amber-700">غير مسعّر</span>}</td>
                          <td className="text-[10px] text-slate-400">{i.priceSource}{i.priceDate ? ` / ${i.priceDate}` : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
              <Card title="تنبيهات التسعير">
                <Warnings warnings={result.warnings.filter((w) => w.section === 'cross-check' || w.id.includes('price') || w.id.includes('boq'))} />
              </Card>
            </>
          )}

          {stage === 10 && (
            <>
              <Card
                title="التحقق الهندسي"
                desc="لا يمكن اعتبار المشروع جاهزًا للتنفيذ مع وجود أي خطأ حرج. التنبيهات مرتبة حسب الخطورة."
                actions={<Badge tone={criticalCount > 0 ? 'red' : 'green'}>{criticalCount > 0 ? 'غير جاهز للتنفيذ' : 'لا أخطاء حرجة'}</Badge>}
              >
                <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {[
                    ['حرج', result.readiness.critical, 'bg-red-50 text-red-700'],
                    ['عالي', result.readiness.high, 'bg-orange-50 text-orange-700'],
                    ['متوسط', result.readiness.medium, 'bg-yellow-50 text-yellow-700'],
                    ['منخفض', result.readiness.low, 'bg-teal-50 text-teal-700'],
                    ['اكتمال', `${result.readiness.completionPercent}%`, 'bg-slate-50 text-slate-700'],
                  ].map(([label, value, cls]) => (
                    <div key={String(label)} className={`rounded-xl p-3 text-center ${cls}`}>
                      <div className="text-xl font-extrabold">{value}</div>
                      <div className="text-[11px]">{label}</div>
                    </div>
                  ))}
                </div>
                <label className="mb-3 flex items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" checked={showAllWarnings} onChange={(e) => setShowAllWarnings(e.target.checked)} className="h-4 w-4 accent-teal-600" />
                  عرض كل التنبيهات (بدون تجميع التكرار)
                </label>
                <Warnings warnings={showAllWarnings ? result.warnings : result.warnings.slice(0, 40)} />
                {result.warnings.length > 40 && !showAllWarnings && (
                  <p className="mt-2 text-xs text-slate-400">يتم عرض أول 40 تنبيهًا فقط. فعّل «عرض كل التنبيهات» لرؤية الباقي.</p>
                )}
              </Card>
              <Card title="المراجع والمعايير المستخدمة" desc="حالة «يحتاج مراجعة» تعني أن المرجع/القيمة يحتاج تأكيد المهندس المختص قبل الاعتماد.">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2">المرجع</th>
                        <th>الجهة</th>
                        <th>الإصدار</th>
                        <th>البند</th>
                        <th>المجال</th>
                        <th>الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.references.map((r) => (
                        <tr key={r.id} className="border-b border-slate-100 align-top">
                          <td className="py-2 font-medium text-slate-700">{r.name}</td>
                          <td>{r.issuer}</td>
                          <td>{r.version}</td>
                          <td className="text-[11px] text-slate-500">{r.clause}</td>
                          <td className="text-[11px] text-slate-500">{r.scope}</td>
                          <td>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                              {r.status === 'verified' ? 'تم التحقق' : 'يحتاج مراجعة'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}

          {stage === 11 && (
            <>
              <Card
                title="التقارير والتصدير"
                desc="التقرير يحتوي على منهجية الحساب والمراجع والافتراضات والتحذيرات. أي تغيير في البيانات يغيّر رقم التقرير وإصداره."
                actions={
                  <div className="flex flex-wrap gap-2">
                    <button onClick={openReport} className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-2 text-xs font-bold text-white hover:bg-primary-700">
                      <FileText className="h-4 w-4" /> فتح التقرير / PDF
                    </button>
                    <button onClick={downloadCsv} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                      <Download className="h-4 w-4" /> BOQ CSV
                    </button>
                  </div>
                }
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="text-[11px] text-slate-500">رقم التقرير</div>
                    <div className="mt-1 font-mono text-sm font-bold text-slate-900">{result.meta.reportId}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="text-[11px] text-slate-500">إصدار المحرك</div>
                    <div className="mt-1 font-mono text-sm font-bold text-slate-900">{result.meta.version}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="text-[11px] text-slate-500">تاريخ التوليد</div>
                    <div className="mt-1 font-mono text-sm font-bold text-slate-900">{result.meta.generatedAt.slice(0, 10)}</div>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">
                  <p className="font-bold">حدود الاستخدام:</p>
                  <p>هذا التقرير تصميم أولي ومراجعة هندسية، وليس اعتمادًا إنشائيًا أو كهربائيًا. لا يُنفّذ التصميم قبل مراجعة مهندس إنشائي وكهربائي مختص والكود المعتمد في بلد المشروع. كل القيم الافتراضية والتقديرية موضحة داخل التقرير.</p>
                </div>

                <div className="mt-4 space-y-2">
                  <h3 className="text-sm font-bold text-slate-800">ملخص النتائج الرئيسية</h3>
                  <ValueTable
                    values={[
                      ...result.geometry.values.filter((v) => ['waterSurface', 'volume', 'avgDepth', 'perimeter', 'finishArea'].includes(v.key)),
                      ...result.hydraulics.values.filter((v) => ['turnover', 'designFlow', 'skimmerCount', 'mainDrainCount'].includes(v.key)),
                      ...result.pump.values.filter((v) => ['designHead', 'electricPower', 'npsha'].includes(v.key)),
                      ...result.heating.values.filter((v) => ['requiredHeater', 'totalLoss'].includes(v.key)),
                    ]}
                  />
                </div>
              </Card>
              <Card title="تنبيهات ما قبل الإصدار">
                <Warnings warnings={result.warnings.filter((w) => w.severity === 'critical' || w.severity === 'high')} />
              </Card>
            </>
          )}

          {/* التنقل بين المراحل */}
          <div className="flex items-center justify-between gap-3 pb-6">
            <button
              onClick={() => setStage((s) => Math.max(0, s - 1))}
              disabled={stage === 0}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
            >
              <ArrowRight className="h-4 w-4" /> السابق
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              {criticalCount > 0 ? (
                <span className="flex items-center gap-1 text-red-600">
                  <AlertTriangle className="h-4 w-4" /> {criticalCount} خطأ حرج
                </span>
              ) : (
                <span className="flex items-center gap-1 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" /> لا أخطاء حرجة
                </span>
              )}
              <span className="hidden sm:inline">— {STAGES[stage].label}</span>
            </div>
            <button
              onClick={() => setStage((s) => Math.min(STAGES.length - 1, s + 1))}
              disabled={stage === STAGES.length - 1}
              className="flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-40"
            >
              التالي <ArrowLeft className="h-4 w-4" />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
