import type {
  EssayIdeaPoint,
  EssayQuestion,
  FlashcardItem,
  McqOption,
  McqQuestion,
  OptionKey,
  ShortAnswerQuestion,
  StatementKey,
  StudyDeck,
  TrueFalseQuestion,
  TrueFalseStatement,
} from '../types';
import { extractAutoKeywords } from './essayGrader';
import { callGeminiJson } from './geminiClient';

let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, workerMod]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

export interface ParsedFileSummary {
  deck: StudyDeck;
  warnings: string[];
  rawText: string;
}

const BOLD_OPEN = '«B»';
const BOLD_CLOSE = '«/B»';

function stripBoldMarkers(str: string | undefined): string {
  return (str || '').replace(/«\/?B»/g, '').trim();
}

function cleanSpaces(str: string | undefined): string {
  return (str || '').replace(/\s+/g, ' ').trim();
}

/**
 * Checks whether the leading option/statement letter (A-D or a-d) sits inside a «B»...«/B» bold span.
 */
function isLeadLetterBold(rawLine: string): boolean {
  let inBold = false;
  for (let i = 0; i < rawLine.length; i++) {
    if (rawLine.startsWith(BOLD_OPEN, i)) {
      inBold = true;
      i += BOLD_OPEN.length - 1;
      continue;
    }
    if (rawLine.startsWith(BOLD_CLOSE, i)) {
      inBold = false;
      i += BOLD_CLOSE.length - 1;
      continue;
    }
    const ch = rawLine[i];
    if (/[A-Da-d]/.test(ch)) {
      return inBold;
    }
  }
  return false;
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Extracts structured text with «B»...«/B» markers for bold spans from a DOCX file.
 */
async function extractDocxWithBold(file: File): Promise<string> {
  const [{ default: mammoth }, buffer] = await Promise.all([
    import('mammoth'),
    file.arrayBuffer(),
  ]);
  const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
  const parser = new DOMParser();
  const doc = parser.parseFromString(result.value, 'text/html');

  const lines: string[] = [];

  function serializeNode(node: Node, insideBold: boolean): string {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = node.textContent || '';
      if (!txt.trim()) return txt;
      return insideBold ? `${BOLD_OPEN}${txt}${BOLD_CLOSE}` : txt;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const isBold = insideBold || tag === 'strong' || tag === 'b';

    if (tag === 'br') return '\n';

    let out = '';
    el.childNodes.forEach((child) => {
      out += serializeNode(child, isBold);
    });
    return out;
  }

  const blockTags = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'tr', 'div']);
  function walkBlocks(node: Node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (blockTags.has(tag)) {
      // Check if it contains nested block tags
      const hasChildBlock = Array.from(el.children).some((c) =>
        blockTags.has(c.tagName.toLowerCase())
      );
      if (hasChildBlock) {
        el.childNodes.forEach(walkBlocks);
      } else {
        const prefix = tag === 'li' ? '- ' : '';
        const text = serializeNode(el, false).trim();
        if (text) lines.push(prefix + text);
      }
    } else {
      el.childNodes.forEach(walkBlocks);
    }
  }

  doc.body.childNodes.forEach(walkBlocks);
  return lines.join('\n');
}

/**
 * Extracts text line-by-line from a PDF file, preserving bold spans via fontName inspection.
 */
