// components/admin/AttributesEditor.tsx
'use client';

import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { getProductAttribute } from '@/lib/catalog';
import type { Product } from '@/types';

type Row = { key: string; value: string };

const FIXED_KEYS = new Set([
  'model', 'model number', 'model no', 'الموديل', 'موديل', 'رقم الموديل',
  'origin', 'country of origin', 'country', 'made in', 'بلد المنشأ', 'بلد المنشا', 'بلد الصنع',
  'warranty', 'warranty period', 'guarantee', 'الضمان', 'مدة الضمان',
]);

function isFixedKey(key: string) {
  return FIXED_KEYS.has(key.trim().toLowerCase().replace(/[\s_\-]+/g, ' '));
}

export default function AttributesEditor({ product }: { product?: Product | null }) {
  const attributes = product?.attributes ?? {};

  const [model, setModel] = useState(getProductAttribute(product ?? {}, 'model') ?? '');
  const [origin, setOrigin] = useState(getProductAttribute(product ?? {}, 'origin') ?? '');
  const [warranty, setWarranty] = useState(getProductAttribute(product ?? {}, 'warranty') ?? '');
  const [rows, setRows] = useState<Row[]>(() =>
    Object.entries(attributes)
      .filter(([key]) => !isFixedKey(key))
      .map(([key, value]) => ({ key, value: typeof value === 'string' ? value : String(value ?? '') }))
  );

  const json = useMemo(() => {
    const result: Record<string, string> = {};
    if (model.trim()) result['model'] = model.trim();
    if (origin.trim()) result['origin'] = origin.trim();
    if (warranty.trim()) result['warranty'] = warranty.trim();
    for (const row of rows) {
      if (row.key.trim() && row.value.trim()) result[row.key.trim()] = row.value.trim();
    }
    return JSON.stringify(result);
  }, [model, origin, warranty, rows]);

  const updateRow = (index: number, patch: Partial<Row>) => {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50/50 p-3">
      <input type="hidden" name="attributes" value={json} />
      <p className="text-xs font-semibold text-gray-700">المواصفات والبيانات الفنية</p>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-xs text-gray-500">
          الموديل
          <input value={model} onChange={(e) => setModel(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm" />
        </label>
        <label className="block text-xs text-gray-500">
          بلد المنشأ
          <input value={origin} onChange={(e) => setOrigin(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm" />
        </label>
        <label className="block text-xs text-gray-500">
          الضمان
          <input value={warranty} onChange={(e) => setWarranty(e.target.value)} placeholder="مثال: سنة" className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm" />
        </label>
      </div>

      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="flex gap-2">
            <input
              value={row.key}
              onChange={(e) => updateRow(index, { key: e.target.value })}
              placeholder="المواصفة"
              className="w-1/3 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs"
            />
            <input
              value={row.value}
              onChange={(e) => updateRow(index, { value: e.target.value })}
              placeholder="القيمة"
              className="flex-1 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
              className="rounded-lg border border-red-100 px-2 text-red-500 hover:bg-red-50"
              aria-label="حذف المواصفة"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setRows((current) => [...current, { key: '', value: '' }])}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-primary-300"
        >
          <Plus className="h-3.5 w-3.5" /> إضافة مواصفة
        </button>
      </div>
    </div>
  );
}
