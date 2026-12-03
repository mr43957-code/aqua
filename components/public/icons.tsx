import type { SVGProps } from 'react';

export function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        fill="currentColor"
        d="M20.52 3.48A11.86 11.86 0 0 0 12.05 0C5.4 0 0 5.4 0 12.05c0 2.12.55 4.19 1.6 6.01L0 24l6.1-1.6a12.03 12.03 0 0 0 5.95 1.57h.01c6.65 0 12.05-5.4 12.05-12.05 0-3.22-1.25-6.25-3.59-8.44Zm-8.47 18.6h-.01a9.98 9.98 0 0 1-5.09-1.39l-.36-.21-3.62.95.97-3.53-.24-.37a9.96 9.96 0 0 1-1.53-5.32c0-5.52 4.49-10.01 10.01-10.01 2.67 0 5.18 1.04 7.07 2.93a9.93 9.93 0 0 1 2.93 7.08c0 5.52-4.49 10.01-10.01 10.01Zm5.49-7.5c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z"
      />
    </svg>
  );
}

export function WaveMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <rect width="48" height="48" rx="15" fill="currentColor" opacity="0.12" />
      <path d="M9 29.5c5-6.8 9.8-6.8 14.8 0 5 6.8 9.8 6.8 14.8 0" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M9 22.5c5-6.8 9.8-6.8 14.8 0 5 6.8 9.8 6.8 14.8 0" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" opacity="0.6" />
      <circle cx="33.5" cy="15" r="3" fill="currentColor" />
    </svg>
  );
}

export function PlayIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M8.5 5.75v12.5c0 .93 1.02 1.49 1.8 1l9.1-6.25a1.18 1.18 0 0 0 0-1.96L10.3 4.75c-.78-.49-1.8.07-1.8 1Z" fill="currentColor" />
    </svg>
  );
}