async function extractPdfWithBold(file: File): Promise<string> {
  const [pdfjsLib, buffer] = await Promise.all([loadPdfJs(), file.arrayBuffer()]);
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const allLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    // Load font metadata into commonObjs so embedded subset font names (e.g. TimesNewRomanPS-BoldMT) are readable
    try {
      await page.getOperatorList();
    } catch {
      // Fallback to textContent styles if operatorList fails
    }

    const content = await page.getTextContent();
    const styles = (content.styles || {}) as Record<string, { fontFamily?: string }>;

    interface PositionedItem {
      str: string;
      x: number;
      y: number;
      width: number;
      isBold: boolean;
    }

    const boldFontCache = new Map<string, boolean>();
    const isFontBold = (fontKey: string): boolean => {
      if (!fontKey) return false;
      const cached = boldFontCache.get(fontKey);
      if (cached !== undefined) return cached;

      let realName = '';
      try {
        const fontObj = page.commonObjs.get(fontKey) as { name?: string } | undefined;
        if (fontObj && typeof fontObj.name === 'string') {
          realName = fontObj.name.toLowerCase();
        }
      } catch {
        // Font not present in commonObjs
      }

      const keyLower = fontKey.toLowerCase();
      const familyLower = (styles[fontKey]?.fontFamily || '').toLowerCase();
      const combined = `${realName} ${keyLower} ${familyLower}`;
      const bold = /bold|black|heavy|demi|semibold|extrabold|medi|-b\b|bd\b|700|800|900/.test(combined);
      boldFontCache.set(fontKey, bold);
      return bold;
    };

    const items: PositionedItem[] = [];
    for (const rawItem of content.items) {
      if (!('str' in rawItem)) continue;
      const str = rawItem.str;
      if (!str) continue;
      const transform = rawItem.transform as number[];
      const x = transform[4];
      const y = transform[5];
      const width = typeof rawItem.width === 'number' ? rawItem.width : 0;
      items.push({ str, x, y, width, isBold: isFontBold(rawItem.fontName || '') });
    }

    // Group items by similar Y coordinate (tolerance 3.5px)
    items.sort((a, b) => {
      if (Math.abs(a.y - b.y) > 3.5) return b.y - a.y;
      return a.x - b.x;
    });

    const rows: PositionedItem[][] = [];
    for (const item of items) {
      const lastRow = rows[rows.length - 1];
      if (!lastRow || Math.abs(lastRow[0].y - item.y) > 3.5) {
        rows.push([item]);
      } else {
        lastRow.push(item);
      }
    }

    for (const row of rows) {
      row.sort((a, b) => a.x - b.x);
      let line = '';
      for (let i = 0; i < row.length; i++) {
        const it = row[i];
        const prev = row[i - 1];
        if (prev) {
          const gap = it.x - (prev.x + prev.width);
          if (gap > 18) {
            // Column gap (e.g. A. ...     B. ...)
            line += '   ';
          } else if (gap > 2.2 && !line.endsWith(' ') && !it.str.startsWith(' ')) {
            line += ' ';
          }
        }
        const segment = it.isBold && it.str.trim() ? `${BOLD_OPEN}${it.str}${BOLD_CLOSE}` : it.str;
        line += segment;
      }
      const trimmed = line.trim();
      if (trimmed) allLines.push(trimmed);
    }
  }

  return allLines.join('\n');
}

function splitInlineOptions(line: string): string[] {
  const clean = stripBoldMarkers(line);
  // Do not split question prompt lines (e.g. "Câu 16. ... C. Mác ...")
  if (/^(?:câu|cau)\s*\d+/i.test(clean)) return [line];
  // Only split when a line begins with an option A-D and contains another inline option B/C/D
  if (!/^\*?\s*[A-D]\s*[.)]\s*/.test(clean)) return [line];
  // Split on either 2+ spaces OR sentence-ending punctuation + space before a bold/plain B./C./D. option
  // Handles bold closing tags appearing before OR after the period/space (e.g. «B»B.«/B» or «B»B. «/B»)
  const parts = line
    .split(
      /(?:\s{2,}|(?<=[.?!])(?:«\/B»)?\s+)(?=\*?\s*(?:«B»)?\s*[B-D](?:«\/B»)?\s*[.)](?:«\/B»)?\s*)/g
    )
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 1 ? parts : [line];
}

function extractImageDirective(cleanLine: string): { url: string; caption?: string } | null {
  // Markdown image: ![caption](url-or-data-uri)
  const mdMatch = cleanLine.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
  if (mdMatch) {
    return {
      caption: mdMatch[1].trim() || undefined,
      url: mdMatch[2].trim(),
    };
  }
  // Custom directive: [IMG: url] or [ẢNH: url | caption]
  const tagMatch = cleanLine.match(/^\[(?:img|image|ảnh|anh)\s*:\s*([^|\]]+?)(?:\s*\|\s*([^\]]+))?\]$/i);
  if (tagMatch) {
    return {
      url: tagMatch[1].trim(),
      caption: tagMatch[2]?.trim() || undefined,
    };
  }
  return null;
}

