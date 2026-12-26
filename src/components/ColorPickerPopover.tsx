import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Pipette, Plus } from 'lucide-react';
import { T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { pickContrastText } from '../utils/themePalettes';

interface Hsv {
  h: number; // 0..360
  s: number; // 0..1
  v: number; // 0..1
}

const QUICK_SWATCHES = [
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#e11d48',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#0d9488',
];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toLowerCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

function hexToHsv(hex: string): Hsv {
  const norm = normalizeHex(hex) ?? '#2563eb';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }

  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round(clamp(n + m, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

interface ColorPickerPopoverProps {
  id?: string;
  value: string;
  active?: boolean;
  variant?: 'default' | 'swatch';
  onChange: (hex: string) => void;
}

export function ColorPickerPopover({
  id,
  value,
  active = false,
  variant = 'default',
  onChange,
}: ColorPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = useState(() => (normalizeHex(value) ?? '#2563eb').toUpperCase());
  const [pos, setPos] = useState<{ left: number; bottom: number } | null>(null);
  const [draggingSv, setDraggingSv] = useState(false);
  const [draggingHue, setDraggingHue] = useState(false);
  const [blurReady, setBlurReady] = useState(false);

  useEffect(() => {
    if (!open) setBlurReady(false);
  }, [open]);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);

  const supportsEyeDropper =
    typeof window !== 'undefined' && 'EyeDropper' in window;

  // Keep local HSV in sync when prop changes externally (avoid resetting hue while dragging/typing)
  useEffect(() => {
    const norm = normalizeHex(value);
    if (!norm) return;
    if (norm === hsvToHex(hsv.h, hsv.s, hsv.v)) return;
    setHsv(hexToHsv(norm));
    setHexDraft(norm.toUpperCase());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useLayoutEffect(() => {
    if (!open) return;
    function updatePos() {
      const btn = triggerRef.current;
      if (!btn || window.innerWidth < 640) {
        setPos(null);
        return;
      }
      const rect = btn.getBoundingClientRect();
      const width = 248;
      const estimatedHeight = 278;
      const left = clamp(rect.right - width, 12, window.innerWidth - width - 12);
      const spaceAbove = rect.top - 12;
      const bottom =
        spaceAbove >= estimatedHeight
          ? window.innerHeight - rect.top + 8
          : Math.max(12, window.innerHeight - rect.bottom - estimatedHeight - 8);
      setPos({ left, bottom });
    }
    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey, true);
    };
  }, [open]);

  function applyHsv(next: Hsv) {
    setHsv(next);
    const hex = hsvToHex(next.h, next.s, next.v);
    setHexDraft(hex.toUpperCase());
    onChange(hex);
  }

  function updateSvFromClient(clientX: number, clientY: number) {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = clamp((clientX - rect.left) / rect.width, 0, 1);
    const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    applyHsv({ h: hsv.h, s, v });
  }

  function updateHueFromClient(clientX: number) {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const h = clamp((clientX - rect.left) / rect.width, 0, 1) * 359.9;
    applyHsv({ h, s: hsv.s, v: hsv.v });
  }

  async function handleEyeDropper() {
    if (!supportsEyeDropper) return;
    try {
      const EyeDropperCtor = (
        window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }
      ).EyeDropper;
      const res = await new EyeDropperCtor().open();
      const norm = normalizeHex(res.sRGBHex);
      if (norm) {
        sfx.select();
        setHsv(hexToHsv(norm));
        setHexDraft(norm.toUpperCase());
        onChange(norm);
      }
    } catch {
      // User cancelled eyedropper
    }
  }

  const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
  const pureHueHex = hsvToHex(hsv.h, 1, 1);

  const popover = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={popoverRef}
          key="custom-color-popover"
          data-color-picker-popover="true"
          data-blur-ready={open && blurReady ? 'true' : 'false'}
          initial={{ opacity: 0, scale: 0.94, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 4 }}
          transition={{ duration: 0.16, ease: T3_EASE }}
          onAnimationComplete={() => {
            if (open) setBlurReady(true);
          }}
          style={
            pos
              ? {
                  position: 'fixed',
                  left: pos.left,
                  bottom: pos.bottom,
                  width: 248,
                  transformOrigin: 'bottom right',
                }
              : {
                  transformOrigin: 'bottom center',
                }
          }
          className={`surface-popover z-[70] space-y-3 p-3 ${
            pos ? '' : 'fixed inset-x-4 bottom-4 mx-auto max-w-[280px]'
          }`}
          role="dialog"
          aria-label="Chọn màu tùy chỉnh"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* 2D Saturation / Value plane */}
          <div
            ref={svRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDraggingSv(true);
              updateSvFromClient(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingSv) return;
              updateSvFromClient(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDraggingSv(false)}
            onPointerCancel={() => setDraggingSv(false)}
            className="relative h-36 w-full cursor-crosshair touch-none select-none overflow-hidden rounded-lg border"
            style={{
              backgroundColor: pureHueHex,
              borderColor: 'var(--border)',
              backgroundImage:
                'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: currentHex,
                boxShadow: '0 0 0 1px rgba(0,0,0,0.28), 0 2px 6px rgba(0,0,0,0.25)',
              }}
            />
          </div>

          {/* Hue slider + optional eyedropper */}
          <div className="flex items-center gap-2">
            {supportsEyeDropper && (
              <button
                type="button"
                onClick={handleEyeDropper}
                className="btn-secondary flex h-7 w-7 shrink-0 items-center justify-center p-0"
                title="Hút màu trên màn hình"
                aria-label="Hút màu trên màn hình"
              >
                <Pipette className="h-3.5 w-3.5" />
              </button>
            )}
            <div
              ref={hueRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDraggingHue(true);
                updateHueFromClient(e.clientX);
              }}
              onPointerMove={(e) => {
                if (!draggingHue) return;
                updateHueFromClient(e.clientX);
              }}
              onPointerUp={() => setDraggingHue(false)}
              onPointerCancel={() => setDraggingHue(false)}
              className="relative h-3.5 flex-1 cursor-pointer touch-none select-none rounded-full border"
              style={{
                borderColor: 'rgba(0,0,0,0.1)',
                background:
                  'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
              }}
              role="slider"
              aria-label="Sắc độ màu"
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(hsv.h)}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 h-4.5 w-4.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
                style={{
                  left: `${(hsv.h / 360) * 100}%`,
                  backgroundColor: pureHueHex,
                  boxShadow: '0 0 0 1px rgba(0,0,0,0.25), 0 1px 4px rgba(0,0,0,0.25)',
                }}
              />
            </div>
          </div>

          {/* Hex input + swatch */}
          <div className="flex items-center gap-2">
            <span
              className="h-7 w-7 shrink-0 rounded-md border"
              style={{
                backgroundColor: currentHex,
                borderColor: 'var(--border-strong)',
              }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={hexDraft}
              onChange={(e) => {
                const raw = e.target.value;
                setHexDraft(raw);
                const norm = normalizeHex(raw);
                if (norm) {
                  setHsv(hexToHsv(norm));
                  onChange(norm);
                }
              }}
              onBlur={() => {
                const norm = normalizeHex(hexDraft);
                setHexDraft((norm ?? currentHex).toUpperCase());
              }}
              maxLength={7}
              spellCheck={false}
              aria-label="Mã màu HEX"
              className="input-field h-7 min-w-0 flex-1 px-2 font-mono text-xs uppercase tabular-nums"
            />
          </div>

          {/* Quick swatches */}
          <div className="grid grid-cols-8 gap-1.5 pt-0.5">
            {QUICK_SWATCHES.map((hex) => {
              const selected = currentHex.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    sfx.select();
                    setHsv(hexToHsv(hex));
                    setHexDraft(hex.toUpperCase());
                    onChange(hex);
                  }}
                  className="h-5 w-5 cursor-pointer rounded-full border transition-transform hover:scale-110"
                  style={{
                    backgroundColor: hex,
                    borderColor: selected ? 'var(--text-primary)' : 'rgba(0,0,0,0.12)',
                    boxShadow: selected ? '0 0 0 2px var(--bg-surface-elevated) inset' : undefined,
                  }}
                  title={hex.toUpperCase()}
                  aria-label={`Chọn màu ${hex.toUpperCase()}`}
                />
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const normalizedValue = normalizeHex(value) ?? '#2563eb';
  const swatchInk = pickContrastText(normalizedValue);

  return (
    <>
      {variant === 'swatch' ? (
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Màu tùy chỉnh"
          title={active ? `Tùy chỉnh (${normalizedValue.toUpperCase()})` : 'Màu tùy chỉnh'}
          onClick={() => {
            sfx.click();
            setOpen((o) => !o);
          }}
          className="relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 p-0 transition-transform hover:scale-110 active:scale-95"
          style={{
            background: active
              ? normalizedValue
              : 'conic-gradient(#f43f5e, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #8b5cf6, #f43f5e)',
            boxShadow:
              active || open
                ? '0 0 0 2px var(--bg-surface-elevated), 0 0 0 4px var(--accent)'
                : 'inset 0 0 0 1px rgba(0,0,0,0.12)',
          }}
        >
          {active ? (
            <Pipette className="h-3.5 w-3.5" style={{ color: swatchInk }} />
          ) : (
            <span
              className="flex h-[18px] w-[18px] items-center justify-center rounded-full"
              style={{ backgroundColor: 'var(--bg-surface-elevated)' }}
              aria-hidden="true"
            >
              <Plus className="h-3 w-3" style={{ color: 'var(--text-secondary)' }} />
            </span>
          )}
        </button>
      ) : (
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => {
            sfx.click();
            setOpen((o) => !o);
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors hover:border-[var(--border-strong)]"
          style={{
            borderColor: active || open ? 'var(--accent)' : 'var(--border)',
            backgroundColor: active || open ? 'var(--accent-soft)' : 'var(--bg-subtle)',
          }}
        >
          <span
            className="h-4 w-4 shrink-0 rounded-full border"
            style={{
              backgroundColor: normalizedValue,
              borderColor: 'rgba(0,0,0,0.14)',
            }}
            aria-hidden="true"
          />
          <span
            className="font-mono text-xs font-medium uppercase tabular-nums"
            style={{
              color: active || open ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            {normalizedValue.toUpperCase()}
          </span>
        </button>
      )}

      {typeof document !== 'undefined' && createPortal(popover, document.body)}
    </>
  );
}
