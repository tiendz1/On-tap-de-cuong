import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { sfx } from '../utils/sfx';

export interface QuestionNavItem {
  id: string;
  label: string | number;
  status?: 'idle' | 'correct' | 'wrong' | 'done';
}

interface QuestionNavBarProps {
  items: QuestionNavItem[];
  currentIndex: number;
  onSelectIndex: (idx: number) => void;
}

export function QuestionNavBar({
  items,
  currentIndex,
  onSelectIndex,
}: QuestionNavBarProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement>(null);
  const activeId = items[currentIndex]?.id ?? currentIndex;
  const [fadeEdges, setFadeEdges] = useState({ left: false, right: false });

  const { containerRef: innerTrackRef, pillStyle } = useSlidingIndicator<HTMLDivElement>(
    activeId,
    [currentIndex, items.length]
  );

  const updateFadeEdges = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setFadeEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    );
  }, []);

  useEffect(() => {
    updateFadeEdges();
    const el = stripRef.current;
    if (!el) return;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateFadeEdges) : null;
    ro?.observe(el);
    window.addEventListener('resize', updateFadeEdges);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateFadeEdges);
    };
  }, [items.length, updateFadeEdges]);

  useEffect(() => {
    if (activeBtnRef.current && stripRef.current) {
      const container = stripRef.current;
      const el = activeBtnRef.current;
      const targetLeft = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
    const timer = window.setTimeout(updateFadeEdges, 260);
    return () => window.clearTimeout(timer);
  }, [currentIndex, items.length, updateFadeEdges]);

  const total = items.length;
  const isFirst = currentIndex <= 0;
  const isLast = currentIndex >= total - 1;
  const currentStatus = items[currentIndex]?.status;

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (!stripRef.current) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      stripRef.current.scrollLeft += e.deltaY;
      updateFadeEdges();
    }
  }

  const maskGradient =
    fadeEdges.left && fadeEdges.right
      ? 'linear-gradient(to right, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%)'
      : fadeEdges.left
      ? 'linear-gradient(to right, transparent 0, #000 28px, #000 100%)'
      : fadeEdges.right
      ? 'linear-gradient(to right, #000 0, #000 calc(100% - 28px), transparent 100%)'
      : undefined;

  return (
    <div className="surface-card flex flex-col gap-2 px-2.5 py-2 sm:flex-row sm:items-center sm:gap-3 sm:px-3.5 sm:py-2.5">
      {/* Mobile row 1: Prev · Counter · Next / Desktop: split left & right */}
      <div className="flex items-center justify-between gap-2 sm:contents">
        <button
          type="button"
          disabled={isFirst}
          onClick={() => {
            sfx.click();
            onSelectIndex(Math.max(0, currentIndex - 1));
          }}
          className="btn-secondary flex shrink-0 items-center gap-1 px-3 py-1.5 text-sm sm:order-1"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Câu trước</span>
        </button>

        <span
          className="text-sm font-semibold tabular-nums sm:hidden"
          style={{ color: 'var(--text-secondary)' }}
        >
          {currentIndex + 1} / {total}
        </span>

        <button
          type="button"
          disabled={isLast}
          onClick={() => {
            sfx.click();
            onSelectIndex(Math.min(total - 1, currentIndex + 1));
          }}
          className="btn-primary flex shrink-0 items-center gap-1 px-3.5 py-1.5 text-sm sm:order-3"
        >
          <span>Câu tiếp</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Horizontal scrollable quick-jump strip with dynamic edge fade masks */}
      <div
        ref={stripRef}
        onScroll={updateFadeEdges}
        onWheel={handleWheel}
        className="no-scrollbar flex min-w-0 flex-1 items-center overflow-x-auto py-1 sm:order-2"
        style={
          maskGradient
            ? {
                WebkitMaskImage: maskGradient,
                maskImage: maskGradient,
              }
            : undefined
        }
        aria-label="Điều hướng nhanh câu hỏi"
      >
        <div
          ref={innerTrackRef}
          className="relative flex items-center gap-1.5 px-1"
        >
          {/* Sliding active frame gliding smoothly between question tiles */}
          <div
            data-slide-pill="true"
            aria-hidden="true"
            className="sliding-pill z-20 rounded-lg"
            style={{
              ...pillStyle,
              border: `2px solid ${
                currentStatus === 'correct'
                  ? 'var(--ok)'
                  : currentStatus === 'wrong'
                  ? 'var(--err)'
                  : 'var(--accent)'
              }`,
              boxShadow: '0 0 0 2px var(--accent-ring)',
            }}
          />

          {items.map((item, idx) => {
            const isActive = idx === currentIndex;
            let bg = 'var(--bg-subtle)';
            let color = 'var(--text-primary)';
            let borderColor = 'var(--border)';

            if (item.status === 'correct') {
              bg = 'var(--ok-soft)';
              color = 'var(--ok)';
              borderColor = 'transparent';
            } else if (item.status === 'wrong') {
              bg = 'var(--err-soft)';
              color = 'var(--err)';
              borderColor = 'transparent';
            } else if (item.status === 'done') {
              bg = 'var(--accent-soft)';
              color = 'var(--accent)';
            }

            if (isActive && (!item.status || item.status === 'idle')) {
              bg = 'var(--accent-soft)';
              color = 'var(--accent)';
            }

            return (
              <button
                key={item.id}
                ref={isActive ? activeBtnRef : undefined}
                type="button"
                data-slide-active={isActive ? 'true' : undefined}
                onClick={() => {
                  sfx.click();
                  onSelectIndex(idx);
                }}
                className="jump-tile relative z-10 flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg border px-2 text-sm font-semibold tabular-nums"
                style={{
                  backgroundColor: bg,
                  color,
                  borderColor: isActive ? 'transparent' : borderColor,
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop compact counter */}
      <span
        className="hidden shrink-0 text-xs font-semibold tabular-nums md:inline sm:order-2"
        style={{ color: 'var(--text-secondary)' }}
      >
        {currentIndex + 1}/{total}
      </span>
    </div>
  );
}