function parseMcqSection(lines: string[], warnings: string[]): McqQuestion[] {
  const expanded: string[] = [];
  for (const line of lines) {
    expanded.push(...splitInlineOptions(line));
  }

  const questions: McqQuestion[] = [];
  let current: {
    number: number;
    promptParts: string[];
    options: Array<{ key: OptionKey; raw: string; text: string; isBoldLead: boolean; hasStar: boolean }>;
    explicitAnswer?: OptionKey;
    explanation?: string;
    imageUrl?: string;
    imageCaption?: string;
  } | null = null;

  function flush() {
    if (!current) return;
    if (current.options.length >= 2) {
      let correctKey: OptionKey = current.explicitAnswer || 'A';
      let needsAnswer = false;
      if (!current.explicitAnswer) {
        const starred = current.options.find((o) => o.hasStar);
        const bolded = current.options.filter((o) => o.isBoldLead);
        if (starred) {
          correctKey = starred.key;
        } else if (bolded.length === 1) {
          correctKey = bolded[0].key;
        } else if (bolded.length > 1) {
          // Pick the one with highest bold ratio
          const best = [...bolded].sort((a, b) => b.raw.length - a.raw.length)[0];
          correctKey = best.key;
        } else {
          needsAnswer = true;
          warnings.push(
            `Trắc nghiệm Câu ${current.number}: chưa có đáp án (có thể dùng AI tự động tìm và điền đáp án).`
          );
        }
      }

      const opts: McqOption[] = current.options.map((o) => ({
        key: o.key,
        text: cleanSpaces(o.text),
      }));

      questions.push({
        id: makeId('mcq', current.number),
        number: current.number,
        prompt: cleanSpaces(current.promptParts.join(' ')),
        options: opts,
        correctKey,
        explanation: current.explanation,
        imageUrl: current.imageUrl,
        imageCaption: current.imageCaption,
        needsAnswer,
      });
    }
    current = null;
  }

  for (const rawLine of expanded) {
    const cleanLine = stripBoldMarkers(rawLine);
    if (!cleanLine) continue;

    // Detect image directive inside question
    const imgDir = extractImageDirective(cleanLine);
    if (imgDir && current) {
      current.imageUrl = imgDir.url;
      if (imgDir.caption) current.imageCaption = imgDir.caption;
      continue;
    }

    // Detect explicit answer line: "Đáp án: B" or "Chọn C"
    const ansMatch = cleanLine.match(/^(?:đáp án|dap an|chọn|chon|key)\s*[:.-]?\s*([A-D])\b/i);
    if (ansMatch && current) {
      current.explicitAnswer = ansMatch[1].toUpperCase() as OptionKey;
      continue;
    }

    // Detect explanation line
    const expMatch = cleanLine.match(/^(?:giải thích|giai thich|hướng dẫn)\s*[:.-]?\s*(.+)/i);
    if (expMatch && current) {
      current.explanation = expMatch[1].trim();
      continue;
    }

    // Detect question start: "Câu 1." or "Câu 1:" or "1."
    const qMatch = cleanLine.match(/^(?:câu|cau)\s*(\d+)\s*[:.)\-]?\s*(.*)$/i);
    if (qMatch) {
      flush();
      current = {
        number: Number(qMatch[1]) || questions.length + 1,
        promptParts: qMatch[2] ? [qMatch[2]] : [],
        options: [],
      };
      continue;
    }

    // Detect option A. B. C. D. cleanly on marker-stripped text, then inspect bold lead on rawLine
    const optMatch = cleanLine.match(/^(\*)?\s*([A-D])\s*[.)]\s*(.+)$/);
    if (optMatch && current) {
      const hasStar = Boolean(optMatch[1]);
      const key = optMatch[2] as OptionKey;
      const cleanText = optMatch[3].replace(/^\*\s*/, '').trim();
      const isBoldLead = isLeadLetterBold(rawLine);
      current.options.push({
        key,
        raw: rawLine,
        text: cleanText,
        isBoldLead,
        hasStar,
      });
      continue;
    }

    if (current) {
      if (current.options.length > 0) {
        // Continuation of the last option
        const lastOpt = current.options[current.options.length - 1];
        lastOpt.text += ' ' + cleanLine;
        lastOpt.raw += ' ' + rawLine;
      } else {
        current.promptParts.push(cleanLine);
      }
    }
  }

  flush();
  return questions;
}

