interface BrandMarkProps {
  size?: number;
  animated?: boolean;
}

export function BrandMark({ size = 28, animated = false }: BrandMarkProps) {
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
      <rect width="36" height="36" rx="10" fill="var(--accent)" />
      <path
        d="M10.2 12.2C10.2 11.4 10.8 10.8 11.6 10.9C13.9 11.1 16.2 12 18 13.6C19.8 12 22.1 11.1 24.4 10.9C25.2 10.8 25.8 11.4 25.8 12.2V23.4C25.8 24.1 25.2 24.7 24.5 24.7C22.1 24.9 19.9 25.7 18 27.1C16.1 25.7 13.9 24.9 11.5 24.7C10.8 24.7 10.2 24.1 10.2 23.4V12.2Z"
        stroke="var(--accent-text)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'animate-logo-draw' : undefined}
      />
      <path
        d="M18 13.6V27.1"
        stroke="var(--accent-text)"
        strokeWidth="2"
        strokeLinecap="round"
        className={animated ? 'animate-logo-draw' : undefined}
      />
    </svg>
  );
}
