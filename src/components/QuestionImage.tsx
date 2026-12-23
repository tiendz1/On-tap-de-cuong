import { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { resolveAssetUrl } from '../utils/router';

interface QuestionImageProps {
  src?: string;
  caption?: string;
  alt?: string;
}

export function QuestionImage({ src, caption, alt = 'Hình minh họa câu hỏi' }: QuestionImageProps) {
  const [zoomed, setZoomed] = useState(false);

  if (!src) return null;
  const resolvedSrc = resolveAssetUrl(src);

  return (
    <>
      <figure className="my-4">
        <div
          className="group relative inline-block max-w-full cursor-zoom-in overflow-hidden rounded-lg border"
          style={{ borderColor: 'var(--border)', backgroundColor: '#ffffff' }}
          onClick={() => setZoomed(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setZoomed(true);
            }
          }}
          title="Bấm để phóng to hình ảnh"
        >
          <img
            src={resolvedSrc}
            alt={alt}
            loading="lazy"
            className="block max-h-[340px] max-w-full object-contain p-1.5"
          />
          <span
            className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium opacity-85"
            style={{ backgroundColor: 'rgba(19, 27, 24, 0.78)', color: '#ffffff' }}
          >
            <ZoomIn className="h-3.5 w-3.5" />
            Phóng to
          </span>
        </div>
        {caption && (
          <figcaption className="mt-1.5 text-sm italic" style={{ color: 'var(--text-secondary)' }}>
            {caption}
          </figcaption>
        )}
      </figure>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Phóng to hình minh họa"
        >
          <div
            className="relative max-h-[92vh] max-w-[94vw] overflow-auto rounded-xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="btn-secondary absolute right-3 top-3 p-1.5 shadow"
              aria-label="Đóng ảnh phóng to"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={resolvedSrc}
              alt={alt}
              className="block max-h-[84vh] max-w-full object-contain"
            />
            {caption && (
              <p className="mt-2 text-center text-sm text-neutral-700">{caption}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