function parseTrueFalseSection(lines: string[]): TrueFalseQuestion[] {
  const questions: TrueFalseQuestion[] = [];
  let current: {
    number: number;
    prompt: string;
    passageLines: string[];
    source?: string;
    sourceClosed?: boolean;
    imageUrl?: string;
    imageCaption?: string;
    statements: Array<{ key: StatementKey; text: string; isTrue: boolean; hasExplicitTag: boolean }>;
    explicitMap?: Record<string, boolean>;
  } | null = null;

  function flush() {
    if (!current) return;
    if (current.statements.length > 0) {
      const hasAnySignal =
        Boolean(current.explicitMap) ||
        current.statements.some((s) => s.isTrue || s.hasExplicitTag);
      const stmts: TrueFalseStatement[] = current.statements.map((s) => ({
        key: s.key,
        text: cleanSpaces(s.text),
        isTrue:
          current?.explicitMap && s.key in current.explicitMap
            ? current.explicitMap[s.key]
            : s.isTrue,
      }));
      questions.push({
        id: makeId('tf', current.number),
        number: current.number,
        prompt: current.prompt || 'Đọc đoạn tư liệu sau đây:',
        passage: cleanSpaces(current.passageLines.join(' ')).replace(/^[“"]|[”"]$/g, ''),
        source: current.source,
        imageUrl: current.imageUrl,
        imageCaption: current.imageCaption,
        statements: stmts,
        needsAnswer: !hasAnySignal,
      });
    }
    current = null;
  }

  for (const rawLine of lines) {
    const cleanLine = stripBoldMarkers(rawLine);
    if (!cleanLine) continue;

    const imgDir = extractImageDirective(cleanLine);
    if (imgDir && current) {
      current.imageUrl = imgDir.url;
      if (imgDir.caption) current.imageCaption = imgDir.caption;
      continue;
    }

    // Ignore instruction lines
    if (/^thí sinh trả lời/i.test(cleanLine)) continue;

    // Explicit answer mapping like "Đáp án: Đ-S-Đ-S" or "a) Đ, b) S, c) Đ, d) Đ"
    const ansSeq = cleanLine.match(/^(?:đáp án|dap an|key)\s*[:.-]?\s*([ĐDSđdsTFtf,\s\-/;a-dA-D()]+)$/);
    if (ansSeq && current) {
      const tokens = ansSeq[1].match(/[ĐđSsTtFf]/g);
      if (tokens && tokens.length >= 4) {
        const keys: StatementKey[] = ['a', 'b', 'c', 'd'];
        current.explicitMap = {};
        keys.forEach((k, idx) => {
          const t = tokens[idx].toUpperCase();
          current!.explicitMap![k] = t === 'Đ' || t === 'D' || t === 'T';
        });
      }
      continue;
    }

    const qMatch = cleanLine.match(/^(?:câu|cau)\s*(\d+)\s*[:.)\-]?\s*(.*)$/i);
    if (qMatch) {
      flush();
      current = {
        number: Number(qMatch[1]) || questions.length + 1,
        prompt: qMatch[2] || 'Đọc đoạn tư liệu sau đây:',
        passageLines: [],
        statements: [],
      };
      continue;
    }

    // Statement line: a) ... b) ... c) ... d) ...
    const stmtMatch = cleanLine.match(/^([a-d])\s*\)\s*(.+)$/);
    if (stmtMatch && current) {
      const key = stmtMatch[1].toLowerCase() as StatementKey;
      const isBoldLead = isLeadLetterBold(rawLine);
      let text = stmtMatch[2].trim();
      let isTrue = isBoldLead;

      // Check inline tags like (Đ), [Đúng], (S), [Sai]
      let hasExplicitTag = false;
      const inlineTag = text.match(/\s*[\[(]\s*(đúng|sai|đ|s|true|false)\s*[\])]\s*$/i);
      if (inlineTag) {
        hasExplicitTag = true;
        const v = inlineTag[1].toLowerCase();
        isTrue = v === 'đúng' || v === 'đ' || v === 'true';
        text = text.replace(inlineTag[0], '').trim();
      }

      current.statements.push({ key, text, isTrue, hasExplicitTag });
      continue;
    }

    if (current) {
      if (current.statements.length > 0) {
        current.statements[current.statements.length - 1].text += ' ' + cleanLine;
      } else if (current.source && !current.sourceClosed) {
        // Multi-line source citation continuation
        current.sourceClosed = cleanLine.endsWith(')');
        current.source = `${current.source} ${cleanLine.replace(/\)$/, '')}`.trim();
      } else if (
        cleanLine.startsWith('(') &&
        current.passageLines.length > 0 &&
        /[”".]$/.test(current.passageLines[current.passageLines.length - 1])
      ) {
        current.sourceClosed = cleanLine.endsWith(')');
        current.source = cleanLine.replace(/^\(|\)$/g, '').trim();
      } else {
        current.passageLines.push(cleanLine);
      }
    }
  }

  flush();
  return questions;
}

