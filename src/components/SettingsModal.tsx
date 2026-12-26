import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Database,
  Download,
  FileCheck2,
  FileText,
  Info,
  KeyRound,
  Loader2,
  Moon,
  Palette,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Timer,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AccentPresetId, AppSettings, BackdropPresetId, StudyDeck } from '../types';
import { isEmojiToken } from '../utils/appleEmoji';
import {
  BACKDROP_THEMES,
  QUICK_IPHONE_EMOJIS,
  splitCustomBackdropTokens,
} from '../utils/backdropThemes';
import {
  listAvailableGeminiModels,
  type GeminiModelInfo,
} from '../utils/geminiClient';
import { T3_EASE, T3_PILL_SPRING } from '../utils/motion';
import {
  canPromptPwaInstall,
  isRunningStandalone,
  promptPwaInstall,
  subscribePwaInstallChange,
} from '../utils/pwa';
import { configureSfx, sfx } from '../utils/sfx';
import { ACCENT_PALETTES, clampCardBlurStrength } from '../utils/themePalettes';
import {
  APP_BUILD_DATE,
  APP_CHANGELOG,
  APP_COMMIT_HASH,
  APP_CREDITS,
  APP_VERSION_LABEL,
} from '../version';
import { AppleEmoji } from './AppleEmoji';
import { BrandMark } from './BrandMark';
import { ColorPickerPopover } from './ColorPickerPopover';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';
import { SmoothHeight } from './SmoothHeight';

export type SettingsSection = 'general' | 'appearance' | 'study' | 'ai' | 'data' | 'about';

interface SettingsModalProps {
  settings: AppSettings;
  activeDeck: StudyDeck;
  initialSection?: SettingsSection;
  onUpdateSettings: (next: AppSettings) => void;
  onResetSampleDeck: () => void;
  onOpenPwaGuide?: () => void;
  onClose: () => void;
}

