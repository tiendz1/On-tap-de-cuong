import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import type { AccentPresetId } from '../types';
import { sfx } from '../utils/sfx';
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
        onClick={() => {
          sfx.click();
          setOpen((o) => !o);
        }}
        className="btn-secondary flex h-9 items-center gap-2 px-3 text-sm"
        title="Giao diện Sáng/Tối & Màu chủ đạo"
        aria-label="Giao diện Sáng/Tối và Màu chủ đạo"
        aria-expanded={open}
      >
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-full border"
          style={{
            backgroundColor: 'var(--accent)',
            borderColor: 'var(--border-strong)',
          }}
        />
        <Palette className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
        <span>Màu sắc</span>
      </button>

      {open && (
        <div
          className="surface-popover animate-popover-in absolute right-0 top-11 z-50 w-72 p-4 sm:w-80"
          role="dialog"
          aria-label="Tùy chỉnh giao diện"
        >
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <span className="text-sm font-bold">Chế độ hiển thị</span>
            <div
              className="flex rounded-lg border p-0.5 text-xs font-semibold"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
            >
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'light') {
                    sfx.select();
                    onToggleTheme();
                  }
                }}
                className="tf-toggle-btn flex items-center gap-1 rounded-md px-2.5 py-1"
                style={{
                  backgroundColor: theme === 'light' ? 'var(--bg-surface)' : 'transparent',
                  color: theme === 'light' ? 'var(--accent)' : 'var(--text-secondary)',
                  boxShadow: theme === 'light' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <Sun className="h-3.5 w-3.5" />
                Sáng
              </button>
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'dark') {
                    sfx.select();
                    onToggleTheme();
                  }
                }}
                className="tf-toggle-btn flex items-center gap-1 rounded-md px-2.5 py-1"
                style={{
                  backgroundColor: theme === 'dark' ? 'var(--bg-surface)' : 'transparent',
                  color: theme === 'dark' ? 'var(--accent)' : 'var(--text-secondary)',
                  boxShadow: theme === 'dark' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <Moon className="h-3.5 w-3.5" />
                Tối
              </button>
            </div>
          </div>

          <div className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Màu chủ đạo
          </div>

          <div className="grid grid-cols-2 gap-2">
            {ACCENT_PALETTES.map((pal) => {
              const selected = accentPreset === pal.id;
              const swatchColor = theme === 'dark' ? pal.accentDark : pal.accentLight;
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => {
                    sfx.select();
                    onChange(pal.id);
                  }}
                  className="btn-secondary flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                  style={{
                    borderColor: selected ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    color: selected ? 'var(--accent)' : 'var(--text-primary)',
                    boxShadow: 'none',
                  }}
                >
                  <span
                    className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: swatchColor }}
                  >
                    {selected && (
                      <Check
                        className="h-3 w-3"
                        style={{ color: theme === 'dark' ? '#0b0e14' : '#ffffff' }}
                      />
                    )}
                  </span>
                  <span className="truncate">{pal.name}</span>
                </button>
              );
            })}
          </div>

          <div
            className="mt-3 flex items-center justify-between gap-3 border-t pt-3"
            style={{ borderColor: 'var(--border)' }}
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
                style={{ borderColor: 'var(--border-strong)' }}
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
