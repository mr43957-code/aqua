// app/admin/stats/StatsManagerClient.tsx
'use client';

import { useTransition } from 'react';
import { createStatAction, updateStatAction, deleteStatAction, activateAllStatsAction } from './actions';
import { toast } from 'sonner';
import Button from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Plus, Trash2, Save, Eye } from 'lucide-react';
import type { Stat } from '@/types';

export default function StatsManagerClient({ stats }: { stats: Stat[] }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2">
        <p className="text-xs leading-6 text-amber-800">
          العدادات المخفية لا تظهر في الصفحة الرئيسية. إذا اختفى عداد بعد الحفظ، فعّل خيار «ظاهر» بجانبه ثم احفظ مرة أخرى.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => startTransition(async () => {
            try { await activateAllStatsAction(); toast.success('تم إظهار كل العدادات'); } catch { toast.error('فشل التفعيل'); }
          })}
        >
          <Eye className="w-4 h-4" /> إظهار الكل
        </Button>
      </div>

      {stats.map((s) => (
        <form
          key={s.id}
          action={(fd) => startTransition(async () => {
            try { await updateStatAction(s.id, fd); toast.success('تم الحفظ'); } catch { toast.error('فشل الحفظ'); }
          })}
          className={`flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4 ${s.is_active ? '' : 'border-amber-200 bg-amber-50/40'}`}
        >
          <Input name="label" defaultValue={s.label} placeholder="التسمية" className="min-w-[10rem] flex-1" />
          <Input name="value" defaultValue={s.value} placeholder="القيمة" className="w-24" />
          <Input name="suffix" defaultValue={s.suffix ?? ''} placeholder="+" className="w-16" />
          <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-gray-600">
            <input
              type="checkbox"
              name="is_active"
              defaultChecked={s.is_active}
              className="h-4 w-4 rounded border-gray-300 accent-primary-600"
            />
            ظاهر
          </label>
          {!s.is_active && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">مخفي</span>
          )}
          <Button type="submit" size="sm" variant="outline" loading={isPending} aria-label="حفظ">
            <Save className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => startTransition(async () => { await deleteStatAction(s.id); toast.success('تم الحذف'); })}
            aria-label="حذف"
          >
            <Trash2 className="w-4 h-4 text-red-500" />
          </Button>
        </form>
      ))}

      <form
        action={(fd) => startTransition(async () => {
          try { await createStatAction(fd); toast.success('تمت الإضافة'); } catch { toast.error('فشل الإضافة'); }
        })}
        className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed bg-gray-50 p-4"
      >
        <Input name="label" placeholder="تسمية جديدة (مثال: مشروع منجز)" className="min-w-[10rem] flex-1" />
        <Input name="value" placeholder="القيمة (مثال: 250)" className="w-24" />
        <Input name="suffix" placeholder="+" className="w-16" />
        <Button type="submit" size="sm" loading={isPending}><Plus className="w-4 h-4" /> إضافة</Button>
      </form>
    </div>
  );
}
