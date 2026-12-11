import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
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

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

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

  // Try WebP first (much smaller for diagrams), fallback to JPEG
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
        if (!ctx) throw new Error('Không thể khởi tạo canvas.');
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
      reject(new Error('Không thể đọc file ảnh này.'));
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
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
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

  // Support Ctrl+V paste screenshot anywhere inside the modal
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
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Không đọc được ảnh từ clipboard.');
            }
          }
          break;
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  // Render current PDF page onto canvas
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
          setError(err instanceof Error ? err.message : 'Không thể hiển thị trang PDF.');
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
      const buffer = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setPageNum(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể mở file PDF này.');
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đọc ảnh này.');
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
    }
  }

  async function handleConfirmSave() {
    const finalUrl = mode === 'url' ? urlInput.trim() : previewUrl;
    if (!finalUrl) return;
    setSaving(true);
    setError(null);
    try {
      await onSaveImage(finalUrl, caption.trim() || undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu ảnh vào câu hỏi.');
    } finally {
      setSaving(false);
    }
  }

  const canvasW = canvasRef.current?.width || 1;
  const canvasH = canvasRef.current?.height || 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Lấy và gắn ảnh minh họa cho câu hỏi"
    >
      <div className="surface-card flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold">Lấy ảnh từ đề cho {questionLabel}</h2>
            <p className="m-0 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Mẹo nhanh: bạn có thể cắt trực tiếp từ file PDF đề thi hoặc bấm Win+Shift+S rồi nhấn Ctrl+V ngay tại đây.
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-secondary p-1.5" aria-label="Đóng">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-2.5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <div
            className="flex rounded-lg border p-0.5 text-sm"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
          >
            <button
              type="button"
              onClick={() => setMode('pdf')}
              className="flex items-center gap-1.5 rounded-md px-3 py-1 font-medium"
              style={{
                backgroundColor: mode === 'pdf' ? 'var(--accent-soft)' : 'transparent',
                color: mode === 'pdf' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <Crop className="h-4 w-4" />
              Cắt ảnh từ file PDF
            </button>
            <button
              type="button"
              onClick={() => setMode('upload')}
              className="flex items-center gap-1.5 rounded-md px-3 py-1 font-medium"
              style={{
                backgroundColor: mode === 'upload' ? 'var(--accent-soft)' : 'transparent',
                color: mode === 'upload' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <ClipboardPaste className="h-4 w-4" />
              Tải ảnh / Dán Ctrl+V
            </button>
            <button
              type="button"
              onClick={() => setMode('url')}
              className="flex items-center gap-1.5 rounded-md px-3 py-1 font-medium"
              style={{
                backgroundColor: mode === 'url' ? 'var(--accent-soft)' : 'transparent',
                color: mode === 'url' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <ImagePlus className="h-4 w-4" />
              Đường dẫn URL
            </button>
          </div>

          {mode === 'pdf' && pdfDoc && (
            <div className="flex items-center gap-2 text-sm tabular-nums">
              <button
                type="button"
                disabled={pageNum <= 1 || rendering}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                className="btn-secondary p-1"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>
                Trang {pageNum} / {numPages}
              </span>
              <button
                type="button"
                disabled={pageNum >= numPages || rendering}
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                className="btn-secondary p-1"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                Đổi file PDF
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {error && (
            <div
              className="mb-4 rounded-lg border p-3 text-sm"
              style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)', color: 'var(--err)' }}
            >
              {error}
            </div>
          )}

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

          {mode === 'pdf' && (
            <div className="space-y-4">
              {!pdfDoc ? (
                <div
                  onClick={() => pdfInputRef.current?.click()}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed py-12 text-center"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  <FileUp className="mb-2 h-8 w-8" style={{ color: 'var(--accent)' }} />
                  <div className="text-base font-semibold">Chọn file PDF đề thi để khoanh cắt hình</div>
                  <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Sau khi mở trang PDF, bạn chỉ cần kéo chuột khoanh vùng sơ đồ / biểu đồ là tự cắt thành ảnh sắc nét.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                    Kéo chuột trực tiếp trên trang PDF bên dưới để khoanh cắt vùng hình ảnh cần lấy:
                  </div>
                  <div
                    className="relative mx-auto inline-block max-w-full overflow-hidden rounded-lg border select-none"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <canvas
                      ref={canvasRef}
                      onMouseDown={handleMouseDown}
                      onMouseMove={handleMouseMove}
                      onMouseUp={handleMouseUp}
                      className="block max-w-full cursor-crosshair"
                      style={{ maxHeight: '52vh', width: 'auto', height: 'auto' }}
                    />
                    {cropRect && cropRect.w > 4 && cropRect.h > 4 && (
                      <div
                        className="pointer-events-none absolute border-2"
                        style={{
                          borderColor: 'var(--accent)',
                          backgroundColor: 'rgba(15, 106, 88, 0.16)',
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
            </div>
          )}

          {mode === 'upload' && (
            <div
              onClick={() => imgInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed py-10 text-center"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <ImagePlus className="mb-2 h-8 w-8" style={{ color: 'var(--accent)' }} />
              <div className="text-base font-semibold">
                Bấm chọn file ảnh (.png, .jpg, .webp) hoặc nhấn Ctrl+V để dán ảnh vừa chụp
              </div>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Ảnh sẽ được tự động nén gọn dung lượng (~30-60 KB) để lưu mượt lên Firebase Database.
              </p>
            </div>
          )}

          {mode === 'url' && (
            <div className="space-y-3">
              <label className="block text-sm font-semibold">
                Link ảnh (URL https://... hoặc đường dẫn trong repo như ./images/hinh-1.png)
              </label>
              <input
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setPreviewUrl(e.target.value.trim());
                }}
                placeholder="./images/so-do-tieu-hoa.png hoặc https://..."
                className="input-field w-full px-3.5 py-2 text-sm"
              />
            </div>
          )}

          {/* Live Cropped / Selected Image Preview */}
          {previewUrl && (
            <div className="mt-5 rounded-xl border p-4" style={{ borderColor: 'var(--border)' }}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold" style={{ color: 'var(--ok)' }}>
                  Xem trước ảnh sẽ gắn vào câu hỏi
                </span>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {previewUrl.startsWith('data:')
                    ? `Dung lượng: ~${Math.round((previewUrl.length * 0.75) / 1024)} KB`
                    : 'Ảnh liên kết ngoài'}
                </span>
              </div>
              <div className="flex justify-center rounded-lg bg-white p-2">
                <img
                  src={previewUrl}
                  alt="Xem trước ảnh đã cắt"
                  className="max-h-52 max-w-full object-contain"
                />
              </div>
              <div className="mt-3">
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Chú thích ảnh (tùy chọn, ví dụ: Sơ đồ hệ tiêu hóa người)"
                  className="input-field w-full px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-end gap-2 border-t px-5 py-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <button type="button" onClick={onClose} className="btn-secondary px-4 py-2 text-sm">
            Hủy
          </button>
          <button
            type="button"
            disabled={saving || !(mode === 'url' ? urlInput.trim() : previewUrl)}
            onClick={handleConfirmSave}
            className="btn-primary flex items-center gap-1.5 px-5 py-2 text-sm"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Gắn ảnh vào câu này
          </button>
        </div>
      </div>
    </div>
  );
}
