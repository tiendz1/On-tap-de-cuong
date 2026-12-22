import { useEffect, useRef, useState } from 'react';
import type { BackdropPresetId } from '../types';
import { MATRIX_CODE_GLYPHS, resolveBackdropConfig } from '../utils/backdropThemes';
import { BrandMark } from './BrandMark';

interface LoadScreenProps {
  ready: boolean;
  backdropPreset: BackdropPresetId;
  customBackdropIcons: string;
}

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  token: string;
  shape: 'dot' | 'ring' | 'diamond';
  rot: number;
  rotSpeed: number;
  phase: number;
  useAccent: boolean;
}

interface SplashMatrixColumn {
  x: number;
  y: number;
  speed: number;
  fontSize: number;
  stepY: number;
  trailLen: number;
  glyphs: string[];
  useAccent: boolean;
}

const EMOJI_FONT =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Be Vietnam Pro", sans-serif';
const SYMBOL_FONT =
  '"Be Vietnam Pro", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const MONO_FONT =
  '"JetBrains Mono", "Cascadia Code", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const ASCII_CODE_OR_MATH_RE = /^[\x21-\x7Eπ∑∫√∞Δ±αθ≠≤λωΩ²³₀-₉]+$/;

function pickMatrixGlyph(): string {
  return MATRIX_CODE_GLYPHS[Math.floor(Math.random() * MATRIX_CODE_GLYPHS.length)];
}

export function LoadScreen({
  ready,
  backdropPreset,
  customBackdropIcons,
}: LoadScreenProps) {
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

  useEffect(() => {
    if (unmounted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const config = resolveBackdropConfig(backdropPreset, customBackdropIcons);
    if (config.mode === 'none') return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = document.documentElement.classList.contains('dark');
    const isMatrix = config.mode === 'matrix';
    const isGeo = config.mode === 'geometry';
    const isCodeMode = config.mode === 'code' || config.mode === 'hacker';
    const isHacker = config.mode === 'hacker';
    const isDown = config.direction === 'down';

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
    const mutedColor = style.getPropertyValue('--text-secondary').trim() || '#94a3b8';
    const matrixHeadColor = isDark ? '#dcfce7' : '#14532d';
    const matrixTrailColor = isDark ? '#22c55e' : '#15803d';

    const matrixCols: SplashMatrixColumn[] = isMatrix
      ? Array.from({ length: Math.max(12, Math.ceil(width / 26)) }, (_, i) => {
          const fontSize = 13 + (i % 3) * 2;
          const stepY = Math.round(fontSize * 1.3);
          const trailLen = 8 + (i % 6);
          return {
            x: i * 26 + 13,
            y: Math.random() * height,
            speed: 2.2 + Math.random() * 2.4,
            fontSize,
            stepY,
            trailLen,
            glyphs: Array.from({ length: trailLen }, () => pickMatrixGlyph()),
            useAccent: i % 5 === 0,
          };
        })
      : [];

    const count = Math.min(38, Math.max(18, Math.floor((width * height) / 26000)));
    const shapes: SplashParticle['shape'][] = ['dot', 'ring', 'diamond'];

    const particles: SplashParticle[] = isMatrix
      ? []
      : Array.from({ length: count }, (_, i) => {
          const speed = 0.45 + Math.random() * 0.65;
          return {
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.3,
            vy: isDown ? speed : -speed,
            size: isGeo ? 3.5 + Math.random() * 4.5 : 15 + Math.random() * 12,
            alpha: 0.28 + Math.random() * 0.34,
            token: config.tokens.length > 0 ? config.tokens[i % config.tokens.length] : '',
            shape: shapes[i % shapes.length],
            rot: (Math.random() - 0.5) * 0.6,
            rotSpeed: (Math.random() - 0.5) * 0.015,
            phase: Math.random() * Math.PI * 2,
            useAccent: i % 3 !== 0,
          };
        });

    let rafId = 0;
    let tick = 0;

    function frame() {
      if (!ctx) return;
      tick += 0.022;
      ctx.clearRect(0, 0, width, height);

      if (isMatrix) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const col of matrixCols) {
          col.y += col.speed;
          if (Math.random() < 0.14) {
            col.glyphs[Math.floor(Math.random() * col.trailLen)] = pickMatrixGlyph();
          }
          if (col.y - col.trailLen * col.stepY > height + 20) {
            col.y = -col.stepY;
          }
          ctx.font = `700 ${col.fontSize}px ${MONO_FONT}`;
          for (let k = 0; k < col.trailLen; k++) {
            const gy = col.y - k * col.stepY;
            if (gy < -col.stepY || gy > height + col.stepY) continue;
            const ratio = 1 - k / col.trailLen;
            ctx.globalAlpha = (isDark ? 0.55 : 0.44) * Math.pow(ratio, 1.3);
            ctx.fillStyle =
              k === 0
                ? col.useAccent
                  ? accentColor
                  : matrixHeadColor
                : col.useAccent
                ? accentColor
                : matrixTrailColor;
            ctx.fillText(col.glyphs[k], col.x, gy);
          }
        }
        ctx.globalAlpha = 1;
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      for (const p of particles) {
        p.x += p.vx + Math.sin(tick + p.phase) * 0.24;
        p.y += p.vy;
        p.rot += p.rotSpeed;

        if (isDown && p.y > height + 28) {
          p.y = -28;
          p.x = Math.random() * width;
        } else if (!isDown && p.y < -28) {
          p.y = height + 28;
          p.x = Math.random() * width;
        }
        if (p.x < -28) p.x = width + 28;
        if (p.x > width + 28) p.x = -28;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(
          isGeo
            ? p.rot
            : isCodeMode
            ? Math.sin(tick + p.phase) * 0.1
            : Math.sin(tick + p.phase) * 0.22
        );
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
          } else {
            ctx.fillStyle = color;
            const s = p.size * 0.9;
            ctx.fillRect(-s / 2, -s / 2, s, s);
          }
        } else {
          const isTextToken =
            config.mode === 'symbol' || ASCII_CODE_OR_MATH_RE.test(p.token);
          const fontSize =
            isTextToken && p.token.length >= 4
              ? Math.round(p.size * 0.72)
              : isTextToken && p.token.length >= 3
              ? Math.round(p.size * 0.8)
              : Math.round(p.size);
          const fontFamily = isTextToken
            ? isCodeMode
              ? MONO_FONT
              : SYMBOL_FONT
            : EMOJI_FONT;

          ctx.font = `${isTextToken ? '700 ' : ''}${fontSize}px ${fontFamily}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle =
            isHacker && isTextToken
              ? p.useAccent
                ? matrixTrailColor
                : accentColor
              : p.useAccent
              ? accentColor
              : mutedColor;
          ctx.fillText(p.token, 0, 0);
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
  }, [unmounted, backdropPreset, customBackdropIcons]);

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
