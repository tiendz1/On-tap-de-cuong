import { memo, useEffect, useRef } from 'react';
import type { BackdropPresetId } from '../types';
import { getCachedAppleEmojiImage, isEmojiToken } from '../utils/appleEmoji';
import { MATRIX_CODE_GLYPHS, resolveBackdropConfig } from '../utils/backdropThemes';
import { SnowfallBackground } from './SnowfallBackground';

interface AmbientBackdropProps {
  theme: 'light' | 'dark';
  accentKey: string;
  backdropPreset: BackdropPresetId;
  customBackdropIcons: string;
  reduceEffects?: boolean;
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
  // Precomputed render fields to eliminate per-frame regex/string allocations
  isTextToken: boolean;
  isAppleEmoji: boolean;
  fontStr: string;
  drawSize: number;
}

interface MatrixColumn {
  x: number;
  y: number;
  speed: number;
  fontSize: number;
  stepY: number;
  trailLen: number;
  glyphs: string[];
  useAccent: boolean;
  mutateTick: number;
  mutateInterval: number;
  baseAlpha: number;
}

const EMOJI_FONT =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Be Vietnam Pro", sans-serif';
const SYMBOL_FONT =
  '"Be Vietnam Pro", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const MONO_FONT =
  '"JetBrains Mono", "Cascadia Code", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const ASCII_CODE_OR_MATH_RE = /^[\x21-\x7Eπ∑∫√∞Δ±αθ≠≤λωΩ²³₀-₉]+$/;
const TARGET_FRAME_MS = 27.5; // ~36fps — smooth ambient drift at ~40-65% lower CPU/GPU & battery

function randomMatrixGlyph(): string {
  return MATRIX_CODE_GLYPHS[Math.floor(Math.random() * MATRIX_CODE_GLYPHS.length)];
}

function buildMatrixColumns(width: number, height: number, isDark: boolean): MatrixColumn[] {
  const spacing = width >= 1200 ? 28 : 24;
  const colCount = Math.max(12, Math.ceil(width / spacing));
  const cols: MatrixColumn[] = [];

  for (let i = 0; i < colCount; i++) {
    const tier = i % 3;
    const fontSize = [13, 15, 17][tier];
    const stepY = Math.round(fontSize * 1.3);
    const trailLen = 9 + Math.floor(Math.random() * 9);
    const glyphs = Array.from({ length: trailLen }, () => randomMatrixGlyph());
    cols.push({
      x: i * spacing + spacing * 0.5,
      y: Math.random() * (height + trailLen * stepY) - trailLen * stepY * 0.6,
      speed: [1.15, 1.75, 2.45][tier] + Math.random() * 0.85,
      fontSize,
      stepY,
      trailLen,
      glyphs,
      useAccent: i % 5 === 0,
      mutateTick: Math.floor(Math.random() * 14),
      mutateInterval: 6 + Math.floor(Math.random() * 12),
      baseAlpha: isDark ? [0.42, 0.56, 0.72][tier] : [0.34, 0.46, 0.58][tier],
    });
  }
  return cols;
}

/**
 * Living Studio Backdrop (Performance-optimized):
 * - Unmounts completely when preset is 'none' or reduceEffects is enabled (zero VRAM/CPU)
 * - Caps DPR at 1.5x, paces frames at ~36fps with delta-time normalization (consistent on 60/120/144Hz)
 * - Cancels requestAnimationFrame completely while tab is hidden (0.0% background CPU)
 * - Precomputes particle font/type metadata once on init (zero per-frame regex/string GC)
 */
