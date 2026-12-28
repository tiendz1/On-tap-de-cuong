import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Crop,
  FileUp,
  ImagePlus,
  Loader2,
  X,
} from 'lucide-react';
import { useBackdropDismiss } from '../hooks/useBackdropDismiss';
import { T3_CARD_SPRING, T3_EASE, T3_REVEAL_MOTION } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

let cropperPdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

async function loadCropperPdfJs() {
  if (!cropperPdfjsPromise) {
    cropperPdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, workerMod]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
      return pdfjs;
    });
  }
  return cropperPdfjsPromise;
}

interface PdfImageCropperProps {
  questionLabel: string;
  initialImageUrl?: string;
  onSaveImage: (imageUrl: string, caption?: string) => Promise<void> | void;
  onClose: () => void;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Compresses an HTMLCanvasElement or HTMLImageElement into a compact WebP/JPEG data URL
 * suitable for storing directly inside Firestore documents (typically 20-65 KB).
 */
export function compressCanvasToDataUrl(canvas: HTMLCanvasElement, maxWidth = 820): string {
  let targetCanvas = canvas;
  if (canvas.width > maxWidth) {
    const scale = maxWidth / canvas.width;
    const resized = document.createElement('canvas');
    resized.width = Math.round(canvas.width * scale);
    resized.height = Math.round(canvas.height * scale);
    const rctx = resized.getContext('2d');
    if (rctx) {
      rctx.fillStyle = '#ffffff';
      rctx.fillRect(0, 0, resized.width, resized.height);
      rctx.drawImage(canvas, 0, 0, resized.width, resized.height);
      targetCanvas = resized;
    }
  }

  const webp = targetCanvas.toDataURL('image/webp', 0.84);
  if (webp.startsWith('data:image/webp') && webp.length < 180_000) {
    return webp;
  }
  const jpeg = targetCanvas.toDataURL('image/jpeg', 0.82);
  if (jpeg.length < 180_000) return jpeg;
  return targetCanvas.toDataURL('image/jpeg', 0.65);
}

async function compressImageFile(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Không khởi tạo được canvas.');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const dataUrl = compressCanvasToDataUrl(canvas, 820);
        URL.revokeObjectURL(url);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Không đọc được file ảnh.'));
    };
    img.src = url;
  });
}

