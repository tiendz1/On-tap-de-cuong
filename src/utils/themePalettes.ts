import type {
  AccentPresetId,
  CustomThemeConfig,
  CustomThemePalette,
  SurfaceThemeId,
  ThemeMode,
} from '../types';

export interface AccentPalette {
  id: Exclude<AccentPresetId, 'custom'>;
  name: string;
  accentLight: string;
  accentDark: string;
}

export interface SurfacePaletteTokens {
  bgPage: string;
  bgSidebar: string;
  bgSurface: string;
  bgSurfaceElevated: string;
  bgSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  bevel: string;
}

export interface SurfaceTheme {
  id: Exclude<SurfaceThemeId, 'custom'>;
  name: string;
  defaultAccent: Exclude<AccentPresetId, 'custom'>;
  light: SurfacePaletteTokens;
  dark: SurfacePaletteTokens;
}

export type ThemeSlotKey = keyof CustomThemePalette;

export const THEME_COLOR_SLOTS: Array<{
  key: ThemeSlotKey;
  label: string;
  shortLabel: string;
}> = [
  { key: 'bgPage', label: 'Nền trang', shortLabel: 'Nền' },
  { key: 'bgSidebar', label: 'Thanh bên', shortLabel: 'Sidebar' },
  { key: 'bgSurface', label: 'Thẻ nội dung', shortLabel: 'Thẻ' },
  { key: 'bgSubtle', label: 'Nền phụ', shortLabel: 'Nền phụ' },
  { key: 'border', label: 'Đường viền', shortLabel: 'Viền' },
  { key: 'textPrimary', label: 'Chữ chính', shortLabel: 'Chữ' },
  { key: 'textMuted', label: 'Chữ phụ', shortLabel: 'Chữ phụ' },
  { key: 'accent', label: 'Màu nhấn', shortLabel: 'Nhấn' },
];

export interface AppliedPaletteInfo {
  theme: 'light' | 'dark';
  surfaceTheme: SurfaceThemeId;
  accent: string;
  accentInk: string;
  accentText: string;
  contrastOnButton: number;
  contrastOnPage: number;
  adjusted: boolean;
}

