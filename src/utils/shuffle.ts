import type {
  EssayQuestion,
  FlashcardItem,
  McqQuestion,
  OptionKey,
  ShortAnswerQuestion,
  StatementKey,
  TrueFalseQuestion,
} from '../types';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];
const STATEMENT_KEYS: StatementKey[] = ['a', 'b', 'c', 'd'];
const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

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

type ShortItemStyle = 'parenNum' | 'dotNum' | 'parenAlpha' | 'romanDot';

interface ParsedShortItemBlock {
  style: ShortItemStyle;
  startLine: number;
  endLine: number;
  items: { oldLabel: string; body: string }[];
}

function parseShortAnswerItemBlock(lines: string[]): ParsedShortItemBlock | null {
  const patterns: { style: ShortItemStyle; regex: RegExp; expectedAt: (idx: number) => string }[] = [
    {
      style: 'parenNum',
      regex: /^\s*\((\d+)\)\s+(.+)$/,
      expectedAt: (i) => String(i + 1),
    },
    {
      style: 'dotNum',
      regex: /^\s*(\d+)\.\s+(.+)$/,
      expectedAt: (i) => String(i + 1),
    },
    {
      style: 'parenAlpha',
      regex: /^\s*\(([a-h])\)\s+(.+)$/,
      expectedAt: (i) => String.fromCharCode(97 + i),
    },
    {
      style: 'romanDot',
      regex: /^\s*(I{1,3}|IV|VI{0,3}|V)\.\s+(.+)$/,
      expectedAt: (i) => ROMAN_NUMERALS[i] ?? '',
    },
  ];

  for (const { style, regex, expectedAt } of patterns) {
    for (let i = 0; i < lines.length; i++) {
      const firstMatch = lines[i].match(regex);
      if (!firstMatch || firstMatch[1] !== expectedAt(0)) continue;

      const items: { oldLabel: string; body: string }[] = [
        { oldLabel: firstMatch[1], body: firstMatch[2] },
      ];
      let j = i + 1;
      while (j < lines.length) {
        const nextMatch = lines[j].match(regex);
        if (!nextMatch || nextMatch[1] !== expectedAt(items.length)) break;
        items.push({ oldLabel: nextMatch[1], body: nextMatch[2] });
        j++;
      }

      if (items.length >= 2) {
        return { style, startLine: i, endLine: j - 1, items };
      }
    }
  }

  return null;
}

function formatShortItem(style: ShortItemStyle, label: string, body: string): string {
  switch (style) {
    case 'parenNum':
      return `(${label}) ${body}`;
    case 'dotNum':
      return `${label}. ${body}`;
    case 'parenAlpha':
      return `(${label}) ${body}`;
    case 'romanDot':
      return `${label}. ${body}`;
  }
}

function remapDigitSequence(text: string, oldToNew: Record<string, string>): string {
  return text.replace(/[1-9]/g, (d) => oldToNew[d] ?? d);
}

function sortNumericListString(raw: string): string {
  const nums = raw.match(/[1-9]/g);
  if (!nums || nums.length <= 1) return raw;
  const sorted = [...nums].sort((a, b) => Number(a) - Number(b));
  let idx = 0;
  return raw.replace(/[1-9]/g, () => sorted[idx++] ?? '');
}

