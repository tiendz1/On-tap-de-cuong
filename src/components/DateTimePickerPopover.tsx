import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';

interface FloatingPos {
  top: number;
  left: number;
  transformOrigin: string;
}

function useFloatingPosition(
  open: boolean,
  triggerRef: React.RefObject<HTMLButtonElement | null>,
  popoverRef: React.RefObject<HTMLDivElement | null>,
  fallbackWidth: number,
  fallbackHeight: number
) {
  const [pos, setPos] = useState<FloatingPos>({
    top: 0,
    left: 0,
    transformOrigin: 'top center',
  });
  const [blurReady, setBlurReady] = useState(false);

  useEffect(() => {
    if (!open) setBlurReady(false);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;

    const update = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const popEl = popoverRef.current;
      const popW = popEl?.offsetWidth || fallbackWidth;
      const popH = popEl?.offsetHeight || fallbackHeight;
      const margin = 10;
      const gap = 8;

      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const placeAbove = spaceBelow < popH && rect.top > spaceBelow;
      const top = placeAbove
        ? Math.max(margin, rect.top - popH - gap)
        : Math.min(window.innerHeight - popH - margin, rect.bottom + gap);

      let left = rect.left;
      if (left + popW > window.innerWidth - margin) {
        left = window.innerWidth - popW - margin;
      }
      if (left < margin) left = margin;

      setPos({
        top,
        left,
        transformOrigin: placeAbove ? 'bottom left' : 'top left',
      });
    };

    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, triggerRef, popoverRef, fallbackWidth, fallbackHeight]);

  return { pos, blurReady, setBlurReady };
}

