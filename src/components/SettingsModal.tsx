import { useEffect, useState } from 'react';
import {
  Download,
  FileCheck2,
  FileText,
  KeyRound,
  Loader2,
  RefreshCw,
  RotateCcw,
  Smartphone,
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
import { configureSfx, sfx } from '../utils/sfx';

interface SettingsModalProps {
  settings: AppSettings;
  activeDeck: StudyDeck;
  onUpdateSettings: (next: AppSettings) => void;
  onResetSampleDeck: () => void;
  onClose: () => void;
}

const DEFAULT_MODEL_OPTIONS: GeminiModelInfo[] = [
  { id: 'auto', displayName: 'Tự động chọn model & tự chuyển dự phòng khi quá tải (Khuyến nghị)' },
  { id: 'gemini-2.5-flash', displayName: 'gemini-2.5-flash (Ổn định, nhanh)' },
  { id: 'gemini-2.5-flash-lite', displayName: 'gemini-2.5-flash-lite (Ít quá tải nhất)' },
  { id: 'gemini-3.8-flash', displayName: 'gemini-3.8-flash' },
];

export function SettingsModal({
  settings,
  activeDeck,
  onUpdateSettings,
  onResetSampleDeck,
  onClose,
}: SettingsModalProps) {
  const [apiKey, setApiKey] = useState(settings.geminiApiKey);
  const [model, setModel] = useState(settings.geminiModel || 'auto');
  const [focusMin, setFocusMin] = useState(settings.pomodoroFocusMin);
  const [breakMin, setBreakMin] = useState(settings.pomodoroBreakMin);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled ?? true);
  const [soundVolume, setSoundVolume] = useState(settings.soundVolume ?? 0.7);
  const [pwaAvailable, setPwaAvailable] = useState(() => canPromptPwaInstall());
  const [standalone] = useState(() => isRunningStandalone());

  useEffect(() => {
    return subscribePwaInstallChange(() => setPwaAvailable(canPromptPwaInstall()));
  }, []);

  const [modelOptions, setModelOptions] = useState<GeminiModelInfo[]>(() => {
    const hasCurrent = DEFAULT_MODEL_OPTIONS.some((m) => m.id === (settings.geminiModel || 'auto'));
    if (hasCurrent) return DEFAULT_MODEL_OPTIONS;
    return [
      DEFAULT_MODEL_OPTIONS[0],
      { id: settings.geminiModel, displayName: settings.geminiModel },
      ...DEFAULT_MODEL_OPTIONS.slice(1),
    ];
  });
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelHint, setModelHint] = useState<string | null>(null);

  async function handleFetchModels() {
    if (!apiKey.trim()) {
      setModelHint('Vui lòng nhập Gemini API Key trước khi tải danh sách model.');
      return;
    }
    setLoadingModels(true);
    setModelHint(null);
    try {
      const live = await listAvailableGeminiModels(apiKey);
      if (live.length === 0) {
        setModelHint('Không tìm thấy model phù hợp cho API Key này.');
      } else {
        setModelOptions([
          DEFAULT_MODEL_OPTIONS[0],
          ...live.map((m) => ({
            id: m.id,
            displayName: m.id === m.displayName ? m.id : `${m.id} (${m.displayName})`,
          })),
        ]);
        setModel(live[0].id);
        setModelHint(`Đã tìm thấy ${live.length} model khả dụng. Đã chọn sẵn "${live[0].id}".`);
      }
    } catch (err) {
      setModelHint(err instanceof Error ? err.message : 'Không thể kiểm tra danh sách model.');
    } finally {
      setLoadingModels(false);
    }
  }

  function handleSave() {
    sfx.click();
    onUpdateSettings({
      ...settings,
      soundEnabled,
      soundVolume,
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

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt hệ thống"
    >
      <div className="surface-popover animate-modal-in max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
        <div
          className="mb-5 flex items-center justify-between border-b pb-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 className="text-xl font-bold">Cài đặt, Xuất PDF & Ứng dụng</h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary p-1.5"
            aria-label="Đóng cài đặt"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5">
          {/* SFX Sound Settings */}
          <div className="space-y-3 border-b pb-5" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                ) : (
                  <VolumeX className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                )}
                <span>Âm thanh hiệu ứng (SFX)</span>
              </div>

              <div
                className="flex rounded-lg border p-0.5 text-xs font-semibold"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSoundEnabled(true);
                    configureSfx({ enabled: true, volume: soundVolume });
                    sfx.toggle(true, true);
                  }}
                  className="tf-toggle-btn rounded-md px-2.5 py-1"
                  style={{
                    backgroundColor: soundEnabled ? 'var(--bg-surface)' : 'transparent',
                    color: soundEnabled ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  Bật
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSoundEnabled(false);
                    configureSfx({ enabled: false });
                  }}
                  className="tf-toggle-btn rounded-md px-2.5 py-1"
                  style={{
                    backgroundColor: !soundEnabled ? 'var(--bg-surface)' : 'transparent',
                    color: !soundEnabled ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  Tắt
                </button>
              </div>
            </div>

            {soundEnabled && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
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
                    }}
                    className="flex-1 cursor-pointer accent-[var(--accent)]"
                    aria-label="Âm lượng hiệu ứng âm thanh"
                  />
                  <span className="w-10 text-right text-xs font-semibold tabular-nums">
                    {Math.round(soundVolume * 100)}%
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      configureSfx({ enabled: true, volume: soundVolume });
                      sfx.correct(1, true);
                    }}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Nghe thử: Trả lời đúng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      configureSfx({ enabled: true, volume: soundVolume });
                      sfx.wrong(true);
                    }}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Nghe thử: Trả lời sai
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Export PDF & JSON quick bar */}
          <div className="space-y-2.5 border-b pb-5" style={{ borderColor: 'var(--border)' }}>
            <div className="text-sm font-semibold">Xuất bản in / PDF bộ đề đang học</div>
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
                PDF đáp án chi tiết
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
                File JSON
              </button>
            </div>
          </div>

          {/* Install PWA app */}
          {!standalone && (
            <div className="flex flex-col justify-between gap-2.5 border-b pb-5 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-start gap-2.5">
                <Smartphone className="mt-0.5 h-4.5 w-4.5 shrink-0" style={{ color: 'var(--accent)' }} />
                <div>
                  <div className="text-sm font-semibold">Cài như ứng dụng trên điện thoại (PWA)</div>
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {pwaAvailable
                      ? 'Cài đặt để mở toàn màn hình và ôn bài cả khi mất mạng.'
                      : 'Trên iPhone (Safari): bấm nút Chia sẻ → "Thêm vào MH chính". Trên Chrome Android: bấm dấu ⋮ → "Cài đặt ứng dụng".'}
                  </div>
                </div>
              </div>
              {pwaAvailable && (
                <button
                  type="button"
                  onClick={() => promptPwaInstall()}
                  className="btn-primary shrink-0 px-3.5 py-1.5 text-xs"
                >
                  Cài ngay
                </button>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
              <KeyRound className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              Gemini API Key (Tùy chọn, lưu cục bộ trên trình duyệt)
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="input-field w-full px-3 py-2 text-sm"
            />
            <p className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Dùng để tự động giải đáp án cho các câu bị thiếu khi Admin tải đề và chấm tự luận chuyên sâu bằng AI.
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-sm font-semibold">Mô hình Gemini</label>
              <button
                type="button"
                disabled={loadingModels}
                onClick={handleFetchModels}
                className="flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                {loadingModels ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Kiểm tra model khả dụng
              </button>
            </div>
            <select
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
              <p className="mt-1.5 text-xs" style={{ color: 'var(--accent)' }}>
                {modelHint}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-semibold">Pomodoro học (phút)</label>
              <input
                type="number"
                min={5}
                max={90}
                value={focusMin}
                onChange={(e) => setFocusMin(Number(e.target.value))}
                className="input-field w-full px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold">Thời gian nghỉ (phút)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={breakMin}
                onChange={(e) => setBreakMin(Number(e.target.value))}
                className="input-field w-full px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-4"
            style={{ borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={() => {
                onResetSampleDeck();
                onClose();
              }}
              className="btn-secondary flex items-center gap-1.5 px-3 py-2 text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              Khôi phục đề mẫu
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="btn-primary px-4 py-2 text-sm"
            >
              Lưu cài đặt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
