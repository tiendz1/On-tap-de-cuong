import { resolveAssetUrl } from '../utils/router';

interface BrandMarkProps {
  size?: number;
  animated?: boolean;
}

export function BrandMark({ size = 28, animated = false }: BrandMarkProps) {
  const radius = size >= 48 ? 16 : 9;
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden select-none ${
        animated ? 'animate-answer-pop' : ''
      }`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        border: size >= 48 ? '2.5px solid var(--accent)' : '1.5px solid var(--accent-ring)',
        boxShadow:
          size >= 48
            ? '0 4px 0 0 var(--accent-deep), 0 12px 24px -10px var(--accent-ring)'
            : '0 1.5px 0 0 var(--bevel)',
        backgroundColor: 'var(--bg-subtle)',
      }}
      aria-hidden="true"
    >
      <img
        src={resolveAssetUrl('icons/brand-128.png')}
        alt=""
        width={size}
        height={size}
        decoding="async"
        className="h-full w-full object-cover object-center"
      />
    </span>
  );
}
