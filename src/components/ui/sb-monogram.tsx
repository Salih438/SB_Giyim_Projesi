import type { SVGProps } from 'react';

/** Decorative SB mark inspired by the stitched edge of a clothing label. */
export function SBMonogram({ color = 'currentColor', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" {...props} aria-hidden="true" focusable="false" data-sb-monogram>
      <rect x="2" y="2" width="36" height="36" rx="6" fill="none" stroke={color} strokeWidth="1.5" />
      <path d="M5 10v20" stroke={color} strokeWidth="1" strokeDasharray="1.5 2.5" />
      <path
        d="M18 13c-1-2-5-3-7-.5-1.5 2 .1 4.1 3.8 5.9 3.6 1.7 4.6 3.9 3.2 6.3-1.5 2.9-6 3.2-8.4.6M23 28V11h5a4 4 0 0 1 0 8h-5m5 0a4.5 4.5 0 0 1 0 9h-5"
        fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}
