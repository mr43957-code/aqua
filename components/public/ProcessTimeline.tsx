'use client';

import { useEffect, useRef } from 'react';
import { ClipboardList, HardHat, PencilRuler, Waves } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';

const steps = [
  {
    icon: PencilRuler,
    title: 'التصميم',
    subtitle: 'نفهم المكان أولاً',
    text: 'زيارة ودراسة الموقع، ثم تصور هندسي يناسب المساحة والاستخدام والميزانية.',
  },
  {
    icon: HardHat,
    title: 'التنفيذ',
    subtitle: 'تفاصيل تُرى وتُلمس',
    text: 'تنفيذ مرحلي بمواد ومعدات مختارة، مع متابعة ميدانية حتى التسليم.',
  },
  {
    icon: Waves,
    title: 'التشغيل',
    subtitle: 'ماء صافٍ من اليوم الأول',
    text: 'ضبط الأنظمة والفلترة والتعقيم، وتسليم المسبح جاهزاً للاستخدام.',
  },
  {
    icon: ClipboardList,
    title: 'الصيانة',
    subtitle: 'استمرارية بلا مفاجآت',
    text: 'برامج صيانة دورية تحافظ على كفاءة المعدات وجودة المياه على مدار العام.',
  },
];

export default function ProcessTimeline() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const rootEl = root;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let ctx: { revert: () => void } | undefined;
    let cancelled = false;

    async function init() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        gsap.fromTo(
          '.timeline-fill',
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: rootEl,
              start: 'top 70%',
              end: 'bottom 72%',
              scrub: 0.6,
            },
          }
        );

        gsap.utils.toArray<HTMLElement>('.timeline-step').forEach((el) => {
          gsap.fromTo(
            el,
            { opacity: 0, y: 28 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: { trigger: el, start: 'top 86%' },
            }
          );
        });
      }, rootEl);
    }

    init();
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return (
    <section id="process" className="section-pad relative overflow-hidden bg-water">
      <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-primary-100/40 blur-3xl" />
      <div ref={ref} className="shell relative">
        <div className="mx-auto max-w-2xl text-center">
          <SectionEyebrow number="06" label="طريقة العمل" className="justify-center" />
          <h2 className="display-lg mt-6">
            من الفكرة إلى <span className="text-primary-600">ماء صافٍ</span>
          </h2>
          <p className="lead mx-auto mt-5 max-w-xl">أربع مراحل واضحة، وفريق واحد مسؤول عن التفاصيل من البداية للنهاية.</p>
        </div>

        <div className="relative mx-auto mt-14 max-w-3xl">
          <div className="absolute bottom-6 right-[19px] top-6 w-px bg-navy-900/10 sm:right-[23px]" aria-hidden="true">
            <div className="timeline-fill h-full w-full origin-top bg-primary-500" />
          </div>

          <div className="space-y-7">
            {steps.map((step, i) => (
              <div key={step.title} className="timeline-step relative flex gap-5 sm:gap-7">
                <div className="relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border-4 border-water bg-navy-900 text-white shadow-sm sm:h-12 sm:w-12">
                  <step.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="flex-1 rounded-[1.4rem] border border-navy-900/[0.07] bg-white p-5 shadow-[0_14px_40px_-34px_rgba(6,40,61,.5)] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.16em] text-primary-600">0{i + 1} / {step.subtitle}</p>
                      <h3 className="mt-2 font-display text-xl font-bold text-navy-900">{step.title}</h3>
                    </div>
                    <span className="font-mono text-[10px] tracking-widest text-navy-900/20">{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-muted">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
