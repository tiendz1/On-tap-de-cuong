import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Database,
  Download,
  FileCheck2,
  FileText,
  KeyRound,
  Loader2,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppSettings, StudyDeck } from '../types';
import {
  listAvailableGeminiModels,
  type GeminiModelInfo,
} from '../utils/geminiClient';
import { exportDeckToPdf } from '../utils/pdfExporter';
import {
  canPromptPwaInstall,
  isRunningStandalone,
  promptPwaInstall,
  subscribePwaInstallChange,
} from '../utils/pwa';
import { T3_EASE, T3_PILL_SPRING } from '../utils/motion';
import { configureSfx, sfx } from '../utils/sfx';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface SettingsModalProps {
  settings: AppSettings;
  activeDeck: StudyDeck;
  onUpdateSettings: (next: AppSettings) => void;
  onResetSampleDeck: () => void;
  onOpenPwaGuide?: () => void;
  onClose: () => void;
}

type SettingsSection = 'general' | 'study' | 'ai' | 'data';

const SECTIONS: Array<{
  id: SettingsSection;
  label: string;
  icon: typeof SlidersHorizontal;
}> = [
  { id: 'general', label: 'Chung', icon: SlidersHorizontal },
  { id: 'study', label: 'Học tập', icon: Timer },
  { id: 'ai', label: 'AI', icon: KeyRound },
  { id: 'data', label: 'Dữ liệu', icon: Database },
];

const DEFAULT_MODEL_OPTIONS: GeminiModelInfo[] = [
  { id: 'auto', displayName: 'Tự động' },
  { id: 'gemini-2.5-flash', displayName: 'gemini-2.5-flash' },
  { id: 'gemini-2.5-flash-lite', displayName: 'gemini-2.5-flash-lite' },
  { id: 'gemini-3.8-flash', displayName: 'gemini-3.8-flash' },
];

export function SettingsModal({
  settings,
  activeDeck,
  onUpdateSettings,
  onResetSampleDeck,
  onOpenPwaGuide,
  onClose,
}: SettingsModalProps) {
  const [section, setSection] = useState<SettingsSection>('general');
  const [apiKey, setApiKey] = useState(settings.geminiApiKey);
  const [model, setModel] = useState(settings.geminiModel || 'auto');
  const [focusMin, setFocusMin] = useState(settings.pomodoroFocusMin);
  const [breakMin, setBreakMin] = useState(settings.pomodoroBreakMin);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled ?? true);
  const [soundVolume, setSoundVolume] = useState(settings.soundVolume ?? 0.7);
  const [cardBlur, setCardBlur] = useState(settings.cardBlur ?? true);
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
      reduceEffects,
      ...patch,
    });
  }

  function handleSave() {
    sfx.click();
    onUpdateSettings({
      ...settings,
      soundEnabled,
      soundVolume,
      cardBlur,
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
        className="surface-popover animate-modal-in relative z-10 flex max-h-[calc(100dvh-2rem)] w-full max-w-[640px] flex-col overflow-hidden sm:min-h-[380px] sm:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Navigation Sidebar (desktop) / Horizontal tabs (mobile) */}
        <nav
          className="flex shrink-0 gap-1 overflow-x-auto border-b p-2 sm:w-44 sm:flex-col sm:border-b-0 sm:border-r sm:p-3"
          style={{ borderColor: 'var(--border)' }}
          aria-label="Danh mục cài đặt"
        >
          <div className="mb-1 hidden px-2.5 pt-1 text-xs font-semibold uppercase tracking-wide sm:block" style={{ color: 'var(--text-muted)' }}>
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
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Main Content Pane */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div
            className="flex items-center justify-between gap-2 border-b px-5 py-3.5"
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

          <div className="flex-1 overflow-y-auto px-5 py-5">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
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

                <div className="flex items-center justify-between gap-4 py-5">
                  <span className="text-sm font-medium" style={reduceEffects ? { opacity: 0.45 } : undefined}>
                    Gaussian blur cho các card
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

                <div className="space-y-4 pt-5" style={{ borderColor: 'var(--border)' }}>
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

                  {soundEnabled && (
                    <div className="flex items-center gap-3">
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
                  )}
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
                        exportDeckToPdf(activeDeck, 'exam');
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
                        exportDeckToPdf(activeDeck, 'answer_key');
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
                  <div className="flex flex-wrap items-center justify-between gap-3 py-5" style={{ borderColor: 'var(--border)' }}>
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

                <div className="flex items-center justify-between gap-3 pt-5" style={{ borderColor: 'var(--border)' }}>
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
              </motion.div>
            </AnimatePresence>
          </div>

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
