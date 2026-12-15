import { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';

interface LoadScreenProps {
  ready: boolean;
}

export function LoadScreen({ ready }: LoadScreenProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setMinElapsed(true), 620);
    const maxT = window.setTimeout(() => {
      setMinElapsed(true);
      setLeaving(true);
    }, 1400);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(maxT);
    };
  }, []);

  useEffect(() => {
    if (ready && minElapsed) {
      setLeaving(true);
    }
  }, [ready, minElapsed]);

  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => setUnmounted(true), 300);
    return () => window.clearTimeout(t);
  }, [leaving]);

  if (unmounted) return null;

  return (
    <div
      className={`loadscreen-overlay fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 ${
        leaving ? 'is-leaving' : ''
      }`}
      style={{ backgroundColor: 'var(--bg-page)' }}
      role="status"
      aria-live="polite"
      aria-label="Đang tải không gian học tập Ôn Đề Cương"
    >
      <div className="surface-card flex w-full max-w-xs flex-col items-center px-8 py-9 text-center">
        <div
          className="mb-4 rounded-2xl border p-2.5"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)' }}
        >
          <BrandMark size={52} animated />
        </div>

        <div
          className="text-2xl font-extrabold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          Ôn Đề Cương
        </div>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Đang đồng bộ thư viện đề và không gian ôn tập...
        </p>

        <div
          className="mt-5 h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <div
            className="animate-load-bar h-full w-full rounded-full"
            style={{ backgroundColor: 'var(--accent)' }}
          />
        </div>
      </div>
    </div>
  );
}