export const SURFACE_THEMES: SurfaceTheme[] = [
  {
    id: 'default',
    name: 'Mặc định',
    defaultAccent: 'ocean',
    light: {
      bgPage: '#ffffff',
      bgSidebar: '#f5f6f8',
      bgSurface: '#ffffff',
      bgSurfaceElevated: '#ffffff',
      bgSubtle: '#f2f4f8',
      textPrimary: '#1a1f2b',
      textSecondary: '#4e5768',
      textMuted: '#5f687a',
      border: '#e6e9ef',
      borderStrong: '#cfd5e0',
      bevel: '#dde2eb',
    },
    dark: {
      bgPage: '#171a20',
      bgSidebar: '#1d2129',
      bgSurface: '#20252f',
      bgSurfaceElevated: '#262c38',
      bgSubtle: '#282f3c',
      textPrimary: '#eef1f6',
      textSecondary: '#a8b2c4',
      textMuted: '#8b96aa',
      border: '#2c3442',
      borderStrong: '#3d4759',
      bevel: '#101318',
    },
  },
  {
    id: 'paper',
    name: 'Giấy ấm',
    defaultAccent: 'amber',
    light: {
      bgPage: '#faf6ef',
      bgSidebar: '#f2ece1',
      bgSurface: '#fffdf8',
      bgSurfaceElevated: '#fffdf9',
      bgSubtle: '#f3ede2',
      textPrimary: '#2c251d',
      textSecondary: '#5b5043',
      textMuted: '#6f6253',
      border: '#e6ddd0',
      borderStrong: '#d2c5b3',
      bevel: '#ddd2c2',
    },
    dark: {
      bgPage: '#1c1916',
      bgSidebar: '#231f1b',
      bgSurface: '#27221e',
      bgSurfaceElevated: '#2f2924',
      bgSubtle: '#322b25',
      textPrimary: '#f2ebe2',
      textSecondary: '#bfb3a4',
      textMuted: '#9f9283',
      border: '#38312a',
      borderStrong: '#4c4238',
      bevel: '#12100e',
    },
  },
  {
    id: 'ocean',
    name: 'Đại dương',
    defaultAccent: 'ocean',
    light: {
      bgPage: '#f3f7fc',
      bgSidebar: '#e8f0f9',
      bgSurface: '#fbfdff',
      bgSurfaceElevated: '#fcfdff',
      bgSubtle: '#eaf1fa',
      textPrimary: '#132238',
      textSecondary: '#3f5672',
      textMuted: '#536b88',
      border: '#d6e2f0',
      borderStrong: '#bccde2',
      bevel: '#cbd8e8',
    },
    dark: {
      bgPage: '#101723',
      bgSidebar: '#151e2d',
      bgSurface: '#182233',
      bgSurfaceElevated: '#1f2b40',
      bgSubtle: '#212e45',
      textPrimary: '#eaf1fb',
      textSecondary: '#a3b5cf',
      textMuted: '#869bb8',
      border: '#26344b',
      borderStrong: '#364866',
      bevel: '#0a0f18',
    },
  },
  {
    id: 'forest',
    name: 'Rừng cây',
    defaultAccent: 'aurora',
    light: {
      bgPage: '#f3f8f4',
      bgSidebar: '#e6efe8',
      bgSurface: '#fbfdfb',
      bgSurfaceElevated: '#fcfffc',
      bgSubtle: '#e9f1eb',
      textPrimary: '#17281e',
      textSecondary: '#435b4c',
      textMuted: '#546f5e',
      border: '#d4e2d8',
      borderStrong: '#b9cebE',
      bevel: '#c8d9cd',
    },
    dark: {
      bgPage: '#121a16',
      bgSidebar: '#17221c',
      bgSurface: '#1b2720',
      bgSurfaceElevated: '#213028',
      bgSubtle: '#23342b',
      textPrimary: '#e9f3ec',
      textSecondary: '#a3baac',
      textMuted: '#86a090',
      border: '#28382f',
      borderStrong: '#394f43',
      bevel: '#0b100d',
    },
  },
  {
    id: 'lavender',
    name: 'Oải hương',
    defaultAccent: 'iris',
    light: {
      bgPage: '#f7f5fc',
      bgSidebar: '#ede9f6',
      bgSurface: '#fcfbfe',
      bgSurfaceElevated: '#fdfcff',
      bgSubtle: '#efeaf8',
      textPrimary: '#221c33',
      textSecondary: '#544a6e',
      textMuted: '#675c82',
      border: '#e0d9ee',
      borderStrong: '#cbc0e1',
      bevel: '#d6cde8',
    },
    dark: {
      bgPage: '#181523',
      bgSidebar: '#1f1b2e',
      bgSurface: '#241f35',
      bgSurfaceElevated: '#2c2640',
      bgSubtle: '#2f2945',
      textPrimary: '#f0ecfa',
      textSecondary: '#b4a9cf',
      textMuted: '#968bb4',
      border: '#322b49',
      borderStrong: '#463c63',
      bevel: '#0f0d17',
    },
  },
  {
    id: 'nord',
    name: 'Tuyết Bắc',
    defaultAccent: 'citrus',
    light: {
      bgPage: '#eceff4',
      bgSidebar: '#e2e7ef',
      bgSurface: '#f8fafc',
      bgSurfaceElevated: '#fafbfd',
      bgSubtle: '#e5e9f0',
      textPrimary: '#2e3440',
      textSecondary: '#4c566a',
      textMuted: '#5e687d',
      border: '#d5dce7',
      borderStrong: '#bec7d6',
      bevel: '#ccd3df',
    },
    dark: {
      bgPage: '#1f2530',
      bgSidebar: '#252c39',
      bgSurface: '#2a3140',
      bgSurfaceElevated: '#31394b',
      bgSubtle: '#343d50',
      textPrimary: '#eceff4',
      textSecondary: '#b8c2d4',
      textMuted: '#97a3b8',
      border: '#384154',
      borderStrong: '#4c566a',
      bevel: '#151921',
    },
  },
];

