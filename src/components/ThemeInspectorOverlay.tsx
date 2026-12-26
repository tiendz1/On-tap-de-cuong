import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Check, MousePointerClick } from 'lucide-react';
import type { CustomThemePalette } from '../types';
import { T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { THEME_COLOR_SLOTS, type ThemeSlotKey } from '../utils/themePalettes';
import { ColorPickerPopover } from './ColorPickerPopover';

interface ThemeInspectorOverlayProps {
  palette: CustomThemePalette;
  initialSlot?: ThemeSlotKey;
  onChangeColor: (slot: ThemeSlotKey, hex: string) => void;
  onDone: () => void;
}

interface HoverBox {
  top: number;
  left: number;
  width: number;
  height: number;
  slot: ThemeSlotKey;
}

function detectThemeSlot(el: Element | null): { slot: ThemeSlotKey; target: Element } | null {
  if (!el || el === document.documentElement || el === document.body) {
    return null;
  }

  // Primary accent controls
  const accentEl = el.closest(
    '.btn-primary, [data-slide-pill="true"], .t3-checkbox.is-done, input[type="checkbox"]:checked'
  );
  if (accentEl) return { slot: 'accent', target: accentEl };

  // Subtle blocks / hover surfaces / chips
  const subtleEl = el.closest('.surface-subtle');
  if (subtleEl) return { slot: 'bgSubtle', target: subtleEl };

  // Cards & elevated inputs
  const cardEl = el.closest('.surface-card, .surface-card-interactive, .input-field');
  if (cardEl) {
    // Inside a card, clicking directly on text picks textPrimary / textMuted
    const textTag = el.tagName.toLowerCase();
    if (['h1', 'h2', 'h3', 'h4', 'p', 'strong', 'label', 'span'].includes(textTag)) {
      const style = window.getComputedStyle(el);
      const isMuted =
        el.getAttribute('style')?.includes('--text-muted') ||
        style.fontSize === '12px' ||
        style.fontSize === '11px';
      if ((el.textContent || '').trim().length > 0 && el.children.length === 0) {
        return { slot: isMuted ? 'textMuted' : 'textPrimary', target: el };
      }
    }
    // Near the card border edge -> border
    const rect = cardEl.getBoundingClientRect();
    if (rect.width > 40 && rect.height > 40) {
      return { slot: 'bgSurface', target: cardEl };
    }
    return { slot: 'bgSurface', target: cardEl };
  }

  // Sidebar
  const sidebarEl = el.closest('.t3-sidebar');
  if (sidebarEl) {
    if (el.closest('.t3-nav-item.is-active')) {
      return { slot: 'accent', target: el.closest('.t3-nav-item.is-active')! };
    }
    const textTag = el.tagName.toLowerCase();
    if (['span', 'p'].includes(textTag) && (el.textContent || '').trim().length > 0 && el.children.length === 0) {
      return { slot: el.getAttribute('style')?.includes('--text-muted') ? 'textMuted' : 'textPrimary', target: el };
    }
    return { slot: 'bgSidebar', target: sidebarEl };
  }

  // Direct headings / text on page
  const textTag = el.tagName.toLowerCase();
  if (['h1', 'h2', 'h3', 'h4', 'p', 'strong', 'label', 'span'].includes(textTag)) {
    if ((el.textContent || '').trim().length > 0 && el.children.length === 0) {
      const isMuted = el.getAttribute('style')?.includes('--text-muted');
      return { slot: isMuted ? 'textMuted' : 'textPrimary', target: el };
    }
  }

  // Header / mobile dock bars
  const barEl = el.closest('.solid-bar, .glass-bar');
  if (barEl) return { slot: 'bgPage', target: barEl };

  // Fallback to page background
  return { slot: 'bgPage', target: el };
}

function getSlotLabel(slot: ThemeSlotKey): string {
  return THEME_COLOR_SLOTS.find((s) => s.key === slot)?.label || slot;
}

export function ThemeInspectorOverlay({
  palette,
  initialSlot = 'bgPage',
  onChangeColor,
  onDone,
}: ThemeInspectorOverlayProps) {
  const [selectedSlot, setSelectedSlot] = useState<ThemeSlotKey>(initialSlot);
  const [hoverBox, setHoverBox] = useState<HoverBox | null>(null);
  const [blurReady, setBlurReady] = useState(false);

  useEffect(() => {
    document.body.style.cursor = 'crosshair';

    function isOwnUi(target: EventTarget | null): boolean {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest('[data-theme-inspector="true"]') ||
          target.closest('[data-color-picker-popover="true"]')
      );
    }

    function handleMove(e: MouseEvent) {
      if (isOwnUi(e.target)) {
        setHoverBox(null);
        return;
      }
      const detected = detectThemeSlot(e.target instanceof Element ? e.target : null);
      if (!detected) {
        setHoverBox(null);
        return;
      }
      const rect = detected.target.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) {
        setHoverBox(null);
        return;
      }
      setHoverBox({
        top: Math.max(2, rect.top),
        left: Math.max(2, rect.left),
        width: Math.min(rect.width, window.innerWidth - 4),
        height: Math.min(rect.height, window.innerHeight - 4),
        slot: detected.slot,
      });
    }

    function handleClick(e: MouseEvent) {
      if (isOwnUi(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      const detected = detectThemeSlot(e.target instanceof Element ? e.target : null);
      const nextSlot = detected?.slot ?? 'bgPage';
      sfx.select();
      setSelectedSlot(nextSlot);
    }

    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        // Let open color picker close first before exiting inspector
        if (document.querySelector('[data-color-picker-popover="true"]')) return;
        e.preventDefault();
        onDone();
      }
    }

    window.addEventListener('mousemove', handleMove, true);
    window.addEventListener('click', handleClick, true);
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', handleMove, true);
      window.removeEventListener('click', handleClick, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [onDone]);

  const activeLabel = getSlotLabel(selectedSlot);
  const activeHex = palette[selectedSlot];

  const ui = (
    <>
      {/* Live element highlight outline */}
      {hoverBox && (
        <div
          className="pointer-events-none fixed z-[75] rounded-md border-2 transition-all duration-75"
          style={{
            top: hoverBox.top,
            left: hoverBox.left,
            width: hoverBox.width,
            height: hoverBox.height,
            borderColor: 'var(--accent)',
            backgroundColor: 'var(--accent-ring)',
          }}
          aria-hidden="true"
        >
          <span
            className="absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold shadow-sm"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            {getSlotLabel(hoverBox.slot)}
          </span>
        </div>
      )}

      {/* Floating bottom toolbar */}
      <motion.div
        data-theme-inspector="true"
        data-blur-ready={blurReady ? 'true' : 'false'}
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.18, ease: T3_EASE }}
        onAnimationComplete={() => setBlurReady(true)}
        className="surface-popover fixed inset-x-3 bottom-4 z-[80] mx-auto w-auto max-w-[540px] cursor-default space-y-2.5 p-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2"
        role="dialog"
        aria-label="Chọn màu trên trang"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <MousePointerClick className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span className="truncate text-sm font-semibold">{activeLabel}</span>
          </div>

          <div className="flex items-center gap-2">
            <ColorPickerPopover
              id="inspector-slot-color"
              value={activeHex}
              active
              onChange={(hex) => onChangeColor(selectedSlot, hex)}
            />
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onDone();
              }}
              className="btn-primary flex items-center gap-1 px-3 py-1.5 text-xs"
            >
              <Check className="h-3.5 w-3.5" />
              Xong
            </button>
          </div>
        </div>

        {/* Quick slot switcher pills */}
        <div className="no-scrollbar flex gap-1 overflow-x-auto pb-0.5">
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
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium transition-colors"
                style={{
                  borderColor: active ? 'var(--accent)' : 'var(--border)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                }}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border"
                  style={{
                    backgroundColor: palette[slot.key],
                    borderColor: 'rgba(0,0,0,0.18)',
                  }}
                />
                {slot.shortLabel}
              </button>
            );
          })}
        </div>
      </motion.div>
    </>
  );

  return typeof document !== 'undefined' ? createPortal(ui, document.body) : null;
}
