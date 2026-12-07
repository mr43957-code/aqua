// app/admin/stats/StatsManagerClient.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createStatAction, updateStatAction, deleteStatAction, activateAllStatsAction } from './actions';
import { toast } from 'sonner';
import Button from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Plus, Trash2, Save, Eye } from 'lucide-react';
import type { Stat } from '@/types';

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'حدث خطأ، حاول مجدداً';
}

function StatRow({ stat }: { stat: Stat }) {
  const router = useRouter();
  const [label, setLabel] = useState(stat.label);
  const [value, setValue] = useState(stat.value);
  const [suffix, setSuffix] = useState(stat.suffix ?? '');
  const [active, setActive] = useState(stat.is_active);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // مزامنة الحقول مع أحدث بيانات من السيرفر بعد إعادة التحميل.
  useEffect(() => {
    setLabel(stat.label);
    setValue(stat.value);
    setSuffix(stat.suffix ?? '');
    setActive(stat.is_active);
  }, [stat.id, stat.label, stat.value, stat.suffix, stat.is_active]);

  async function handleSave(formData: FormData) {
    setSaving(true);
    try {
      await updateStatAction(stat.id, formData);
      toast.success('تم الحفظ');
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteStatAction(stat.id);
      toast.success('تم الحذف');
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form
      action={handleSave}
      className={`flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4 ${active ? '' : 'border-amber-200 bg-amber-50/40'}`}
    >
      <Input
        name="label"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="التسمية"
        className="min-w-[10rem] flex-1"
      />
      <Input
        name="value"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="القيمة"
        inputMode="numeric"
        className="w-24"
      />
      <Input
        name="suffix"
        value={suffix}
        onChange={(e) => setSuffix(e.target.value)}
        placeholder="+"
        className="w-16"
      />
      <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-gray-600">
        <input
          type="checkbox"
          name="is_active"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 accent-primary-600"
        />
        ظاهر
      </label>
      {!active && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">مخفي</span>
      )}
      <Button type="submit" size="sm" variant="outline" loading={saving} disabled={deleting} aria-label="حفظ">
        <Save className="w-4 h-4" /> حفظ
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        loading={deleting}
        disabled={saving}
        onClick={handleDelete}
        aria-label="حذف"
      >
        <Trash2 className="w-4 h-4 text-red-500" />
      </Button>
    </form>
  );
}

function CreateStatForm() {
  const router = useRouter();
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [suffix, setSuffix] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleCreate(formData: FormData) {
    setSaving(true);
    try {
      await createStatAction(formData);
      toast.success('تمت الإضافة');
      setLabel('');
      setValue('');
      setSuffix('');
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      action={handleCreate}
      className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed bg-gray-50 p-4"
    >
      <Input
        name="label"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="تسمية جديدة (مثال: مشروع منجز)"
        className="min-w-[10rem] flex-1"
      />
      <Input
        name="value"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="القيمة (مثال: 250)"
        inputMode="numeric"
        className="w-24"
      />
      <Input
        name="suffix"
        value={suffix}
        onChange={(e) => setSuffix(e.target.value)}
        placeholder="+"
        className="w-16"
      />
      <Button type="submit" size="sm" loading={saving}><Plus className="w-4 h-4" /> إضافة</Button>
    </form>
  );
}

export default function StatsManagerClient({ stats }: { stats: Stat[] }) {
  const router = useRouter();
  const [activating, setActivating] = useState(false);

  async function handleActivateAll() {
    setActivating(true);
    try {
      await activateAllStatsAction();
      toast.success('تم إظهار كل العدادات');
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setActivating(false);
    }
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2">
        <p className="text-xs leading-6 text-amber-800">
          كل صف يُحفظ بزر «حفظ» الخاص به. العدادات المخفية لا تظهر في الصفحة الرئيسية؛ فعّل «ظاهر» ثم احفظ.
        </p>
        <Button type="button" size="sm" variant="outline" loading={activating} onClick={handleActivateAll}>
          <Eye className="w-4 h-4" /> إظهار الكل
        </Button>
      </div>

      {stats.map((stat) => <StatRow key={stat.id} stat={stat} />)}

      <CreateStatForm />
    </div>
  );
}
