import katex from 'katex';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderKatexSafe(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return escapeHtml(tex);
  }
}

/**
 * Renders plain text with inline ($...$, \(...\)) and display ($$...$$, \[...\])
 * LaTeX math formulas via KaTeX into safe HTML.
 */
export function renderRichTextToHtml(input: string, preserveNewlines = false): string {
  if (!input) return '';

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

  return out;
}
