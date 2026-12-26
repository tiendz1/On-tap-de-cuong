import katex from 'katex';

const MAX_CACHE_ENTRIES = 600;
const katexCache = new Map<string, string>();
const richTextCache = new Map<string, string>();

function cacheSet(map: Map<string, string>, key: string, value: string): void {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
  map.set(key, value);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderKatexSafe(tex: string, displayMode: boolean): string {
  const trimmed = tex.trim();
  const cacheKey = `${displayMode ? 'D:' : 'I:'}${trimmed}`;
  const cached = katexCache.get(cacheKey);
  if (cached !== undefined) return cached;

  let rendered: string;
  try {
    rendered = katex.renderToString(trimmed, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    rendered = escapeHtml(tex);
  }
  cacheSet(katexCache, cacheKey, rendered);
  return rendered;
}

/**
 * Renders plain text with inline ($...$, \(...\)) and display ($$...$$, \[...\])
 * LaTeX math formulas via KaTeX into safe HTML with bounded memoization.
 */
export function renderRichTextToHtml(input: string, preserveNewlines = false): string {
  if (!input) return '';

  const cacheKey = `${preserveNewlines ? '1:' : '0:'}${input}`;
  const cached = richTextCache.get(cacheKey);
  if (cached !== undefined) return cached;

  // Fast path when no math delimiters exist at all
  if (!input.includes('$') && !input.includes('\\(') && !input.includes('\\[')) {
    const escaped = escapeHtml(input);
    const plain = preserveNewlines ? escaped.replace(/\n/g, '<br/>') : escaped;
    cacheSet(richTextCache, cacheKey, plain);
    return plain;
  }

  // Regex matches:
  // 1) $$ ... $$ (display)
  // 2) \[ ... \] (display)
  // 3) \( ... \) (inline)
  // 4) $ ... $ (inline, non-empty, not starting/ending with whitespace, not preceded by \)
  const tokenRegex =
    /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$([^\s$](?:[^$\n]*?[^\s$])?)\$(?!\d)/g;

  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      const plain = escapeHtml(input.slice(lastIndex, match.index));
      out += preserveNewlines ? plain.replace(/\n/g, '<br/>') : plain;
    }

    if (match[1] !== undefined) {
      out += `<span class="math-display">${renderKatexSafe(match[1], true)}</span>`;
    } else if (match[2] !== undefined) {
      out += `<span class="math-display">${renderKatexSafe(match[2], true)}</span>`;
    } else if (match[3] !== undefined) {
      out += renderKatexSafe(match[3], false);
    } else if (match[4] !== undefined) {
      out += renderKatexSafe(match[4], false);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    const tail = escapeHtml(input.slice(lastIndex));
    out += preserveNewlines ? tail.replace(/\n/g, '<br/>') : tail;
  }

  cacheSet(richTextCache, cacheKey, out);
  return out;
}
