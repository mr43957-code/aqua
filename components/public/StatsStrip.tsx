'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { Award, Building2, ShieldCheck, Users, Wrench } from 'lucide-react';

type StatLike = {
  id: string;
  value: string;
  suffix?: string | null;
  label: string;
};

const icons = [Award, Building2, Users, Wrench];

function normalizeDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

function parseStatValue(value: string): number {
  const latin = normalizeDigits(String(value ?? ''));
  const numeric = Number(latin.replace(/[^\d.]/g, ''));
  return Number.isFinite(numeric) ? numeric : 0;
}

function Counter({ target, suffix, reduced }: { target: number; suffix: string; reduced: boolean | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  const [value, setValue] = useState(reduced ? target : 0);

  useEffect(() => {
    if (reduced) {
      setValue(target);
      return;
    }
    if (!inView) return;
    let frame = 0;
    const start = performance.now();
    const duration = 1400;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, target, reduced]);

  return (
    <span ref={ref} dir="ltr" className="tabular-nums">
      {value.toLocaleString('en-US')}
      <span className="text-primary-300">{suffix}</span>
    </span>
  );
}

export default function StatsStrip({ stats }: { stats: StatLike[] }) {
  const reduced = useReducedMotion();
  if (!stats.length) return null;

  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(20,184,196,.16),transparent_36%),radial-gradient(circle_at_85%_100%,rgba(233,220,195,.1),transparent_34%)]" />
      <div className="shell relative py-10 sm:py-12">
        <div className="grid grid-cols-2 gap-y-8 lg:grid-cols-4">
          {stats.map((stat, i) => {
            const Icon = icons[i % icons.length];
            const numeric = parseStatValue(stat.value);
            return (
              <div
                key={stat.id}
                className="group relative flex flex-col items-center px-3 text-center lg:border-l lg:border-white/10 lg:last:border-l-0"
              >
                <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-primary-300 transition group-hover:border-primary-400/40 group-hover:bg-primary-500/10">
                  <Icon className="h-4 w-4" />
                </span>
                <p className="font-display text-3xl font-bold leading-none sm:text-4xl xl:text-5xl">
                  <Counter target={numeric} suffix={stat.suffix ?? ''} reduced={reduced} />
                </p>
                <p className="mt-2 text-[11px] font-medium text-white/60 sm:text-xs">{stat.label}</p>
              </div>
            );
          })}
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 border-t border-white/10 pt-5 text-[10px] tracking-[0.18em] text-white/55">
          <ShieldCheck className="h-3.5 w-3.5 text-primary-400" />
          جودة تنفيذ · التزام بالمواعيد · دعم بعد التشغيل
        </p>
      </div>
    </section>
  );
}
