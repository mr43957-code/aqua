import Image from 'next/image';
import { Droplets } from 'lucide-react';

type Props = {
  src?: string | null;
  alt: string;
  category?: string | null;
  sizes?: string;
  priority?: boolean;
  className?: string;
};

export default function ProductVisual({
  src,
  alt,
  category,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw',
  priority = false,
  className = '',
}: Props) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`absolute inset-0 overflow-hidden bg-[linear-gradient(135deg,#f8fcfd_0%,#e9f6f7_52%,#f1e8d8_100%)] ${className}`}>
      <svg
        viewBox="0 0 420 260"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full text-primary-500/20"
        aria-hidden="true"
      >
        <path d="M0 178c54-36 102-36 156 0s102 36 156 0 72-27 108-9v91H0Z" fill="currentColor" opacity="0.55" />
        <path d="M0 205c54-30 102-30 156 0s102 30 156 0 72-22 108-8v63H0Z" fill="currentColor" opacity="0.35" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/70 bg-white/65 text-primary-600 shadow-sm backdrop-blur">
          <Droplets className="h-5 w-5" />
        </span>
        <span className="text-[11px] font-semibold tracking-wide text-navy-700/70">{category || 'أكوا فيجن'}</span>
      </div>
    </div>
  );
}
