import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Download,
  Loader2,
  Monitor,
  Moon,
  MousePointerClick,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type {
  AccentPresetId,
  BackdropPresetId,
  CustomThemeConfig,
  CustomThemePalette,
  SurfaceThemeId,
  ThemeMode,
} from '../types';
import {
  BACKDROP_THEMES,
  QUICK_IPHONE_EMOJIS,
  splitCustomBackdropTokens,
} from '../utils/backdropThemes';
import { isEmojiToken } from '../utils/appleEmoji';
import { callGeminiJson } from '../utils/geminiClient';
import { T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';
import {
  ACCENT_PALETTES,
  SURFACE_THEMES,
  THEME_COLOR_SLOTS,
  buildGeminiThemePrompt,
  computePaletteTokens,
  parseImportedThemeJson,
  pickContrastText,
  resolveEditablePalette,
  type SurfaceTheme,
  type ThemeSlotKey,
} from '../utils/themePalettes';
import { AppleEmoji } from './AppleEmoji';
import { ColorPickerPopover } from './ColorPickerPopover';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

export interface ThemeAppearancePanelProps {
  theme: 'light' | 'dark';
  themeMode: ThemeMode;
  surfaceTheme: SurfaceThemeId;
  customTheme?: CustomThemeConfig;
  accentPreset: AccentPresetId;
  customAccentHex: string;
  backdropPreset: BackdropPresetId;
  customBackdropIcons: string;
  cardBlur: boolean;
  cardBlurStrength: number;
  reduceEffects?: boolean;
  geminiApiKey?: string;
  geminiModel?: string;
  layout?: 'compact' | 'modal';
  onChangeThemeMode: (
    mode: ThemeMode,
    origin?: { clientX: number; clientY: number }
  ) => void;
  onChangeSurfaceTheme: (surfaceTheme: SurfaceThemeId) => void;
  onChangeCustomTheme: (config: CustomThemeConfig | undefined, activate?: boolean) => void;
  onChangeAccent: (preset: AccentPresetId, customHex?: string) => void;
  onChangeBackdrop: (preset: BackdropPresetId, customIcons?: string) => void;
  onToggleCardBlur: (enabled: boolean) => void;
  onChangeCardBlurStrength: (strength: number) => void;
  onStartInspect?: (initialSlot: ThemeSlotKey) => void;
}

function SurfacePreviewCard({
  surfaceTheme,
  resolvedTheme,
  accentColor,
  active,
}: {
  surfaceTheme: SurfaceTheme;
  resolvedTheme: 'light' | 'dark';
  accentColor: string;
  active: boolean;
}) {
  const s = surfaceTheme[resolvedTheme];
  const checkInk = pickContrastText(accentColor);

  return (
    <div
      className="relative flex h-11 w-full overflow-hidden rounded-md border"
      style={{
        backgroundColor: s.bgPage,
        borderColor: s.border,
      }}
      aria-hidden="true"
    >
      <div
        className="flex w-[27%] flex-col gap-1 border-r p-1.5"
        style={{
          backgroundColor: s.bgSidebar,
          borderColor: s.border,
        }}
      >
        <span
          className="h-1.5 w-full rounded-[2px]"
          style={{ backgroundColor: accentColor, opacity: 0.9 }}
        />
        <span className="h-1 w-4/5 rounded-full" style={{ backgroundColor: s.borderStrong }} />
      </div>

      <div className="flex flex-1 flex-col justify-between p-1.5">
        <div
          className="flex flex-col gap-1 rounded-[3px] border px-1 py-1"
          style={{
            backgroundColor: s.bgSurface,
            borderColor: s.border,
          }}
        >
          <span
            className="block h-1 w-3/5 rounded-full"
            style={{ backgroundColor: s.textSecondary, opacity: 0.72 }}
          />
          <span
            className="block h-1 w-4/5 rounded-full"
            style={{ backgroundColor: s.borderStrong }}
          />
        </div>
        <div className="flex items-center justify-end">
          <span
            className="h-1.5 w-4 rounded-[2px]"
            style={{ backgroundColor: accentColor }}
          />
        </div>
      </div>

      {active && (
        <span
          className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full shadow-xs"
          style={{ backgroundColor: accentColor, color: checkInk }}
        >
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      )}
    </div>
  );
}

/**
 * Interactive mini-page where clicking any visual part selects its color slot directly.
 */
function InteractiveThemeMap({
  palette,
  selectedSlot,
  onSelectSlot,
}: {
  palette: CustomThemePalette;
  selectedSlot: ThemeSlotKey;
  onSelectSlot: (slot: ThemeSlotKey) => void;
}) {
  const ringStyle = (slot: ThemeSlotKey) =>
    selectedSlot === slot
      ? {
          outline: '2px solid var(--accent)',
          outlineOffset: '1px',
        }
      : undefined;

  const pick = (slot: ThemeSlotKey) => (e: React.MouseEvent) => {
    e.stopPropagation();
    sfx.select();
    onSelectSlot(slot);
  };

  return (
    <div
      onClick={pick('bgPage')}
      className="flex h-28 w-full cursor-pointer overflow-hidden rounded-lg border p-1.5 transition-all"
      style={{
        backgroundColor: palette.bgPage,
        borderColor: selectedSlot === 'border' ? palette.accent : palette.border,
        boxShadow: selectedSlot === 'border' ? `0 0 0 2px ${palette.accent}` : undefined,
        ...ringStyle('bgPage'),
      }}
      title="Nhấn để chọn Nền trang"
    >
      {/* Sidebar */}
      <div
        onClick={pick('bgSidebar')}
        className="flex w-[30%] shrink-0 cursor-pointer flex-col gap-1.5 rounded-md border p-2"
        style={{
          backgroundColor: palette.bgSidebar,
          borderColor: palette.border,
          ...ringStyle('bgSidebar'),
        }}
        title="Nhấn để chọn Thanh bên"
      >
        <div
          onClick={pick('textPrimary')}
          className="h-2 w-4/5 cursor-pointer rounded-sm"
          style={{
            backgroundColor: palette.textPrimary,
            ...ringStyle('textPrimary'),
          }}
          title="Nhấn để chọn Chữ chính"
        />
        <div
          onClick={pick('bgSubtle')}
          className="flex h-5 cursor-pointer items-center rounded px-1"
          style={{
            backgroundColor: palette.bgSubtle,
            ...ringStyle('bgSubtle'),
          }}
          title="Nhấn để chọn Nền phụ"
        >
          <span
            onClick={pick('textMuted')}
            className="h-1.5 w-3/4 rounded-full"
            style={{
              backgroundColor: palette.textMuted,
              ...ringStyle('textMuted'),
            }}
            title="Nhấn để chọn Chữ phụ"
          />
        </div>
        <div
          onClick={pick('border')}
          className="mt-auto h-px w-full cursor-pointer"
          style={{
            backgroundColor: palette.border,
            boxShadow: selectedSlot === 'border' ? `0 0 0 2px ${palette.accent}` : undefined,
          }}
          title="Nhấn để chọn Đường viền"
        />
      </div>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col justify-between pl-2">
        {/* Card */}
        <div
          onClick={pick('bgSurface')}
          className="flex flex-1 cursor-pointer flex-col justify-between rounded-md border p-2"
          style={{
            backgroundColor: palette.bgSurface,
            borderColor: palette.border,
            ...ringStyle('bgSurface'),
          }}
          title="Nhấn để chọn Thẻ nội dung"
        >
          <div className="space-y-1.5">
            <div
              onClick={pick('textPrimary')}
              className="w-fit cursor-pointer rounded px-0.5 text-[11px] font-bold leading-tight"
              style={{
                color: palette.textPrimary,
                ...ringStyle('textPrimary'),
              }}
              title="Nhấn để chọn Chữ chính"
            >
              Tiêu đề câu hỏi
            </div>
            <div
              onClick={pick('textMuted')}
              className="w-fit cursor-pointer rounded px-0.5 text-[10px] leading-tight"
              style={{
                color: palette.textMuted,
                ...ringStyle('textMuted'),
              }}
              title="Nhấn để chọn Chữ phụ"
            >
              Ghi chú phụ
            </div>
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-1.5">
            <span
              onClick={pick('bgSubtle')}
              className="cursor-pointer rounded px-1.5 py-0.5 text-[9px] font-medium"
              style={{
                backgroundColor: palette.bgSubtle,
                color: palette.textPrimary,
                ...ringStyle('bgSubtle'),
              }}
              title="Nhấn để chọn Nền phụ"
            >
              Nhãn phụ
            </span>
            <span
              onClick={pick('accent')}
              className="cursor-pointer rounded px-2 py-0.5 text-[9px] font-semibold"
              style={{
                backgroundColor: palette.accent,
                color: pickContrastText(palette.accent),
                ...ringStyle('accent'),
              }}
              title="Nhấn để chọn Màu nhấn"
            >
              Nút chính
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const BLUR_PRESETS = [
  { label: 'Nhẹ', value: 30 },
  { label: 'Vừa', value: 55 },
  { label: 'Mạnh', value: 85 },
] as const;

const ACTIVE_BACKDROP_THEMES = BACKDROP_THEMES.filter((t) => t.id !== 'none');

export function ThemeAppearancePanel({
  theme,
  themeMode,
  surfaceTheme,
  customTheme,
  accentPreset,
  customAccentHex,
  backdropPreset,
  customBackdropIcons,
  cardBlur,
  cardBlurStrength,
  reduceEffects = false,
  geminiApiKey = '',
  geminiModel = 'auto',
  layout = 'compact',
  onChangeThemeMode,
  onChangeSurfaceTheme,
  onChangeCustomTheme,
  onChangeAccent,
  onChangeBackdrop,
  onToggleCardBlur,
  onChangeCardBlurStrength,
  onStartInspect,
}: ThemeAppearancePanelProps) {
  const [panelTab, setPanelTab] = useState<'color' | 'backdrop'>('color');
  const [customOpen, setCustomOpen] = useState(surfaceTheme === 'custom');
  const [selectedSlot, setSelectedSlot] = useState<ThemeSlotKey>('bgPage');
  const [importOpen, setImportOpen] = useState(false);
  const [importBlurReady, setImportBlurReady] = useState(false);
  const [importDraft, setImportDraft] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [converting, setConverting] = useState(false);
  const modeSwitchRef = useRef<HTMLDivElement>(null);
  const isModal = layout === 'modal';

  useEffect(() => {
    if (!importOpen) {
      setImportBlurReady(false);
      setImportError(null);
      return;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setImportOpen(false);
      }
    }
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [importOpen]);

  const paletteInfo = useMemo(
    () => computePaletteTokens(theme, accentPreset, customAccentHex, surfaceTheme, customTheme),
    [theme, accentPreset, customAccentHex, surfaceTheme, customTheme]
  );

  const editablePalette = useMemo(
    () => resolveEditablePalette(theme, accentPreset, customAccentHex, surfaceTheme, customTheme),
    [theme, accentPreset, customAccentHex, surfaceTheme, customTheme]
  );

  const activeAccentName =
    surfaceTheme === 'custom' && customTheme?.[theme]?.accent
      ? customTheme[theme]!.accent!.toUpperCase()
      : accentPreset === 'custom'
      ? customAccentHex.toUpperCase()
      : ACCENT_PALETTES.find((p) => p.id === accentPreset)?.name || ACCENT_PALETTES[0].name;

  const currentCustomTokens = splitCustomBackdropTokens(customBackdropIcons);

  function flashStatus(text: string, isError = false) {
    setStatusMsg({ text, isError });
    window.setTimeout(() => {
      setStatusMsg((cur) => (cur?.text === text ? null : cur));
    }, 2800);
  }

  function handleEditSlot(slot: ThemeSlotKey, hex: string) {
    const basePalette = editablePalette;
    const nextSlice: Partial<CustomThemePalette> = {
      ...basePalette,
      ...(customTheme?.[theme] || {}),
      [slot]: hex,
    };
    const nextConfig: CustomThemeConfig = {
      name: customTheme?.name || 'Theme tùy chỉnh',
      ...customTheme,
      [theme]: nextSlice,
    };
    onChangeCustomTheme(nextConfig, true);
  }

  function handleExportTheme() {
    const payload = {
      name:
        surfaceTheme === 'custom' && customTheme?.name
          ? customTheme.name
          : SURFACE_THEMES.find((t) => t.id === surfaceTheme)?.name || 'Theme',
      light: resolveEditablePalette('light', accentPreset, customAccentHex, surfaceTheme, customTheme),
      dark: resolveEditablePalette('dark', accentPreset, customAccentHex, surfaceTheme, customTheme),
    };
    navigator.clipboard
      ?.writeText(JSON.stringify(payload, null, 2))
      .then(() => {
        sfx.select();
        flashStatus('Đã sao chép theme');
      })
      .catch(() => {
        flashStatus('Không thể sao chép tự động', true);
      });
  }

  async function handleApplyImport() {
    const raw = importDraft.trim();
    if (!raw) {
      setImportError('Hãy dán nội dung theme trước.');
      return;
    }
    setImportError(null);

    // Try direct JSON parse first (zero API call when already in app format)
    try {
      const { config } = parseImportedThemeJson(raw, theme);
      sfx.select();
      onChangeCustomTheme(config, true);
      setImportOpen(false);
      setImportDraft('');
      flashStatus(`Đã áp dụng ${config.name || 'theme tùy chỉnh'}`);
      return;
    } catch {
      // Fall through to automatic Gemini conversion if configured
    }

    if (!geminiApiKey.trim()) {
      setImportError('Chưa đọc được định dạng này. Hãy nhập Gemini API Key trong mục AI.');
      return;
    }

    setConverting(true);
    try {
      const prompt = buildGeminiThemePrompt(raw);
      const rawObj = await callGeminiJson<unknown>(geminiApiKey, geminiModel, prompt, 0.2);
      const { config } = parseImportedThemeJson(JSON.stringify(rawObj), theme);
      sfx.select();
      onChangeCustomTheme(config, true);
      setImportOpen(false);
      setImportDraft('');
      flashStatus(`Đã áp dụng ${config.name || 'theme tùy chỉnh'}`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Không thể chuyển đổi theme này.');
    } finally {
      setConverting(false);
    }
  }

  function handleToggleQuickEmoji(emoji: string) {
    sfx.select();
    const exists = currentCustomTokens.includes(emoji);
    const nextList = exists
      ? currentCustomTokens.filter((t) => t !== emoji)
      : [...currentCustomTokens, emoji].slice(0, 12);
    const nextStr = nextList.length > 0 ? nextList.join(' ') : emoji;
    onChangeBackdrop('custom', nextStr);
  }

  function handleModeSelect(next: ThemeMode) {
    if (next === themeMode) return;
    sfx.select();
    const rect = modeSwitchRef.current?.getBoundingClientRect();
    const origin = rect
      ? {
          clientX: rect.left + rect.width * (next === 'light' ? 0.18 : next === 'dark' ? 0.5 : 0.82),
          clientY: rect.top + rect.height / 2,
        }
      : undefined;
    onChangeThemeMode(next, origin);
  }

  const selectedSlotLabel =
    THEME_COLOR_SLOTS.find((s) => s.key === selectedSlot)?.label || selectedSlot;

  return (
    <div className="space-y-4">
      <SlidingSegmentedControl
        value={panelTab}
        onChange={(next) => {
          sfx.select();
          setPanelTab(next);
        }}
        size="xs"
        fullWidth
        options={[
          {
            value: 'color',
            label: (
              <>
                <Palette className="h-3.5 w-3.5" />
                Màu sắc
              </>
            ),
          },
          {
            value: 'backdrop',
            label: (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Hiệu ứng
              </>
            ),
          },
        ]}
      />

      <AnimatePresence mode="wait" initial={false}>
        {panelTab === 'color' ? (
          <motion.div
            key="tab-color"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: T3_EASE }}
            className="divide-y"
            style={{ borderColor: 'var(--border)' }}
          >
            {/* 1. Chế độ */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <span className="text-sm font-medium">Chế độ</span>
              <div ref={modeSwitchRef}>
                <SlidingSegmentedControl
                  value={themeMode}
                  size="xs"
                  onChange={handleModeSelect}
                  options={[
                    {
                      value: 'light',
                      label: (
                        <>
                          <Sun className="h-3.5 w-3.5" />
                          Sáng
                        </>
                      ),
                    },
                    {
                      value: 'dark',
                      label: (
                        <>
                          <Moon className="h-3.5 w-3.5" />
                          Tối
                        </>
                      ),
                    },
                    {
                      value: 'system',
                      label: (
                        <>
                          <Monitor className="h-3.5 w-3.5" />
                          Hệ thống
                        </>
                      ),
                    },
                  ]}
                />
              </div>
            </div>

            {/* 2. Chủ đề + Custom Theme Editor */}
            <div className="space-y-2.5 py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">Chủ đề</span>
                {surfaceTheme === 'custom' && customTheme?.name && (
                  <span
                    className="truncate rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-ink)',
                    }}
                  >
                    {customTheme.name}
                  </span>
                )}
              </div>

              <div className={`grid gap-2 ${isModal ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}>
                {SURFACE_THEMES.map((item) => {
                  const active = surfaceTheme === item.id;
                  const pal =
                    ACCENT_PALETTES.find((p) => p.id === item.defaultAccent) || ACCENT_PALETTES[0];
                  const cardAccent = active
                    ? paletteInfo.accent
                    : theme === 'dark'
                    ? pal.accentDark
                    : pal.accentLight;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (!active || accentPreset !== item.defaultAccent) {
                          sfx.select();
                          onChangeSurfaceTheme(item.id);
                        }
                      }}
                      className="group flex cursor-pointer flex-col gap-1.5 rounded-lg border p-1.5 text-left transition-colors"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      }}
                      aria-pressed={active}
                    >
                      <SurfacePreviewCard
                        surfaceTheme={item}
                        resolvedTheme={theme}
                        accentColor={cardAccent}
                        active={active}
                      />
                      <span
                        className="block truncate px-0.5 text-center text-xs font-medium"
                        style={{
                          color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                        }}
                      >
                        {item.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Expandable Custom Theme Builder */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setCustomOpen((o) => !o);
                  }}
                  className="btn-secondary flex w-full items-center justify-between gap-2 px-3 py-2 text-xs"
                  aria-expanded={customOpen}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <MousePointerClick
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: surfaceTheme === 'custom' ? 'var(--accent)' : 'var(--text-secondary)' }}
                    />
                    Tùy chỉnh
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${customOpen ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--text-muted)' }}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {customOpen && (
                    <motion.div
                      key="custom-theme-editor"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: T3_EASE }}
                      className="overflow-hidden"
                    >
                      <div
                        className="mt-2.5 space-y-3 rounded-lg border p-3"
                        style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--bg-subtle)',
                        }}
                      >
                        <InteractiveThemeMap
                          palette={editablePalette}
                          selectedSlot={selectedSlot}
                          onSelectSlot={setSelectedSlot}
                        />

                        {/* Active slot picker + live page inspect */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <ColorPickerPopover
                              id="custom-slot-color-picker"
                              value={editablePalette[selectedSlot]}
                              active
                              onChange={(hex) => handleEditSlot(selectedSlot, hex)}
                            />
                            <span className="truncate text-xs font-medium">
                              {selectedSlotLabel}
                            </span>
                          </div>

                          {onStartInspect && (
                            <button
                              type="button"
                              onClick={() => {
                                sfx.click();
                                onStartInspect(selectedSlot);
                              }}
                              className="btn-primary flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
                            >
                              <MousePointerClick className="h-3.5 w-3.5" />
                              Chọn trên trang
                            </button>
                          )}
                        </div>

                        {/* Quick slot chips */}
                        <div className="flex flex-wrap gap-1">
                          {THEME_COLOR_SLOTS.map((slot) => {
                            const active = selectedSlot === slot.key;
                            return (
                              <button
                                key={slot.key}
                                type="button"
                                onClick={() => {
                                  sfx.select();
                                  setSelectedSlot(slot.key);
                                }}
                                className="flex cursor-pointer items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors"
                                style={{
                                  borderColor: active ? 'var(--accent)' : 'var(--border)',
                                  backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                                  color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                                }}
                              >
                                <span
                                  className="h-2.5 w-2.5 rounded-full border"
                                  style={{
                                    backgroundColor: editablePalette[slot.key],
                                    borderColor: 'rgba(0,0,0,0.16)',
                                  }}
                                />
                                {slot.shortLabel}
                              </button>
                            );
                          })}
                        </div>

                        {/* Import / Export / Reset */}
                        <div
                          className="flex flex-wrap items-center gap-1.5 border-t pt-2.5"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              sfx.click();
                              setImportOpen(true);
                            }}
                            className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-[11px]"
                          >
                            <Upload className="h-3 w-3" />
                            Nhập
                          </button>
                          <button
                            type="button"
                            onClick={handleExportTheme}
                            className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-[11px]"
                          >
                            <Download className="h-3 w-3" />
                            Xuất
                          </button>
                          {surfaceTheme === 'custom' && (
                            <button
                              type="button"
                              onClick={() => {
                                sfx.click();
                                onChangeCustomTheme(undefined, false);
                                onChangeSurfaceTheme('default');
                                flashStatus('Đã đặt lại về mặc định');
                              }}
                              className="btn-secondary ml-auto flex items-center gap-1 px-2 py-1 text-[11px]"
                              title="Đặt lại theme"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Đặt lại
                            </button>
                          )}
                        </div>

                        {statusMsg && (
                          <p
                            className="text-[11px] font-medium"
                            style={{ color: statusMsg.isError ? 'var(--err)' : 'var(--ok)' }}
                          >
                            {statusMsg.text}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* 3. Màu nhấn */}
            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <span className="block text-sm font-medium">Màu nhấn</span>
                <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                  {activeAccentName}
                  {accentPreset === 'custom' && paletteInfo.adjusted
                    ? ' · đã chỉnh độ sáng'
                    : ''}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {ACCENT_PALETTES.map((pal) => {
                  const selected =
                    accentPreset === pal.id &&
                    !(surfaceTheme === 'custom' && customTheme?.[theme]?.accent);
                  const swatchColor = theme === 'dark' ? pal.accentDark : pal.accentLight;
                  const checkInk = pickContrastText(swatchColor);
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => {
                        sfx.select();
                        if (surfaceTheme === 'custom' && customTheme?.[theme]?.accent) {
                          const { accent: _drop, ...rest } = customTheme[theme]!;
                          onChangeCustomTheme({ ...customTheme, [theme]: rest }, true);
                        }
                        onChangeAccent(pal.id);
                      }}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 p-0 transition-transform hover:scale-110 active:scale-95"
                      style={{
                        backgroundColor: swatchColor,
                        boxShadow: selected
                          ? '0 0 0 2px var(--bg-surface-elevated), 0 0 0 4px var(--accent)'
                          : 'inset 0 0 0 1px rgba(0,0,0,0.1)',
                      }}
                      title={pal.name}
                      aria-label={pal.name}
                      aria-pressed={selected}
                    >
                      {selected && (
                        <Check className="h-3.5 w-3.5 stroke-[3]" style={{ color: checkInk }} />
                      )}
                    </button>
                  );
                })}

                <ColorPickerPopover
                  id={isModal ? 'settings-custom-accent-color' : 'custom-accent-color'}
                  value={customAccentHex}
                  active={accentPreset === 'custom'}
                  variant="swatch"
                  onChange={(hex) => {
                    if (surfaceTheme === 'custom' && customTheme?.[theme]?.accent) {
                      const { accent: _drop, ...rest } = customTheme[theme]!;
                      onChangeCustomTheme({ ...customTheme, [theme]: rest }, true);
                    }
                    onChangeAccent('custom', hex);
                  }}
                />
              </div>
            </div>

            {/* 4. Gaussian blur + strength */}
            <div className="space-y-3 pt-4">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span
                    className="block text-sm font-medium"
                    style={reduceEffects ? { opacity: 0.45 } : undefined}
                  >
                    Gaussian blur cho các card
                  </span>
                  {reduceEffects && (
                    <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                      Đang tắt do giảm hiệu ứng
                    </span>
                  )}
                </div>
                <SlidingSegmentedControl
                  value={!reduceEffects && cardBlur ? 'on' : 'off'}
                  size="xs"
                  onChange={(next) => {
                    const enabled = next === 'on';
                    sfx.toggle(enabled, true);
                    onToggleCardBlur(enabled);
                  }}
                  options={[
                    { value: 'on', label: 'Bật' },
                    { value: 'off', label: 'Tắt' },
                  ]}
                />
              </div>

              {!reduceEffects && cardBlur && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="shrink-0 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Cường độ
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={cardBlurStrength}
                      onChange={(e) => onChangeCardBlurStrength(Number(e.target.value))}
                      className="flex-1 cursor-pointer accent-[var(--accent)]"
                      aria-label="Cường độ kính mờ"
                    />
                    <span className="w-9 text-right text-xs font-medium tabular-nums">
                      {cardBlurStrength}%
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {BLUR_PRESETS.map((preset) => {
                      const active = Math.abs(cardBlurStrength - preset.value) <= 5;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            sfx.select();
                            onChangeCardBlurStrength(preset.value);
                          }}
                          className="cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                          style={{
                            borderColor: active ? 'var(--accent)' : 'var(--border)',
                            backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                            color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                          }}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="tab-backdrop"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: T3_EASE }}
            className="divide-y"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="space-y-3 pb-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">Hiệu ứng nền</span>
                <button
                  type="button"
                  onClick={() => {
                    sfx.select();
                    onChangeBackdrop('none');
                  }}
                  className="cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                  style={{
                    borderColor: backdropPreset === 'none' ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: backdropPreset === 'none' ? 'var(--accent-soft)' : 'transparent',
                    color: backdropPreset === 'none' ? 'var(--accent-ink)' : 'var(--text-secondary)',
                  }}
                  aria-pressed={backdropPreset === 'none'}
                >
                  Tắt
                </button>
              </div>

              {reduceEffects && (
                <div
                  className="rounded-lg border px-3 py-2 text-xs"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Đang tắt tất cả hiệu ứng nên nền động tạm dừng.
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                {ACTIVE_BACKDROP_THEMES.map((item) => {
                  const selected = backdropPreset === item.id;
                  const isEmoji = isEmojiToken(item.preview);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        sfx.select();
                        onChangeBackdrop(item.id);
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors hover:bg-[var(--bg-subtle)]"
                      style={{
                        borderColor: selected ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                        color: selected ? 'var(--accent-ink)' : 'var(--text-primary)',
                      }}
                      aria-pressed={selected}
                    >
                      {isEmoji ? (
                        <AppleEmoji emoji={item.preview} size={15} />
                      ) : (
                        <span className="min-w-[1.25rem] shrink-0 text-center font-mono text-[11px] font-bold leading-none">
                          {item.preview}
                        </span>
                      )}
                      <span className="truncate">{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-4">
              <label
                htmlFor={isModal ? 'settings-custom-backdrop-icons' : 'custom-backdrop-icons'}
                className="block text-sm font-medium"
                style={{
                  color: backdropPreset === 'custom' ? 'var(--accent-ink)' : 'var(--text-primary)',
                }}
              >
                Tùy chỉnh
              </label>

              <input
                id={isModal ? 'settings-custom-backdrop-icons' : 'custom-backdrop-icons'}
                type="text"
                value={customBackdropIcons}
                onFocus={() => {
                  if (backdropPreset !== 'custom') {
                    onChangeBackdrop('custom', customBackdropIcons);
                  }
                }}
                onChange={(e) => onChangeBackdrop('custom', e.target.value)}
                placeholder="Nhập emoji hoặc ký hiệu..."
                className="input-field w-full px-3 py-2 text-sm"
              />

              <div className="grid grid-cols-8 gap-1">
                {QUICK_IPHONE_EMOJIS.map((emoji) => {
                  const active =
                    backdropPreset === 'custom' && currentCustomTokens.includes(emoji);
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleToggleQuickEmoji(emoji)}
                      className="flex h-8 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-[var(--bg-subtle)]"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      }}
                      title={emoji}
                    >
                      <AppleEmoji emoji={emoji} size={18} />
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {importOpen && (
              <motion.div
                key="import-theme-modal-root"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: T3_EASE }}
                className="fixed inset-0 z-[70] flex items-center justify-center p-4"
                onClick={(e) => {
                  e.stopPropagation();
                  setImportOpen(false);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label="Nhập theme"
              >
                <div
                  className="pointer-events-none absolute inset-0 bg-black/35"
                  aria-hidden="true"
                />
                <motion.div
                  data-blur-ready={importOpen && importBlurReady ? 'true' : 'false'}
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.18, ease: T3_EASE }}
                  onAnimationComplete={() => {
                    if (importOpen) setImportBlurReady(true);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="surface-popover relative z-10 w-full max-w-[440px] space-y-3 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold">Nhập theme</h3>
                    <button
                      type="button"
                      onClick={() => setImportOpen(false)}
                      className="btn-secondary p-1.5"
                      aria-label="Đóng"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Hỗ trợ JSON, CSS (Vencord, BetterDiscord), VS Code hoặc bảng màu.
                  </p>

                  <textarea
                    value={importDraft}
                    onChange={(e) => {
                      setImportDraft(e.target.value);
                      if (importError) setImportError(null);
                    }}
                    rows={7}
                    autoFocus
                    placeholder="Dán mã theme vào đây..."
                    className="input-field w-full resize-y px-3 py-2.5 font-mono text-xs"
                    spellCheck={false}
                  />

                  {importError && (
                    <p className="text-xs font-medium" style={{ color: 'var(--err)' }}>
                      {importError}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setImportOpen(false)}
                      className="btn-secondary px-3.5 py-1.5 text-sm"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      disabled={converting}
                      onClick={handleApplyImport}
                      className="btn-primary flex items-center gap-1.5 px-4 py-1.5 text-sm"
                    >
                      {converting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Áp dụng
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
