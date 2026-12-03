// components/public/PageHero.tsx
import PageBackground from './PageBackground';

export default function PageHero({
  title,
  subtitle,
  pageKey,
}: {
  title: string;
  subtitle?: string;
  pageKey: string;
}) {
  return (
    <section className="relative overflow-hidden bg-navy-950 pb-20 pt-16 text-white sm:pb-24 sm:pt-20">
      <PageBackground pageKey={pageKey} />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,26,41,.92),rgba(3,26,41,.62)_55%,rgba(3,26,41,.88))]" />
      <div className="hero-ripple pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
      <div className="absolute left-6 top-6 hidden h-px w-24 bg-primary-400/40 sm:block" />
      <div className="absolute left-6 top-3 hidden text-[9px] tracking-[0.2em] text-primary-300/60 sm:block">AQUA VISION</div>

      <div className="shell relative z-10">
        <p className="eyebrow eyebrow-dark">
          <span className="font-mono text-[0.65rem] tracking-[0.2em] opacity-60">/</span>
          {pageKey.toUpperCase()}
        </p>
        <h1 className="display-lg mt-5 max-w-4xl text-balance">{title}</h1>
        {subtitle && <p className="mt-5 max-w-2xl text-sm leading-8 text-white/55 sm:text-base">{subtitle}</p>}
      </div>

      <div className="absolute inset-x-0 bottom-0 h-10 text-water" aria-hidden="true">
        <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="h-full w-full">
          <path d="M0,20 C160,40 340,0 520,20 C700,40 880,0 1060,20 C1130,28 1170,26 1200,20 L1200,40 L0,40 Z" fill="currentColor" />
        </svg>
      </div>
    </section>
  );
}
