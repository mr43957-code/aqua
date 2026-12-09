// lib/engineering/boq.ts
// جدول الكميات والتسعير: الكمية الصافية منفصلة عن الهالك، وكل سعر له مصدر وتاريخ.

import type { BoqCategory, BoqIndirectLine, BoqItem, BoqResult, PricingInput } from './types.ts';
import { round } from './geometry.ts';

export interface BoqSourceItem {
  code: string;
  description: string;
  category: BoqCategory;
  unit: string;
  netQty: number;
  wastePercent: number;
  priceKey: string;
  notes?: string;
  unitPriceOverride?: number;
}

export function buildBoq(items: BoqSourceItem[], pricing: PricingInput): BoqResult {
  const priceMap = new Map(pricing.priceBook.map((p) => [p.key, p]));

  const boqItems: BoqItem[] = items
    .filter((item) => Number.isFinite(item.netQty) && item.netQty > 0)
    .map((item) => {
      const price = priceMap.get(item.priceKey);
      const unitPrice = item.unitPriceOverride != null ? Math.max(0, item.unitPriceOverride) : price?.unitPrice ?? 0;
      const purchaseQty = item.netQty * (1 + Math.max(0, item.wastePercent) / 100);
      const total = purchaseQty * unitPrice;
      return {
        code: item.code,
        description: item.description,
        category: item.category,
        unit: item.unit,
        netQty: round(item.netQty, 3),
        wastePercent: round(item.wastePercent, 2),
        purchaseQty: round(purchaseQty, 3),
        unitPrice: round(unitPrice, 2),
        total: round(total, 2),
        priced: unitPrice > 0,
        priceSource: price?.source || (item.unitPriceOverride != null ? 'إدخال يدوي' : 'غير مسعّر'),
        priceDate: price?.priceDate || '',
        notes: item.notes || '',
      };
    });

  const pricedSubtotal = boqItems.reduce((s, i) => s + i.total, 0);
  const pricedCount = boqItems.filter((i) => i.priced).length;
  const unpricedCount = boqItems.filter((i) => !i.priced).length;
  const completeness = boqItems.length > 0 ? round((pricedCount / boqItems.length) * 100, 1) : 0;

  const ind = pricing.indirects;
  const base = pricedSubtotal;
  const directLines: BoqIndirectLine[] = [
    { key: 'labor', label: 'العمالة والتركيب', percent: ind.laborPercent, amount: round((base * ind.laborPercent) / 100) },
    { key: 'equipment', label: 'المعدات والآليات', percent: ind.equipmentPercent, amount: round((base * ind.equipmentPercent) / 100) },
    { key: 'transport', label: 'النقل والتوريد', percent: ind.transportPercent, amount: round((base * ind.transportPercent) / 100) },
    { key: 'admin', label: 'مصاريف إدارية', percent: ind.adminPercent, amount: round((base * ind.adminPercent) / 100) },
    { key: 'testing', label: 'اختبارات وتشغيل', percent: ind.testingPercent, amount: round((base * ind.testingPercent) / 100) },
    { key: 'contingency', label: 'احتياطي', percent: ind.contingencyPercent, amount: round((base * ind.contingencyPercent) / 100) },
  ];
  const directTotal = directLines.reduce((s, l) => s + l.amount, 0);
  const margin = round(((base + directTotal) * ind.marginPercent) / 100);
  const beforeVat = base + directTotal + margin;
  const vat = round((beforeVat * ind.vatPercent) / 100);
  const indirectLines: BoqIndirectLine[] = [
    ...directLines,
    { key: 'margin', label: 'هامش ربح', percent: ind.marginPercent, amount: margin },
    { key: 'vat', label: 'ضريبة القيمة المضافة', percent: ind.vatPercent, amount: vat },
  ];
  const total = beforeVat + vat;

  const scenarios = [
    { key: 'economy', label: 'اقتصادي', multiplier: pricing.scenarioMultipliers.economy },
    { key: 'standard', label: 'متوسط', multiplier: pricing.scenarioMultipliers.standard },
    { key: 'premium', label: 'مرتفع الجودة', multiplier: pricing.scenarioMultipliers.premium },
  ].map((s) => ({ ...s, total: round(total * (Number.isFinite(s.multiplier) ? s.multiplier : 1)) }));

  return {
    items: boqItems,
    subtotal: round(pricedSubtotal),
    pricedSubtotal: round(pricedSubtotal),
    unpricedCount,
    completenessPercent: completeness,
    indirectLines,
    total: round(total),
    scenarios,
    currency: pricing.priceBook[0]?.currency ?? 'EGP',
  };
}
