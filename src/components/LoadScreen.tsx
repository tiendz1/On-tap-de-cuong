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
    const t = window.setTimeout(() => setMinElapsed(true), 700);
    const maxT = window.setTimeout(() => {
      setMinElapsed(true);
      setLeaving(true);
    }, 1500);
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
    const t = window.setTimeout(() => setUnmounted(true), 340);
    return () => window.clearTimeout(t);
  }, [leaving]);

  if (unmounted) return null;

  return (
    <div
      className={`loadscreen-overlay fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 ${
        leaving ? 'is-leaving' : ''
      }`}
      style={{
        backgroundColor: 'var(--bg-page)',
      }}
      role="status"
      aria-live="polite"
      aria-label="Đang tải không gian học tập Ôn Đề Cương"
    >
      <div className="liquid-backdrop" aria-hidden="true">
        <div className="liquid-orb liquid-orb-1" />
        <div className="liquid-orb liquid-orb-2" />
        <div className="liquid-orb liquid-orb-3" />
      </div>

      <div className="surface-card relative z-10 flex w-full max-w-xs flex-col items-center px-8 py-9 text-center">
        <div className="mb-4 rounded-2xl p-2 shadow-lg" style={{ backgroundColor: 'var(--bg-subtle)' }}>
          <BrandMark size={58} animated />
        </div>

        <div
          className="text-2xl font-extrabold tracking-tight"
          style={{
            background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Ôn Đề Cương
        </div>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Đang đồng bộ thư viện đề và không gian ôn tập...
        </p>

        <div
          className="mt-5 h-2 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <div
            className="animate-load-bar h-full w-full rounded-full"
            style={{ background: 'linear-gradient(90deg, var(--accent), var(--accent-2), var(--warm))' }}
          />
        </div>
      </div>
    </div>
  );
}