function parseShortAnswerSection(lines: string[]): ShortAnswerQuestion[] {
  const questions: ShortAnswerQuestion[] = [];
  let current: {
    number: number;
    promptParts: string[];
    answers: string[];
    hint?: string;
    explanation?: string;
    imageUrl?: string;
    imageCaption?: string;
  } | null = null;

  function flush() {
    if (!current) return;
    const prompt = cleanSpaces(current.promptParts.join(' '));
    if (prompt) {
      questions.push({
        id: makeId('sa', current.number),
        number: current.number,
        prompt,
        acceptedAnswers: current.answers.length > 0 ? current.answers : ['(Chưa có đáp án)'],
        hint: current.hint,
        explanation: current.explanation,
        imageUrl: current.imageUrl,
        imageCaption: current.imageCaption,
        needsAnswer: current.answers.length === 0,
      });
    }
    current = null;
  }

  for (const rawLine of lines) {
    const cleanLine = stripBoldMarkers(rawLine);
    if (!cleanLine) continue;

    const imgDir = extractImageDirective(cleanLine);
    if (imgDir && current) {
      current.imageUrl = imgDir.url;
      if (imgDir.caption) current.imageCaption = imgDir.caption;
      continue;
    }

    const qMatch = cleanLine.match(/^(?:câu|cau)\s*(\d+)\s*[:.)\-]?\s*(.*)$/i);
    if (qMatch) {
      flush();
      current = {
        number: Number(qMatch[1]) || questions.length + 1,
        promptParts: qMatch[2] ? [qMatch[2]] : [],
        answers: [],
      };
      continue;
    }

    const ansMatch = cleanLine.match(/^(?:đáp án|dap an|trả lời|tra loi|key)\s*[:.-]?\s*(.+)$/i);
    if (ansMatch && current) {
      const vals = ansMatch[1]
        .split(/[;|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      current.answers.push(...vals);
      continue;
    }

    const hintMatch = cleanLine.match(/^(?:gợi ý|goi y)\s*[:.-]?\s*(.+)$/i);
    if (hintMatch && current) {
      current.hint = hintMatch[1].trim();
      continue;
    }

    if (current) {
      current.promptParts.push(cleanLine);
    }
  }

  flush();
  return questions;
}

function parseEssaySection(lines: string[]): EssayQuestion[] {
  const questions: EssayQuestion[] = [];
  let current: {
    number: number;
    promptParts: string[];
    maxPoints: number;
    answerLines: string[];
    inAnswer: boolean;
    imageUrl?: string;
    imageCaption?: string;
  } | null = null;

  function flush() {
    if (!current) return;
    const prompt = cleanSpaces(current.promptParts.join(' '));
    if (!prompt) {
      current = null;
      return;
    }

    const modelAnswer = current.answerLines.join('\n').trim();
    const ideaPoints: EssayIdeaPoint[] = [];
    let activeSection = '';

    for (const line of current.answerLines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // Subheading like "a) Khái quát..." or "1. Nguyên nhân..."
      if (/^[a-z]\)\s+/i.test(trimmed) || /^\*\s*[a-z]\)/i.test(trimmed)) {
        activeSection = trimmed.replace(/^\*\s*/, '');
        continue;
      }

      if (/^[-•+*]\s*/.test(trimmed)) {
        const cleanIdea = trimmed.replace(/^[-•+*]\s*/, '').trim();
        if (cleanIdea.length >= 8) {
          ideaPoints.push({
            id: makeId('idea', ideaPoints.length + 1),
            section: activeSection || undefined,
            text: cleanIdea,
            keywords: extractAutoKeywords(cleanIdea),
            weight: 1,
          });
        }
      } else if (trimmed.length >= 16) {
        ideaPoints.push({
          id: makeId('idea', ideaPoints.length + 1),
          section: activeSection || undefined,
          text: trimmed,
          keywords: extractAutoKeywords(trimmed),
          weight: 1,
        });
      }
    }

    // Fallback: if no structured points, split modelAnswer by sentences
    if (ideaPoints.length === 0 && modelAnswer) {
      const sentences = modelAnswer
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 12);
      sentences.forEach((s, idx) => {
        ideaPoints.push({
          id: makeId('idea', idx + 1),
          text: s,
          keywords: extractAutoKeywords(s),
          weight: 1,
        });
      });
    }

    questions.push({
      id: makeId('essay', current.number),
      number: current.number,
      prompt,
      maxPoints: current.maxPoints,
      modelAnswer: modelAnswer || '(Chưa có đáp án gợi ý - bạn có thể dùng AI tự động biên soạn)',
      ideaPoints,
      imageUrl: current.imageUrl,
      imageCaption: current.imageCaption,
      needsAnswer: !modelAnswer || ideaPoints.length === 0,
    });

    current = null;
  }

  for (const rawLine of lines) {
    const cleanLine = stripBoldMarkers(rawLine);
    if (!cleanLine || /^[-—–\s]*HẾT[-—–\s]*$/i.test(cleanLine)) continue;

    const imgDir = extractImageDirective(cleanLine);
    if (imgDir && current) {
      current.imageUrl = imgDir.url;
      if (imgDir.caption) current.imageCaption = imgDir.caption;
      continue;
    }

    const qMatch = cleanLine.match(/^(?:câu|cau)\s*(\d+)\s*[:.)\-]?\s*(.*)$/i);
    if (qMatch) {
      flush();
      const rest = qMatch[2];
      const ptsMatch = rest.match(/\((\d+(?:[.,]\d+)?)\s*(?:điểm|diem|đ)\)/i);
      const maxPoints = ptsMatch ? parseFloat(ptsMatch[1].replace(',', '.')) : 2;
      current = {
        number: Number(qMatch[1]) || questions.length + 1,
        promptParts: rest ? [rest] : [],
        maxPoints,
        answerLines: [],
        inAnswer: false,
      };
      continue;
    }

    if (!current) continue;

    // Detect transition from question prompt to model answer
    if (
      !current.inAnswer &&
      (/^[a-z]\)\s+/i.test(cleanLine) ||
        /^[-•+*]\s*\S/.test(cleanLine) ||
        /^(?:gợi ý|hướng dẫn|trả lời|đáp án)/i.test(cleanLine))
    ) {
      current.inAnswer = true;
      if (/^(?:gợi ý|hướng dẫn|trả lời|đáp án)\s*[:.-]?\s*$/i.test(cleanLine)) {
        continue;
      }
    }

    if (current.inAnswer) {
      // Merge wrapped continuation lines into the previous bullet if this line doesn't start a new section/bullet
      if (
        current.answerLines.length > 0 &&
        !/^[-•+*]\s*/.test(cleanLine) &&
        !/^[a-z]\)\s+/i.test(cleanLine)
      ) {
        current.answerLines[current.answerLines.length - 1] += ' ' + cleanLine;
      } else {
        current.answerLines.push(cleanLine);
      }
    } else {
      current.promptParts.push(cleanLine);
      const ptsMatch = cleanLine.match(/\((\d+(?:[.,]\d+)?)\s*(?:điểm|diem|đ)\)/i);
      if (ptsMatch) {
        current.maxPoints = parseFloat(ptsMatch[1].replace(',', '.'));
      }
    }
  }

  flush();
  return questions;
}

