import { useId } from 'react';

interface BrandMarkProps {
  size?: number;
  animated?: boolean;
}

export function BrandMark({ size = 28, animated = false }: BrandMarkProps) {
  const gradId = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="11" fill={`url(#${gradId})`} />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="10.25"
        stroke="rgba(255,255,255,0.38)"
        strokeWidth="1.2"
      />
      <path
        d="M10 12.2C10 11.4 10.6 10.8 11.4 10.9C13.8 11.1 16.2 12 18 13.6C19.8 12 22.2 11.1 24.6 10.9C25.4 10.8 26 11.4 26 12.2V23.4C26 24.1 25.4 24.7 24.7 24.7C22.2 24.9 19.9 25.7 18 27.1C16.1 25.7 13.8 24.9 11.3 24.7C10.6 24.7 10 24.1 10 23.4V12.2Z"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'animate-logo-draw' : undefined}
      />
      <path
        d="M18 13.6V27.1"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        className={animated ? 'animate-logo-draw' : undefined}
      />
      <circle cx="24.5" cy="9.5" r="2.5" fill="#fde047" />
    </svg>
  );
}
