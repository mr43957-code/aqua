import Link from 'next/link';
import { ArrowUpLeft, Plus } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';

type FAQ = { id: string; question: string; answer: string };

export default function FaqSection({ faqs }: { faqs: FAQ[] }) {
  if (!faqs.length) return null;

  return (
    <section id="faq" className="section-pad bg-white">
      <div className="shell grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
        <div>
          <SectionEyebrow number="10" label="الأسئلة الشائعة" />
          <h2 className="display-lg mt-6 max-w-[11ch] text-navy-900">
            إجابات <span className="text-primary-600">قبل أن تسأل</span>
          </h2>
          <p className="lead mt-5 max-w-sm">أكثر ما يهم عملاءنا قبل بدء المشروع أو أثناء الصيانة.</p>
          <Link href="/faq" className="btn btn-outline mt-7">
            كل الأسئلة
            <ArrowUpLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="space-y-3">
          {faqs.slice(0, 6).map((faq, i) => (
            <details key={faq.id} className="group rounded-2xl border border-navy-900/[0.08] bg-water/60 open:bg-white open:shadow-soft">
              <summary className="flex cursor-pointer list-none items-center gap-4 p-5 [&::-webkit-details-marker]:hidden">
                <span className="font-mono text-[10px] text-primary-600/70">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex-1 text-sm font-bold leading-7 text-navy-900">{faq.question}</span>
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-navy-900/10 text-navy-900/45 transition group-open:rotate-45 group-open:border-primary-500 group-open:bg-primary-500 group-open:text-white">
                  <Plus className="h-4 w-4" />
                </span>
              </summary>
              <div className="border-t border-navy-900/[0.06] px-5 pb-5 pr-12 pt-4 text-sm leading-8 text-muted">
                {faq.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
