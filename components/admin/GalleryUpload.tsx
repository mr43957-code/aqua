// components/admin/GalleryUpload.tsx
'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';

type Props = {
  value: string[];
  onChange: (urls: string[]) => void;
  folder?: string;
  max?: number;
};

export default function GalleryUpload({ value, onChange, folder = 'general', max = 10 }: Props) {
  const [uploading, setUploading] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const append = (urls: string[]) => {
    const next = [...value, ...urls.filter(Boolean)].slice(0, max);
    onChange(next);
  };

  const uploadFiles = async (files: FileList) => {
    if (files.length === 0) return;
    if (value.length >= max) {
      toast.error(`الحد الأقصى ${max} صور`);
      return;
    }
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files).slice(0, max - value.length)) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', folder);
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'فشل رفع الصورة');
        uploaded.push(data.url);
      }
      append(uploaded);
      toast.success(`تم رفع ${uploaded.length} صورة`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'فشل رفع الصور');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((url, index) => (
          <div key={`${url}-${index}`} className="group relative aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
            <Image src={url} alt={`صورة ${index + 1}`} fill sizes="120px" className="object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition group-hover:opacity-100"
              aria-label="حذف الصورة"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        {value.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 transition hover:border-primary-400 hover:text-primary-600"
          >
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            <span className="text-[10px] font-medium">{uploading ? 'جارٍ الرفع' : 'إضافة صور'}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && uploadFiles(e.target.files)}
      />

      <div className="flex gap-2">
        <input
          type="url"
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          placeholder="أو أضف رابط صورة مباشر"
          className="flex-1 rounded-lg border border-gray-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-400"
        />
        <button
          type="button"
          onClick={() => {
            if (!manualUrl.trim()) return;
            append([manualUrl.trim()]);
            setManualUrl('');
          }}
          className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white"
        >
          إضافة
        </button>
      </div>
      <p className="text-[10px] text-gray-400">{value.length} / {max} صور</p>
    </div>
  );
}
