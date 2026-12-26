import { memo, useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  opacity: number;
  wind: number;
  amplitude: number;
  frequency: number;
  angle: number;
}

interface SnowfallBackgroundProps {
  theme: 'light' | 'dark';
  count?: number;
  minRadius?: number;
  maxRadius?: number;
  minSpeed?: number;
  maxSpeed?: number;
  wind?: number;
}

const TARGET_FRAME_MS = 25; // ~40fps normalized to 60Hz baseline

function naturalDistribution(): number {
  const r = Math.random();
  if (r < 0.3) return 0.1 + Math.random() * 0.3;
  if (r < 0.9) return 0.5 + Math.random() * 1.0;
  return 1.6 + Math.random() * 1.4;
}

/**
 * Adapted from @bundui/snowfall-animation with zero-allocation fillStyle,
 * delta-time frame pacing, debounced resize, and full RAF suspension on hidden tabs.
 */
export const SnowfallBackground = memo(function SnowfallBackground({
  theme,
  count = 100,
  minRadius = 1,
  maxRadius = 4,
  minSpeed = 0.5,
  maxSpeed = 2,
  wind = 0.5,
}: SnowfallBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let snowflakes: Snowflake[] = [];
    let rafId = 0;
    let lastTime = 0;
    let stopped = false;

    const initSnowflakes = () => {
      const adjustedCount = Math.min(count, Math.floor((width * height) / 10000));
      snowflakes = Array.from({ length: adjustedCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: minRadius + Math.random() * (maxRadius - minRadius),
        speed: minSpeed + Math.random() * (maxSpeed - minSpeed),
        opacity: 0.3 + Math.random() * 0.7,
        wind: (Math.random() - 0.5) * wind * 0.5,
        amplitude: naturalDistribution(),
        frequency: 0.001 + Math.random() * 0.008,
        angle: Math.random() * Math.PI * 2,
      }));
    };

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      initSnowflakes();
    };

    let resizeTimer: number | null = null;
    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(handleResize, 150);
    };

    handleResize();
    window.addEventListener('resize', onResize, { passive: true });

    const snowFill = theme === 'dark' ? '#ffffff' : '#94beee';

    const animate = (now: number) => {
      if (stopped) return;
      rafId = window.requestAnimationFrame(animate);

      if (lastTime === 0) lastTime = now;
      const elapsed = now - lastTime;
      if (elapsed < TARGET_FRAME_MS) return;
      lastTime = now;

      const dtScale = Math.min(elapsed / 16.667, 2.5);

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = snowFill;

      for (let i = 0; i < snowflakes.length; i++) {
        const flake = snowflakes[i];
        ctx.globalAlpha = flake.opacity;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();

        flake.y += flake.speed * dtScale;
        flake.angle += flake.frequency * dtScale;
        flake.x += (flake.wind + Math.sin(flake.angle) * flake.amplitude) * dtScale;

        if (flake.y > height) {
          flake.y = -flake.radius;
          flake.x = Math.random() * width;
          flake.amplitude = naturalDistribution();
          flake.frequency = 0.001 + Math.random() * 0.008;
        }

        if (flake.x > width) {
          flake.x = 0;
        } else if (flake.x < 0) {
          flake.x = width;
        }
      }
      ctx.globalAlpha = 1;
    };

    const startLoop = () => {
      if (stopped || rafId !== 0) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    if (!document.hidden) {
      startLoop();
    }

    return () => {
      stopped = true;
      stopLoop();
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [theme, count, minRadius, maxRadius, minSpeed, maxSpeed, wind]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
});