const SECTIONS: Array<{
  id: SettingsSection;
  label: string;
  icon: typeof SlidersHorizontal;
}> = [
  { id: 'general', label: 'Chung', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Giao diện', icon: Palette },
  { id: 'study', label: 'Học tập', icon: Timer },
  { id: 'ai', label: 'AI', icon: KeyRound },
  { id: 'data', label: 'Dữ liệu', icon: Database },
  { id: 'about', label: 'Giới thiệu', icon: Info },
];

const BLUR_PRESETS = [
  { label: 'Nhẹ', value: 30 },
  { label: 'Vừa', value: 55 },
  { label: 'Mạnh', value: 85 },
] as const;

const DEFAULT_MODEL_OPTIONS: GeminiModelInfo[] = [
  { id: 'auto', displayName: 'Tự động' },
  { id: 'gemini-2.5-flash', displayName: 'gemini-2.5-flash' },
  { id: 'gemini-2.5-flash-lite', displayName: 'gemini-2.5-flash-lite' },
  { id: 'gemini-3.8-flash', displayName: 'gemini-3.8-flash' },
];

export function SettingsModal({
  settings,
  activeDeck,
  initialSection = 'general',
  onUpdateSettings,
  onResetSampleDeck,
  onOpenPwaGuide,
  onClose,
}: SettingsModalProps) {
  const [section, setSection] = useState<SettingsSection>(initialSection);
  const [apiKey, setApiKey] = useState(settings.geminiApiKey);
  const [model, setModel] = useState(settings.geminiModel || 'auto');
  const [focusMin, setFocusMin] = useState(settings.pomodoroFocusMin);
  const [breakMin, setBreakMin] = useState(settings.pomodoroBreakMin);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled ?? true);
  const [soundVolume, setSoundVolume] = useState(settings.soundVolume ?? 0.7);
  const [cardBlur, setCardBlur] = useState(settings.cardBlur ?? true);
  const [cardBlurStrength, setCardBlurStrength] = useState(() =>
    clampCardBlurStrength(settings.cardBlurStrength)
  );
  const [reduceEffects, setReduceEffects] = useState(Boolean(settings.reduceEffects));
  const [pwaAvailable, setPwaAvailable] = useState(() => canPromptPwaInstall());
  const [standalone] = useState(() => isRunningStandalone());

  const [modelOptions, setModelOptions] = useState<GeminiModelInfo[]>(() => {
    const current = settings.geminiModel || 'auto';
    if (DEFAULT_MODEL_OPTIONS.some((m) => m.id === current)) return DEFAULT_MODEL_OPTIONS;
    return [
      DEFAULT_MODEL_OPTIONS[0],
      { id: current, displayName: current },
      ...DEFAULT_MODEL_OPTIONS.slice(1),
    ];
  });
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelHint, setModelHint] = useState<string | null>(null);
  const [paneBounds, setPaneBounds] = useState(() => {
    if (typeof window === 'undefined') return { min: 220, max: 520 };
    const isDesktop = window.innerWidth >= 640;
    return {
      min: isDesktop ? 230 : 170,
      max: Math.max(240, window.innerHeight - (isDesktop ? 150 : 210)),
    };
  });

  useEffect(() => {
    function onResize() {
      const isDesktop = window.innerWidth >= 640;
      setPaneBounds({
        min: isDesktop ? 230 : 170,
        max: Math.max(240, window.innerHeight - (isDesktop ? 150 : 210)),
      });
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setCardBlur(settings.cardBlur ?? true);
    setCardBlurStrength(clampCardBlurStrength(settings.cardBlurStrength));
    setReduceEffects(Boolean(settings.reduceEffects));
    setSoundEnabled(settings.soundEnabled ?? true);
    setSoundVolume(settings.soundVolume ?? 0.7);
  }, [
    settings.cardBlur,
    settings.cardBlurStrength,
    settings.reduceEffects,
    settings.soundEnabled,
    settings.soundVolume,
  ]);

  useEffect(() => {
    return subscribePwaInstallChange(() => setPwaAvailable(canPromptPwaInstall()));
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function handleFetchModels() {
    if (!apiKey.trim()) {
      setModelHint('Nhập Gemini API Key trước.');
      return;
    }
    setLoadingModels(true);
    setModelHint(null);
    try {
      const live = await listAvailableGeminiModels(apiKey);
      if (live.length === 0) {
        setModelHint('Không tìm thấy model khả dụng.');
      } else {
        setModelOptions([
          DEFAULT_MODEL_OPTIONS[0],
          ...live.map((m) => ({
            id: m.id,
            displayName: m.id === m.displayName ? m.id : `${m.id} (${m.displayName})`,
          })),
        ]);
        setModel(live[0].id);
        setModelHint(`Tìm thấy ${live.length} model.`);
      }
    } catch (err) {
      setModelHint(err instanceof Error ? err.message : 'Không thể tải danh sách model.');
    } finally {
      setLoadingModels(false);
    }
  }

  function commitInstant(patch: Partial<AppSettings>) {
    onUpdateSettings({
      ...settings,
      soundEnabled,
      soundVolume,
      cardBlur,
      cardBlurStrength,
      reduceEffects,
      ...patch,
    });
  }

  function handleBlurStrengthChange(nextStrength: number) {
    const clamped = clampCardBlurStrength(nextStrength);
    setCardBlurStrength(clamped);
    if (!cardBlur || reduceEffects) {
      setCardBlur(true);
      setReduceEffects(false);
      commitInstant({ cardBlur: true, cardBlurStrength: clamped, reduceEffects: false });
    } else {
      commitInstant({ cardBlurStrength: clamped });
    }
  }

  function handleAccentChange(preset: AccentPresetId, customHex?: string) {
    commitInstant({
      accentPreset: preset,
      customAccentHex: customHex ?? settings.customAccentHex,
    });
  }

  function handleBackdropChange(preset: BackdropPresetId, customIcons?: string) {
    commitInstant({
      backdropPreset: preset,
      customBackdropIcons:
        customIcons !== undefined ? customIcons : settings.customBackdropIcons,
    });
  }

  const currentBackdropPreset = settings.backdropPreset ?? 'none';
  const currentCustomIcons = settings.customBackdropIcons ?? '❄️ 🎄 ⭐ ✨';
  const currentCustomTokens = splitCustomBackdropTokens(currentCustomIcons);

  function handleToggleQuickEmoji(emoji: string) {
    sfx.select();
    const exists = currentCustomTokens.includes(emoji);
    const nextList = exists
      ? currentCustomTokens.filter((t) => t !== emoji)
      : [...currentCustomTokens, emoji].slice(0, 12);
    const nextStr = nextList.length > 0 ? nextList.join(' ') : emoji;
    handleBackdropChange('custom', nextStr);
  }

  function handleSave() {
    sfx.click();
    onUpdateSettings({
      ...settings,
      soundEnabled,
      soundVolume,
      cardBlur,
      cardBlurStrength,
      reduceEffects,
      geminiApiKey: apiKey.trim(),
      geminiModel: model.trim() || 'auto',
      pomodoroFocusMin: Math.max(5, Math.min(90, Number(focusMin) || 25)),
      pomodoroBreakMin: Math.max(1, Math.min(30, Number(breakMin) || 5)),
    });
    onClose();
  }

  function handleExportDeck() {
    const blob = new Blob([JSON.stringify(activeDeck, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${
      activeDeck.title.replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-') || 'de-cuong'
    }.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasUnsavedChanges =
    apiKey.trim() !== settings.geminiApiKey.trim() ||
    (model.trim() || 'auto') !== (settings.geminiModel || 'auto') ||
    (Number(focusMin) || 0) !== settings.pomodoroFocusMin ||
    (Number(breakMin) || 0) !== settings.pomodoroBreakMin;

  const showSaveFooter = hasUnsavedChanges;

  const renderBlurStrengthControls = () => (
    <div className="space-y-2 pt-3">
      <div className="flex items-center gap-3">
        <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          Cường độ kính mờ
        </span>
        <input
          type="range"
          min={10}
          max={100}
          step={5}
          value={cardBlurStrength}
          onChange={(e) => handleBlurStrengthChange(Number(e.target.value))}
          className="flex-1 cursor-pointer accent-[var(--accent)]"
          aria-label="Cường độ kính mờ"
        />
        <span className="w-9 text-right text-xs font-semibold tabular-nums">
          {cardBlurStrength}%
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {BLUR_PRESETS.map((preset) => {
          const active = Math.abs(cardBlurStrength - preset.value) <= 5;
          return (
            <button
              key={preset.value}
              type="button"
              onClick={() => {
                sfx.select();
                handleBlurStrengthChange(preset.value);
              }}
              className="cursor-pointer rounded-lg border py-1.5 text-xs font-medium transition-colors"
              style={{
                borderColor: active ? 'var(--accent)' : 'var(--border)',
                backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                color: active ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {preset.label} ({preset.value}%)
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt"
    >
      <div
        className="animate-backdrop-fade pointer-events-none absolute inset-0 bg-black/35"
        aria-hidden="true"
      />
      <div
        className="surface-popover animate-modal-in relative z-10 flex max-h-[calc(100dvh-2rem)] w-full max-w-[680px] flex-col overflow-hidden sm:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Navigation Sidebar (desktop) / Horizontal tabs (mobile) */}
        <nav
          className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b p-2 sm:w-44 sm:flex-col sm:border-b-0 sm:border-r sm:p-3"
          style={{ borderColor: 'var(--border)' }}
          aria-label="Danh mục cài đặt"
        >
          <div
            className="mb-1 hidden px-2.5 pt-1 text-xs font-semibold uppercase tracking-wide sm:block"
            style={{ color: 'var(--text-muted)' }}
          >
            Cài đặt
          </div>
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sfx.select();
                  setSection(item.id);
                }}
                className="relative flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2.5 py-2 text-left text-sm font-medium transition-colors sm:w-full"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="settings-nav-pill"
                    className="absolute inset-0 rounded-lg"
                    style={{ backgroundColor: 'var(--accent-soft)' }}
                    transition={T3_PILL_SPRING}
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10 whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}

          <div
            className="mt-auto hidden px-2.5 pt-3 text-[11px] font-medium tabular-nums sm:block"
            style={{ color: 'var(--text-muted)' }}
          >
            {APP_VERSION_LABEL}
          </div>
        </nav>

        {/* Main Content Pane */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div
            className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3.5 sm:px-5"
            style={{ borderColor: 'var(--border)' }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.h2
                key={section}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: T3_EASE }}
                className="text-base font-semibold"
              >
                {SECTIONS.find((s) => s.id === section)?.label}
              </motion.h2>
            </AnimatePresence>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary p-1.5"
              aria-label="Đóng cài đặt"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <SmoothHeight
            minHeight={paneBounds.min}
            maxHeight={paneBounds.max}
            scrollOnChangeKey={section}
            innerClassName="px-4 py-4 sm:px-5 sm:py-5"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={section}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: T3_EASE }}
              >
                {section === 'general' && (
                  <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-center justify-between gap-4 pb-5">
                      <span className="text-sm font-medium">Tắt tất cả hiệu ứng</span>
                      <SlidingSegmentedControl
                        value={reduceEffects ? 'on' : 'off'}
                        size="xs"
                        onChange={(next) => {
                          const enabled = next === 'on';
                          setReduceEffects(enabled);
                          sfx.toggle(!enabled, true);
                          commitInstant({ reduceEffects: enabled });
                        }}
                        options={[
                          { value: 'on', label: 'Bật' },
                          { value: 'off', label: 'Tắt' },
                        ]}
                      />
                    </div>

                    <div className="py-5">
                      <div className="flex items-center justify-between gap-4">
                        <span
                          className="text-sm font-medium"
                          style={reduceEffects ? { opacity: 0.45 } : undefined}
                        >
                          Kính mờ (Gaussian blur) cho card
                        </span>
                        <SlidingSegmentedControl
                          value={!reduceEffects && cardBlur ? 'on' : 'off'}
                          size="xs"
                          onChange={(next) => {
                            const enabled = next === 'on';
                            setCardBlur(enabled);
                            if (enabled && reduceEffects) {
                              setReduceEffects(false);
                              commitInstant({ cardBlur: true, reduceEffects: false });
                            } else {
                              commitInstant({ cardBlur: enabled });
                            }
                            sfx.toggle(enabled, true);
                          }}
                          options={[
                            { value: 'on', label: 'Bật' },
                            { value: 'off', label: 'Tắt' },
                          ]}
                        />
                      </div>

                      <AnimatePresence initial={false}>
                        {!reduceEffects && cardBlur && (
                          <motion.div
                            key="general-blur-controls"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: T3_EASE }}
                            className="overflow-hidden"
                          >
                            {renderBlurStrengthControls()}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="pt-5" style={{ borderColor: 'var(--border)' }}>
                      <div className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-2 text-sm font-medium">
                          {soundEnabled ? (
                            <Volume2 className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                          ) : (
                            <VolumeX className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                          )}
                          Âm thanh hiệu ứng
                        </span>
                        <SlidingSegmentedControl
                          value={soundEnabled ? 'on' : 'off'}
                          size="xs"
                          onChange={(next) => {
                            const enabled = next === 'on';
                            setSoundEnabled(enabled);
                            configureSfx({ enabled, volume: soundVolume });
                            if (enabled) sfx.toggle(true, true);
                            commitInstant({ soundEnabled: enabled });
                          }}
                          options={[
                            { value: 'on', label: 'Bật' },
                            { value: 'off', label: 'Tắt' },
                          ]}
                        />
                      </div>

                      <AnimatePresence initial={false}>
                        {soundEnabled && (
                          <motion.div
                            key="general-sound-volume"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: T3_EASE }}
                            className="overflow-hidden"
                          >
                            <div className="flex items-center gap-3 pt-4">
                              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                Âm lượng
                              </span>
                              <input
                                type="range"
                                min={0.1}
                                max={1}
                                step={0.05}
                                value={soundVolume}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setSoundVolume(v);
                                  configureSfx({ enabled: true, volume: v });
                                  commitInstant({ soundVolume: v });
                                }}
                                className="flex-1 cursor-pointer accent-[var(--accent)]"
                                aria-label="Âm lượng"
                              />
                              <span className="w-9 text-right text-xs font-medium tabular-nums">
                                {Math.round(soundVolume * 100)}%
                              </span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                )}

                {section === 'appearance' && (
                  <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    {/* Light / Dark Mode */}
                    <div className="flex items-center justify-between gap-3 pb-4">
                      <span className="text-sm font-medium">Chế độ hiển thị</span>
                      <SlidingSegmentedControl
                        value={settings.theme}
                        size="xs"
                        onChange={(next) => {
                          if (next !== settings.theme) {
                            sfx.select();
                            commitInstant({ theme: next });
                          }
                        }}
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
                        ]}
                      />
                    </div>

                    {/* Glass Blur + Intensity */}
                    <div className="py-4">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className="text-sm font-medium"
                          style={reduceEffects ? { opacity: 0.45 } : undefined}
                        >
                          Hiệu ứng kính mờ (Gaussian blur)
                        </span>
                        <SlidingSegmentedControl
                          value={!reduceEffects && cardBlur ? 'on' : 'off'}
                          size="xs"
                          onChange={(next) => {
                            const enabled = next === 'on';
                            setCardBlur(enabled);
                            if (enabled && reduceEffects) {
                              setReduceEffects(false);
                              commitInstant({ cardBlur: true, reduceEffects: false });
                            } else {
                              commitInstant({ cardBlur: enabled });
                            }
                            sfx.toggle(enabled, true);
                          }}
                          options={[
                            { value: 'on', label: 'Bật' },
                            { value: 'off', label: 'Tắt' },
                          ]}
                        />
                      </div>
                      <AnimatePresence initial={false}>
                        {!reduceEffects && cardBlur && (
                          <motion.div
                            key="appearance-blur-controls"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: T3_EASE }}
                            className="overflow-hidden"
                          >
                            {renderBlurStrengthControls()}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Accent Palettes + Custom HSV Color */}
                    <div className="space-y-3 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">Màu nhấn</span>
                        <ColorPickerPopover
                          id="settings-custom-accent-color"
                          value={settings.customAccentHex}
                          active={settings.accentPreset === 'custom'}
                          onChange={(hex) => handleAccentChange('custom', hex)}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {ACCENT_PALETTES.map((pal) => {
                          const selected = settings.accentPreset === pal.id;
                          const swatchColor =
                            settings.theme === 'dark' ? pal.accentDark : pal.accentLight;
                          return (
                            <button
                              key={pal.id}
                              type="button"
                              onClick={() => {
                                sfx.select();
                                handleAccentChange(pal.id);
                              }}
                              className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors"
                              style={{
                                borderColor: selected ? 'var(--accent)' : 'var(--border)',
                                backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                                color: selected ? 'var(--accent)' : 'var(--text-primary)',
                              }}
                            >
                              <span
                                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                                style={{ backgroundColor: swatchColor }}
                              >
                                {selected && (
                                  <Check
                                    className="h-2.5 w-2.5"
                                    style={{
                                      color: settings.theme === 'dark' ? '#0b0e14' : '#ffffff',
                                    }}
                                  />
                                )}
                              </span>
                              <span className="truncate">{pal.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Ambient Backdrop & Custom iPhone Emoji */}
                    <div className="space-y-3 pt-4">
                      <div className="flex items-center gap-1.5 text-sm font-medium">
                        <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                        <span>Hiệu ứng nền</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {BACKDROP_THEMES.map((item) => {
                          const selected = currentBackdropPreset === item.id;
                          const isNone = item.id === 'none';
                          const isEmoji = isEmojiToken(item.preview);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                sfx.select();
                                handleBackdropChange(item.id);
                              }}
                              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                                isNone ? 'col-span-2 justify-center sm:col-span-3' : ''
                              }`}
                              style={{
                                borderColor: selected ? 'var(--accent)' : 'var(--border)',
                                backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                                color: selected ? 'var(--accent)' : 'var(--text-primary)',
                              }}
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

                      <div className="space-y-2 pt-1">
                        <label
                          htmlFor="settings-custom-backdrop-icons"
                          className="block text-xs font-medium"
                          style={{
                            color:
                              currentBackdropPreset === 'custom'
                                ? 'var(--accent)'
                                : 'var(--text-muted)',
                          }}
                        >
                          Tùy chỉnh icon nền (Emoji / ký hiệu)
                        </label>
                        <input
                          id="settings-custom-backdrop-icons"
                          type="text"
                          value={currentCustomIcons}
                          onFocus={() => {
                            if (currentBackdropPreset !== 'custom') {
                              handleBackdropChange('custom', currentCustomIcons);
                            }
                          }}
                          onChange={(e) => handleBackdropChange('custom', e.target.value)}
                          placeholder="Nhập emoji hoặc ký hiệu..."
                          className="input-field w-full px-3 py-2 text-sm"
                        />
                        <div className="grid grid-cols-8 gap-1">
                          {QUICK_IPHONE_EMOJIS.map((emoji) => {
                            const active =
                              currentBackdropPreset === 'custom' &&
                              currentCustomTokens.includes(emoji);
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
                    </div>
                  </div>
                )}

                {section === 'study' && (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <label className="block space-y-2">
                      <span className="text-sm font-medium">Pomodoro học (phút)</span>
                      <input
                        type="number"
                        min={5}
                        max={90}
                        value={focusMin}
                        onChange={(e) => setFocusMin(Number(e.target.value))}
                        className="input-field w-full px-3 py-2 text-sm tabular-nums"
                      />
                    </label>

                    <label className="block space-y-2">
                      <span className="text-sm font-medium">Thời gian nghỉ (phút)</span>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={breakMin}
                        onChange={(e) => setBreakMin(Number(e.target.value))}
                        className="input-field w-full px-3 py-2 text-sm tabular-nums"
                      />
                    </label>
                  </div>
                )}

                {section === 'ai' && (
                  <div className="space-y-5">
                    <label className="block space-y-2">
                      <span className="text-sm font-medium">Gemini API Key</span>
                      <input
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="AIzaSy..."
                        className="input-field w-full px-3 py-2 text-sm"
                      />
                    </label>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="settings-gemini-model" className="text-sm font-medium">
                          Mô hình Gemini
                        </label>
                        <button
                          type="button"
                          disabled={loadingModels}
                          onClick={handleFetchModels}
                          className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs font-medium hover:underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          {loadingModels ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          Kiểm tra
                        </button>
                      </div>
                      <select
                        id="settings-gemini-model"
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        className="input-field w-full px-3 py-2 text-sm"
                      >
                        {modelOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.displayName}
                          </option>
                        ))}
                      </select>
                      {modelHint && (
                        <p className="text-xs" style={{ color: 'var(--accent)' }}>
                          {modelHint}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {section === 'data' && (
                  <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    <div className="space-y-3 pb-5">
                      <div className="text-sm font-medium">Xuất bộ đề đang học</div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            void import('../utils/pdfExporter').then((m) =>
                              m.exportDeckToPdf(activeDeck, 'exam')
                            );
                          }}
                          className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
                        >
                          <FileText className="h-4 w-4" />
                          PDF đề trắng
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            void import('../utils/pdfExporter').then((m) =>
                              m.exportDeckToPdf(activeDeck, 'answer_key')
                            );
                          }}
                          className="btn-primary flex items-center gap-1.5 px-3 py-1.5 text-sm"
                        >
                          <FileCheck2 className="h-4 w-4" />
                          PDF đáp án
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            handleExportDeck();
                          }}
                          className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
                        >
                          <Download className="h-4 w-4" />
                          JSON
                        </button>
                      </div>
                    </div>

                    {!standalone && (pwaAvailable || onOpenPwaGuide) && (
                      <div
                        className="flex flex-wrap items-center justify-between gap-3 py-5"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <span className="flex items-center gap-2 text-sm font-medium">
                          <Smartphone className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                          Cài ứng dụng
                        </span>
                        <div className="flex gap-2">
                          {pwaAvailable && (
                            <button
                              type="button"
                              onClick={() => promptPwaInstall()}
                              className="btn-primary px-3 py-1.5 text-xs"
                            >
                              Cài ngay
                            </button>
                          )}
                          {onOpenPwaGuide && (
                            <button
                              type="button"
                              onClick={() => {
                                sfx.click();
                                onOpenPwaGuide();
                              }}
                              className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs"
                            >
                              <PlayCircle className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                              Hướng dẫn
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    <div
                      className="flex items-center justify-between gap-3 pt-5"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <span className="text-sm font-medium">Khôi phục đề mẫu</span>
                      <button
                        type="button"
                        onClick={() => {
                          onResetSampleDeck();
                          onClose();
                        }}
                        className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Khôi phục
                      </button>
                    </div>
                  </div>
                )}

                {section === 'about' && (
                  <div className="space-y-5">
                    {/* Version Header */}
                    <div
                      className="surface-subtle flex items-center gap-3.5 p-3.5"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <BrandMark size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold">Ôn Đề Cương</span>
                          <span
                            className="rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            {APP_VERSION_LABEL}
                          </span>
                        </div>
                        <div
                          className="mt-0.5 text-xs tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Build {APP_BUILD_DATE || 'hiện tại'} · #{APP_COMMIT_HASH}
                        </div>
                      </div>
                    </div>

                    {/* Credits */}
                    <div className="space-y-2.5">
                      <div
                        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Credits &amp; Đội ngũ thực hiện</span>
                      </div>
                      <div
                        className="divide-y rounded-xl border"
                        style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--bg-surface)',
                        }}
                      >
                        {APP_CREDITS.map((credit) => (
                          <div
                            key={credit.role}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                          >
                            <span
                              className="shrink-0 text-xs font-semibold uppercase tracking-wide"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {credit.role}
                            </span>
                            <span className="text-right font-semibold">{credit.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Changelog */}
                    <div className="space-y-2.5">
                      <div
                        className="text-xs font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Lịch sử phiên bản
                      </div>
                      <div className="space-y-2.5">
                        {APP_CHANGELOG.map((entry, idx) => (
                          <div
                            key={entry.version}
                            className="rounded-xl border p-3"
                            style={{
                              borderColor: idx === 0 ? 'var(--accent)' : 'var(--border)',
                              backgroundColor:
                                idx === 0 ? 'var(--accent-soft)' : 'var(--bg-surface)',
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className="font-mono text-xs font-bold tabular-nums"
                                  style={{ color: 'var(--accent)' }}
                                >
                                  v{entry.version}
                                </span>
                                <span className="text-xs font-semibold">{entry.title}</span>
                              </div>
                              <span
                                className="text-[11px] tabular-nums"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {entry.date}
                              </span>
                            </div>
                            <ul
                              className="mt-2 list-disc space-y-1 pl-4 text-xs"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {entry.highlights.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </SmoothHeight>

          <AnimatePresence initial={false}>
            {showSaveFooter && (
              <motion.div
                key="settings-save-footer"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: T3_EASE }}
                className="overflow-hidden"
              >
                <div
                  className="flex items-center justify-end gap-2 border-t px-5 py-3"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-secondary px-3.5 py-1.5 text-sm"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="btn-primary px-4 py-1.5 text-sm"
                  >
                    Lưu
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
