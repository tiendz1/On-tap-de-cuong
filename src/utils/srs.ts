import type { SrsState } from '../types';

export function createInitialSrs(cardId: string): SrsState {
  return {
    cardId,
    interval: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: new Date().toISOString(),
  };
}

/**
 * SM-2 Spaced Repetition rating:
 * quality: 1 (Quên), 3 (Khó), 4 (Nhớ tốt), 5 (Rất dễ)
 */
export function reviewSrsCard(current: SrsState | undefined, cardId: string, quality: 1 | 3 | 4 | 5): SrsState {
  const prev = current || createInitialSrs(cardId);
  let { interval, easeFactor, repetitions } = prev;

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 3;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + interval);

  return {
    cardId,
    interval,
    easeFactor: Number(easeFactor.toFixed(2)),
    repetitions,
    nextReviewAt: nextDate.toISOString(),
  };
}

export function isCardDue(state: SrsState | undefined): boolean {
  if (!state) return true;
  return new Date(state.nextReviewAt).getTime() <= Date.now();
}

/**
 * Official Vietnamese THPT 2025+ True/False scoring scale:
 * 1/4 correct = 0.10đ
 * 2/4 correct = 0.25đ
 * 3/4 correct = 0.50đ
 * 4/4 correct = 1.00đ
 */
export function calculateThptTrueFalseScore(correctStatementsCount: number): number {
  switch (correctStatementsCount) {
    case 1:
      return 0.1;
    case 2:
      return 0.25;
    case 3:
      return 0.5;
    case 4:
      return 1.0;
    default:
      return 0;
  }
}
