import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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

  useEffect(() => {
    if (activeBtnRef.current && stripRef.current) {
      const container = stripRef.current;
      const el = activeBtnRef.current;
      const targetLeft = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [currentIndex, items.length]);

  const total = items.length;
  const isFirst = currentIndex <= 0;
  const isLast = currentIndex >= total - 1;

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (!stripRef.current) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      stripRef.current.scrollLeft += e.deltaY;
    }
  }

  return (
    <div className="surface-card flex flex-col gap-2.5 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:px-3.5">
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

      {/* Horizontal scrollable quick-jump strip */}
      <div
        ref={stripRef}
        onWheel={handleWheel}
        className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5 sm:order-2"
        aria-label="Điều hướng nhanh câu hỏi"
      >
        {items.map((item, idx) => {
          const isActive = idx === currentIndex;
          let bg = 'var(--bg-subtle)';
          let color = 'var(--text-primary)';
          let borderColor = 'var(--border)';

          if (item.status === 'correct') {
            bg = 'var(--ok-soft)';
            color = 'var(--ok)';
            borderColor = isActive ? 'var(--ok)' : 'transparent';
          } else if (item.status === 'wrong') {
            bg = 'var(--err-soft)';
            color = 'var(--err)';
            borderColor = isActive ? 'var(--err)' : 'transparent';
          } else if (item.status === 'done') {
            bg = 'var(--accent-soft)';
            color = 'var(--accent)';
          }

          if (isActive) {
            borderColor = 'var(--accent)';
            if (!item.status || item.status === 'idle') {
              bg = 'var(--accent-soft)';
              color = 'var(--accent)';
            }
          }

          return (
            <button
              key={item.id}
              ref={isActive ? activeBtnRef : undefined}
              type="button"
              onClick={() => {
                sfx.click();
                onSelectIndex(idx);
              }}
              className="jump-tile flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg border px-2 text-sm font-semibold tabular-nums"
              style={{
                backgroundColor: bg,
                color,
                borderColor,
                boxShadow: isActive ? '0 0 0 2px var(--accent-ring)' : undefined,
              }}
            >
              {item.label}
            </button>
          );
        })}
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