function remapExplanationLabels(
  text: string | undefined,
  style: ShortItemStyle,
  oldToNew: Record<string, string>,
  oldCompactAns?: string,
  newCompactAns?: string
): string | undefined {
  if (!text) return text;
  let out = text;

  if (oldCompactAns && newCompactAns) {
    const escapedOld = oldCompactAns.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escapedOld}\\b`, 'g'), newCompactAns);
  }

  if (style === 'parenNum' || style === 'dotNum') {
    // Remap parenthesized item numbers like (1), (2)
    out = out.replace(/\((\d+)\)/g, (full, num) =>
      oldToNew[num] ? `(${oldToNew[num]})` : full
    );
    // Remap lists after Vietnamese keywords like "Ý 2 và 3", "gồm 1 và 4", "nhận định 1, 2"
    out = out.replace(
      /(?<![A-Za-zÀ-ỹ])(ý|nhận định|biện pháp|phát biểu|cơ quan|phản ứng|gồm)\s+([1-9](?:\s*(?:,|và|&|-)\s*[1-9])*)(?!\d)/gi,
      (_full, kw: string, list: string) => {
        const remapped = remapDigitSequence(list, oldToNew);
        const sorted = sortNumericListString(remapped);
        return `${kw} ${sorted}`;
      }
    );
    // Sort adjacent parenthesized lists like "(4), (1) và (3)" -> "(1), (3) và (4)"
    out = out.replace(
      /\(([1-9])\)(?:\s*(?:,|và|&)\s*\(([1-9])\))+/g,
      (segment) => {
        const nums = Array.from(segment.matchAll(/\(([1-9])\)/g), (m) => m[1]).sort(
          (a, b) => Number(a) - Number(b)
        );
        let i = 0;
        return segment.replace(/\(([1-9])\)/g, () => `(${nums[i++]})`);
      }
    );
  } else if (style === 'parenAlpha') {
    out = out.replace(/\(([a-h])\)/g, (full, ch) =>
      oldToNew[ch] ? `(${oldToNew[ch]})` : full
    );
    out = out.replace(
      /\(([a-h])\)(?:\s*(?:,|và|&)\s*\(([a-h])\))+/g,
      (segment) => {
        const chars = Array.from(segment.matchAll(/\(([a-h])\)/g), (m) => m[1]).sort();
        let i = 0;
        return segment.replace(/\(([a-h])\)/g, () => `(${chars[i++]})`);
      }
    );
  } else if (style === 'romanDot') {
    out = out.replace(/\b(VIII|VII|VI|IV|V|III|II|I)\b/g, (full, r) =>
      oldToNew[r] ?? full
    );
    out = out.replace(
      /\b(VIII|VII|VI|IV|V|III|II|I)\b(?:\s*(?:,|và|&)\s*\b(VIII|VII|VI|IV|V|III|II|I)\b)+/g,
      (segment) => {
        const romans = Array.from(
          segment.matchAll(/\b(VIII|VII|VI|IV|V|III|II|I)\b/g),
          (m) => m[1]
        ).sort((a, b) => ROMAN_NUMERALS.indexOf(a) - ROMAN_NUMERALS.indexOf(b));
        let i = 0;
        return segment.replace(/\b(VIII|VII|VI|IV|V|III|II|I)\b/g, () => romans[i++] ?? '');
      }
    );
  }

  return out;
}

/**
 * Safely shuffles numbered/lettered multiline items inside a Short Answer question
 * (such as "Có bao nhiêu biện pháp đúng?" or "Các nhận định nào đúng? (viết theo thứ tự tăng dần)"),
 * remapping `acceptedAnswers`, `hint`, and `explanation` accordingly.
 * Leaves calculation / sequence-order / plain short-answer questions untouched.
 */
export function shuffleShortAnswerItems(q: ShortAnswerQuestion): ShortAnswerQuestion {
  const lines = q.prompt.split('\n');
  const block = parseShortAnswerItemBlock(lines);
  if (!block) return q;

  // Guard: never shuffle if the prompt asks for chronological/logical sequence order
  if (/sắp xếp|trình tự|thứ tự đúng|theo thứ tự từ (trên|ngoài|trước)/i.test(q.prompt)) {
    return q;
  }

  // Guard: never shuffle if any individual item references another item by label
  if (
    block.items.some((it) =>
      /cả\s+\(?[1-9a-h]\)?\s*(,|và|&)|ý trên|ý dưới|phát biểu trên/i.test(it.body)
    )
  ) {
    return q;
  }

  const itemCount = block.items.length;
  const isCountQuestion =
    /bao nhiêu/i.test(q.prompt) &&
    q.acceptedAnswers.every((a) => /^\s*\d+\s*$/.test(a));

  // Detect ascending index-selection answers like ["12", "1, 2", "1,2", "1-2"]
  const primaryDigits = q.acceptedAnswers[0]?.replace(/[^0-9]/g, '') ?? '';
  const isIndexSelectionQuestion =
    !isCountQuestion &&
    (block.style === 'parenNum' || block.style === 'dotNum') &&
    primaryDigits.length >= 2 &&
    primaryDigits.length <= itemCount &&
    new Set(primaryDigits.split('')).size === primaryDigits.length &&
    primaryDigits.split('').every((d) => Number(d) >= 1 && Number(d) <= itemCount) &&
    q.acceptedAnswers.every((a) => a.replace(/[^0-9]/g, '') === primaryDigits) &&
    /thứ tự tăng dần|nhận định nào|biện pháp nào|phát biểu nào|ý nào/i.test(q.prompt);

  if (!isCountQuestion && !isIndexSelectionQuestion) {
    return q;
  }

  const shuffledItems = shuffleArray(block.items);
  const oldToNew: Record<string, string> = {};
  const newLines = [...lines];

  shuffledItems.forEach((item, idx) => {
    const newLabel =
      block.style === 'parenAlpha'
        ? String.fromCharCode(97 + idx)
        : block.style === 'romanDot'
        ? ROMAN_NUMERALS[idx] ?? item.oldLabel
        : String(idx + 1);
    oldToNew[item.oldLabel] = newLabel;
    newLines[block.startLine + idx] = formatShortItem(block.style, newLabel, item.body);
  });

  let nextAcceptedAnswers = q.acceptedAnswers;
  let oldCompact: string | undefined;
  let newCompact: string | undefined;

  if (isIndexSelectionQuestion) {
    oldCompact = primaryDigits;
    const remappedDigits = primaryDigits
      .split('')
      .map((d) => oldToNew[d] ?? d)
      .sort((a, b) => Number(a) - Number(b));
    newCompact = remappedDigits.join('');
    nextAcceptedAnswers = [
      newCompact,
      remappedDigits.join(', '),
      remappedDigits.join(','),
      remappedDigits.join('-'),
    ];
  }

  return {
    ...q,
    prompt: newLines.join('\n'),
    acceptedAnswers: nextAcceptedAnswers,
    hint: remapExplanationLabels(q.hint, block.style, oldToNew, oldCompact, newCompact),
    explanation: remapExplanationLabels(
      q.explanation,
      block.style,
      oldToNew,
      oldCompact,
      newCompact
    ),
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

export function shuffleShortAnswerQuestions(
  questions: readonly ShortAnswerQuestion[]
): ShortAnswerQuestion[] {
  return shuffleArray(questions).map((q) => shuffleShortAnswerItems(q));
}

export function shuffleEssayQuestions(
  questions: readonly EssayQuestion[]
): EssayQuestion[] {
  return shuffleArray(questions);
}

export function shuffleFlashcards(cards: readonly FlashcardItem[]): FlashcardItem[] {
  return shuffleArray(cards);
}
