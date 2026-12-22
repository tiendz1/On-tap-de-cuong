import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sparkles, Sun, X } from 'lucide-react';
import type { AccentPresetId, BackdropPresetId } from '../types';
import {
  BACKDROP_THEMES,
  QUICK_IPHONE_EMOJIS,
  resolveBackdropConfig,
  splitCustomBackdropTokens,
} from '../utils/backdropThemes';
import { sfx } from '../utils/sfx';
import { ACCENT_PALETTES } from '../utils/themePalettes';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface ThemePalettePickerProps {
  theme: 'light' | 'dark';
  accentPreset: AccentPresetId;
  customAccentHex: string;
  backdropPreset: BackdropPresetId;
  customBackdropIcons: string;
  onToggleTheme: () => void;
  onChange: (preset: AccentPresetId, customHex?: string) => void;
  onChangeBackdrop: (preset: BackdropPresetId, customIcons?: string) => void;
}

export function ThemePalettePicker({
  theme,
  accentPreset,
  customAccentHex,
  backdropPreset,
  customBackdropIcons,
  onToggleTheme,
  onChange,
  onChangeBackdrop,
}: ThemePalettePickerProps) {
  const [open, setOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<'color' | 'backdrop'>('color');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleKey);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const activeBackdrop = resolveBackdropConfig(backdropPreset, customBackdropIcons);
  const currentCustomTokens = splitCustomBackdropTokens(customBackdropIcons);

  function handleToggleQuickEmoji(emoji: string) {
    sfx.select();
    const exists = currentCustomTokens.includes(emoji);
    const nextList = exists
      ? currentCustomTokens.filter((t) => t !== emoji)
      : [...currentCustomTokens, emoji].slice(0, 12);
    const nextStr = nextList.length > 0 ? nextList.join(' ') : emoji;
    onChangeBackdrop('custom', nextStr);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          sfx.click();
          setOpen((o) => !o);
        }}
        className="btn-secondary flex h-9 items-center gap-1.5 px-2.5 text-sm sm:gap-2 sm:px-3"
        title="Giao diện Sáng/Tối, Màu chủ đạo & Hạt nền"
        aria-label="Giao diện Sáng/Tối, Màu chủ đạo và Hạt nền"
        aria-expanded={open}
      >
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-full border"
          style={{
            backgroundColor: 'var(--accent)',
            borderColor: 'var(--border-strong)',
          }}
        />
        <span>Màu & Nền</span>
        {backdropPreset !== 'none' && (
          <span className="text-xs leading-none" aria-hidden="true">
            {activeBackdrop.preview}
          </span>
        )}
      </button>

      {open && (
        <div
          className="surface-popover animate-popover-in fixed left-3 right-3 top-28 z-50 mx-auto max-h-[calc(100dvh-8.5rem)] max-w-sm overflow-y-auto p-4 sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:mx-0 sm:w-[348px] sm:max-w-none"
          role="dialog"
          aria-label="Tùy chỉnh giao diện và hạt nền"
        >
          {/* Top Panel Switcher: Màu sắc vs Hạt nền (Sliding Pill) */}
          <div className="mb-3.5 flex items-center justify-between gap-2">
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
                      Hạt nền
                    </>
                  ),
                },
              ]}
            />

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-secondary p-1.5 sm:hidden"
              aria-label="Đóng"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {panelTab === 'color' ? (
            <>
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <span className="text-sm font-bold">Chế độ hiển thị</span>
                <SlidingSegmentedControl
                  value={theme}
                  onChange={(next) => {
                    if (next !== theme) {
                      sfx.select();
                      onToggleTheme();
                    }
                  }}
                  size="xs"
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
            </>
          ) : (
            <div className="space-y-3">
              <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Chủ đề hạt trôi nổi
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {BACKDROP_THEMES.map((item) => {
                  const selected = backdropPreset === item.id;
                  const isNone = item.id === 'none';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        sfx.select();
                        onChangeBackdrop(item.id);
                      }}
                      className={`btn-secondary flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold ${
                        isNone ? 'col-span-2 justify-center' : ''
                      }`}
                      style={{
                        borderColor: selected ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                        color: selected ? 'var(--accent)' : 'var(--text-primary)',
                        boxShadow: 'none',
                      }}
                    >
                      <span
                        className={`shrink-0 text-center leading-none ${
                          /^[A-Za-z0-9<>/_=+\-{}()]{2,}$/.test(item.preview)
                            ? 'min-w-[1.6rem] font-mono text-[11px] font-extrabold'
                            : 'w-5 text-sm'
                        }`}
                      >
                        {item.preview}
                      </span>
                      <span className="truncate">{item.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom iPhone Emoji / Symbol Backdrop */}
              <div
                className="space-y-2 border-t pt-3"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="custom-backdrop-icons"
                    className="text-xs font-semibold"
                    style={{
                      color: backdropPreset === 'custom' ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    Tự chọn icon (Emoji iPhone / kí hiệu)
                  </label>
                  {backdropPreset === 'custom' && (
                    <span className="text-[11px] font-bold" style={{ color: 'var(--accent)' }}>
                      Đang bật
                    </span>
                  )}
                </div>

                <input
                  id="custom-backdrop-icons"
                  type="text"
                  value={customBackdropIcons}
                  onFocus={() => {
                    if (backdropPreset !== 'custom') {
                      onChangeBackdrop('custom', customBackdropIcons);
                    }
                  }}
                  onChange={(e) => onChangeBackdrop('custom', e.target.value)}
                  placeholder="Gõ hoặc dán emoji bất kì (VD: ❄️ 🎄 ⭐ 🐱)"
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
                        className="jump-tile flex h-8 items-center justify-center rounded-lg border text-base"
                        style={{
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                          boxShadow: 'none',
                        }}
                        title={`Thêm / bỏ ${emoji}`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
