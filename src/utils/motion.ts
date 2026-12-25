import type { Transition, Variants } from 'framer-motion';

/**
 * Things 3 motion language:
 * Crisp, calm, physical springs with near-zero bounce.
 * Fast enough that repeated study interactions never feel sluggish.
 */

export const T3_EASE = [0.22, 1, 0.36, 1] as const;

export const T3_PILL_SPRING: Transition = {
  type: 'spring',
  stiffness: 480,
  damping: 38,
  mass: 0.8,
};

export const T3_CARD_SPRING: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 34,
  mass: 0.88,
};

export const T3_VIEW_TRANSITION: Transition = {
  duration: 0.14,
  ease: T3_EASE,
};

export const T3_PAGE_MOTION = {
  initial: { opacity: 0, y: 16, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.28,
      ease: T3_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: -10,
    scale: 0.992,
    transition: {
      duration: 0.16,
      ease: [0.4, 0, 1, 1] as const,
    },
  },
};

export const T3_LIST_CONTAINER: Variants = {
  hidden: { opacity: 1 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.032,
      delayChildren: 0.02,
    },
  },
};

export const T3_LIST_ITEM: Variants = {
  hidden: { opacity: 0, y: 7 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.2,
      ease: T3_EASE,
    },
  },
};

export const T3_QUESTION_MOTION = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.18, ease: T3_EASE },
} as const;

export const T3_REVEAL_MOTION = {
  initial: { opacity: 0, y: -4, scale: 0.992 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4, scale: 0.992 },
  transition: { duration: 0.18, ease: T3_EASE },
} as const;
