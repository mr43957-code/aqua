// lib/engineering/report.ts
// توليد تقرير هندسي HTML للطباعة/PDF وتصدير BOQ بصيغة CSV تفتح في Excel.

import type { EngineeringInput, EngineeringResult, Provenance, Severity } from './types.ts';
import { POOL_SYSTEM_LABELS } from './defaults.ts';

const PROVENANCE_LABELS: Record<Provenance, string> = {
  input: 'مدخلة',
  computed: 'محسوبة',
  catalog: 'كتالوج',
  default: 'افتراضية',
  estimate: 'تقديرية',
  engineer: 'اعتماد مهندس',
};

const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'حرج',
  high: 'عالي',
  medium: 'متوسط',
  low: 'منخفض',
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function n(value: number, digits = 2): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(Number.isFinite(value) ? value : 0);
}

function valueTable(values: { label: string; value: string | number; unit: string; provenance: Provenance; formula?: string; note?: string }[]): string {
  if (values.length === 0) return '<p class="muted">لا توجد نتائج.</p>';
  return `<table><thead><tr><th>البند</th><th>القيمة</th><th>الوحدة</th><th>المصدر</th><th>المعادلة/ملاحظة</th></tr></thead><tbody>${values
    .map(
      (v) =>
        `<tr><td>${escapeHtml(v.label)}</td><td class="num">${escapeHtml(v.value)}</td><td>${escapeHtml(v.unit)}</td><td><span class="tag">${PROVENANCE_LABELS[v.provenance]}</span></td><td class="small">${escapeHtml(v.formula ?? '')}${v.note ? `<br>${escapeHtml(v.note)}` : ''}</td></tr>`
    )
    .join('')}</tbody></table>`;
}