export const ACCENT_PALETTES: AccentPalette[] = [
  {
    id: 'ocean',
    name: 'Xanh Cobalt',
    accentLight: '#2a6ee0',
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

const LIGHT_INK = '#ffffff';
const DARK_INK = '#0f172a';

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function normalizeThemeHex(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toLowerCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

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
  return (
    '#' +
    [clamp(Math.round(r), 0, 255), clamp(Math.round(g), 0, 255), clamp(Math.round(b), 0, 255)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function srgbToLinear(c: number): number {
  const n = c / 255;
  return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const v = clamp(c, 0, 1);
  const s = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return s * 255;
}

interface Oklch {
  l: number;
  c: number;
  h: number;
}

function hexToOklch(hex: string): Oklch {
  const [r8, g8, b8] = hexToRgb(hex);
  const r = srgbToLinear(r8);
  const g = srgbToLinear(g8);
  const b = srgbToLinear(b8);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(A, B);
  const H = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  return { l: L, c: C, h: H };
}

function oklchToLinearRgb({ l: L, c: C, h: H }: Oklch): [number, number, number] {
  const rad = (H * Math.PI) / 180;
  const A = C * Math.cos(rad);
  const B = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
  const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
  const s_ = L - 0.0894841775 * A - 1.291485548 * B;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function inSrgbGamut(rgb: [number, number, number]): boolean {
  return rgb.every((v) => v >= -0.001 && v <= 1.001);
}

function oklchToHex(color: Oklch): string {
  const safeL = clamp(color.l, 0, 1);
  let rgb = oklchToLinearRgb({ l: safeL, c: color.c, h: color.h });
  if (!inSrgbGamut(rgb)) {
    let low = 0;
    let high = color.c;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      const test = oklchToLinearRgb({ l: safeL, c: mid, h: color.h });
      if (inSrgbGamut(test)) {
        low = mid;
        rgb = test;
      } else {
        high = mid;
      }
    }
  }
  return rgbToHex(linearToSrgb(rgb[0]), linearToSrgb(rgb[1]), linearToSrgb(rgb[2]));
}

function mixSolidHex(hexA: string, hexB: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(
    r1 + (r2 - r1) * ratio,
    g1 + (g2 - g1) * ratio,
    b1 + (b2 - b1) * ratio
  );
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

export function pickContrastText(hex: string): string {
  return getContrastRatio(hex, LIGHT_INK) >= getContrastRatio(hex, DARK_INK)
    ? LIGHT_INK
    : DARK_INK;
}

function ensureAccessibleInk(
  baseHex: string,
  bgHex: string,
  theme: 'light' | 'dark',
  minRatio = 4.5
): string {
  if (getContrastRatio(baseHex, bgHex) >= minRatio) return baseHex;

  const ok = hexToOklch(baseHex);
  const step = theme === 'dark' ? 0.025 : -0.025;
  for (let i = 1; i <= 24; i++) {
    const candidate = oklchToHex({
      l: clamp(ok.l + step * i, 0.22, 0.92),
      c: ok.c,
      h: ok.h,
    });
    if (getContrastRatio(candidate, bgHex) >= minRatio) {
      return candidate;
    }
  }
  return theme === 'dark' ? '#e2e8f0' : '#1e293b';
}

export function getSurfaceTheme(id: SurfaceThemeId | undefined): SurfaceTheme {
  return SURFACE_THEMES.find((t) => t.id === id) || SURFACE_THEMES[0];
}

export function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveThemeMode(
  mode: ThemeMode | undefined,
  fallback: 'light' | 'dark'
): 'light' | 'dark' {
  if (mode === 'system') return getSystemTheme();
  if (mode === 'light' || mode === 'dark') return mode;
  return fallback;
}

/**
 * Resolves the 8 editable slots for the active mode (used by Custom Theme editor and exporter).
 */
export function resolveEditablePalette(
  theme: 'light' | 'dark',
  presetId: AccentPresetId,
  customHex: string,
  surfaceThemeId: SurfaceThemeId = 'default',
  customTheme?: CustomThemeConfig
): CustomThemePalette {
  const tokens = computePaletteTokens(theme, presetId, customHex, surfaceThemeId, customTheme);
  return {
    bgPage: tokens.surfaces.bgPage,
    bgSidebar: tokens.surfaces.bgSidebar,
    bgSurface: tokens.surfaces.bgSurface,
    bgSubtle: tokens.surfaces.bgSubtle,
    textPrimary: tokens.surfaces.textPrimary,
    textMuted: tokens.surfaces.textMuted,
    border: tokens.surfaces.border,
    accent: tokens.accent,
  };
}

export function computePaletteTokens(
  theme: 'light' | 'dark',
  presetId: AccentPresetId,
  customHex: string,
  surfaceThemeId: SurfaceThemeId = 'default',
  customTheme?: CustomThemeConfig
): AppliedPaletteInfo & {
  surfaces: SurfacePaletteTokens;
  accentHover: string;
  accentDeep: string;
  accentSoft: string;
  accentRing: string;
  navPillBg: string;
} {
  const isCustomSurface = surfaceThemeId === 'custom';
  const baseSurfaceTheme = getSurfaceTheme(isCustomSurface ? 'default' : surfaceThemeId);
  const baseSurfaces = baseSurfaceTheme[theme];
  const customSlice = isCustomSurface ? customTheme?.[theme] : undefined;

  let surfaces: SurfacePaletteTokens = baseSurfaces;

  if (customSlice) {
    const bgPage = normalizeThemeHex(customSlice.bgPage) ?? baseSurfaces.bgPage;
    const bgSidebar = normalizeThemeHex(customSlice.bgSidebar) ?? baseSurfaces.bgSidebar;
    const bgSurface = normalizeThemeHex(customSlice.bgSurface) ?? baseSurfaces.bgSurface;
    const bgSubtle = normalizeThemeHex(customSlice.bgSubtle) ?? baseSurfaces.bgSubtle;
    const textPrimary = normalizeThemeHex(customSlice.textPrimary) ?? baseSurfaces.textPrimary;
    const textMuted = normalizeThemeHex(customSlice.textMuted) ?? baseSurfaces.textMuted;
    const border = normalizeThemeHex(customSlice.border) ?? baseSurfaces.border;

    const bgSurfaceElevated =
      theme === 'dark'
        ? mixSolidHex(bgSurface, '#ffffff', 0.05)
        : bgSurface;
    const textSecondary = mixSolidHex(textPrimary, textMuted, 0.45);
    const borderStrong =
      theme === 'dark'
        ? mixSolidHex(border, '#ffffff', 0.14)
        : mixSolidHex(border, '#000000', 0.14);
    const bevel =
      theme === 'dark'
        ? mixSolidHex(bgPage, '#000000', 0.3)
        : mixSolidHex(border, '#000000', 0.06);

    surfaces = {
      bgPage,
      bgSidebar,
      bgSurface,
      bgSurfaceElevated,
      bgSubtle,
      textPrimary,
      textSecondary,
      textMuted,
      border,
      borderStrong,
      bevel,
    };
  }

  let rawAccent = ACCENT_PALETTES[0].accentLight;
  let adjusted = false;

  const customThemeAccent = isCustomSurface
    ? normalizeThemeHex(customSlice?.accent)
    : null;

  if (customThemeAccent) {
    rawAccent = customThemeAccent;
  } else if (presetId === 'custom' && /^#[0-9a-f]{6}$/i.test(customHex)) {
    const ok = hexToOklch(customHex);
    if (theme === 'dark') {
      const targetL = clamp(ok.l < 0.62 ? 0.7 : ok.l, 0.64, 0.88);
      const targetC = clamp(ok.c, 0, 0.24);
      adjusted = Math.abs(targetL - ok.l) > 0.04;
      rawAccent = oklchToHex({ l: targetL, c: targetC, h: ok.h });
    } else {
      const targetL = clamp(ok.l > 0.8 ? 0.56 : ok.l, 0.3, 0.76);
      adjusted = Math.abs(targetL - ok.l) > 0.04;
      rawAccent = oklchToHex({ l: targetL, c: ok.c, h: ok.h });
    }
  } else {
    const found = ACCENT_PALETTES.find((p) => p.id === presetId) || ACCENT_PALETTES[0];
    rawAccent = theme === 'dark' ? found.accentDark : found.accentLight;
  }

  const ok = hexToOklch(rawAccent);
  const accent = rawAccent;
  const accentHover = oklchToHex({
    l: theme === 'dark' ? clamp(ok.l + 0.065, 0, 0.94) : clamp(ok.l - 0.075, 0.16, 1),
    c: ok.c * (theme === 'dark' ? 0.94 : 1.04),
    h: ok.h,
  });
  const accentDeep = oklchToHex({
    l: clamp(ok.l - (theme === 'dark' ? 0.16 : 0.13), 0.14, 0.88),
    c: ok.c * 1.02,
    h: ok.h,
  });
  const accentSoft =
    theme === 'dark'
      ? mixSolidHex(surfaces.bgSidebar, accent, 0.18)
      : mixSolidHex(surfaces.bgSurface, accent, 0.095);
  const navPillBg =
    theme === 'dark'
      ? mixSolidHex(surfaces.bgSidebar, accent, 0.2)
      : mixSolidHex(surfaces.bgSidebar, accent, 0.13);

  const [r, g, b] = hexToRgb(accent);
  const accentRing = `rgba(${r}, ${g}, ${b}, ${theme === 'dark' ? 0.28 : 0.2})`;
  const accentText = pickContrastText(accent);
  const accentInk = ensureAccessibleInk(accent, surfaces.bgPage, theme, 4.5);

  return {
    theme,
    surfaceTheme: isCustomSurface ? 'custom' : baseSurfaceTheme.id,
    surfaces,
    accent,
    accentInk,
    accentText,
    accentHover,
    accentDeep,
    accentSoft,
    accentRing,
    navPillBg,
    contrastOnButton: getContrastRatio(accent, accentText),
    contrastOnPage: getContrastRatio(accentInk, surfaces.bgPage),
    adjusted,
  };
}

export function applyThemePalette(
  theme: 'light' | 'dark',
  presetId: AccentPresetId,
  customHex: string,
  surfaceThemeId: SurfaceThemeId = 'default',
  customTheme?: CustomThemeConfig
): AppliedPaletteInfo {
  const root = document.documentElement;
  const tokens = computePaletteTokens(theme, presetId, customHex, surfaceThemeId, customTheme);

  root.setAttribute('data-theme', theme);
  root.setAttribute('data-surface-theme', tokens.surfaceTheme);
  root.style.colorScheme = theme;

  const vars: Record<string, string> = {
    '--bg-page': tokens.surfaces.bgPage,
    '--bg-sidebar': tokens.surfaces.bgSidebar,
    '--bg-surface': tokens.surfaces.bgSurface,
    '--bg-surface-solid': tokens.surfaces.bgSurface,
    '--bg-surface-elevated': tokens.surfaces.bgSurfaceElevated,
    '--bg-subtle': tokens.surfaces.bgSubtle,
    '--text-primary': tokens.surfaces.textPrimary,
    '--text-secondary': tokens.surfaces.textSecondary,
    '--text-muted': tokens.surfaces.textMuted,
    '--border': tokens.surfaces.border,
    '--border-strong': tokens.surfaces.borderStrong,
    '--bevel': tokens.surfaces.bevel,
    '--accent': tokens.accent,
    '--accent-ink': tokens.accentInk,
    '--accent-hover': tokens.accentHover,
    '--accent-deep': tokens.accentDeep,
    '--accent-soft': tokens.accentSoft,
    '--accent-ring': tokens.accentRing,
    '--accent-text': tokens.accentText,
    '--nav-pill-bg': tokens.navPillBg,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }

  try {
    localStorage.setItem(
      'on_de_cuong_theme_snapshot_v1',
      JSON.stringify({
        theme,
        surfaceTheme: tokens.surfaceTheme,
        vars,
      })
    );
  } catch {
    // Ignore storage quota errors
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', tokens.surfaces.bgPage);
  }
  const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleMeta) {
    appleMeta.setAttribute('content', theme === 'dark' ? 'black-translucent' : 'default');
  }

  return {
    theme: tokens.theme,
    surfaceTheme: tokens.surfaceTheme,
    accent: tokens.accent,
    accentInk: tokens.accentInk,
    accentText: tokens.accentText,
    contrastOnButton: tokens.contrastOnButton,
    contrastOnPage: tokens.contrastOnPage,
    adjusted: tokens.adjusted,
  };
}

function sanitizePaletteSlice(raw: unknown): Partial<CustomThemePalette> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const src = raw as Record<string, unknown>;
  const out: Partial<CustomThemePalette> = {};
  for (const slot of THEME_COLOR_SLOTS) {
    const hex = normalizeThemeHex(src[slot.key]);
    if (hex) out[slot.key] = hex;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Parses imported theme JSON (also extracts JSON from markdown code fences returned by Gemini).
 */
export function parseImportedThemeJson(
  rawText: string,
  fallbackMode: 'light' | 'dark'
): { config: CustomThemeConfig; detectedMode?: 'light' | 'dark' } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Hãy dán mã JSON theme trước.');
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Không tìm thấy JSON hợp lệ.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    throw new Error('Cú pháp JSON không hợp lệ.');
  }

  const name =
    typeof parsed.name === 'string' && parsed.name.trim()
      ? parsed.name.trim().slice(0, 40)
      : 'Theme tùy chỉnh';

  const lightSlice = sanitizePaletteSlice(parsed.light);
  const darkSlice = sanitizePaletteSlice(parsed.dark);

  if (lightSlice || darkSlice) {
    return {
      config: {
        name,
        ...(lightSlice ? { light: lightSlice } : {}),
        ...(darkSlice ? { dark: darkSlice } : {}),
      },
      detectedMode:
        lightSlice && !darkSlice
          ? 'light'
          : darkSlice && !lightSlice
          ? 'dark'
          : undefined,
    };
  }

  const flatSlice = sanitizePaletteSlice(parsed);
  if (!flatSlice) {
    throw new Error('JSON không có mã màu hex hợp lệ nào (bgPage, bgSidebar, accent...).');
  }

  const targetMode: 'light' | 'dark' = flatSlice.bgPage
    ? getRelativeLuminance(flatSlice.bgPage) > 0.35
      ? 'light'
      : 'dark'
    : fallbackMode;

  return {
    config: {
      name,
      [targetMode]: flatSlice,
    },
    detectedMode: targetMode,
  };
}

export function buildGeminiThemePrompt(sourceTheme?: string): string {
  const sourceBlock = sourceTheme?.trim()
    ? `\n\nDỮ LIỆU THEME GỐC:\n\`\`\`\n${sourceTheme.trim()}\n\`\`\``
    : '\n\nDỮ LIỆU THEME GỐC:\n[Dán CSS Vencord, BetterDiscord, VS Code JSON, Catppuccin hoặc bảng màu vào đây]';

  return `Bạn là chuyên gia thiết kế hệ thống màu giao diện web. Hãy chuyển đổi theme gốc bên dưới sang đúng định dạng JSON của ứng dụng Ôn Đề Cương.

ĐỊNH DẠNG JSON BẮT BUỘC (chỉ trả về JSON thuần, không giải thích thêm):
{
  "name": "Tên theme ngắn gọn (tối đa 32 ký tự)",
  "light": {
    "bgPage": "#rrggbb",
    "bgSidebar": "#rrggbb",
    "bgSurface": "#rrggbb",
    "bgSubtle": "#rrggbb",
    "border": "#rrggbb",
    "textPrimary": "#rrggbb",
    "textMuted": "#rrggbb",
    "accent": "#rrggbb"
  },
  "dark": {
    "bgPage": "#rrggbb",
    "bgSidebar": "#rrggbb",
    "bgSurface": "#rrggbb",
    "bgSubtle": "#rrggbb",
    "border": "#rrggbb",
    "textPrimary": "#rrggbb",
    "textMuted": "#rrggbb",
    "accent": "#rrggbb"
  }
}

QUY TẮC ÁNH XẠ TỪ NGUỒN PHỔ BIẾN (Vencord / Discord / VS Code / CSS):
- bgPage: nền chính của trang (Discord: --background-primary / --bg-overlay-app-frame; VS Code: editor.background)
- bgSidebar: thanh điều hướng bên trái (Discord: --background-secondary / --background-tertiary; VS Code: sideBar.background)
- bgSurface: nền thẻ câu hỏi / card nổi (Discord: --background-floating / --background-secondary-alt; VS Code: editorWidget.background)
- bgSubtle: nền hover / khối phụ (Discord: --background-modifier-hover / --channeltextarea-background; VS Code: input.background)
- border: đường viền mảnh tách khối (Discord: --background-modifier-accent; VS Code: panel.border)
- textPrimary: màu chữ chính (Discord: --text-normal / --header-primary; VS Code: editor.foreground)
- textMuted: màu chữ phụ (Discord: --text-muted / --channels-default; VS Code: descriptionForeground)
- accent: màu nhấn chính cho nút bấm, tab đang chọn, focus ring (Discord: --brand-500 / --brand-experiment; VS Code: button.background / focusBorder)

YÊU CẦU CHẤT LƯỢNG:
1. Chỉ dùng mã hex 6 ký tự dạng #rrggbb (không dùng rgb(), hsl(), var(), rgba()).
2. Nếu theme gốc chỉ có bản tối (dark) hoặc chỉ có bản sáng (light), vẫn giữ đúng tinh thần bảng màu đó và tự tạo bản còn lại hài hòa cùng họ màu (hoặc bỏ key kia nếu thực sự không phù hợp).
3. Đảm bảo độ tương phản WCAG AA (>= 4.5:1) giữa textPrimary, textMuted với bgPage và bgSurface.
4. Giữ phân cấp độ sâu rõ ràng: ở bản tối bgSurface sáng hơn bgPage một chút; ở bản sáng bgSidebar hơi tối/tint nhẹ hơn bgPage.
5. Nếu nguồn có ảnh nền hoặc gradient phức tạp, trích xuất tông màu chủ đạo sạch nhất để thay thế.${sourceBlock}`;
}

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
};

let activeThemeTransition: ViewTransitionLike | null = null;
let themeTransitionSeq = 0;

export function runThemeViewTransition(
  origin: { clientX: number; clientY: number } | null | undefined,
  applyFn: () => void,
  reduceEffects = false
): void {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => ViewTransitionLike;
  };

  if (reduceEffects || prefersReduced || !doc.startViewTransition) {
    applyFn();
    return;
  }

  if (activeThemeTransition) {
    try {
      activeThemeTransition.skipTransition?.();
    } catch {
      // Ignore if already finished
    }
    activeThemeTransition = null;
  }

  const seq = ++themeTransitionSeq;
  const x = origin?.clientX ?? window.innerWidth / 2;
  const y = origin?.clientY ?? window.innerHeight / 2;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  document.documentElement.classList.add('is-theme-transitioning');
  const transition = doc.startViewTransition(() => {
    applyFn();
  });
  activeThemeTransition = transition;

  transition.ready
    .then(() => {
      if (seq !== themeTransitionSeq) return;
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 340,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      // Ignore cancelled transitions
    });

  transition.finished.finally(() => {
    if (seq === themeTransitionSeq) {
      activeThemeTransition = null;
      document.documentElement.classList.remove('is-theme-transitioning');
    }
  });
}

export function clampCardBlurStrength(value?: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 55;
  return Math.max(10, Math.min(100, Math.round(value)));
}

/**
 * Applies dynamic frosted-glass CSS tokens driven by blur intensity (10..100).
 * Higher intensity increases blur radius and saturation while keeping text readable.
 */
export function applyCardBlurStyle(
  enabled: boolean,
  strength: number,
  theme: 'light' | 'dark'
): void {
  const root = document.documentElement;
  root.setAttribute('data-card-blur', enabled ? 'true' : 'false');

  const s = clampCardBlurStrength(strength);
  const t = (s - 10) / 90;

  const cardBlurPx = Math.round((2.5 + t * 9) * 10) / 10;
  const popoverBlurPx = Math.round((6 + t * 12) * 10) / 10;
  const examBlurPx = Math.round((7 + t * 11) * 10) / 10;

  const cardSat = Math.round(155 + t * 95);
  const popoverSat = Math.round(145 + t * 75);
  const cardBright =
    theme === 'dark'
      ? Math.round((1.08 + t * 0.16) * 100) / 100
      : Math.round((1.02 + t * 0.05) * 100) / 100;

  const cardAlpha =
    theme === 'dark' ? Math.round(40 - t * 24) : Math.round(54 - t * 28);
  const cardHoverAlpha = Math.min(72, cardAlpha + 10);
  const sidebarAlpha =
    theme === 'dark' ? Math.round(78 - t * 22) : Math.round(84 - t * 20);
  const popoverAlpha =
    theme === 'dark' ? Math.round(72 - t * 24) : Math.round(80 - t * 22);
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
