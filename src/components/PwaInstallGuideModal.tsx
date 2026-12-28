import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import {
  CUSTOM_ALL_DEVICES_VIDEO_URL,
  canPromptPwaInstall,
  detectDeviceEnvironment,
  promptPwaInstall,
  subscribePwaInstallChange,
  type DevicePlatform,
} from '../utils/pwa';
import { useBackdropDismiss } from '../hooks/useBackdropDismiss';
import { T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { BrandMark } from './BrandMark';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface BrowserGuide {
  id: string;
  label: string;
  steps: string[];
  note?: string;
  videoQuery?: string;
}

const YT_SEARCH = (q: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

const PLATFORM_GUIDES: Record<DevicePlatform, BrowserGuide[]> = {
  ios: [
    {
      id: 'ios-safari',
      label: 'Safari',
      steps: [
        'Bấm **Chia sẻ** ở thanh dưới cùng (biểu tượng ô vuông mũi tên lên).',
        'Cuộn xuống, chọn **Thêm vào MH chính**.',
        'Bấm **Thêm** ở góc trên bên phải.',
      ],
      videoQuery: 'thêm trang web vào màn hình chính iPhone Safari',
    },
    {
      id: 'ios-other',
      label: 'Chrome / Edge / Firefox',
      steps: [
        'Bấm **Chia sẻ** trên thanh địa chỉ.',
        'Chọn **Thêm vào Màn hình chính**.',
        'Bấm **Thêm** để xác nhận.',
      ],
      note: 'Yêu cầu iOS 16.4 trở lên. Nếu không thấy mục này, hãy mở bằng Safari.',
      videoQuery: 'thêm trang web vào màn hình chính Chrome iPhone',
    },
    {
      id: 'ios-inapp',
      label: 'Zalo / Messenger',
      steps: [
        'Bấm **⋯** hoặc biểu tượng la bàn ở góc màn hình.',
        'Chọn **Mở bằng Safari**.',
        'Trong Safari, bấm **Chia sẻ** → **Thêm vào MH chính** → **Thêm**.',
      ],
      videoQuery: 'mở link Zalo Facebook bằng Safari thêm vào màn hình chính',
    },
  ],
  android: [
    {
      id: 'android-chrome',
      label: 'Chrome',
      steps: [
        'Bấm **⋮** ở góc trên bên phải.',
        'Chọn **Cài đặt ứng dụng** hoặc **Thêm vào màn hình chính**.',
        'Bấm **Cài đặt** để hoàn tất.',
      ],
      videoQuery: 'cài đặt PWA thêm vào màn hình chính Chrome Android',
    },
    {
      id: 'android-samsung',
      label: 'Samsung',
      steps: [
        'Bấm **↓** trên thanh địa chỉ hoặc **☰** ở góc dưới.',
        'Chọn **Thêm trang vào** → **Màn hình chờ**.',
        'Bấm **Thêm** hoặc **Cài đặt**.',
      ],
      videoQuery: 'thêm trang web vào màn hình chờ Samsung Internet',
    },
    {
      id: 'android-other',
      label: 'Edge / Firefox / Cốc Cốc',
      steps: [
        'Mở menu trình duyệt (**⋯**, **⋮** hoặc **☰**).',
        'Edge / Firefox: chọn **Thêm vào điện thoại** hoặc **Cài đặt**.',
        'Cốc Cốc / Brave: chọn **Thêm vào màn hình chính**.',
      ],
      videoQuery: 'thêm trang web vào màn hình chính Edge Firefox Android',
    },
    {
      id: 'android-inapp',
      label: 'Zalo / Messenger',
      steps: [
        'Bấm **⋮** hoặc **⋯** ở góc trên bên phải.',
        'Chọn **Mở bằng Chrome** hoặc **Mở bằng trình duyệt**.',
        'Trong Chrome, bấm **⋮** → **Cài đặt ứng dụng**.',
      ],
      videoQuery: 'mở link Zalo Messenger bằng Chrome Android',
    },
  ],
  desktop: [
    {
      id: 'desktop-chrome',
      label: 'Chrome / Cốc Cốc',
      steps: [
        'Bấm biểu tượng **Cài đặt** ở cuối thanh địa chỉ.',
        'Hoặc mở **⋮** → **Truyền, lưu và chia sẻ** → **Cài đặt trang dưới dạng ứng dụng**.',
        'Bấm **Cài đặt**.',
      ],
      videoQuery: 'cài đặt trang web làm ứng dụng Chrome máy tính',
    },
    {
      id: 'desktop-edge',
      label: 'Edge',
      steps: [
        'Bấm biểu tượng **Cài đặt** ở cuối thanh địa chỉ.',
        'Hoặc mở **⋯** → **Ứng dụng** → **Cài đặt trang web này dưới dạng ứng dụng**.',
        'Bấm **Cài đặt**.',
      ],
      videoQuery: 'cài trang web làm ứng dụng Microsoft Edge',
    },
    {
      id: 'desktop-safari',
      label: 'Safari',
      steps: [
        'Mở menu **Tệp** trên thanh menu macOS.',
        'Chọn **Thêm vào Dock...**.',
        'Bấm **Thêm**.',
      ],
      note: 'Yêu cầu macOS Sonoma trở lên.',
      videoQuery: 'thêm trang web vào Dock Safari macOS',
    },
    {
      id: 'desktop-firefox',
      label: 'Firefox',
      steps: [
        'Firefox máy tính chưa hỗ trợ cài trang web thành ứng dụng riêng.',
        'Lưu dấu trang hoặc mở bằng **Chrome** / **Edge** / **Safari** để cài.',
      ],
    },
  ],
};

function renderStepText(step: string) {
  const parts = step.split(/(\*\*[^*]+\*\*|→)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <kbd
          key={i}
          className="inline-block rounded-md border px-1.5 py-0.5 align-baseline font-sans text-[12.5px] font-semibold leading-none"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          {part.slice(2, -2)}
        </kbd>
      );
    }
    if (part === '→') {
      return (
        <span key={i} className="mx-0.5 font-semibold" style={{ color: 'var(--text-muted)' }}>
          →
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function pickInitialBrowserId(platform: DevicePlatform, browser: string, isInApp: boolean): string {
  if (platform === 'ios') {
    if (isInApp) return 'ios-inapp';
    if (browser === 'chrome' || browser === 'edge' || browser === 'firefox') return 'ios-other';
    return 'ios-safari';
  }
  if (platform === 'android') {
    if (isInApp) return 'android-inapp';
    if (browser === 'samsung') return 'android-samsung';
    if (browser === 'edge' || browser === 'coccoc' || browser === 'firefox') return 'android-other';
    return 'android-chrome';
  }
  if (browser === 'edge') return 'desktop-edge';
  if (browser === 'safari') return 'desktop-safari';
  if (browser === 'firefox') return 'desktop-firefox';
  return 'desktop-chrome';
}

interface PwaInstallGuideModalProps {
  isAutoPrompt?: boolean;
  onClose: () => void;
  onDismissForever?: () => void;
}

export function PwaInstallGuideModal({
  isAutoPrompt = false,
  onClose,
  onDismissForever,
}: PwaInstallGuideModalProps) {
  const env = useMemo(() => detectDeviceEnvironment(), []);
  const backdropDismiss = useBackdropDismiss(onClose);
  const [platform, setPlatform] = useState<DevicePlatform>(env.platform);
  const [browserId, setBrowserId] = useState<string>(() =>
    pickInitialBrowserId(env.platform, env.browser, env.isInAppBrowser)
  );
  const [nativeInstallReady, setNativeInstallReady] = useState(() => canPromptPwaInstall());
  const [installing, setInstalling] = useState(false);
  const [installedOk, setInstalledOk] = useState(false);
  const stepsContentRef = useRef<HTMLDivElement>(null);
  const [stepsHeight, setStepsHeight] = useState<number | 'auto'>('auto');

  useLayoutEffect(() => {
    const el = stepsContentRef.current;
    if (!el) return;
    const measure = () => setStepsHeight(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [platform, browserId]);

  useEffect(() => {
    return subscribePwaInstallChange(() => {
      setNativeInstallReady(canPromptPwaInstall());
    });
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const guides = PLATFORM_GUIDES[platform];
  const activeGuide = guides.find((g) => g.id === browserId) || guides[0];

  function handlePlatformChange(next: DevicePlatform) {
    sfx.select();
    setPlatform(next);
    setBrowserId(PLATFORM_GUIDES[next][0].id);
  }

  async function handleNativeInstall() {
    setInstalling(true);
    sfx.click();
    try {
      const outcome = await promptPwaInstall();
      if (outcome === 'accepted') {
        setInstalledOk(true);
        sfx.complete();
        window.setTimeout(() => onClose(), 1000);
      }
    } finally {
      setInstalling(false);
    }
  }

  const videoUrl = CUSTOM_ALL_DEVICES_VIDEO_URL || (activeGuide.videoQuery ? YT_SEARCH(activeGuide.videoQuery) : '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-2.5 sm:items-center sm:p-4"
      {...backdropDismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Cài ứng dụng"
    >
      <div
        className="animate-backdrop-fade pointer-events-none absolute inset-0 bg-black/35"
        aria-hidden="true"
      />
      <div
        className="surface-popover animate-modal-in relative z-10 max-h-[calc(100dvh-1.5rem)] w-full max-w-[460px] overflow-y-auto p-5 sm:max-h-[calc(100dvh-2.5rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 border-b pb-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size={30} />
            <h2 className="truncate text-base font-semibold">Cài ứng dụng</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onClose();
            }}
            className="btn-secondary shrink-0 p-1.5"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* In-app browser warning */}
          {env.isInAppBrowser && (
            <div
              className="flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs leading-relaxed"
              style={{
                borderColor: 'var(--warn)',
                backgroundColor: 'var(--warn-soft)',
                color: 'var(--text-primary)',
              }}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--warn)' }} />
              <span>
                Đang mở trong <strong>{env.inAppName}</strong>. Mở bằng{' '}
                <strong>{env.platform === 'ios' ? 'Safari' : 'Chrome'}</strong> để cài.
              </span>
            </div>
          )}

          {/* Direct native install button (Chromium) */}
          {nativeInstallReady && !installedOk && (
            <button
              type="button"
              disabled={installing}
              onClick={handleNativeInstall}
              className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm"
            >
              <Download className="h-4 w-4 shrink-0" />
              {installing ? 'Đang mở...' : 'Cài đặt ngay'}
            </button>
          )}

          {installedOk && (
            <div
              className="flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium"
              style={{
                borderColor: 'var(--ok)',
                backgroundColor: 'var(--ok-soft)',
                color: 'var(--ok)',
              }}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Đã cài đặt.
            </div>
          )}

          {/* Platform & Browser selectors */}
          <div className="space-y-2.5">
            <SlidingSegmentedControl
              value={platform}
              onChange={handlePlatformChange}
              size="xs"
              fullWidth
              options={[
                {
                  value: 'ios',
                  label: (
                    <>
                      <Smartphone className="h-3.5 w-3.5 shrink-0" />
                      <span>iOS</span>
                    </>
                  ),
                },
                {
                  value: 'android',
                  label: (
                    <>
                      <Smartphone className="h-3.5 w-3.5 shrink-0" />
                      <span>Android</span>
                    </>
                  ),
                },
                {
                  value: 'desktop',
                  label: (
                    <>
                      <Monitor className="h-3.5 w-3.5 shrink-0" />
                      <span>Máy tính</span>
                    </>
                  ),
                },
              ]}
            />

            <div className="flex flex-wrap gap-1.5">
              {guides.map((g) => {
                const selected = g.id === activeGuide.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      sfx.select();
                      setBrowserId(g.id);
                    }}
                    className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                    style={{
                      borderColor: selected ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                      color: selected ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Steps with smooth animated height expand/collapse */}
          <div
            className="overflow-hidden rounded-lg border"
            style={{
              height: stepsHeight === 'auto' ? 'auto' : `${stepsHeight}px`,
              transition: 'height 260ms cubic-bezier(0.22, 1, 0.36, 1)',
              borderColor: 'var(--border)',
              backgroundColor: 'var(--bg-subtle)',
            }}
          >
            <div ref={stepsContentRef} className="p-3.5">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${platform}-${activeGuide.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: T3_EASE }}
                  className="space-y-3"
                >
                  <ol className="m-0 list-none space-y-3 p-0">
                    {activeGuide.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                        <span
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums"
                          style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-text)',
                          }}
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1" style={{ color: 'var(--text-secondary)' }}>
                          {renderStepText(step)}
                        </span>
                      </li>
                    ))}
                  </ol>

                  {activeGuide.note && (
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {activeGuide.note}
                    </p>
                  )}

                  {videoUrl && (
                    <a
                      href={videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => sfx.click()}
                      className="inline-flex items-center gap-1 text-xs font-medium no-underline hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      Xem hướng dẫn video
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Footer */}
          <div
            className="flex items-center justify-between gap-2 border-t pt-3.5"
            style={{ borderColor: 'var(--border)' }}
          >
            {isAutoPrompt && onDismissForever ? (
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onDismissForever();
                }}
                className="cursor-pointer border-0 bg-transparent px-1 py-1 text-xs font-medium hover:underline"
                style={{ color: 'var(--text-muted)' }}
              >
                Không hiện lại
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => {
                sfx.click();
                onClose();
              }}
              className="btn-secondary px-4 py-1.5 text-sm"
            >
              {isAutoPrompt ? 'Để sau' : 'Đóng'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