export function buildReportHtml(input: EngineeringInput, result: EngineeringResult): string {
  const project = input.project;
  const g = result.geometry;
  const h = result.hydraulics;
  const sections = g.sections
    .map(
      (s) =>
        `<tr><td>${escapeHtml(s.label)}</td><td class="num">${n(s.areaM2)}</td><td class="num">${n(s.shallowDepthM)}</td><td class="num">${n(s.deepDepthM)}</td><td class="num">${n(s.volumeM3)}</td><td class="num">${n(s.sharePercent, 1)}%</td></tr>`
    )
    .join('');

  const pipes = result.pipes
    .map(
      (p) =>
        `<tr><td>${escapeHtml(p.input.name)}</td><td class="num">${n(p.input.flowM3h)}</td><td class="num">${n(p.input.lengthM)}</td><td class="num">${n(p.input.internalDiameterMm, 0)}</td><td class="num">${n(p.velocityMs, 3)}</td><td class="num">${n(p.frictionLossM)}</td><td class="num">${n(p.fittingLossM)}</td><td class="num">${n(p.totalLossM)}</td><td>${p.velocityOk ? 'OK' : '<b class="bad">تجاوز</b>'}</td></tr>`
    )
    .join('');

  const tdh = result.tdh.modes
    .map(
      (m) =>
        `<tr><td>${escapeHtml(m.label)}</td><td class="num">${n(m.lineLossM)}</td><td class="num">${n(m.staticHeadM)}</td><td class="num">${n(m.equipmentLossM)}</td><td class="num"><b>${n(m.tdhM)}</b></td><td class="num">${n(m.pressureKpa)}</td><td class="num">${n(m.pressureBar)}</td></tr>`
    )
    .join('');

  const chemistry = result.chemistry.quality
    .map(
      (q) =>
        `<tr><td>${escapeHtml(q.label)}</td><td class="num">${n(q.measured)}</td><td>${escapeHtml(q.unit)}</td><td class="num">${n(q.min)} – ${n(q.max)}</td><td>${q.status === 'ok' ? 'مطابق' : q.status === 'low' ? 'منخفض' : q.status === 'high' ? 'مرتفع' : 'غير معروف'}</td><td class="small">${escapeHtml(q.note)}</td></tr>`
    )
    .join('');

  const dosings = result.chemistry.dosings
    .map(
      (d) =>
        `<tr><td>${escapeHtml(d.label)}</td><td>${escapeHtml(d.productName)}</td><td class="num">${n(d.activeGrams, 1)}</td><td class="num">${n(d.productGrams / 1000, 3)} kg</td><td class="num">${d.productLitres > 0 ? `${n(d.productLitres, 3)} L` : '—'}</td><td class="small">${escapeHtml(d.note)}</td></tr>`
    )
    .join('');

  const heat = result.heating.losses
    .map((l) => `<tr><td>${escapeHtml(l.label)}</td><td class="num">${n(l.kw)}</td><td class="small">${escapeHtml(l.formula)}<br>${escapeHtml(l.note)}</td></tr>`)
    .join('');

  const electrical = result.electrical.loads
    .map(
      (l) =>
        `<tr><td>${escapeHtml(l.label)}</td><td class="num">${n(l.connectedKw)}</td><td class="num">${n(l.demandKw)}</td><td class="num">${n(l.currentA)}</td><td>${l.phases} phase</td><td class="num">${l.breakerA} A</td></tr>`
    )
    .join('');

  const civil = result.civil.values
    .map((v) => `<tr><td>${escapeHtml(v.label)}</td><td class="num">${n(Number(v.value))}</td><td>${escapeHtml(v.unit)}</td><td class="small">${escapeHtml(v.formula ?? '')}</td></tr>`)
    .join('');

  const boq = result.boq.items
    .map(
      (i) =>
        `<tr><td>${escapeHtml(i.code)}</td><td>${escapeHtml(i.description)}</td><td>${escapeHtml(i.unit)}</td><td class="num">${n(i.netQty, 3)}</td><td class="num">${n(i.wastePercent, 1)}%</td><td class="num">${n(i.purchaseQty, 3)}</td><td class="num">${i.priced ? n(i.unitPrice) : '—'}</td><td class="num">${i.priced ? n(i.total) : 'غير مسعّر'}</td><td class="small">${escapeHtml(i.priceSource)}${i.priceDate ? ` / ${escapeHtml(i.priceDate)}` : ''}</td></tr>`
    )
    .join('');

  const warnings = result.warnings
    .map(
      (w) =>
        `<tr><td><span class="sev ${w.severity}">${SEVERITY_LABELS[w.severity]}</span></td><td>${escapeHtml(w.section)}</td><td>${escapeHtml(w.message)}</td><td class="small">${escapeHtml(w.basis ?? '')}</td></tr>`
    )
    .join('');

  const defaults = [
    ...g.values,
    ...h.values,
    ...result.filter.values,
    ...result.pump.values,
    ...result.chemistry.values,
    ...result.heating.values,
    ...result.electrical.values,
    ...result.civil.values,
  ].filter((v) => v.provenance === 'default');

  const defaultRows = defaults
    .map((v) => `<li>${escapeHtml(v.label)}: ${escapeHtml(v.value)} ${escapeHtml(v.unit)}${v.note ? ` — ${escapeHtml(v.note)}` : ''}</li>`)
    .join('');

  const refs = result.references
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.name)}</td><td>${escapeHtml(r.issuer)}</td><td>${escapeHtml(r.version)}</td><td>${escapeHtml(r.clause ?? '')}</td><td>${escapeHtml(r.scope)}</td><td>${r.status === 'verified' ? 'تم التحقق' : 'يحتاج مراجعة'}</td></tr>`
    )
    .join('');

  const indirects = result.boq.indirectLines
    .map((l) => `<tr><td>${escapeHtml(l.label)}</td><td class="num">${n(l.percent, 2)}%</td><td class="num">${n(l.amount)}</td></tr>`)
    .join('');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>تقرير هندسي — ${escapeHtml(project.name)} — ${escapeHtml(result.meta.reportId)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color:#0d2029; margin:0; padding:24px; background:#fff; font-size:12px; line-height:1.7; }
  h1 { font-size:26px; margin:0 0 6px; color:#0d6570; }
  h2 { font-size:17px; margin:22px 0 8px; border-bottom:2px solid #14b8c4; padding-bottom:4px; color:#06283d; }
  h3 { font-size:14px; margin:14px 0 6px; }
  table { width:100%; border-collapse:collapse; margin:8px 0 14px; page-break-inside:auto; }
  th, td { border:1px solid #d8e6ec; padding:5px 6px; text-align:right; vertical-align:top; }
  th { background:#eef4f7; font-weight:700; }
  .num { font-variant-numeric: tabular-nums; direction:ltr; text-align:left; }
  .small { font-size:10px; color:#3f6b7d; }
  .muted { color:#647a84; }
  .tag { display:inline-block; padding:1px 6px; border-radius:8px; background:#effcfd; border:1px solid #b2eef2; font-size:10px; white-space:nowrap; }
  .sev { display:inline-block; padding:1px 7px; border-radius:8px; color:#fff; font-size:10px; }
  .sev.critical { background:#b91c1c; } .sev.high { background:#c2410c; } .sev.medium { background:#a16207; } .sev.low { background:#0f766e; }
  .bad { color:#b91c1c; }
  .cover { border:2px solid #0d6570; border-radius:14px; padding:20px; margin-bottom:18px; background:#f7fbfc; }
  .meta { display:flex; flex-wrap:wrap; gap:8px 24px; margin-top:10px; }
  .meta div { min-width:180px; }
  .kpi { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin:12px 0; }
  .kpi div { background:#eef4f7; border-radius:10px; padding:8px 10px; }
  .kpi b { display:block; font-size:16px; color:#0d6570; }
  .note { background:#fff7ed; border:1px solid #fed7aa; border-radius:10px; padding:10px 12px; margin:10px 0; }
  .footer { margin-top:24px; border-top:1px solid #d8e6ec; padding-top:8px; font-size:10px; color:#647a84; }
  .print-btn { position:fixed; top:12px; left:12px; background:#0f9fae; color:#fff; border:0; border-radius:10px; padding:10px 18px; font-family:inherit; font-size:14px; cursor:pointer; }
  @media print { .print-btn { display:none; } body { padding:0; } }
</style>
</head>
<body>
<button class="print-btn" onclick="window.print()">طباعة / حفظ PDF</button>

<div class="cover">
  <h1>تقرير تصميم هندسي أولي — حاسبة أكوا فيجن</h1>
  <p class="muted">هذا التقرير نتيجة محرك حسابات آلي. ليس اعتمادًا إنشائيًا أو كهربائيًا، ويجب مراجعته واعتماده من مهندس مختص قبل التنفيذ.</p>
  <div class="meta">
    <div><b>المشروع:</b> ${escapeHtml(project.name)}</div>
    <div><b>العميل:</b> ${escapeHtml(project.client || '—')}</div>
    <div><b>رقم المشروع:</b> ${escapeHtml(project.code || '—')}</div>
    <div><b>الموقع:</b> ${escapeHtml(`${project.city}, ${project.country}`)}</div>
    <div><b>نوع النظام:</b> ${escapeHtml(POOL_SYSTEM_LABELS[input.hydraulics.system])}</div>
    <div><b>رقم التقرير:</b> ${escapeHtml(result.meta.reportId)}</div>
    <div><b>إصدار المحرك:</b> ${escapeHtml(result.meta.version)}</div>
    <div><b>التاريخ:</b> ${escapeHtml(result.meta.generatedAt.slice(0, 10))}</div>
  </div>
  <div class="kpi">
    <div><b>${n(g.volumeM3, 1)} m³</b>حجم المياه</div>
    <div><b>${n(g.waterSurfaceM2, 1)} m²</b>سطح المياه</div>
    <div><b>${n(h.designFlowM3h, 1)} m³/h</b>التدفق التصميمي</div>
    <div><b>${n(result.heating.requiredHeaterKw, 1)} kW</b>حمل التسخين المطلوب</div>
  </div>
</div>

<h2>1. وصف المسبح والهندسة</h2>
${valueTable(g.values)}
${sections ? `<h3>جدول القطاعات</h3><table><thead><tr><th>القطاع</th><th>المساحة m²</th><th>عمق 1 m</th><th>عمق 2 m</th><th>الحجم m³</th><th>النسبة</th></tr></thead><tbody>${sections}</tbody></table>` : ''}

<h2>2. التصميم الهيدروليكي</h2>
${valueTable(h.values)}
<table><thead><tr><th>الدائرة</th><th>التدفق m³/h</th><th>ملاحظة</th></tr></thead><tbody>${h.flows
    .map((f) => `<tr><td>${escapeHtml(f.label)}</td><td class="num">${n(f.flowM3h)}</td><td>${escapeHtml(f.note)}</td></tr>`)
    .join('')}</tbody></table>
${
  h.balanceTank
    ? `<h3>خزان الموازنة</h3><table><thead><tr><th>المكوّن</th><th>الحجم m³</th></tr></thead><tbody>
    <tr><td>حجم التشغيل</td><td class="num">${n(h.balanceTank.operatingM3)}</td></tr>
    <tr><td>إزاحة الأشخاص</td><td class="num">${n(h.balanceTank.displacementM3)}</td></tr>
    <tr><td>الاندفاع</td><td class="num">${n(h.balanceTank.surgeM3)}</td></tr>
    <tr><td>الغسيل العكسي</td><td class="num">${n(h.balanceTank.backwashM3)}</td></tr>
    <tr><td>الحجم الميت</td><td class="num">${n(h.balanceTank.deadM3)}</td></tr>
    <tr><td>الاحتياطي</td><td class="num">${n(h.balanceTank.reserveM3)}</td></tr>
    <tr><td><b>الإجمالي</b></td><td class="num"><b>${n(h.balanceTank.totalM3)}</b></td></tr>
    </tbody></table>`
    : ''
}

<h2>3. المواسير والفواقد</h2>
<table><thead><tr><th>الخط</th><th>Q m³/h</th><th>L m</th><th>D mm</th><th>v m/s</th><th>h_f m</th><th>h_m m</th><th>الإجمالي m</th><th>السرعة</th></tr></thead><tbody>${pipes}</tbody></table>
<h3>TDH لكل وضع تشغيل</h3>
<table><thead><tr><th>الوضع</th><th>فواقد المواسير m</th><th>فرق المنسوب m</th><th>فواقد المعدات m</th><th>TDH m</th><th>kPa</th><th>bar</th></tr></thead><tbody>${tdh}</tbody></table>

<h2>4. المضخة</h2>
${valueTable(result.pump.values)}
<p class="small">${result.pump.curveAvailable ? 'نقطة التشغيل محسوبة من تقاطع منحنى المضخة المُدخل مع منحنى النظام.' : 'لا يوجد منحنى مضخة فعلي؛ النتائج أولية ولا تمثل اختيارًا هندسيًا معتمدًا.'}</p>

<h2>5. الفلاتر والغسيل العكسي</h2>
${valueTable(result.filter.values)}

<h2>6. كيمياء المياه وجودتها</h2>
${valueTable(result.chemistry.values)}
<table><thead><tr><th>القياس</th><th>القيمة</th><th>الوحدة</th><th>النطاق</th><th>الحالة</th><th>ملاحظة</th></tr></thead><tbody>${chemistry}</tbody></table>
${dosings ? `<h3>الجرعات المحسوبة</h3><table><thead><tr><th>الغرض</th><th>المنتج</th><th>مادة فعالة g</th><th>كتلة المنتج</th><th>الحجم</th><th>ملاحظة</th></tr></thead><tbody>${dosings}</tbody></table>` : ''}

<h2>7. التسخين والفقد الحراري</h2>
${valueTable(result.heating.values)}
<table><thead><tr><th>مكوّن الفقد</th><th>kW</th><th>الطريقة</th></tr></thead><tbody>${heat}</tbody></table>

<h2>8. الأحمال الكهربائية (أولية)</h2>
${valueTable(result.electrical.values)}
<table><thead><tr><th>الحمل</th><th>مركبة kW</th><th>تشغيلية kW</th><th>تيار A</th><th>الأطوار</th><th>قاطع A</th></tr></thead><tbody>${electrical}</tbody></table>
<div class="note">تحذير: هذه أحمال أولية. يلزم تصميم كهربائي معتمد يشمل مناطق الحماية، التأريض، الربط المتساوي للجهد، RCD، ومقاسات الكابلات وفق IEC 60364-7-702 والكود المحلي.</div>

<h2>9. الحصر المدني</h2>
${valueTable(result.civil.values)}
<table><thead><tr><th>البند</th><th>القيمة</th><th>الوحدة</th><th>المعادلة</th></tr></thead><tbody>${civil}</tbody></table>
<div class="note">الحصر المدني مبدئي. سماكات الخرسانة وتفاصيل التسليح يجب أن تأتي من تصميم إنشائي معتمد.</div>

<h2>10. جدول الكميات BOQ</h2>
<table><thead><tr><th>الكود</th><th>الوصف</th><th>الوحدة</th><th>الكمية الصافية</th><th>الهالك</th><th>كمية الشراء</th><th>سعر الوحدة</th><th>الإجمالي</th><th>المصدر/التاريخ</th></tr></thead><tbody>${boq}</tbody></table>
<h3>التكاليف غير المباشرة</h3>
<table><thead><tr><th>البند</th><th>النسبة</th><th>المبلغ</th></tr></thead><tbody>${indirects}</tbody></table>
<p><b>اكتمال التسعير:</b> ${n(result.boq.completenessPercent, 1)}% — بنود غير مسعّرة: ${result.boq.unpricedCount}</p>
<p class="small">لا يُعرض إجمالي نهائي عند وجود بنود غير مسعّرة. الإجمالي المحسوب للمسعّر فقط: ${n(result.boq.total)} ${escapeHtml(result.boq.currency)}</p>

<h2>11. الافتراضات</h2>
${defaultRows ? `<ul>${defaultRows}</ul>` : '<p class="muted">لا توجد قيم افتراضية مسجلة.</p>'}

<h2>12. التحقق الهندسي والتنبيهات</h2>
<p>حرج: ${result.readiness.critical} — عالي: ${result.readiness.high} — متوسط: ${result.readiness.medium} — منخفض: ${result.readiness.low}</p>
<table><thead><tr><th>الخطورة</th><th>القسم</th><th>التنبيه</th><th>الأساس</th></tr></thead><tbody>${warnings}</tbody></table>

<h2>13. المراجع</h2>
<table><thead><tr><th>المرجع</th><th>الجهة</th><th>الإصدار</th><th>البند</th><th>المجال</th><th>الحالة</th></tr></thead><tbody>${refs}</tbody></table>

<div class="footer">
  <p>${escapeHtml(result.meta.reportId)} — إصدار المحرك ${escapeHtml(result.meta.version)} — ${escapeHtml(result.meta.generatedAt)}</p>
  <p>هذا التقرير أداة تصميم أولي. لا يُعد اعتمادًا إنشائيًا أو كهربائيًا. يجب مراجعة مهندس مختص والكود المعتمد في بلد المشروع قبل التنفيذ.</p>
</div>
</body>
</html>`;
}

export function buildBoqCsv(result: EngineeringResult): string {
  const header = ['الكود', 'الوصف', 'القسم', 'الوحدة', 'الكمية الصافية', 'الهالك %', 'كمية الشراء', 'سعر الوحدة', 'الإجمالي', 'مسعّر', 'مصدر السعر', 'تاريخ السعر', 'ملاحظات'];
  const rows = result.boq.items.map((i) => [
    i.code,
    i.description,
    i.category,
    i.unit,
    String(i.netQty),
    String(i.wastePercent),
    String(i.purchaseQty),
    String(i.unitPrice),
    String(i.total),
    i.priced ? 'نعم' : 'لا',
    i.priceSource,
    i.priceDate,
    i.notes,
  ]);
  const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((r) => r.map(escape).join(',')).join('\r\n');
  return `\uFEFF${csv}`;
}
