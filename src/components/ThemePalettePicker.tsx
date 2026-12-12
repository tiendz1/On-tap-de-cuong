import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import type { AccentPresetId } from '../types';
import { ACCENT_PALETTES } from '../utils/themePalettes';

interface ThemePalettePickerProps {
  theme: 'light' | 'dark';
  accentPreset: AccentPresetId;
  customAccentHex: string;
  onToggleTheme: () => void;
  onChange: (preset: AccentPresetId, customHex?: string) => void;
}

export function ThemePalettePicker({
  theme,
  accentPreset,
  customAccentHex,
  onToggleTheme,
  onChange,
}: ThemePalettePickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn-secondary flex h-8 items-center gap-1.5 px-2 text-sm sm:h-9 sm:px-2.5"
        title="Giao diện Sáng/Tối & Màu chủ đạo"
        aria-label="Giao diện Sáng/Tối và Màu chủ đạo"
      >
        <span
          className="h-4 w-4 shrink-0 rounded-full border border-white/60 shadow-sm"
          style={{
            background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          }}
        />
        <Palette className="hidden h-4 w-4 sm:block" style={{ color: 'var(--accent)' }} />
      </button>

      {open && (
        <div
          className="surface-card animate-modal-in absolute right-0 top-11 z-50 w-72 p-4 shadow-2xl sm:w-80"
          role="dialog"
          aria-label="Tùy chỉnh giao diện"
        >
          {/* Combined Light / Dark switch */}
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <span className="text-sm font-bold">Chế độ hiển thị</span>
            <div
              className="flex rounded-lg border p-0.5 text-xs font-semibold"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
            >
              <button
                type="button"
                onClick={() => theme !== 'light' && onToggleTheme()}
                className="flex items-center gap-1 rounded-md px-2.5 py-1"
                style={{
                  backgroundColor: theme === 'light' ? 'var(--accent-soft)' : 'transparent',
                  color: theme === 'light' ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <Sun className="h-3.5 w-3.5" />
                Sáng
              </button>
              <button
                type="button"
                onClick={() => theme !== 'dark' && onToggleTheme()}
                className="flex items-center gap-1 rounded-md px-2.5 py-1"
                style={{
                  backgroundColor: theme === 'dark' ? 'var(--accent-soft)' : 'transparent',
                  color: theme === 'dark' ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <Moon className="h-3.5 w-3.5" />
                Tối
              </button>
            </div>
          </div>

          <div className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Màu chủ đạo Liquid Glass
          </div>

          <div className="grid grid-cols-2 gap-2">
            {ACCENT_PALETTES.map((pal) => {
              const selected = accentPreset === pal.id;
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => onChange(pal.id)}
                  className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold"
                  style={{
                    borderColor: selected ? 'var(--accent)' : 'var(--glass-border)',
                    backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full shadow-sm"
                    style={{
                      background: `linear-gradient(135deg, ${pal.accentLight}, ${pal.accent2Light})`,
                    }}
                  >
                    {selected && <Check className="h-3 w-3 text-white" />}
                  </span>
                  <span className="truncate">{pal.name}</span>
                </button>
              );
            })}
          </div>

          <div
            className="mt-3 flex items-center justify-between gap-3 border-t pt-3"
            style={{ borderColor: 'var(--glass-border)' }}
          >
            <label
              htmlFor="custom-accent-color"
              className="text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Màu tự chọn:
            </label>
            <div className="flex items-center gap-2">
              <input
                id="custom-accent-color"
                type="color"
                value={customAccentHex}
                onChange={(e) => onChange('custom', e.target.value)}
                className="h-7 w-10 cursor-pointer rounded-md border bg-transparent p-0.5"
                style={{ borderColor: 'var(--glass-border)' }}
              />
              <span className="text-xs font-semibold uppercase tabular-nums">
                {customAccentHex}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
