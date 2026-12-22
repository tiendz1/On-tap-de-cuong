import { useEffect, useRef } from 'react';
import type { BackdropPresetId } from '../types';
import { resolveBackdropConfig } from '../utils/backdropThemes';

interface AmbientBackdropProps {
  theme: 'light' | 'dark';
  accentKey: string;
  backdropPreset: BackdropPresetId;
  customBackdropIcons: string;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  token: string;
  shape: 'dot' | 'ring' | 'plus' | 'diamond';
  rot: number;
  rotSpeed: number;
  phase: number;
  swayAmp: number;
  useAccent: boolean;
}

const EMOJI_FONT =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Be Vietnam Pro", sans-serif';
const SYMBOL_FONT =
  '"Be Vietnam Pro", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

/**
 * Living Studio Backdrop:
 * - Architectural drafting dot-grid + subtle horizon light tint
 * - Crisp, clearly visible themed floating particles (Christmas, Math, Chemistry, Physics, Love, Starlight, Geometry, or Custom iPhone Emoji)
 * - Auto-pauses when tab is hidden and respects prefers-reduced-motion.
 */
export function AmbientBackdrop({
  theme,
  accentKey,
  backdropPreset,
  customBackdropIcons,
}: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const config = resolveBackdropConfig(backdropPreset, customBackdropIcons);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (
      config.mode === 'none' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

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
    const mutedColor = style.getPropertyValue('--text-secondary').trim() || '#64748b';

    const isGeo = config.mode === 'geometry';
    const isDown = config.direction === 'down';
    const tokens = config.tokens;
    const count = width >= 1400 ? 34 : width >= 900 ? 24 : 16;
    const shapes: FloatingParticle['shape'][] = ['dot', 'ring', 'diamond', 'plus'];

    const particles: FloatingParticle[] = Array.from({ length: count }, (_, i) => {
      // Depth tier: 0 = far, 1 = mid, 2 = near (clearer & slightly larger)
      const tier = i % 3;
      const baseSize = isGeo
        ? [3.5, 5.2, 7][tier]
        : [14, 19, 24][tier] + Math.random() * 3;
      const baseAlpha = isGeo
        ? (theme === 'dark' ? [0.22, 0.34, 0.46] : [0.2, 0.3, 0.42])[tier]
        : (theme === 'dark' ? [0.26, 0.4, 0.56] : [0.24, 0.38, 0.52])[tier];

      const speedBase = [0.26, 0.42, 0.62][tier] + Math.random() * 0.16;

      // Distribute across full viewport with mild preference toward outer margins on ultra-wide monitors
      let x = Math.random() * width;
      if (width >= 1360 && i % 3 !== 0) {
        const gutter = Math.max(150, (width - 1240) / 2);
        x = i % 2 === 0 ? Math.random() * gutter : width - Math.random() * gutter;
      }

      return {
        x,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: isDown ? speedBase : -speedBase,
        size: baseSize,
        alpha: baseAlpha,
        token: tokens.length > 0 ? tokens[i % tokens.length] : '',
        shape: shapes[i % shapes.length],
        rot: (Math.random() - 0.5) * 0.55,
        rotSpeed: (Math.random() - 0.5) * (isGeo ? 0.014 : 0.006),
        phase: Math.random() * Math.PI * 2,
        swayAmp: 0.16 + tier * 0.08,
        useAccent: i % 3 !== 0,
      };
    });

    const pointer = { x: -9999, y: -9999 };
    function onPointerMove(e: PointerEvent) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }
    function onPointerLeave() {
      pointer.x = -9999;
      pointer.y = -9999;
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let tick = 0;
    let paused = document.hidden;

    function onVisibility() {
      paused = document.hidden;
    }
    document.addEventListener('visibilitychange', onVisibility);

    function frame() {
      rafId = window.requestAnimationFrame(frame);
      if (paused || !ctx) return;

      tick += 0.015;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(tick + p.phase) * p.swayAmp;
        p.y += p.vy;
        p.rot += p.rotSpeed;

        // Gentle pointer push
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 22500 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const push = ((150 - dist) / 150) * 0.65;
          p.x += (dx / dist) * push;
          p.y += (dy / dist) * push;
        }

        // Wrap vertically by travel direction
        if (isDown && p.y > height + 32) {
          p.y = -32;
          p.x = Math.random() * width;
        } else if (!isDown && p.y < -32) {
          p.y = height + 32;
          p.x = Math.random() * width;
        }
        if (p.x < -36) p.x = width + 36;
        if (p.x > width + 36) p.x = -36;

        // Connecting lines only for geometric preset
        if (isGeo) {
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];
            const lx = p.x - q.x;
            const ly = p.y - q.y;
            const d2 = lx * lx + ly * ly;
            if (d2 < 14400) {
              const lineAlpha = (1 - Math.sqrt(d2) / 120) * (theme === 'dark' ? 0.16 : 0.14);
              ctx.save();
              ctx.strokeStyle = p.useAccent ? accentColor : mutedColor;
              ctx.globalAlpha = lineAlpha;
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(isGeo ? p.rot : Math.sin(tick * 0.8 + p.phase) * 0.22 + p.rot * 0.2);
        ctx.globalAlpha = p.alpha;

        if (isGeo) {
          const color = p.useAccent ? accentColor : mutedColor;
          if (p.shape === 'dot') {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'ring') {
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.shape === 'plus') {
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            const s = p.size * 0.95;
            ctx.beginPath();
            ctx.moveTo(-s, 0);
            ctx.lineTo(s, 0);
            ctx.moveTo(0, -s);
            ctx.lineTo(0, s);
            ctx.stroke();
          } else {
            ctx.fillStyle = color;
            const s = p.size * 0.9;
            ctx.fillRect(-s / 2, -s / 2, s, s);
          }
        } else {
          const isFormula = config.mode === 'symbol' || /^[A-Za-z0-9π∑∫√∞Δ±αθ≠≤λωΩ²³₀-₉=+\-*/.^()]+$/.test(p.token);
          const fontSize = isFormula && p.token.length >= 3 ? Math.round(p.size * 0.82) : Math.round(p.size);
          ctx.font = `${isFormula ? '700 ' : ''}${fontSize}px ${
            isFormula ? SYMBOL_FONT : EMOJI_FONT
          }`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = p.useAccent ? accentColor : mutedColor;
          ctx.fillText(p.token, 0, 0);
        }

        ctx.restore();
      }
    }

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [theme, accentKey, backdropPreset, customBackdropIcons]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Crisp architectural studio dot-grid */}
      <div className="studio-dot-grid absolute inset-0" />
      {/* Subtle top-edge horizon depth */}
      <div className="studio-horizon-tint absolute inset-x-0 top-0 h-[340px]" />
      {/* Themed floating particles */}
      <canvas ref={canvasRef} className="absolute inset-0" />
    </div>
  );
}