export function generateFlashcardsFromDeck(deck: Pick<StudyDeck, 'mcq' | 'shortAnswer' | 'essay'>): FlashcardItem[] {
  const cards: FlashcardItem[] = [];

  deck.mcq.slice(0, 20).forEach((q, idx) => {
    const correctOpt = q.options.find((o) => o.key === q.correctKey);
    if (correctOpt) {
      cards.push({
        id: makeId('fc-mcq', idx + 1),
        front: q.prompt,
        back: `${correctOpt.key}. ${correctOpt.text}${q.explanation ? `\n\nGiải thích: ${q.explanation}` : ''}`,
        tag: 'Trắc nghiệm',
      });
    }
  });

  deck.shortAnswer.forEach((q, idx) => {
    cards.push({
      id: makeId('fc-sa', idx + 1),
      front: q.prompt,
      back: q.acceptedAnswers.join(' / '),
      tag: 'Trả lời ngắn',
    });
  });

  deck.essay.forEach((q, idx) => {
    cards.push({
      id: makeId('fc-es', idx + 1),
      front: q.prompt,
      back: q.ideaPoints.map((p) => `• ${p.text}`).join('\n'),
      tag: 'Ý chính tự luận',
    });
  });

  return cards;
}

/**
 * Parses annotated raw text (from DOCX, PDF, TXT, MD, or pasted text) into a complete StudyDeck.
 */
export function parseRawTextToDeck(
  annotatedText: string,
  titleHint: string
): ParsedFileSummary {
  const warnings: string[] = [];
  const rawLines = annotatedText.split(/\r?\n/).map((l) => l.trim());

  const headerLines: string[] = [];
  const mcqLines: string[] = [];
  const tfLines: string[] = [];
  const saLines: string[] = [];
  const essayLines: string[] = [];

  type Bucket = 'header' | 'mcq' | 'tf' | 'sa' | 'essay';
  let bucket: Bucket = 'header';

  for (const line of rawLines) {
    const clean = stripBoldMarkers(line);
    if (!clean) continue;

    // Detect section headings (e.g. "PHẦN I...", "I. TRẮC NGHIỆM", "## Tự luận")
    if (
      /^(?:phần|phan)\s*[ivx\d]+/i.test(clean) ||
      /^[ivx]+\.\s*(?:câu\s*)?(?:trắc nghiệm|đúng|trả lời ngắn|tự luận)/i.test(clean) ||
      /^#{1,3}\s+/.test(clean)
    ) {
      const lower = clean.toLowerCase();
      if (/đúng\s*[-/]?\s*sai|dung\s*[-/]?\s*sai|true\s*\/?\s*false/.test(lower)) {
        bucket = 'tf';
        continue;
      }
      if (/trả lời ngắn|tra loi ngan|short\s*answer|điền khuyết|dien khuyet/.test(lower)) {
        bucket = 'sa';
        continue;
      }
      if (/tự luận|tu luan|essay/.test(lower)) {
        bucket = 'essay';
        continue;
      }
      if (/trắc nghiệm|trac nghiem|nhiều phương án|multiple choice/.test(lower)) {
        bucket = 'mcq';
        continue;
      }
    }

    // If still in header and we hit "Câu 1.", guess MCQ by default
    if (bucket === 'header' && /^(?:câu|cau)\s*1\b/i.test(clean)) {
      bucket = 'mcq';
    }

    if (bucket === 'header') headerLines.push(clean);
    else if (bucket === 'mcq') mcqLines.push(line);
    else if (bucket === 'tf') tfLines.push(line);
    else if (bucket === 'sa') saLines.push(line);
    else if (bucket === 'essay') essayLines.push(line);
  }

  const mcq = parseMcqSection(mcqLines, warnings);
  const trueFalse = parseTrueFalseSection(tfLines);
  const shortAnswer = parseShortAnswerSection(saLines);
  const essay = parseEssaySection(essayLines);

  // Extract metadata from headerLines
  const headerJoined = headerLines.join(' | ');
  const subjectMatch = headerJoined.match(/môn\s*[:.-]?\s*([^|(\n]+)/i);
  const scopeMatch = headerJoined.match(/phạm vi[^:]*[:.-]?\s*([^|\n)]+)/i);

  const deckTitle =
    headerLines.find((l) => /đề cương|ôn tập|kiểm tra|bài tập/i.test(l)) ||
    titleHint.replace(/\.[^.]+$/, '') ||
    'Đề cương mới';

  const now = new Date().toISOString();
  const deck: StudyDeck = {
    id: makeId('deck', 1),
    title: cleanSpaces(deckTitle).slice(0, 90),
    subject: subjectMatch ? cleanSpaces(subjectMatch[1]) : 'Tổng hợp',
    scope: scopeMatch ? cleanSpaces(scopeMatch[1]) : undefined,
    createdAt: now,
    updatedAt: now,
    mcq,
    trueFalse,
    shortAnswer,
    essay,
    flashcards: generateFlashcardsFromDeck({ mcq, shortAnswer, essay }),
    summaryNotes: stripBoldMarkers(annotatedText),
  };

  if (mcq.length === 0 && trueFalse.length === 0 && shortAnswer.length === 0 && essay.length === 0) {
    warnings.push(
      'Không phát hiện cấu trúc "Câu 1 / A. B. C. D." chuẩn. Nội dung đã được lưu vào phần Tài liệu đề cương; bạn có thể dùng tính năng "Tạo câu hỏi bằng AI" hoặc thêm câu hỏi thủ công.'
    );
  }

  return {
    deck,
    warnings,
    rawText: stripBoldMarkers(annotatedText),
  };
}

