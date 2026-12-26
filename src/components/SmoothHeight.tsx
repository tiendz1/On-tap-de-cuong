import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface SmoothHeightProps {
  children: ReactNode;
  minHeight?: number;
  maxHeight?: number;
  className?: string;
  innerClassName?: string;
  /** Optional scroll container ref if caller needs scroll control */
  scrollOnChangeKey?: string | number;
}

/**
 * Smoothly interpolates container height whenever its inner content changes size
 * (tab switches, accordion toggles, live search filtering).
 * Skips animation on first mount so modals open immediately at their natural height,
 * and caps height at `maxHeight` with clean vertical scrolling when content overflows.
 */
export function SmoothHeight({
  children,
  minHeight = 0,
  maxHeight,
  className = '',
  innerClassName = '',
  scrollOnChangeKey,
}: SmoothHeightProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const hasMeasuredRef = useRef(false);
  const [measured, setMeasured] = useState<number | null>(null);
  const [animateReady, setAnimateReady] = useState(false);

  useLayoutEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;

    const measure = () => {
      const next = Math.ceil(inner.getBoundingClientRect().height);
      if (next <= 0) return;
      setMeasured(next);
      if (!hasMeasuredRef.current) {
        hasMeasuredRef.current = true;
        requestAnimationFrame(() => setAnimateReady(true));
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (scrollOnChangeKey !== undefined && outerRef.current) {
      outerRef.current.scrollTop = 0;
    }
  }, [scrollOnChangeKey]);

  const effectiveMax = maxHeight && maxHeight > 0 ? maxHeight : undefined;
  const clampedHeight =
    measured === null
      ? undefined
      : Math.max(
          minHeight,
          effectiveMax !== undefined ? Math.min(measured, effectiveMax) : measured
        );
  const needsScroll =
    measured !== null && effectiveMax !== undefined && measured > effectiveMax + 1;

  return (
    <div
      ref={outerRef}
      className={`smooth-height-shell ${className}`}
      style={{
        height: clampedHeight !== undefined ? `${clampedHeight}px` : undefined,
        maxHeight: effectiveMax !== undefined ? `${effectiveMax}px` : undefined,
        overflowY: needsScroll ? 'auto' : 'hidden',
        overflowX: 'hidden',
        transition: animateReady
          ? 'height 260ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'none',
      }}
    >
      <div ref={innerRef} className={`relative min-w-0 ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}
