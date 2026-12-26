import type { AccentPresetId } from '../types';

export interface AccentPalette {
  id: Exclude<AccentPresetId, 'custom'>;
  name: string;
  accentLight: string;
  accentDark: string;
}

export const ACCENT_PALETTES: AccentPalette[] = [
  {
    id: 'ocean',
    name: 'Xanh Things',
    accentLight: '#2f74ea',
    accentDark: '#6aa3fb',
  },
  {
    id: 'aurora',
    name: 'Ngọc Lục bảo',
    accentLight: '#047857',
    accentDark: '#34d399',
  },
  {
    id: 'sunset',
    name: 'Đỏ Đô Ruby',
    accentLight: '#be123c',
    accentDark: '#fb7185',
  },
  {
    id: 'iris',
    name: 'Tím Thạch anh',
    accentLight: '#6d28d9',
    accentDark: '#a78bfa',
  },
  {
    id: 'citrus',
    name: 'Xanh Cổ vịt',
    accentLight: '#0f766e',
    accentDark: '#2dd4bf',
  },
  {
    id: 'amber',
    name: 'Hổ phách',
    accentLight: '#b45309',
    accentDark: '#fbbf24',
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Mixes color A toward color B by weight `ratio` (0..1) to produce clean opaque solid tints.
 */
function mixSolidHex(hexA: string, hexB: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(
    r1 + (r2 - r1) * ratio,
    g1 + (g2 - g1) * ratio,
    b1 + (b2 - b1) * ratio
  );
}

/**
 * Computes WCAG relative luminance to pick crisp light/dark text on solid accent buttons.
 */
function pickContrastText(hex: string): string {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.34 ? '#0f172a' : '#ffffff';
}

export function applyThemePalette(
  theme: 'light' | 'dark',
  presetId: AccentPresetId,
  customHex: string
): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);

  let accent = '#2f74ea';

  if (presetId === 'custom' && /^#[0-9a-f]{6}$/i.test(customHex)) {
    accent = theme === 'dark' ? mixSolidHex(customHex, '#ffffff', 0.24) : customHex;
  } else {
    const found = ACCENT_PALETTES.find((p) => p.id === presetId) || ACCENT_PALETTES[0];
    accent = theme === 'dark' ? found.accentDark : found.accentLight;
  }

  const [r, g, b] = hexToRgb(accent);
  const accentHover =
    theme === 'dark'
      ? mixSolidHex(accent, '#ffffff', 0.14)
      : mixSolidHex(accent, '#000000', 0.12);

  const accentDeep =
    theme === 'dark'
      ? mixSolidHex(accent, '#000000', 0.28)
      : mixSolidHex(accent, '#000000', 0.18);

  const accentSoft =
    theme === 'dark'
      ? mixSolidHex('#1d2129', accent, 0.16)
      : mixSolidHex('#ffffff', accent, 0.09);

  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-hover', accentHover);
  root.style.setProperty('--accent-deep', accentDeep);
  root.style.setProperty('--accent-soft', accentSoft);
  root.style.setProperty(
    '--accent-ring',
    `rgba(${r}, ${g}, ${b}, ${theme === 'dark' ? 0.26 : 0.18})`
  );
  root.style.setProperty('--accent-text', pickContrastText(accent));

  // Sync mobile browser / PWA status bar color with solid Things 3 canvas
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', theme === 'dark' ? '#171a20' : '#ffffff');
  }
}

export function clampCardBlurStrength(value?: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 55;
  return Math.max(10, Math.min(100, Math.round(value)));
}

/**
 * Applies dynamic frosted-glass CSS tokens driven by the user's blur intensity (10..100).
 * Higher intensity increases blur radius + saturation and makes card surfaces subtly more translucent.
 */
export function applyCardBlurStyle(
  enabled: boolean,
  strength: number,
  theme: 'light' | 'dark'
): void {
  const root = document.documentElement;
  root.setAttribute('data-card-blur', enabled ? 'true' : 'false');

  const s = clampCardBlurStrength(strength);
  const t = (s - 10) / 90; // 0..1

  // Calibrated optical frosted glass:
  // Keeps blur radius in the optical sweet spot (2.5px..11.5px) so fine Matrix glyphs,
  // snowflakes, and emojis stay clearly visible as luminous frosted halos behind every card!
  const cardBlurPx = Math.round((2.5 + t * 9) * 10) / 10; // 2.5px .. 11.5px (7px at 55%)
  const popoverBlurPx = Math.round((6 + t * 12) * 10) / 10; // 6px .. 18px
  const examBlurPx = Math.round((7 + t * 11) * 10) / 10; // 7px .. 18px

  const cardSat = Math.round(155 + t * 95); // 155% .. 250%
  const popoverSat = Math.round(145 + t * 75); // 145% .. 220%
  const cardBright =
    theme === 'dark'
      ? Math.round((1.08 + t * 0.16) * 100) / 100 // 1.08 .. 1.24
      : Math.round((1.02 + t * 0.05) * 100) / 100; // 1.02 .. 1.07

  // Crisp see-through glass translucency (higher strength = clearer frosted glass sheen + deeper blur)
  const cardAlpha =
    theme === 'dark' ? Math.round(40 - t * 24) : Math.round(54 - t * 28); // dark: 40%..16% (28% at 55%), light: 54%..26% (40% at 55%)
  const cardHoverAlpha = Math.min(72, cardAlpha + 10);
  const sidebarAlpha =
    theme === 'dark' ? Math.round(78 - t * 22) : Math.round(84 - t * 20); // dark: 78%..56%, light: 84%..64%
  const popoverAlpha =
    theme === 'dark' ? Math.round(72 - t * 24) : Math.round(80 - t * 22); // readable menus
  const examAlpha =
    theme === 'dark' ? Math.round(82 - t * 18) : Math.round(86 - t * 18);

  root.style.setProperty('--card-blur-px', `${cardBlurPx}px`);
  root.style.setProperty('--popover-blur-px', `${popoverBlurPx}px`);
  root.style.setProperty('--exam-blur-px', `${examBlurPx}px`);
  root.style.setProperty('--card-glass-sat', `${cardSat}%`);
  root.style.setProperty('--popover-glass-sat', `${popoverSat}%`);
  root.style.setProperty('--card-glass-bright', String(cardBright));
  root.style.setProperty('--card-glass-alpha', `${cardAlpha}%`);
  root.style.setProperty('--card-hover-alpha', `${cardHoverAlpha}%`);
  root.style.setProperty('--sidebar-glass-alpha', `${sidebarAlpha}%`);
  root.style.setProperty('--popover-glass-alpha', `${popoverAlpha}%`);
  root.style.setProperty('--exam-glass-alpha', `${examAlpha}%`);
}
