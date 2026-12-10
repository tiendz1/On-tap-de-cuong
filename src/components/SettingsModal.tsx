import { useState } from 'react';
import { Download, KeyRound, RotateCcw, X } from 'lucide-react';
import type { AppSettings, StudyDeck } from '../types';

interface SettingsModalProps {
  settings: AppSettings;
  activeDeck: StudyDeck;
  onUpdateSettings: (next: AppSettings) => void;
  onResetSampleDeck: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  activeDeck,
  onUpdateSettings,
  onResetSampleDeck,
  onClose,
}: SettingsModalProps) {
  const [apiKey, setApiKey] = useState(settings.geminiApiKey);
  const [model, setModel] = useState(settings.geminiModel);
  const [focusMin, setFocusMin] = useState(settings.pomodoroFocusMin);
  const [breakMin, setBreakMin] = useState(settings.pomodoroBreakMin);

  function handleSave() {
    onUpdateSettings({
      ...settings,
      geminiApiKey: apiKey.trim(),
      geminiModel: model.trim() || 'gemini-2.5-flash',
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
    a.download = `${activeDeck.title.replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-') || 'de-cuong'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt hệ thống"
    >
      <div className="surface-card w-full max-w-lg p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border)' }}>
          <h2 className="text-xl font-bold">Cài đặt học tập & AI</h2>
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
            <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              Không bắt buộc: hệ thống đã có sẵn bộ đọc file PDF/DOCX và chấm tự luận ngoại tuyến. Nhập API Key nếu muốn dùng thêm tính năng AI chấm tự luận chuyên sâu hoặc sinh câu hỏi từ ghi chú tự do.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">Mô hình Gemini</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="input-field w-full px-3 py-2 text-sm"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash (Nhanh, khuyến nghị)</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro (Phân tích sâu)</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
            </select>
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

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportDeck}
                className="btn-secondary flex items-center gap-1.5 px-3 py-2 text-sm"
              >
                <Download className="h-4 w-4" />
                Xuất đề JSON
              </button>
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
            </div>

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
