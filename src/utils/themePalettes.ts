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