export function boldMarkersToMarkdown(annotated: string): string {
  return (annotated || '')
    .replace(/«B»/g, '**')
    .replace(/«\/B»/g, '**')
    .replace(/\*\*\s*\*\*/g, ' ');
}

export async function extractAnnotatedTextFromFile(
  file: File
): Promise<{ kind: 'json'; deck: StudyDeck; rawText: string } | { kind: 'text'; annotatedText: string }> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'json') {
    const text = await file.text();
    const parsed = JSON.parse(text) as StudyDeck;
    if (!parsed || typeof parsed.title !== 'string') {
      throw new Error('File JSON không đúng định dạng bộ đề cương.');
    }
    const normalizedDeck: StudyDeck = {
      ...parsed,
      id: parsed.id || makeId('deck', 1),
      mcq: Array.isArray(parsed.mcq) ? parsed.mcq : [],
      trueFalse: Array.isArray(parsed.trueFalse) ? parsed.trueFalse : [],
      shortAnswer: Array.isArray(parsed.shortAnswer) ? parsed.shortAnswer : [],
      essay: Array.isArray(parsed.essay) ? parsed.essay : [],
      flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
      updatedAt: new Date().toISOString(),
    };
    return { kind: 'json', deck: normalizedDeck, rawText: text };
  }

  if (ext === 'docx') {
    return { kind: 'text', annotatedText: await extractDocxWithBold(file) };
  }

  if (ext === 'pdf') {
    return { kind: 'text', annotatedText: await extractPdfWithBold(file) };
  }

  if (ext === 'txt' || ext === 'md' || ext === 'markdown') {
    const text = await file.text();
    const annotated = text.replace(/\*\*(.+?)\*\*/g, `${BOLD_OPEN}$1${BOLD_CLOSE}`);
    return { kind: 'text', annotatedText: annotated };
  }

  throw new Error(
    `Định dạng ".${ext}" chưa được hỗ trợ. Vui lòng tải file .pdf, .docx, .txt, .md hoặc .json.`
  );
}

export async function parseUploadedFile(file: File): Promise<ParsedFileSummary> {
  const extracted = await extractAnnotatedTextFromFile(file);
  if (extracted.kind === 'json') {
    return {
      deck: extracted.deck,
      warnings: [],
      rawText: extracted.rawText,
    };
  }
  return parseRawTextToDeck(extracted.annotatedText, file.name);
}

/**
 * Optional BYOK Gemini extractor: turns unstructured lecture notes or messy files into a structured StudyDeck.
 */
