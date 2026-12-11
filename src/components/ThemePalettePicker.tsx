import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import type { AccentPresetId } from '../types';
import { ACCENT_PALETTES } from '../utils/themePalettes';

interface ThemePalettePickerProps {
  accentPreset: AccentPresetId;
  customAccentHex: string;
  onChange: (preset: AccentPresetId, customHex?: string) => void;
}

export function ThemePalettePicker({
  accentPreset,
  customAccentHex,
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
        title="Tinh chỉnh màu chủ đạo giao diện"
        aria-label="Chọn màu chủ đạo giao diện"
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
          className="surface-card animate-modal-in absolute right-0 top-11 z-50 w-80 p-4 shadow-2xl"
          role="dialog"
          aria-label="Chọn màu chủ đạo"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-bold">Màu chủ đạo Liquid Glass</span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Đổi tức thì
            </span>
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
              Tự chọn màu bất kì:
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