function usePopoverDismiss(
  open: boolean,
  onClose: () => void,
  triggerRef: React.RefObject<HTMLButtonElement | null>,
  popoverRef: React.RefObject<HTMLDivElement | null>
) {
  useEffect(() => {
    if (!open) return;
    function handleOutside(e: PointerEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    }
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey, true);
    };
  }, [open, onClose, triggerRef, popoverRef]);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseDateValue(value: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (m) {
    return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

function formatDateDisplay(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return 'Chọn ngày';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function toDateValue(year: number, monthIndex: number, day: number): string {
  const dt = new Date(year, monthIndex, day);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

interface DatePickerPopoverProps {
  value: string; // YYYY-MM-DD
  onChange: (next: string) => void;
  className?: string;
  ariaLabel?: string;
}

export function DatePickerPopover({
  value,
  onChange,
  className = '',
  ariaLabel = 'Chọn ngày hạn nộp',
}: DatePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const parsed = useMemo(() => parseDateValue(value), [value]);
  const [viewYear, setViewYear] = useState(parsed.year);
  const [viewMonth, setViewMonth] = useState(parsed.month);

  useEffect(() => {
    if (open) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
  }, [open, parsed.year, parsed.month]);

  const { pos, blurReady, setBlurReady } = useFloatingPosition(
    open,
    triggerRef,
    popoverRef,
    276,
    316
  );
  usePopoverDismiss(open, () => setOpen(false), triggerRef, popoverRef);

  const todayStr = useMemo(() => {
    const now = new Date();
    return toDateValue(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Monday-first offset: Sun(0) -> 6, Mon(1) -> 0, ...
    const startOffset = (firstDay.getDay() + 6) % 7;
    const result: Array<{ value: string; day: number; inMonth: boolean }> = [];
    for (let i = 0; i < 42; i += 1) {
      const d = new Date(viewYear, viewMonth, i - startOffset + 1);
      result.push({
        value: toDateValue(d.getFullYear(), d.getMonth(), d.getDate()),
        day: d.getDate(),
        inMonth: d.getMonth() === viewMonth,
      });
    }
    return result;
  }, [viewYear, viewMonth]);

  function stepMonth(delta: number) {
    sfx.click();
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => {
          sfx.click();
          setOpen((o) => !o);
        }}
        className={`input-field flex h-[42px] min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 px-3 text-left text-sm tabular-nums ${className}`}
        style={open ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 3px var(--accent-ring)' } : undefined}
      >
        <span className="truncate">{formatDateDisplay(value)}</span>
        <Calendar
          className="h-4 w-4 shrink-0 transition-colors"
          style={{ color: open ? 'var(--accent)' : 'var(--text-muted)' }}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={popoverRef}
                data-blur-ready={blurReady ? 'true' : 'false'}
                initial={{ opacity: 0, scale: 0.94, y: pos.transformOrigin.startsWith('bottom') ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: pos.transformOrigin.startsWith('bottom') ? 4 : -4 }}
                transition={{ duration: 0.16, ease: T3_EASE }}
                onAnimationComplete={() => setBlurReady(true)}
                className="surface-popover fixed z-[70] w-[276px] p-3"
                style={{
                  top: pos.top,
                  left: pos.left,
                  transformOrigin: pos.transformOrigin,
                }}
                role="dialog"
                aria-label="Chọn ngày"
              >
                {/* Month Header */}
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => stepMonth(-1)}
                    className="btn-secondary flex h-7 w-7 items-center justify-center p-0"
                    aria-label="Tháng trước"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span
                    className="text-sm font-bold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Tháng {viewMonth + 1}, {viewYear}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepMonth(1)}
                    className="btn-secondary flex h-7 w-7 items-center justify-center p-0"
                    aria-label="Tháng sau"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Weekday Row */}
                <div className="mb-1 grid grid-cols-7 gap-0.5 text-center">
                  {WEEKDAYS.map((wd) => (
                    <span
                      key={wd}
                      className="py-1 text-[11px] font-semibold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {wd}
                    </span>
                  ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-0.5">
                  {cells.map((cell) => {
                    const isSelected = cell.value === value;
                    const isToday = cell.value === todayStr;
                    return (
                      <button
                        key={cell.value}
                        type="button"
                        onClick={() => {
                          sfx.select();
                          onChange(cell.value);
                          setOpen(false);
                        }}
                        className="flex h-8 cursor-pointer items-center justify-center rounded-lg border text-xs font-medium tabular-nums transition-colors hover:bg-[var(--bg-subtle)]"
                        style={{
                          borderColor:
                            isSelected
                              ? 'var(--accent)'
                              : isToday
                              ? 'color-mix(in srgb, var(--accent) 55%, transparent)'
                              : 'transparent',
                          backgroundColor: isSelected ? 'var(--accent)' : undefined,
                          color: isSelected
                            ? 'var(--accent-text)'
                            : cell.inMonth
                            ? 'var(--text-primary)'
                            : 'var(--text-muted)',
                          opacity: cell.inMonth || isSelected ? 1 : 0.48,
                          fontWeight: isSelected || isToday ? 700 : 500,
                        }}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>

                {/* Footer */}
                <div
                  className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      sfx.select();
                      onChange(todayStr);
                      setOpen(false);
                    }}
                    className="cursor-pointer border-0 bg-transparent px-1 py-0.5 text-xs font-semibold hover:underline"
                    style={{ color: 'var(--accent-ink)' }}
                  >
                    Hôm nay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setOpen(false);
                    }}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Đóng
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

interface TimePickerPopoverProps {
  value: string; // HH:MM
  onChange: (next: string) => void;
  className?: string;
  ariaLabel?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => pad2(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad2(i));

export function TimePickerPopover({
  value,
  onChange,
  className = '',
  ariaLabel = 'Chọn giờ hạn nộp',
}: TimePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const hourListRef = useRef<HTMLDivElement>(null);
  const minuteListRef = useRef<HTMLDivElement>(null);

  const [hourStr, minuteStr] = useMemo(() => {
    const m = /^(\d{2}):(\d{2})$/.exec(value || '');
    return m ? [m[1], m[2]] : ['21', '00'];
  }, [value]);

  const { pos, blurReady, setBlurReady } = useFloatingPosition(
    open,
    triggerRef,
    popoverRef,
    216,
    264
  );
  usePopoverDismiss(open, () => setOpen(false), triggerRef, popoverRef);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      const activeH = hourListRef.current?.querySelector<HTMLElement>('[data-active="true"]');
      const activeM = minuteListRef.current?.querySelector<HTMLElement>('[data-active="true"]');
      activeH?.scrollIntoView({ block: 'center' });
      activeM?.scrollIntoView({ block: 'center' });
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => {
          sfx.click();
          setOpen((o) => !o);
        }}
        className={`input-field flex h-[42px] w-[108px] shrink-0 cursor-pointer items-center justify-between gap-2 px-3 text-left text-sm tabular-nums ${className}`}
        style={open ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 3px var(--accent-ring)' } : undefined}
      >
        <span>{`${hourStr}:${minuteStr}`}</span>
        <Clock
          className="h-4 w-4 shrink-0 transition-colors"
          style={{ color: open ? 'var(--accent)' : 'var(--text-muted)' }}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={popoverRef}
                data-blur-ready={blurReady ? 'true' : 'false'}
                initial={{ opacity: 0, scale: 0.94, y: pos.transformOrigin.startsWith('bottom') ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: pos.transformOrigin.startsWith('bottom') ? 4 : -4 }}
                transition={{ duration: 0.16, ease: T3_EASE }}
                onAnimationComplete={() => setBlurReady(true)}
                className="surface-popover fixed z-[70] w-[216px] p-3"
                style={{
                  top: pos.top,
                  left: pos.left,
                  transformOrigin: pos.transformOrigin,
                }}
                role="dialog"
                aria-label="Chọn giờ"
              >
                <div className="mb-1.5 grid grid-cols-2 gap-2 text-center text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                  <span>Giờ</span>
                  <span>Phút</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div
                    ref={hourListRef}
                    className="no-scrollbar h-[176px] space-y-0.5 overflow-y-auto rounded-lg border p-1"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'var(--bg-subtle)',
                    }}
                  >
                    {HOURS.map((h) => {
                      const active = h === hourStr;
                      return (
                        <button
                          key={h}
                          type="button"
                          data-active={active ? 'true' : undefined}
                          onClick={() => {
                            sfx.select();
                            onChange(`${h}:${minuteStr}`);
                          }}
                          className="flex h-8 w-full cursor-pointer items-center justify-center rounded-md border-0 text-sm font-semibold tabular-nums transition-colors hover:bg-[var(--bg-surface)]"
                          style={{
                            backgroundColor: active ? 'var(--accent)' : undefined,
                            color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                          }}
                        >
                          {h}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    ref={minuteListRef}
                    className="no-scrollbar h-[176px] space-y-0.5 overflow-y-auto rounded-lg border p-1"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'var(--bg-subtle)',
                    }}
                  >
                    {MINUTES.map((m) => {
                      const active = m === minuteStr;
                      return (
                        <button
                          key={m}
                          type="button"
                          data-active={active ? 'true' : undefined}
                          onClick={() => {
                            sfx.select();
                            onChange(`${hourStr}:${m}`);
                          }}
                          className="flex h-8 w-full cursor-pointer items-center justify-center rounded-md border-0 text-sm font-semibold tabular-nums transition-colors hover:bg-[var(--bg-surface)]"
                          style={{
                            backgroundColor: active ? 'var(--accent)' : undefined,
                            color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                          }}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <span
                    className="text-sm font-bold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {hourStr}:{minuteStr}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setOpen(false);
                    }}
                    className="btn-primary px-3 py-1 text-xs"
                  >
                    Xong
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
