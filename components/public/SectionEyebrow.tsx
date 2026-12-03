type Props = {
  number: string;
  label: string;
  tone?: 'light' | 'dark';
  className?: string;
};

export default function SectionEyebrow({ number, label, tone = 'light', className = '' }: Props) {
  return (
    <p className={`eyebrow ${tone === 'dark' ? 'eyebrow-dark' : ''} ${className}`}>
      <span className="inline-flex items-center gap-2">
        <span className="font-mono text-[0.68rem] tracking-[0.22em] opacity-70">{number}</span>
        <span>{label}</span>
      </span>
    </p>
  );
}
