import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { T3_EASE } from '../utils/motion';

interface IconTooltipButtonProps {
  tooltip: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Compact Things 3 icon-only button with an instant animated hover/focus tooltip.
 */
export function IconTooltipButton({
  tooltip,
  onClick,
  active = false,
  disabled = false,
  className = '',
  children,
}: IconTooltipButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative inline-flex shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <motion.button
        type="button"
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.94 }}
        onClick={onClick}
        aria-label={tooltip}
        title={tooltip}
        className={`btn-secondary inline-flex h-[34px] w-[34px] items-center justify-center p-0 ${className}`}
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
        {children}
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
