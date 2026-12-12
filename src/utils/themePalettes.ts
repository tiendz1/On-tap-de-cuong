import type { AccentPresetId } from '../types';

export interface AccentPalette {
  id: Exclude<AccentPresetId, 'custom'>;
  name: string;
  accentLight: string;
  accent2Light: string;
  accentDark: string;
  accent2Dark: string;
  orb1: string;
  orb2: string;
  orb3: string;
}

export const ACCENT_PALETTES: AccentPalette[] = [
  {
    id: 'ocean',
    name: 'Đại dương Prism',
    accentLight: '#2563eb',
    accent2Light: '#7c3aed',
    accentDark: '#38bdf8',
    accent2Dark: '#a78bfa',
    orb1: '#38bdf8',
    orb2: '#818cf8',
    orb3: '#f472b6',
  },
  {
    id: 'aurora',
    name: 'Cực quang Ngọc',
    accentLight: '#059669',
    accent2Light: '#0284c7',
    accentDark: '#2dd4bf',
    accent2Dark: '#38bdf8',
    orb1: '#34d399',
    orb2: '#38bdf8',
    orb3: '#fbbf24',
  },
  {
    id: 'sunset',
    name: 'Hoàng hôn San hô',
    accentLight: '#e11d48',
    accent2Light: '#f97316',
    accentDark: '#fb7185',
    accent2Dark: '#fb923c',
    orb1: '#fb7185',
    orb2: '#fb923c',
    orb3: '#c084fc',
  },
  {
    id: 'iris',
    name: 'Tử đinh hương',
    accentLight: '#7c3aed',
    accent2Light: '#db2777',
    accentDark: '#c084fc',
    accent2Dark: '#f472b6',
    orb1: '#a855f7',
    orb2: '#ec4899',
    orb3: '#38bdf8',
  },
  {
    id: 'citrus',
    name: 'Lục bảo Chanh',
    accentLight: '#0d9488',
    accent2Light: '#65a30d',
    accentDark: '#34d399',
    accent2Dark: '#a3e635',
    orb1: '#2dd4bf',
    orb2: '#a3e635',
    orb3: '#38bdf8',
  },
  {
    id: 'amber',
    name: 'Hổ phách Hồng ngọc',
    accentLight: '#d97706',
    accent2Light: '#e11d48',
    accentDark: '#fbbf24',
    accent2Dark: '#fb7185',
    orb1: '#f59e0b',
    orb2: '#f43f5e',
    orb3: '#38bdf8',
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

function shiftHueAndLightness(hex: string, hueShiftDeg: number, lightenRatio = 0): string {
  const [r0, g0, b0] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r0, g0, b0);
  const min = Math.min(r0, g0, b0);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r0:
        h = ((g0 - b0) / d + (g0 < b0 ? 6 : 0)) / 6;
        break;
      case g0:
        h = ((b0 - r0) / d + 2) / 6;
        break;
      default:
        h = ((r0 - g0) / d + 4) / 6;
    }
  }

  h = (h + hueShiftDeg / 360 + 1) % 1;
  s = Math.min(0.92, Math.max(0.55, s));
  l = Math.min(0.72, Math.max(0.38, l + lightenRatio));

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return rgbToHex(
    hue2rgb(p, q, h + 1 / 3) * 255,
    hue2rgb(p, q, h) * 255,
    hue2rgb(p, q, h - 1 / 3) * 255
  );
}

export function applyThemePalette(
  theme: 'light' | 'dark',
  presetId: AccentPresetId,
  customHex: string
): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);

  let accent = '#2563eb';
  let accent2 = '#7c3aed';
  let orb1 = '#38bdf8';
  let orb2 = '#818cf8';
  let orb3 = '#f472b6';

  if (presetId === 'custom' && /^#[0-9a-f]{6}$/i.test(customHex)) {
    accent = theme === 'dark' ? shiftHueAndLightness(customHex, 0, 0.16) : customHex;
    accent2 = shiftHueAndLightness(accent, 42, theme === 'dark' ? 0.04 : 0);
    orb1 = shiftHueAndLightness(customHex, 0, 0.12);
    orb2 = shiftHueAndLightness(customHex, 52, 0.12);
    orb3 = shiftHueAndLightness(customHex, -48, 0.14);
  } else {
    const found = ACCENT_PALETTES.find((p) => p.id === presetId) || ACCENT_PALETTES[0];
    accent = theme === 'dark' ? found.accentDark : found.accentLight;
    accent2 = theme === 'dark' ? found.accent2Dark : found.accent2Light;
    orb1 = found.orb1;
    orb2 = found.orb2;
    orb3 = found.orb3;
  }

  const [r, g, b] = hexToRgb(accent);
  const [r2, g2, b2] = hexToRgb(accent2);

  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-2', accent2);
  root.style.setProperty('--accent-hover', shiftHueAndLightness(accent, 0, theme === 'dark' ? 0.07 : -0.07));
  root.style.setProperty(
    '--accent-soft',
    theme === 'dark' ? `rgba(${r}, ${g}, ${b}, 0.18)` : `rgba(${r}, ${g}, ${b}, 0.12)`
  );
  root.style.setProperty(
    '--accent-ring',
    `rgba(${r}, ${g}, ${b}, ${theme === 'dark' ? 0.34 : 0.28})`
  );
  root.style.setProperty(
    '--accent-glow',
    `rgba(${r2}, ${g2}, ${b2}, ${theme === 'dark' ? 0.28 : 0.22})`
  );
  root.style.setProperty('--accent-text', theme === 'dark' ? '#071117' : '#ffffff');
  root.style.setProperty('--orb-1', orb1);
  root.style.setProperty('--orb-2', orb2);
  root.style.setProperty('--orb-3', orb3);

  // Sync mobile browser / PWA status bar color with current light/dark surface
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', theme === 'dark' ? '#070c15' : '#eef3fb');
  }
}
