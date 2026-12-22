import type { BackdropPresetId } from '../types';

export interface BackdropThemeConfig {
  id: BackdropPresetId;
  name: string;
  preview: string;
  mode: 'emoji' | 'symbol' | 'mixed' | 'code' | 'hacker' | 'matrix' | 'geometry' | 'none';
  direction: 'down' | 'up';
  tokens: string[];
}

export const MATRIX_CODE_GLYPHS =
  '0101011001{}<>/;=+-*$#@%λΩABCDEF0123456789ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ';

export const BACKDROP_THEMES: BackdropThemeConfig[] = [
  {
    id: 'christmas',
    name: 'Giáng sinh',
    preview: '❄️',
    mode: 'emoji',
    direction: 'down',
    tokens: ['❄️', '🎄', '⭐', '🎁', '🔔', '⛄', '✨'],
  },
  {
    id: 'math',
    name: 'Toán học',
    preview: 'π',
    mode: 'symbol',
    direction: 'up',
    tokens: ['π', '∑', '∫', '√', '∞', 'Δ', '±', 'α', 'θ', '≠', '≤'],
  },
  {
    id: 'chemistry',
    name: 'Hóa học',
    preview: '⚗️',
    mode: 'mixed',
    direction: 'up',
    tokens: ['H₂O', 'CO₂', 'O₂', 'pH', '⚗️', '🧪', '⚛️', 'C₆H₆', 'NaCl'],
  },
  {
    id: 'physics',
    name: 'Vật lí',
    preview: '⚡',
    mode: 'mixed',
    direction: 'up',
    tokens: ['λ', 'ω', 'Ω', 'E=mc²', '⚡', '⚛️', '🧲', 'F=ma', 'Δt'],
  },
  {
    id: 'informatics',
    name: 'Tin học',
    preview: '</>',
    mode: 'code',
    direction: 'up',
    tokens: ['</>', '{}', '01', 'O(n)', 'if()', 'for', 'SQL', 'API', 'CPU', '💻', '⌨️', '⚙️'],
  },
  {
    id: 'hacker',
    name: 'Hacker',
    preview: '>_',
    mode: 'hacker',
    direction: 'up',
    tokens: ['>_', '0xFF', 'root@', 'sudo', 'SSH', '1010', 'SHA256', '404', 'ACK', '👾', '🔐', '🛡️'],
  },
  {
    id: 'matrix',
    name: 'Code rơi',
    preview: '01',
    mode: 'matrix',
    direction: 'down',
    tokens: ['0', '1', '{', '}', '<', '>', '/', ';', '=', 'λ'],
  },
  {
    id: 'starlight',
    name: 'Vũ trụ',
    preview: '✨',
    mode: 'emoji',
    direction: 'up',
    tokens: ['✨', '🌙', '⭐', '🪐', '☄️', '🌌'],
  },
  {
    id: 'love',
    name: 'Tình yêu',
    preview: '💖',
    mode: 'emoji',
    direction: 'up',
    tokens: ['❤️', '💖', '💕', '🌸', '✨', '💌', '🦋'],
  },
  {
    id: 'geometry',
    name: 'Hình học',
    preview: '◇',
    mode: 'geometry',
    direction: 'up',
    tokens: [],
  },
  {
    id: 'none',
    name: 'Tắt hạt nền',
    preview: '○',
    mode: 'none',
    direction: 'up',
    tokens: [],
  },
];

export const QUICK_IPHONE_EMOJIS = [
  '❄️', '🎄', '⭐', '🎁', '❤️', '💖', '🌸', '🦋',
  '✨', '🌙', '🔥', '⚡', '🧪', '⚛️', '💻', '⌨️',
  '👾', '🔐', '📚', '🎓', '🍀', '🎵', '☕', '🐱',
  '🚀', '🏆', '💎', '🌈', '🛡️', '⚙️', '🧠', '🎯',
];

/**
 * Safely splits user-entered iPhone emojis / custom symbols into individual
 * Unicode grapheme clusters (preserving ZWJ sequences and variation selectors).
 */
export function splitCustomBackdropTokens(raw: string): string[] {
  const cleaned = (raw || '').trim();
  if (!cleaned) return ['✨', '⭐', '❄️'];

  // If user typed space-separated tokens (like "H2O CO2 ⚡"), split by spaces first,
  // and further split any multi-emoji contiguous runs by grapheme cluster.
  const out: string[] = [];
  const hasSegmenter =
    typeof Intl !== 'undefined' &&
    typeof (Intl as unknown as { Segmenter?: unknown }).Segmenter === 'function';

  const parts = cleaned.split(/\s+/).filter(Boolean);
  for (const part of parts) {
    // Keep short ASCII/math formulas like "H2O", "E=mc²", "π" together
    if (/^[A-Za-z0-9²³₀-₉=+\-*/.^()]{1,6}$/.test(part)) {
      out.push(part);
      continue;
    }
    if (hasSegmenter) {
      const SegmenterCtor = (
        Intl as unknown as {
          Segmenter: new (
            locale: string,
            opts: { granularity: 'grapheme' }
          ) => { segment: (s: string) => Iterable<{ segment: string }> };
        }
      ).Segmenter;
      const seg = new SegmenterCtor('vi', { granularity: 'grapheme' });
      for (const { segment } of seg.segment(part)) {
        if (segment.trim()) out.push(segment);
      }
    } else {
      for (const ch of Array.from(part)) {
        if (ch.trim()) out.push(ch);
      }
    }
  }

  return out.length > 0 ? out.slice(0, 24) : ['✨', '⭐'];
}

export function resolveBackdropConfig(
  preset: BackdropPresetId,
  customIcons: string
): BackdropThemeConfig {
  if (preset === 'custom') {
    const tokens = splitCustomBackdropTokens(customIcons);
    const hasSnow = tokens.some((t) => t.includes('❄') || t.includes('☃') || t.includes('⛄'));
    return {
      id: 'custom',
      name: 'Tự chọn icon',
      preview: tokens[0] || '✨',
      mode: 'emoji',
      direction: hasSnow ? 'down' : 'up',
      tokens,
    };
  }
  return BACKDROP_THEMES.find((t) => t.id === preset) || BACKDROP_THEMES[1];
}
