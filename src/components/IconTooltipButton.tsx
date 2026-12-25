import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { T3_EASE } from '../utils/motion';

interface IconTooltipButtonProps {
  tooltip: string;
  onClick: () => void;
  onHold?: () => void;
  holdDurationMs?: number;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Compact icon-only button with animated hover/focus tooltip and optional press-and-hold action.
 */
export function IconTooltipButton({
  tooltip,
  onClick,
  onHold,
  holdDurationMs = 1500,
  active = false,
  disabled = false,
  className = '',
  children,
}: IconTooltipButtonProps) {
  const [open, setOpen] = useState(false);
  const [holding, setHolding] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const holdFiredRef = useRef(false);
  const pointerCleanupRef = useRef<(() => void) | null>(null);

  const clearHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (pointerCleanupRef.current) {
      pointerCleanupRef.current();
      pointerCleanupRef.current = null;
    }
    setHolding(false);
  };

  useEffect(() => clearHold, []);

  function handlePointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (disabled || !onHold || e.button !== 0) return;
    clearHold();
    holdFiredRef.current = false;
    setHolding(true);

    const onEnd = () => clearHold();
    window.addEventListener('pointerup', onEnd, { once: true });
    window.addEventListener('pointercancel', onEnd, { once: true });
    pointerCleanupRef.current = () => {
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };

    holdTimerRef.current = window.setTimeout(() => {
      holdFiredRef.current = true;
      clearHold();
      onHold();
    }, holdDurationMs);
  }

  function handleClick() {
    if (holdFiredRef.current) {
      holdFiredRef.current = false;
      return;
    }
    onClick();
  }

  return (
    <div
      className="relative inline-flex shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => {
        setOpen(false);
        clearHold();
      }}
    >
      <motion.button
        type="button"
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.94 }}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        aria-label={tooltip}
        title={tooltip}
        className={`btn-secondary relative inline-flex h-[34px] w-[34px] select-none items-center justify-center overflow-hidden p-0 ${className}`}
        style={
          active
            ? {
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
                backgroundColor: 'var(--accent-soft)',
              }
            : undefined
        }
      >
        {onHold && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 origin-bottom"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--accent) 36%, transparent)',
              transform: holding ? 'scaleY(1)' : 'scaleY(0)',
              transition: holding ? `transform ${holdDurationMs}ms linear` : 'transform 100ms ease-out',
            }}
          />
        )}
        <span className="relative z-10 inline-flex items-center justify-center">
          {children}
        </span>
      </motion.button>

      <AnimatePresence>
        {open && !disabled && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.96 }}
            transition={{ duration: 0.13, ease: T3_EASE }}
            className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium shadow-md"
            style={{
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-surface)',
            }}
          >
            {tooltip}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
