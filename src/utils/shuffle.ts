import type {
  McqQuestion,
  OptionKey,
  StatementKey,
  TrueFalseQuestion,
} from '../types';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];
const STATEMENT_KEYS: StatementKey[] = ['a', 'b', 'c', 'd'];

/**
 * Pure Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * Checks whether an MCQ question contains position-dependent options
 * such as "Cả A và B đều đúng" or "Tất cả các phương án trên".
 * If so, keep option order intact to avoid breaking letter references.
 */
function hasPositionDependentOption(q: McqQuestion): boolean {
  return q.options.some((opt) =>
    /cả\s+[a-d]\s*(,|và|&)\s*[a-d]|tất cả các (đáp án|phương án|ý|câu)\s+trên|cả\s+(hai|ba|bốn|2|3|4)\s+(đáp án|phương án|ý)\s+trên/i.test(
      opt.text
    )
  );
}

/**
 * Shuffles the options of an MCQ question, re-labels them A/B/C/D in display
 * order, and remaps `correctKey` to the new label of the correct option.
 */
export function shuffleMcqOptions(q: McqQuestion): McqQuestion {
  if (q.options.length <= 1 || hasPositionDependentOption(q)) {
    return q;
  }

  const tagged = q.options.map((opt) => ({
    text: opt.text,
    isCorrect: opt.key === q.correctKey,
  }));

  const shuffled = shuffleArray(tagged);

  let nextCorrectKey: OptionKey = q.correctKey;
  const nextOptions = shuffled.map((item, idx) => {
    const key = OPTION_KEYS[idx] ?? q.options[idx]?.key ?? 'A';
    if (item.isCorrect) {
      nextCorrectKey = key;
    }
    return { key, text: item.text };
  });

  return {
    ...q,
    options: nextOptions,
    correctKey: nextCorrectKey,
  };
}

/**
 * Shuffles the 4 statements of a True/False question and re-labels them
 * a/b/c/d in display order while preserving each statement's `isTrue` and
 * `explanation`.
 */
export function shuffleTrueFalseStatements(q: TrueFalseQuestion): TrueFalseQuestion {
  if (q.statements.length <= 1) {
    return q;
  }

  const shuffled = shuffleArray(q.statements);
  const nextStatements = shuffled.map((stmt, idx) => ({
    ...stmt,
    key: STATEMENT_KEYS[idx] ?? stmt.key,
  }));

  return {
    ...q,
    statements: nextStatements,
  };
}

export function shuffleMcqQuestions(questions: readonly McqQuestion[]): McqQuestion[] {
  return shuffleArray(questions).map((q) => shuffleMcqOptions(q));
}

export function shuffleTrueFalseQuestions(
  questions: readonly TrueFalseQuestion[]
): TrueFalseQuestion[] {
  return shuffleArray(questions).map((q) => shuffleTrueFalseStatements(q));
}
