import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

type Props = {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  tone?: 'light' | 'dark';
};

export default function EmptyState({ icon: Icon, title, description, actionLabel, actionHref, tone = 'light' }: Props) {
  const dark = tone === 'dark';
  return (
    <div className={`relative overflow-hidden rounded-[2rem] border px-6 py-14 text-center sm:px-12 ${dark ? 'border-white/10 bg-white/[0.04]' : 'border-navy-900/10 bg-white'}`}>
      <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-24 ${dark ? 'text-white/[0.04]' : 'text-primary-500/[0.06]'}`}>
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="h-full w-full">
          <path d="M0 76c160-60 300-60 460 0s300 60 460 0 180-34 280-10v54H0Z" fill="currentColor" />
        </svg>
      </div>
      <div className="relative">
        <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${dark ? 'bg-white/10 text-sand-200' : 'bg-primary-50 text-primary-600'}`}>
          <Icon className="h-7 w-7" />
        </span>
        <h3 className={`mt-5 text-xl font-bold ${dark ? 'text-white' : 'text-navy-900'}`}>{title}</h3>
        {description && <p className={`mx-auto mt-3 max-w-lg text-sm leading-7 ${dark ? 'text-white/55' : 'text-muted'}`}>{description}</p>}
        {actionLabel && actionHref && (
          <Link href={actionHref} className={`btn mt-6 ${dark ? 'btn-outline-light' : 'btn-dark'}`}>
            {actionLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
