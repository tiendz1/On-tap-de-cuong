import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { sfx } from '../utils/sfx';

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
  const [open, setOpen] = useState(false);
  const elapsedFocusSecRef = useRef(0);
  const popoverRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="relative" ref={popoverRef}>
      <button
        type="button"
        onClick={() => {
          sfx.click();
          setOpen((o) => !o);
        }}
        className="btn-secondary flex h-9 items-center gap-1.5 px-3 text-sm tabular-nums"
        title="Đồng hồ Pomodoro tập trung học tập"
      >
        <Timer className="h-4 w-4 shrink-0" style={{ color: running ? 'var(--accent)' : 'var(--text-secondary)' }} />
        <span>Pomodoro {mins}:{secs}</span>
      </button>

      {open && (
        <div
          className="surface-popover animate-popover-in absolute right-0 top-11 z-40 w-64 p-4"
          role="dialog"
          aria-label="Đồng hồ Pomodoro"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-semibold">
              {phase === 'focus' ? 'Phiên tập trung' : 'Nghỉ giải lao'}
            </span>
            <div className="flex rounded-md border p-0.5 text-sm" style={{ borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setPhase('focus');
                  setSecondsLeft(focusMinutes * 60);
                }}
                className="rounded px-2 py-0.5 text-sm"
                style={{
                  backgroundColor: phase === 'focus' ? 'var(--accent-soft)' : 'transparent',
                  color: phase === 'focus' ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                Học
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setPhase('break');
                  setSecondsLeft(breakMinutes * 60);
                }}
                className="rounded px-2 py-0.5 text-sm"
                style={{
                  backgroundColor: phase === 'break' ? 'var(--accent-soft)' : 'transparent',
                  color: phase === 'break' ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                Nghỉ
              </button>
            </div>
          </div>

          <div className="mb-4 text-center text-3xl font-bold tabular-nums tracking-tight">
            {mins}:{secs}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="btn-primary flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-sm"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Tạm dừng' : 'Bắt đầu'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft((phase === 'focus' ? focusMinutes : breakMinutes) * 60);
              }}
              className="btn-secondary p-2"
              title="Đặt lại đồng hồ"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
