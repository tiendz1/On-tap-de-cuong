import { useEffect, useRef, useState } from 'react';
import { BrandMark } from './BrandMark';

interface LoadScreenProps {
  ready: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  shape: 'dot' | 'ring' | 'diamond';
  rot: number;
  rotSpeed: number;
  phase: number;
  useAccent: boolean;
}

export function LoadScreen({ ready }: LoadScreenProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [unmounted, setUnmounted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setMinElapsed(true), 680);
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
    const t = window.setTimeout(() => setUnmounted(true), 300);
    return () => window.clearTimeout(t);
  }, [leaving]);

  // Lightweight floating geometric particles on the loadscreen canvas
  useEffect(() => {
    if (unmounted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const style = getComputedStyle(document.documentElement);
    const accentColor = style.getPropertyValue('--accent').trim() || '#1d4ed8';
    const mutedColor = style.getPropertyValue('--border-strong').trim() || '#94a3b8';

    const count = Math.min(42, Math.max(20, Math.floor((width * height) / 28000)));
    const shapes: Particle['shape'][] = ['dot', 'ring', 'diamond'];
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -(0.35 + Math.random() * 0.55),
      size: 2.5 + Math.random() * 4.5,
      alpha: 0.16 + Math.random() * 0.34,
      shape: shapes[i % shapes.length],
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.018,
      phase: Math.random() * Math.PI * 2,
      useAccent: i % 3 !== 0,
    }));

    let rafId = 0;
    let tick = 0;

    function frame() {
      if (!ctx) return;
      tick += 0.02;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(tick + p.phase) * 0.18;
        p.y += p.vy;
        p.rot += p.rotSpeed;

        if (p.y < -20) {
          p.y = height + 20;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        const color = p.useAccent ? accentColor : mutedColor;

        if (p.shape === 'dot') {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'ring') {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = color;
          const s = p.size * 0.9;
          ctx.fillRect(-s / 2, -s / 2, s, s);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    }

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [unmounted]);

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
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="mb-4">
          <BrandMark size={56} animated />
        </div>

        <div
          className="text-3xl font-extrabold tracking-tight"
          style={{ color: 'var(--text-primary)', letterSpacing: '-0.03em' }}
        >
          Ôn Đề Cương
        </div>

        <p className="mt-1.5 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          Đang đồng bộ thư viện đề và không gian luyện tập
        </p>

        <div
          className="mt-6 h-1 w-48 overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--border)' }}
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
