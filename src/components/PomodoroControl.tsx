import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface PomodoroControlProps {
  focusMinutes: number;
  breakMinutes: number;
  onMinuteCompleted: () => void;
}

export function PomodoroControl({
  focusMinutes,
  breakMinutes,
  onMinuteCompleted,
}: PomodoroControlProps) {
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(focusMinutes * 60);
  const [running, setRunning] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const elapsedFocusSecRef = useRef(0);

  useEffect(() => {
    if (!running) {
      setSecondsLeft((phase === 'focus' ? focusMinutes : breakMinutes) * 60);
    }
  }, [focusMinutes, breakMinutes, phase, running]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (phase === 'focus') {
          elapsedFocusSecRef.current += 1;
          if (elapsedFocusSecRef.current >= 60) {
            elapsedFocusSecRef.current = 0;
            onMinuteCompleted();
          }
        }
        if (prev <= 1) {
          sfx.chime();
          const nextPhase = phase === 'focus' ? 'break' : 'focus';
          setPhase(nextPhase);
          setRunning(false);
          return (nextPhase === 'focus' ? focusMinutes : breakMinutes) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase, focusMinutes, breakMinutes, onMinuteCompleted]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div
      className="overflow-hidden rounded-xl border"
      style={{
        borderColor: running ? 'var(--accent)' : 'var(--border)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <button
        type="button"
        onClick={() => {
          sfx.click();
          setExpanded((o) => !o);
        }}
        aria-expanded={expanded}
        className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 border-0 bg-transparent px-3 text-sm font-medium transition-colors hover:bg-[var(--bg-subtle)]"
        style={{ color: 'var(--text-primary)' }}
      >
        <span className="flex items-center gap-2">
          <Timer
            className="h-4 w-4 shrink-0"
            style={{ color: running ? 'var(--accent)' : 'var(--text-secondary)' }}
          />
          <span>Pomodoro</span>
        </span>
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
        ) : (
          <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="pomodoro-panel"
            initial={{ height: 0 }}
            animate={{ height: 'auto', transition: { duration: 0.28, ease: T3_EASE } }}
            exit={{ height: 0, transition: { duration: 0.22, ease: T3_EASE, delay: 0.05 } }}
            className="overflow-hidden"
          >
            <motion.div
              className="space-y-3 border-t p-3"
              style={{ borderColor: 'var(--border)' }}
              initial="hidden"
              animate="show"
              exit="exit"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.055, delayChildren: 0.07 } },
                exit: { transition: { staggerChildren: 0.025, staggerDirection: -1 } },
              }}
            >
              <motion.div
                className="flex items-center justify-center"
                variants={{
                  hidden: { opacity: 0, y: 6 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: T3_EASE } },
                  exit: { opacity: 0, y: 4, transition: { duration: 0.1 } },
                }}
              >
                <SlidingSegmentedControl
                  value={phase}
                  size="xs"
                  fullWidth
                  onChange={(next) => {
                    sfx.select();
                    setRunning(false);
                    setPhase(next);
                    setSecondsLeft((next === 'focus' ? focusMinutes : breakMinutes) * 60);
                  }}
                  options={[
                    { value: 'focus', label: 'Học' },
                    { value: 'break', label: 'Nghỉ' },
                  ]}
                />
              </motion.div>

              <motion.div
                className="py-1 text-center text-3xl font-bold tabular-nums tracking-tight"
                variants={{
                  hidden: { opacity: 0, y: 8, scale: 0.96 },
                  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: T3_EASE } },
                  exit: { opacity: 0, y: 4, scale: 0.98, transition: { duration: 0.1 } },
                }}
              >
                {mins}:{secs}
              </motion.div>

              <motion.div
                className="flex items-center gap-2"
                variants={{
                  hidden: { opacity: 0, y: 6 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: T3_EASE } },
                  exit: { opacity: 0, y: 4, transition: { duration: 0.1 } },
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setRunning((r) => !r);
                  }}
                  className="btn-primary flex flex-1 items-center justify-center gap-1.5 px-3 py-1.5 text-sm"
                >
                  {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {running ? 'Tạm dừng' : 'Bắt đầu'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setRunning(false);
                    setSecondsLeft((phase === 'focus' ? focusMinutes : breakMinutes) * 60);
                  }}
                  className="btn-secondary p-1.5"
                  aria-label="Đặt lại đồng hồ"
                  title="Đặt lại"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
