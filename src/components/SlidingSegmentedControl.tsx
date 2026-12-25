import type { ReactNode } from 'react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

interface SlidingSegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  variant?: 'surface' | 'accent';
  size?: 'xs' | 'sm';
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Connected segmented switcher with a smooth spring-sliding active pill.
 * - `surface` variant: crisp elevated solid pill (great on `--bg-subtle` track)
 * - `accent` variant: solid accent-colored pill with high-contrast text (great for Đúng/Sai & mode switches)
 */
export function SlidingSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = 'surface',
  size = 'sm',
  fullWidth = false,
  disabled = false,
  className = '',
}: SlidingSegmentedControlProps<T>) {
  const { containerRef, pillStyle } = useSlidingIndicator<HTMLDivElement>(value ?? null, [
    options.length,
  ]);

  const padClass =
    size === 'xs'
      ? 'px-2 py-1 text-xs sm:px-2.5'
      : 'px-2 py-1.5 text-xs sm:px-3 sm:text-sm';

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex max-w-full items-center rounded-lg border p-0.5 font-semibold ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      style={{
        borderColor: 'var(--border)',
        backgroundColor: variant === 'surface' ? 'var(--bg-subtle)' : 'var(--bg-surface)',
      }}
    >
      {/* Sliding active background pill */}
      <div
        data-slide-pill="true"
        aria-hidden="true"
        className="sliding-pill rounded-md"
        style={{
          ...pillStyle,
          backgroundColor:
            variant === 'accent' ? 'var(--accent)' : 'var(--bg-surface)',
          boxShadow:
            variant === 'accent'
              ? '0 1px 0 0 var(--accent-deep)'
              : 'var(--shadow-sm)',
        }}
      />

      {options.map((opt) => {
        const active = value === opt.value;
        const isDisabled = disabled || opt.disabled;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={isDisabled}
            data-slide-active={active ? 'true' : undefined}
            onClick={() => !isDisabled && onChange(opt.value)}
            className={`tf-toggle-btn relative z-10 flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md ${padClass} ${
              fullWidth ? 'min-w-0 flex-1' : ''
            }`}
            style={{
              color: active
                ? variant === 'accent'
                  ? 'var(--accent-text)'
                  : 'var(--accent)'
                : 'var(--text-secondary)',
              backgroundColor: 'transparent',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
