import { motion } from 'framer-motion';
import { T3_EASE, T3_PILL_SPRING } from '../utils/motion';

interface DeckProgressPieProps {
  percent: number;
  size?: number;
  className?: string;
}

/**
 * Things 3 signature circular progress pie icon.
 * Empty ring when 0%, smoothly animated filled arc for 1..99%, crisp checkmark circle at 100%.
 */
export function DeckProgressPie({
  percent,
  size = 16,
  className = '',
}: DeckProgressPieProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = size / 2;
  const strokeW = Math.max(1.6, size * 0.12);
  const innerR = r - strokeW / 2;

  if (clamped >= 100) {
    return (
      <motion.svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className={`shrink-0 ${className}`}
        aria-hidden="true"
        initial={{ scale: 0.85 }}
        animate={{ scale: 1 }}
        transition={T3_PILL_SPRING}
      >
        <circle cx={r} cy={r} r={r - 0.5} fill="var(--accent)" />
        <motion.polyline
          points={`${size * 0.28},${size * 0.52} ${size * 0.44},${size * 0.68} ${size * 0.74},${size * 0.34}`}
          fill="none"
          stroke="var(--accent-text)"
          strokeWidth={Math.max(1.5, size * 0.13)}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.28, ease: T3_EASE }}
        />
      </motion.svg>
    );
  }

  // Use a thick centered stroke inside the ring to animate wedge smoothly from 0% to 99%
  const wedgeRadius = Math.max(0.5, (r - 1.1) / 2);
  const wedgeCircumference = 2 * Math.PI * wedgeRadius;
  const dashOffset = wedgeCircumference * (1 - clamped / 100);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle
        cx={r}
        cy={r}
        r={innerR}
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth={clamped === 0 ? strokeW : Math.max(1.2, size * 0.1)}
      />
      {clamped > 0 && (
        <motion.circle
          cx={r}
          cy={r}
          r={wedgeRadius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={wedgeRadius * 2}
          strokeDasharray={wedgeCircumference}
          initial={{ strokeDashoffset: wedgeCircumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.42, ease: T3_EASE }}
          transform={`rotate(-90 ${r} ${r})`}
        />
      )}
    </svg>
  );
}
