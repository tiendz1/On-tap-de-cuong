import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export interface SlidingIndicatorStyle {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  ready: boolean;
}

/**
 * Tracks the exact offset & dimensions of the active child element
 * (`[data-slide-active="true"]`) inside a `position: relative` container
 * so a background pill smoothly slides from the previous tab to the newly selected tab.
 */
export function useSlidingIndicator<T extends HTMLElement = HTMLDivElement>(
  activeKey: string | number | boolean | null | undefined,
  extraDeps: readonly unknown[] = []
) {
  const containerRef = useRef<T>(null);
  const hasMeasuredRef = useRef(false);
  const [indicator, setIndicator] = useState<SlidingIndicatorStyle>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    visible: false,
    ready: false,
  });

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>('[data-slide-active="true"]');
    if (!activeEl) {
      setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const nextX = activeEl.offsetLeft;
    const nextY = activeEl.offsetTop;
    const nextW = activeEl.offsetWidth;
    const nextH = activeEl.offsetHeight;

    if (nextW === 0 && nextH === 0) return;

    const alreadyReady = hasMeasuredRef.current;
    setIndicator((prev) => {
      if (
        prev.x === nextX &&
        prev.y === nextY &&
        prev.width === nextW &&
        prev.height === nextH &&
        prev.visible === true &&
        prev.ready === alreadyReady
      ) {
        return prev;
      }
      return {
        x: nextX,
        y: nextY,
        width: nextW,
        height: nextH,
        visible: true,
        ready: alreadyReady,
      };
    });

    if (!alreadyReady) {
      window.requestAnimationFrame(() => {
        hasMeasuredRef.current = true;
        setIndicator((prev) => (prev.visible && !prev.ready ? { ...prev, ready: true } : prev));
      });
    }
  }, []);

  useLayoutEffect(() => {
    measure();
    // Re-measure once fonts/layout settle
    const raf = window.requestAnimationFrame(measure);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, measure, ...extraDeps]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measure();
      });
    };
    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(container);
    // Observe individual children only for small segmented controls (avoid 60+ observers in long strips)
    const children = Array.from(container.children);
    if (children.length <= 12) {
      children.forEach((child) => {
        if (child instanceof HTMLElement && !child.hasAttribute('data-slide-pill')) {
          ro.observe(child);
        }
      });
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [measure, activeKey]);

  const pillStyle: React.CSSProperties = {
    transform: `translate3d(${indicator.x}px, ${indicator.y}px, 0)`,
    width: `${indicator.width}px`,
    height: `${indicator.height}px`,
    opacity: indicator.visible ? 1 : 0,
    transition: indicator.ready
      ? 'transform 280ms cubic-bezier(0.22, 1.12, 0.36, 1), width 250ms cubic-bezier(0.22, 1, 0.36, 1), height 220ms ease-out, opacity 160ms ease-out'
      : 'none',
  };

  return { containerRef, indicator, pillStyle };
}
