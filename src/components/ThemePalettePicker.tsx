import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Moon, Palette, Sparkles, Sun, X } from 'lucide-react';
import type { AccentPresetId, BackdropPresetId } from '../types';
import {
  BACKDROP_THEMES,
  QUICK_IPHONE_EMOJIS,
  resolveBackdropConfig,
  splitCustomBackdropTokens,
} from '../utils/backdropThemes';
import { isEmojiToken } from '../utils/appleEmoji';
import { T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { ACCENT_PALETTES } from '../utils/themePalettes';
import { AppleEmoji } from './AppleEmoji';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface ThemePalettePickerProps {
  theme: 'light' | 'dark';
  accentPreset: AccentPresetId;
  customAccentHex: string;
  backdropPreset: BackdropPresetId;
  customBackdropIcons: string;
  cardBlur: boolean;
  onToggleTheme: () => void;
  onChange: (preset: AccentPresetId, customHex?: string) => void;
  onChangeBackdrop: (preset: BackdropPresetId, customIcons?: string) => void;
  onToggleCardBlur: (enabled: boolean) => void;
}

export function ThemePalettePicker({
  theme,
  accentPreset,
  customAccentHex,
  backdropPreset,
  customBackdropIcons,
  cardBlur,
  onToggleTheme,
  onChange,
  onChangeBackdrop,
  onToggleCardBlur,
}: ThemePalettePickerProps) {
  const [open, setOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<'color' | 'backdrop'>('color');
  const [pos, setPos] = useState<{ left: number; bottom: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    function updatePosition() {
      const btn = triggerRef.current;
      if (!btn || window.innerWidth < 640) {
        setPos(null);
        return;
      }
      const rect = btn.getBoundingClientRect();
      const left = Math.min(rect.right + 16, window.innerWidth - 340);
      const bottom = Math.max(12, window.innerHeight - rect.bottom);
      setPos({ left, bottom });
    }
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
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

  // Rendered via portal so it escapes the parent utilities popover's Backdrop Root and gets real Gaussian blur
  const panel = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          key="theme-palette-panel"
          initial={{ scale: 0.95, y: 6 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 4 }}
          transition={{ duration: 0.16, ease: T3_EASE }}
          style={
            pos
              ? {
                  position: 'fixed',
                  left: pos.left,
                  bottom: pos.bottom,
                  width: 320,
                  transformOrigin: 'bottom left',
                }
              : {
                  transformOrigin: 'bottom center',
                }
          }
          className={`surface-popover z-[60] max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 ${
            pos ? '' : 'fixed inset-x-3 bottom-4 mx-auto max-w-sm'
          }`}
          role="dialog"
          aria-label="Giao diện"
        >
          {/* Header tabs */}
          <div className="mb-4 flex items-center gap-2">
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
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-secondary p-1.5 sm:hidden"
              aria-label="Đóng"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {panelTab === 'color' ? (
              <motion.div
                key="tab-color"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15, ease: T3_EASE }}
                className="divide-y"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between gap-3 pb-4">
                  <span className="text-sm font-medium">Chế độ</span>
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

                <div className="flex items-center justify-between gap-3 py-4">
                  <span className="text-sm font-medium">Gaussian blur</span>
                  <SlidingSegmentedControl
                    value={cardBlur ? 'on' : 'off'}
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

                <div className="space-y-3 py-4">
                  <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Màu nhấn
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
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
                                style={{ color: theme === 'dark' ? '#0b0e14' : '#ffffff' }}
                              />
                            )}
                          </span>
                          <span className="truncate">{pal.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4">
                  <label
                    htmlFor="custom-accent-color"
                    className="text-sm font-medium"
                  >
                    Tùy chỉnh
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="custom-accent-color"
                      type="color"
                      value={customAccentHex}
                      onChange={(e) => onChange('custom', e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded-md border bg-transparent p-0.5"
                      style={{ borderColor: 'var(--border-strong)' }}
                    />
                    <span className="font-mono text-xs uppercase tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {customAccentHex}
                    </span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="tab-backdrop"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15, ease: T3_EASE }}
                className="divide-y"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="grid grid-cols-2 gap-1.5 pb-4">
                  {BACKDROP_THEMES.map((item) => {
                    const selected = backdropPreset === item.id;
                    const isNone = item.id === 'none';
                    const isEmoji = isEmojiToken(item.preview);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          sfx.select();
                          onChangeBackdrop(item.id);
                        }}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                          isNone ? 'col-span-2 justify-center' : ''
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

                <div className="space-y-2.5 pt-4">
                  <label
                    htmlFor="custom-backdrop-icons"
                    className="block text-xs font-medium"
                    style={{
                      color: backdropPreset === 'custom' ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    Tùy chỉnh
                  </label>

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
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          sfx.click();
          setOpen((o) => !o);
        }}
        className="btn-secondary flex h-9 w-full items-center gap-2 px-3 text-sm"
        aria-expanded={open}
      >
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-full border"
          style={{
            backgroundColor: 'var(--accent)',
            borderColor: 'var(--border-strong)',
          }}
        />
        <span>Giao diện</span>
        {backdropPreset !== 'none' && (
          <span className="ml-auto inline-flex items-center leading-none" aria-hidden="true">
            {isEmojiToken(activeBackdrop.preview) ? (
              <AppleEmoji emoji={activeBackdrop.preview} size={14} />
            ) : (
              <span className="font-mono text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                {activeBackdrop.preview}
              </span>
            )}
          </span>
        )}
      </button>

      {typeof document !== 'undefined' && createPortal(panel, document.body)}
    </div>
  );
}