export function PdfImageCropper({
  questionLabel,
  initialImageUrl,
  onSaveImage,
  onClose,
}: PdfImageCropperProps) {
  const [mode, setMode] = useState<'pdf' | 'upload' | 'url'>('pdf');
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [rendering, setRendering] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(initialImageUrl || '');
  const [urlInput, setUrlInput] = useState<string>(
    initialImageUrl && !initialImageUrl.startsWith('data:') ? initialImageUrl : ''
  );
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const backdropDismiss = useBackdropDismiss(onClose);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    async function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const blob = item.getAsFile();
          if (blob) {
            try {
              setError(null);
              const compressed = await compressImageFile(blob);
              setPreviewUrl(compressed);
              setMode('upload');
              sfx.select();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Không đọc được ảnh.');
            }
          }
          break;
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return;
      setRendering(true);
      setCropRect(null);
      try {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1.8 });
        const canvas = canvasRef.current;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không hiển thị được trang PDF.');
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }
    renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum]);

  async function handlePdfFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setRendering(true);
    try {
      const [pdfjsLib, buffer] = await Promise.all([loadCropperPdfJs(), file.arrayBuffer()]);
      const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setPageNum(1);
      sfx.select();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không mở được file PDF.');
      setRendering(false);
    }
  }

  async function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      setPreviewUrl(compressed);
      sfx.select();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đọc được ảnh.');
    }
  }

  function getCanvasCoords(e: React.MouseEvent<HTMLCanvasElement>): { x: number; y: number } {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function handleMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!canvasRef.current) return;
    const pt = getCanvasCoords(e);
    setDragStart(pt);
    setCropRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
  }

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!dragStart || !canvasRef.current) return;
    const pt = getCanvasCoords(e);
    setCropRect({
      x: Math.min(dragStart.x, pt.x),
      y: Math.min(dragStart.y, pt.y),
      w: Math.abs(pt.x - dragStart.x),
      h: Math.abs(pt.y - dragStart.y),
    });
  }

  function handleMouseUp() {
    if (!dragStart || !cropRect || !canvasRef.current) {
      setDragStart(null);
      return;
    }
    setDragStart(null);
    if (cropRect.w < 16 || cropRect.h < 16) return;

    const srcCanvas = canvasRef.current;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = Math.round(cropRect.w);
    outCanvas.height = Math.round(cropRect.h);
    const outCtx = outCanvas.getContext('2d');
    if (outCtx) {
      outCtx.fillStyle = '#ffffff';
      outCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);
      outCtx.drawImage(
        srcCanvas,
        cropRect.x,
        cropRect.y,
        cropRect.w,
        cropRect.h,
        0,
        0,
        outCanvas.width,
        outCanvas.height
      );
      setPreviewUrl(compressCanvasToDataUrl(outCanvas, 820));
      sfx.select();
    }
  }

  async function handleConfirmSave() {
    const finalUrl = mode === 'url' ? urlInput.trim() : previewUrl;
    if (!finalUrl) return;
    setSaving(true);
    setError(null);
    try {
      await onSaveImage(finalUrl, caption.trim() || undefined);
      sfx.correct(1);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được ảnh.');
    } finally {
      setSaving(false);
    }
  }

  const canvasW = canvasRef.current?.width || 1;
  const canvasH = canvasRef.current?.height || 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16, ease: T3_EASE }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-5"
      {...backdropDismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Thêm ảnh"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={T3_CARD_SPRING}
        onClick={(e) => e.stopPropagation()}
        className="surface-popover flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 className="truncate text-base font-bold sm:text-lg">
            Thêm ảnh · {questionLabel}
          </h2>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onClose();
            }}
            className="btn-secondary p-1.5"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-2.5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <SlidingSegmentedControl
            value={mode}
            size="xs"
            onChange={(next) => {
              sfx.select();
              setMode(next);
            }}
            options={[
              {
                value: 'pdf',
                label: (
                  <>
                    <Crop className="h-3.5 w-3.5" />
                    Cắt từ PDF
                  </>
                ),
              },
              {
                value: 'upload',
                label: (
                  <>
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    Tải ảnh
                  </>
                ),
              },
              {
                value: 'url',
                label: (
                  <>
                    <ImagePlus className="h-3.5 w-3.5" />
                    URL
                  </>
                ),
              },
            ]}
          />

          {mode === 'pdf' && pdfDoc && (
            <div className="flex items-center gap-1.5 text-xs tabular-nums sm:text-sm">
              <button
                type="button"
                disabled={pageNum <= 1 || rendering}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                className="btn-secondary p-1"
                aria-label="Trang trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-1 font-medium">
                {pageNum}/{numPages}
              </span>
              <button
                type="button"
                disabled={pageNum >= numPages || rendering}
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                className="btn-secondary p-1"
                aria-label="Trang sau"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                Đổi file
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                key="cropper-error"
                {...T3_REVEAL_MOTION}
                className="mb-4 rounded-lg border px-3.5 py-2.5 text-sm"
                style={{
                  borderColor: 'var(--err)',
                  backgroundColor: 'var(--err-soft)',
                  color: 'var(--err)',
                }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <input
            ref={pdfInputRef}
            type="file"
            accept=".pdf"
            onChange={handlePdfFileChange}
            className="hidden"
          />
          <input
            ref={imgInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageFileChange}
            className="hidden"
          />

          <AnimatePresence mode="wait" initial={false}>
            {mode === 'pdf' && (
              <motion.div
                key="cropper-mode-pdf"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: T3_EASE }}
                className="space-y-3"
              >
                {!pdfDoc ? (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.005 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => {
                      sfx.click();
                      pdfInputRef.current?.click();
                    }}
                    className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-transparent px-5 py-12 text-center transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    <FileUp className="mb-2.5 h-8 w-8" style={{ color: 'var(--accent)' }} />
                    <span className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Chọn file PDF
                    </span>
                    <span className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                      Kéo chuột khoanh vùng ảnh cần cắt
                    </span>
                  </motion.button>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      Kéo chuột để khoanh vùng ảnh
                    </div>
                    <div
                      className="relative mx-auto inline-block max-w-full select-none overflow-hidden rounded-lg border"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <canvas
                        ref={canvasRef}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        className="block max-w-full cursor-crosshair"
                        style={{ maxHeight: '50vh', width: 'auto', height: 'auto' }}
                      />
                      {cropRect && cropRect.w > 4 && cropRect.h > 4 && (
                        <div
                          className="pointer-events-none absolute border-2"
                          style={{
                            borderColor: 'var(--accent)',
                            backgroundColor: 'var(--accent-ring)',
                            left: `${(cropRect.x / canvasW) * 100}%`,
                            top: `${(cropRect.y / canvasH) * 100}%`,
                            width: `${(cropRect.w / canvasW) * 100}%`,
                            height: `${(cropRect.h / canvasH) * 100}%`,
                          }}
                        />
                      )}
                      {rendering && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <Loader2 className="h-7 w-7 animate-spin text-white" />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {mode === 'upload' && (
              <motion.button
                key="cropper-mode-upload"
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: T3_EASE }}
                whileHover={{ scale: 1.005 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  sfx.click();
                  imgInputRef.current?.click();
                }}
                className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-transparent px-5 py-12 text-center transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <ImagePlus className="mb-2.5 h-8 w-8" style={{ color: 'var(--accent)' }} />
                <span className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Chọn hoặc dán ảnh
                </span>
                <span className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  PNG, JPG, WebP
                </span>
              </motion.button>
            )}

            {mode === 'url' && (
              <motion.div
                key="cropper-mode-url"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: T3_EASE }}
                className="space-y-2"
              >
                <label className="block text-sm font-medium">Đường dẫn ảnh</label>
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    setPreviewUrl(e.target.value.trim());
                  }}
                  placeholder="./images/hinh.png hoặc https://..."
                  className="input-field w-full px-3.5 py-2 text-sm"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Preview */}
          <AnimatePresence initial={false}>
            {previewUrl && (
              <motion.div
                key="cropper-preview"
                {...T3_REVEAL_MOTION}
                className="mt-4 rounded-xl border p-3.5"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Xem trước
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {previewUrl.startsWith('data:')
                      ? `~${Math.round((previewUrl.length * 0.75) / 1024)} KB`
                      : 'URL ngoài'}
                  </span>
                </div>
                <div className="flex justify-center rounded-lg bg-white p-2">
                  <img
                    src={previewUrl}
                    alt="Xem trước ảnh"
                    className="max-h-48 max-w-full object-contain"
                  />
                </div>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Chú thích (không bắt buộc)"
                  className="input-field mt-2.5 w-full px-3 py-1.5 text-sm"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-end gap-2 border-t px-5 py-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <button type="button" onClick={onClose} className="btn-secondary px-4 py-1.5 text-sm">
            Hủy
          </button>
          <button
            type="button"
            disabled={saving || !(mode === 'url' ? urlInput.trim() : previewUrl)}
            onClick={handleConfirmSave}
            className="btn-primary flex items-center gap-1.5 px-4 py-1.5 text-sm"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Lưu ảnh
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
