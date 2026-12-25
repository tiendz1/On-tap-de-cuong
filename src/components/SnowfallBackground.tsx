import { useEffect, useRef } from 'react';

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

function naturalDistribution(): number {
  const r = Math.random();
  if (r < 0.3) return 0.1 + Math.random() * 0.3;
  if (r < 0.9) return 0.5 + Math.random() * 1.0;
  return 1.6 + Math.random() * 1.4;
}

/**
 * Adapted from @bundui/snowfall-animation (https://bundui.io/r/snowfall-animation.json)
 * to use the app's native theme prop without adding next-themes/shadcn wrapper bloat.
 */
export function SnowfallBackground({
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

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let snowflakes: Snowflake[] = [];
    let rafId = 0;
    let paused = document.hidden;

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

    const onVisibility = () => {
      paused = document.hidden;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', onVisibility);

    const snowRgb = theme === 'dark' ? 'rgba(255, 255, 255,' : 'rgba(148, 190, 238,';

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (paused) return;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < snowflakes.length; i++) {
        const flake = snowflakes[i];
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${snowRgb} ${flake.opacity})`;
        ctx.fill();

        flake.y += flake.speed;
        flake.angle += flake.frequency;
        flake.x += flake.wind + Math.sin(flake.angle) * flake.amplitude;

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
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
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
}
