import Image from 'next/image';
import { Quote, Star } from 'lucide-react';
import SectionEyebrow from './SectionEyebrow';

type Testimonial = {
  id: string;
  client_name: string;
  client_title?: string | null;
  client_image_url?: string | null;
  content: string;
  rating: number;
};

export default function TestimonialsSection({ testimonials }: { testimonials: Testimonial[] }) {
  if (!testimonials.length) return null;

  return (
    <section className="section-pad relative overflow-hidden bg-sand-50">
      <div className="pointer-events-none absolute -right-28 top-20 h-80 w-80 rounded-full bg-white/60 blur-3xl" />
      <div className="shell relative">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <SectionEyebrow number="09" label="آراء العملاء" />
            <h2 className="display-lg mt-6 max-w-[13ch] text-navy-900">
              ثقة تُبنى <span className="text-primary-600">بالتفاصيل</span>
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-6 text-navy-900/55">آراء حقيقية من عملاء شاركونا تجربتهم مع أكوا فيجن.</p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.slice(0, 3).map((testimonial) => (
            <figure key={testimonial.id} className="flex h-full flex-col rounded-[1.6rem] border border-white/70 bg-white/75 p-6 shadow-[0_20px_50px_-40px_rgba(6,40,61,.4)] backdrop-blur-sm">
              <div className="flex items-center justify-between gap-4">
                <Quote className="h-8 w-8 text-primary-500/35" />
                <div className="flex gap-0.5" role="img" aria-label={`التقييم ${testimonial.rating} من 5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-3.5 w-3.5 ${i < testimonial.rating ? 'fill-sand-400 text-sand-400' : 'fill-navy-900/10 text-navy-900/10'}`} />
                  ))}
                </div>
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-8 text-navy-900/75">
                &ldquo;{testimonial.content}&rdquo;
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-navy-900/[0.08] pt-5">
                {testimonial.client_image_url ? (
                  <span className="relative h-11 w-11 overflow-hidden rounded-full">
                    <Image src={testimonial.client_image_url} alt={testimonial.client_name} fill sizes="44px" className="object-cover" />
                  </span>
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-100 font-display text-sm font-bold text-primary-700">
                    {testimonial.client_name.charAt(0)}
                  </span>
                )}
                <span>
                  <span className="block text-sm font-bold text-navy-900">{testimonial.client_name}</span>
                  {testimonial.client_title && <span className="mt-0.5 block text-[11px] text-muted">{testimonial.client_title}</span>}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