export async function generateDeckWithGemini(
  apiKey: string,
  model: string,
  rawText: string,
  titleHint: string
): Promise<StudyDeck> {
  const truncated = rawText.slice(0, 26000);
  const prompt = `Bạn là trợ lí số hóa đề cương THPT tại Việt Nam.
QUY TẮC BẮT BUỘC:
- GIỮ NGUYÊN 100% NGUYÊN VĂN mọi câu hỏi, phương án A/B/C/D, đoạn tư liệu, mệnh đề a/b/c/d và các ý gợi ý tự luận có trong tài liệu gốc.
- KHÔNG sửa ý, KHÔNG viết lại câu, KHÔNG tự ý thêm bớt câu hỏi hay ý mới không có trong tài liệu.
- CHỈ bổ sung đáp án (correctKey / isTrue / acceptedAnswers / modelAnswer) cho những câu trong tài liệu bị thiếu đáp án. Nếu phần nào không có trong tài liệu (ví dụ không có Trả lời ngắn), hãy để mảng rỗng [].

NỘI DUNG TÀI LIỆU:
${truncated}

Hãy trả về CHỈ 1 đối tượng JSON hợp lệ theo cấu trúc:
{
  "title": "Tên đề cương ngắn gọn",
  "subject": "Tên môn học",
  "scope": "Phạm vi kiến thức",
  "mcq": [
    {
      "number": 1,
      "prompt": "Câu hỏi...",
      "options": [{"key":"A","text":"..."},{"key":"B","text":"..."},{"key":"C","text":"..."},{"key":"D","text":"..."}],
      "correctKey": "A",
      "explanation": "Giải thích ngắn"
    }
  ],
  "trueFalse": [
    {
      "number": 1,
      "prompt": "Đọc đoạn tư liệu sau đây:",
      "passage": "Nội dung đoạn tư liệu...",
      "source": "Nguồn (nếu có)",
      "statements": [
        {"key":"a","text":"...","isTrue":true,"explanation":"..."},
        {"key":"b","text":"...","isTrue":false,"explanation":"..."},
        {"key":"c","text":"...","isTrue":true,"explanation":"..."},
        {"key":"d","text":"...","isTrue":false,"explanation":"..."}
      ]
    }
  ],
  "shortAnswer": [
    {
      "number": 1,
      "prompt": "Câu hỏi trả lời ngắn...",
      "acceptedAnswers": ["đáp án 1", "biến thể 2"],
      "hint": "Gợi ý ngắn",
      "explanation": "Giải thích"
    }
  ],
  "essay": [
    {
      "number": 1,
      "prompt": "Đề bài tự luận...",
      "maxPoints": 2,
      "modelAnswer": "Bài mẫu đầy đủ...",
      "ideaPoints": [
        {"section": "a) ...", "text": "Ý chính 1...", "keywords": ["từ khóa 1", "từ khóa 2"], "weight": 1}
      ]
    }
  ]
}`;

  const parsed = await callGeminiJson<{
    title?: string;
    subject?: string;
    scope?: string;
    mcq?: Array<Partial<McqQuestion>>;
    trueFalse?: Array<Partial<TrueFalseQuestion>>;
    shortAnswer?: Array<Partial<ShortAnswerQuestion>>;
    essay?: Array<Partial<EssayQuestion>>;
  }>(apiKey, model, prompt, 0.2);

  const now = new Date().toISOString();
  const mcq: McqQuestion[] = (parsed.mcq || []).map((q: Partial<McqQuestion>, i: number) => ({
    id: makeId('ai-mcq', i + 1),
    number: q.number || i + 1,
    prompt: q.prompt || '',
    options: (q.options || []) as McqOption[],
    correctKey: (q.correctKey || 'A') as OptionKey,
    explanation: q.explanation,
  }));

  const trueFalse: TrueFalseQuestion[] = (parsed.trueFalse || []).map(
    (q: Partial<TrueFalseQuestion>, i: number) => ({
      id: makeId('ai-tf', i + 1),
      number: q.number || i + 1,
      prompt: q.prompt || 'Đọc đoạn tư liệu sau đây:',
      passage: q.passage || '',
      source: q.source,
      statements: (q.statements || []) as TrueFalseStatement[],
    })
  );

  const shortAnswer: ShortAnswerQuestion[] = (parsed.shortAnswer || []).map(
    (q: Partial<ShortAnswerQuestion>, i: number) => ({
      id: makeId('ai-sa', i + 1),
      number: q.number || i + 1,
      prompt: q.prompt || '',
      acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : [],
      hint: q.hint,
      explanation: q.explanation,
    })
  );

  const essay: EssayQuestion[] = (parsed.essay || []).map(
    (q: Partial<EssayQuestion>, i: number) => ({
      id: makeId('ai-es', i + 1),
      number: q.number || i + 1,
      prompt: q.prompt || '',
      maxPoints: Number(q.maxPoints) || 2,
      modelAnswer: q.modelAnswer || '',
      ideaPoints: (q.ideaPoints || []).map((p: Partial<EssayIdeaPoint>, j: number) => ({
        id: makeId('ai-idea', j + 1),
        section: p.section,
        text: p.text || '',
        keywords:
          Array.isArray(p.keywords) && p.keywords.length > 0
            ? p.keywords
            : extractAutoKeywords(p.text || ''),
        weight: Number(p.weight) || 1,
      })),
    })
  );

  return {
    id: makeId('deck-ai', 1),
    title: parsed.title || titleHint || 'Đề cương AI tạo',
    subject: parsed.subject || 'Tổng hợp',
    scope: parsed.scope,
    createdAt: now,
    updatedAt: now,
    mcq,
    trueFalse,
    shortAnswer,
    essay,
    flashcards: generateFlashcardsFromDeck({ mcq, shortAnswer, essay }),
    summaryNotes: rawText,
  };
}