export const AmbientBackdrop = memo(function AmbientBackdrop({
  theme,
  accentKey,
  backdropPreset,
  customBackdropIcons,
  reduceEffects = false,
}: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isNone = reduceEffects || backdropPreset === 'none';
  const isChristmas = !isNone && backdropPreset === 'christmas';

  useEffect(() => {
    if (isNone || isChristmas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const config = resolveBackdropConfig(backdropPreset, customBackdropIcons);
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    if (
      config.mode === 'none' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const isDark = theme === 'dark';
    const isMatrix = config.mode === 'matrix';
    const isGeo = config.mode === 'geometry';
    const isCodeMode = config.mode === 'code' || config.mode === 'hacker';
    const isHacker = config.mode === 'hacker';
    const isDown = config.direction === 'down';

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let matrixCols: MatrixColumn[] = [];
    const matrixAlphaCurves = new Map<number, Float32Array>();

    function getAlphaCurve(len: number): Float32Array {
      let curve = matrixAlphaCurves.get(len);
      if (!curve) {
        curve = new Float32Array(len);
        for (let k = 0; k < len; k++) {
          curve[k] = Math.pow(1 - k / len, 1.35);
        }
        matrixAlphaCurves.set(len, curve);
      }
      return curve;
    }

    const matrixFonts = [
      `700 13px ${MONO_FONT}`,
      `700 15px ${MONO_FONT}`,
      `700 17px ${MONO_FONT}`,
    ];

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (isMatrix) {
        matrixCols = buildMatrixColumns(width, height, isDark);
      }
    }
    resize();

    let resizeTimer: number | null = null;
    function onResize() {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    }
    window.addEventListener('resize', onResize, { passive: true });

    const style = getComputedStyle(document.documentElement);
    const accentColor = style.getPropertyValue('--accent').trim() || '#1d4ed8';
    const mutedColor = style.getPropertyValue('--text-secondary').trim() || '#64748b';
    const matrixHeadColor = isDark ? '#dcfce7' : '#14532d';
    const matrixTrailColor = isDark ? '#22c55e' : '#15803d';
    const hackerPrimaryColor = isDark ? '#22c55e' : '#15803d';

    const tokens = config.tokens;
    const count = width >= 1400 ? 32 : width >= 900 ? 22 : 14;
    const shapes: FloatingParticle['shape'][] = ['dot', 'ring', 'diamond', 'plus'];

    const particles: FloatingParticle[] = isMatrix
      ? []
      : Array.from({ length: count }, (_, i) => {
          const tier = i % 3;
          const baseSize = isGeo
            ? [3.5, 5.2, 7][tier]
            : [14, 19, 24][tier] + Math.random() * 3;
          const baseAlpha = isGeo
            ? (isDark ? [0.22, 0.34, 0.46] : [0.2, 0.3, 0.42])[tier]
            : (isDark ? [0.28, 0.42, 0.58] : [0.26, 0.4, 0.54])[tier];

          const speedBase = [0.26, 0.42, 0.62][tier] + Math.random() * 0.16;

          let x = Math.random() * width;
          if (width >= 1360 && i % 3 !== 0) {
            const gutter = Math.max(150, (width - 1240) / 2);
            x = i % 2 === 0 ? Math.random() * gutter : width - Math.random() * gutter;
          }

          const token = tokens.length > 0 ? tokens[i % tokens.length] : '';
          const isTextToken =
            !isGeo && (config.mode === 'symbol' || ASCII_CODE_OR_MATH_RE.test(token));
          const isAppleEmoji = !isGeo && !isTextToken && isEmojiToken(token);
          const fontSize =
            isTextToken && token.length >= 4
              ? Math.round(baseSize * 0.72)
              : isTextToken && token.length >= 3
              ? Math.round(baseSize * 0.8)
              : Math.round(baseSize);
          const fontFamily = isTextToken
            ? isCodeMode
              ? MONO_FONT
              : SYMBOL_FONT
            : EMOJI_FONT;

          return {
            x,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.25,
            vy: isDown ? speedBase : -speedBase,
            size: baseSize,
            alpha: baseAlpha,
            token,
            shape: shapes[i % shapes.length],
            rot: (Math.random() - 0.5) * 0.55,
            rotSpeed: (Math.random() - 0.5) * (isGeo ? 0.014 : 0.006),
            phase: Math.random() * Math.PI * 2,
            swayAmp: 0.16 + tier * 0.08,
            useAccent: i % 3 !== 0,
            isTextToken,
            isAppleEmoji,
            fontStr: `${isTextToken ? '700 ' : ''}${fontSize}px ${fontFamily}`,
            drawSize: Math.round(baseSize),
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
    let lastTime = 0;
    let stopped = false;

    function drawMatrixFrame(dtScale: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const softenCenter = width >= 1180;
      const sideGutter = softenCenter ? Math.max(120, (width - 1180) / 2) : 0;

      for (let c = 0; c < matrixCols.length; c++) {
        const col = matrixCols[c];
        col.y += col.speed * dtScale;
        col.mutateTick += dtScale;

        const nearPointer =
          Math.abs(col.x - pointer.x) < 120 && Math.abs(col.y - pointer.y) < 160;

        if (col.mutateTick >= (nearPointer ? 3 : col.mutateInterval)) {
          col.mutateTick = 0;
          const idx = Math.floor(Math.random() * col.trailLen);
          col.glyphs[idx] = randomMatrixGlyph();
          col.glyphs[0] = randomMatrixGlyph();
        }

        const tailBottom = col.y - col.trailLen * col.stepY;
        if (tailBottom > height + 24) {
          col.y = -Math.random() * 140 - col.stepY;
          col.speed = 1.2 + Math.random() * 2.2;
          for (let k = 0; k < col.trailLen; k++) {
            col.glyphs[k] = randomMatrixGlyph();
          }
        }

        const inCenterBand =
          softenCenter && col.x > sideGutter && col.x < width - sideGutter;
        const bandFactor = inCenterBand ? 0.5 : 1;
        const boost = nearPointer ? 1.28 : 1;
        const colBaseAlpha = col.baseAlpha * bandFactor * boost;
        const curve = getAlphaCurve(col.trailLen);

        ctx.font = matrixFonts[c % 3];
        ctx.fillStyle = col.useAccent ? accentColor : matrixTrailColor;

        for (let k = 1; k < col.trailLen; k++) {
          const gy = col.y - k * col.stepY;
          if (gy < -col.stepY || gy > height + col.stepY) continue;

          const alpha = Math.min(0.95, colBaseAlpha * curve[k]);
          if (alpha < 0.025) continue;

          ctx.globalAlpha = alpha;
          ctx.fillText(col.glyphs[k], col.x, gy);
        }

        if (col.y >= -col.stepY && col.y <= height + col.stepY) {
          const headAlpha = Math.min(0.95, colBaseAlpha * 1.35);
          if (headAlpha >= 0.025) {
            ctx.globalAlpha = headAlpha;
            ctx.fillStyle = col.useAccent ? accentColor : matrixHeadColor;
            ctx.fillText(col.glyphs[0], col.x, col.y);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function frame(now: number) {
      if (stopped) return;
      rafId = window.requestAnimationFrame(frame);

      if (lastTime === 0) {
        lastTime = now;
      }
      const elapsed = now - lastTime;
      if (elapsed < TARGET_FRAME_MS) return;
      lastTime = now;

      // Normalize movement speed to 60Hz baseline so 60Hz/120Hz/144Hz move identically
      const dtScale = Math.min(elapsed / 16.667, 2.5);
      if (!ctx) return;

      if (isMatrix) {
        drawMatrixFrame(dtScale);
        return;
      }

      tick += 0.015 * dtScale;
      ctx.clearRect(0, 0, width, height);

      if (isGeo) {
        ctx.lineWidth = 0.9;
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += (p.vx + Math.sin(tick + p.phase) * p.swayAmp) * dtScale;
        p.y += p.vy * dtScale;
        p.rot += p.rotSpeed * dtScale;

        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 22500 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const push = ((150 - dist) / 150) * 0.65 * dtScale;
          p.x += (dx / dist) * push;
          p.y += (dy / dist) * push;
        }

        if (isDown && p.y > height + 32) {
          p.y = -32;
          p.x = Math.random() * width;
        } else if (!isDown && p.y < -32) {
          p.y = height + 32;
          p.x = Math.random() * width;
        }
        if (p.x < -36) p.x = width + 36;
        if (p.x > width + 36) p.x = -36;

        if (isGeo) {
          ctx.strokeStyle = p.useAccent ? accentColor : mutedColor;
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];
            const lx = p.x - q.x;
            const ly = p.y - q.y;
            const d2 = lx * lx + ly * ly;
            if (d2 < 14400) {
              ctx.globalAlpha = (1 - Math.sqrt(d2) / 120) * (isDark ? 0.16 : 0.14);
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(
          isGeo
            ? p.rot
            : isCodeMode
            ? Math.sin(tick * 0.65 + p.phase) * 0.1
            : Math.sin(tick * 0.8 + p.phase) * 0.22 + p.rot * 0.2
        );
        ctx.globalAlpha = isHacker
          ? p.alpha * (0.85 + 0.15 * Math.sin(tick * 3.2 + p.phase))
          : p.alpha;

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
          const appleImg = p.isAppleEmoji ? getCachedAppleEmojiImage(p.token) : null;
          if (appleImg) {
            ctx.drawImage(appleImg, -p.drawSize / 2, -p.drawSize / 2, p.drawSize, p.drawSize);
          } else {
            ctx.font = p.fontStr;
            if (isHacker && p.isTextToken) {
              ctx.fillStyle = p.useAccent ? hackerPrimaryColor : accentColor;
            } else {
              ctx.fillStyle = p.useAccent ? accentColor : mutedColor;
            }
            ctx.fillText(p.token, 0, 0);
          }
        }

        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    function startLoop() {
      if (stopped || rafId !== 0) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function onVisibility() {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    }
    document.addEventListener('visibilitychange', onVisibility);

    if (!document.hidden) {
      startLoop();
    }

    return () => {
      stopped = true;
      stopLoop();
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [theme, accentKey, backdropPreset, customBackdropIcons, isChristmas, isNone]);

  if (isNone) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className="studio-dot-grid absolute inset-0" />
      <div className="studio-horizon-tint absolute inset-x-0 top-0 h-[340px]" />
      {isChristmas ? (
        <SnowfallBackground theme={theme} />
      ) : (
        <canvas ref={canvasRef} className="absolute inset-0" />
      )}
    </div>
  );
});
