import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Monitor,
  PlayCircle,
  Smartphone,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  CUSTOM_ALL_DEVICES_VIDEO_URL,
  canPromptPwaInstall,
  detectDeviceEnvironment,
  promptPwaInstall,
  subscribePwaInstallChange,
  type DevicePlatform,
} from '../utils/pwa';
import { sfx } from '../utils/sfx';
import { BrandMark } from './BrandMark';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface BrowserGuide {
  id: string;
  label: string;
  badge?: string;
  steps: string[];
  videoLabel: string;
  videoUrl: string;
}

const YT_SEARCH = (q: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

const ALL_DEVICES_VIDEO_URL =
  CUSTOM_ALL_DEVICES_VIDEO_URL ||
  YT_SEARCH('hướng dẫn cài đặt ứng dụng web PWA thêm vào màn hình chính iPhone Android máy tính');

const PLATFORM_GUIDES: Record<DevicePlatform, BrowserGuide[]> = {
  ios: [
    {
      id: 'ios-safari',
      label: 'Safari',
      badge: 'Khuyên dùng',
      steps: [
        'Mở trang Ôn Đề Cương bằng trình duyệt Safari trên iPhone / iPad.',
        'Bấm biểu tượng Chia sẻ (ô vuông có mũi tên hướng lên ⬆️) ở thanh dưới cùng.',
        'Cuộn xuống chọn "Thêm vào MH chính" (Add to Home Screen).',
        'Bấm "Thêm" ở góc phải trên → App sẽ xuất hiện ngoài màn hình chính như ứng dụng thật.',
      ],
      videoLabel: 'Xem video cài trên iPhone (Safari)',
      videoUrl: YT_SEARCH('hướng dẫn thêm trang web vào màn hình chính iPhone Safari'),
    },
    {
      id: 'ios-chrome',
      label: 'Chrome / Edge',
      steps: [
        'Mở trang web bằng Chrome hoặc Edge trên iPhone (iOS 16.4 trở lên).',
        'Bấm biểu tượng Chia sẻ (⬆️) ngay góc phải thanh địa chỉ phía trên.',
        'Chọn "Thêm vào Màn hình chính" (Add to Home Screen).',
        'Bấm "Thêm" để hoàn tất. (Nếu không thấy mục này, hãy mở trang bằng Safari).',
      ],
      videoLabel: 'Xem video cài trên Chrome iPhone',
      videoUrl: YT_SEARCH('hướng dẫn thêm trang web vào màn hình chính Chrome iPhone iOS'),
    },
    {
      id: 'ios-inapp',
      label: 'Zalo / Messenger',
      steps: [
        'Trình duyệt mở bên trong Zalo, Messenger, Facebook hay TikTok không cho phép cài trực tiếp.',
        'Bấm biểu tượng ⋯ hoặc nút la bàn Safari ở góc dưới / góc phải màn hình.',
        'Chọn "Mở bằng Safari" (hoặc "Mở bằng trình duyệt mặc định").',
        'Sau khi sang Safari, bấm Chia sẻ (⬆️) → "Thêm vào MH chính" → "Thêm".',
      ],
      videoLabel: 'Xem video mở link từ Zalo/FB sang Safari',
      videoUrl: YT_SEARCH('cách mở link Zalo Facebook bằng Safari thêm vào màn hình chính iPhone'),
    },
  ],
  android: [
    {
      id: 'android-chrome',
      label: 'Chrome',
      badge: 'Phổ biến',
      steps: [
        'Mở trang Ôn Đề Cương bằng Google Chrome trên điện thoại Android.',
        'Bấm biểu tượng dấu 3 chấm dọc (⋮) ở góc trên bên phải màn hình.',
        'Chọn "Cài đặt ứng dụng" (Install app) hoặc "Thêm vào màn hình chính".',
        'Bấm "Cài đặt" ở hộp thoại xác nhận → Icon App xuất hiện ngay ngoài màn hình chính.',
      ],
      videoLabel: 'Xem video cài trên Android (Chrome)',
      videoUrl: YT_SEARCH('hướng dẫn cài đặt ứng dụng web PWA thêm vào màn hình chính Chrome Android'),
    },
    {
      id: 'android-samsung',
      label: 'Samsung Internet',
      steps: [
        'Mở trang web bằng trình duyệt Samsung Internet.',
        'Bấm biểu tượng tải xuống (↓) trên thanh địa chỉ hoặc bấm nút Menu (☰) ở góc dưới phải.',
        'Chọn "Thêm trang vào" (Add page to) → "Màn hình chờ" (Home screen).',
        'Bấm "Thêm" / "Cài đặt" để đưa Ôn Đề Cương ra màn hình chính.',
      ],
      videoLabel: 'Xem video cài trên Samsung Internet',
      videoUrl: YT_SEARCH('hướng dẫn thêm trang web vào màn hình chính Samsung Internet Android'),
    },
    {
      id: 'android-edge-coccoc',
      label: 'Edge / Cốc Cốc / Firefox',
      steps: [
        'Mở menu trình duyệt (biểu tượng ☰ hoặc dấu 3 chấm ⋮ ở góc màn hình).',
        'Với Edge / Firefox: chọn "Thêm vào điện thoại" hoặc "Cài đặt" (Install).',
        'Với Cốc Cốc / Opera / Brave: chọn "Thêm vào màn hình chính" (Add to Home screen).',
        'Xác nhận "Cài đặt" hoặc "Thêm" để hoàn tất.',
      ],
      videoLabel: 'Xem video cài trên Edge / Cốc Cốc / Firefox',
      videoUrl: YT_SEARCH('cách cài đặt PWA thêm vào màn hình chính Edge Firefox Cốc Cốc Android'),
    },
    {
      id: 'android-inapp',
      label: 'Zalo / Messenger',
      steps: [
        'Khi bấm link trong Zalo, Messenger, Facebook hay TikTok, bạn đang ở trình duyệt rút gọn.',
        'Bấm dấu 3 chấm (⋮) hoặc (⋯) ở góc trên bên phải.',
        'Chọn "Mở bằng Chrome" hoặc "Mở bằng trình duyệt".',
        'Sau khi mở bằng Chrome, bấm nút "Cài đặt ngay" hoặc ⋮ → "Cài đặt ứng dụng".',
      ],
      videoLabel: 'Xem video mở link Zalo/FB bằng Chrome',
      videoUrl: YT_SEARCH('cách mở link Zalo Messenger bằng Chrome Android cài đặt ứng dụng'),
    },
  ],
  desktop: [
    {
      id: 'desktop-chrome',
      label: 'Chrome / Cốc Cốc',
      badge: 'Nhanh nhất',
      steps: [
        'Nhìn vào góc phải của thanh địa chỉ URL phía trên cùng.',
        'Bấm biểu tượng Cài đặt (màn hình có mũi tên tải xuống) hoặc vào menu ⋮ → "Truyền, lưu và chia sẻ" → "Cài đặt trang dưới dạng ứng dụng".',
        'Bấm "Cài đặt" (Install) → Mở Ôn Đề Cương thành cửa sổ App riêng ngay trên Desktop.',
      ],
      videoLabel: 'Xem video cài trên Chrome máy tính',
      videoUrl: YT_SEARCH('hướng dẫn cài đặt trang web làm ứng dụng PWA trên Chrome máy tính Windows Mac'),
    },
    {
      id: 'desktop-edge',
      label: 'Microsoft Edge',
      steps: [
        'Bấm biểu tượng "Ứng dụng khả dụng" (3 ô vuông có dấu +) ở góc phải thanh địa chỉ.',
        'Hoặc bấm dấu 3 chấm (⋯) → "Ứng dụng" (Apps) → "Cài đặt trang web này dưới dạng ứng dụng".',
        'Bấm "Cài đặt" và ghim lên thanh Taskbar để mở học nhanh mỗi ngày.',
      ],
      videoLabel: 'Xem video cài trên Microsoft Edge',
      videoUrl: YT_SEARCH('hướng dẫn cài trang web làm ứng dụng trên Microsoft Edge'),
    },
    {
      id: 'desktop-safari',
      label: 'Safari (macOS)',
      steps: [
        'Trên máy Mac (macOS Sonoma trở lên), mở trang web bằng Safari.',
        'Trên thanh menu trên cùng chọn Tệp (File) → "Thêm vào Dock..." (Add to Dock).',
        'Bấm "Thêm" để gắn icon Ôn Đề Cương ngay trên thanh Dock.',
      ],
      videoLabel: 'Xem video thêm web vào Dock macOS Safari',
      videoUrl: YT_SEARCH('hướng dẫn thêm trang web vào Dock Safari macOS'),
    },
  ],
};

function pickInitialBrowserId(platform: DevicePlatform, browser: string, isInApp: boolean): string {
  if (platform === 'ios') {
    if (isInApp) return 'ios-inapp';
    if (browser === 'chrome' || browser === 'edge') return 'ios-chrome';
    return 'ios-safari';
  }
  if (platform === 'android') {
    if (isInApp) return 'android-inapp';
    if (browser === 'samsung') return 'android-samsung';
    if (browser === 'edge' || browser === 'coccoc' || browser === 'firefox') {
      return 'android-edge-coccoc';
    }
    return 'android-chrome';
  }
  if (browser === 'edge') return 'desktop-edge';
  if (browser === 'safari') return 'desktop-safari';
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
  const [platform, setPlatform] = useState<DevicePlatform>(env.platform);
  const [browserId, setBrowserId] = useState<string>(() =>
    pickInitialBrowserId(env.platform, env.browser, env.isInAppBrowser)
  );
  const [nativeInstallReady, setNativeInstallReady] = useState(() => canPromptPwaInstall());
  const [installing, setInstalling] = useState(false);
  const [installedOk, setInstalledOk] = useState(false);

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
        window.setTimeout(() => onClose(), 1200);
      }
    } finally {
      setInstalling(false);
    }
  }

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-2.5 sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn cài đặt ứng dụng Ôn Đề Cương"
    >
      <div
        className="surface-popover animate-modal-in max-h-[calc(100dvh-1.5rem)] w-full min-w-0 max-w-[min(32rem,calc(100vw-1.25rem))] overflow-y-auto overflow-x-hidden p-4 sm:max-h-[calc(100dvh-2.5rem)] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Brand Photo Icon */}
        <div
          className="flex items-start justify-between gap-3 border-b pb-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark size={40} />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold leading-tight tracking-tight sm:text-xl">
                Cài App Ôn Đề Cương
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                Mở toàn màn hình · Học mượt khi mất mạng
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.click();
              onClose();
            }}
            className="btn-secondary shrink-0 p-1.5"
            aria-label="Đóng hướng dẫn cài đặt"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Quick Benefits Strip */}
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            <div className="surface-subtle flex min-w-0 items-center justify-center gap-1.5 px-2 py-2">
              <WifiOff className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>Học Offline</span>
            </div>
            <div className="surface-subtle flex min-w-0 items-center justify-center gap-1.5 px-2 py-2">
              <Zap className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--warm)' }} />
              <span>Mở như App</span>
            </div>
          </div>

          {/* In-App Browser Alert (Zalo / Messenger / Facebook / TikTok) */}
          {env.isInAppBrowser && (
            <div
              className="flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed sm:text-sm"
              style={{
                borderColor: 'var(--warn)',
                backgroundColor: 'var(--warn-soft)',
                color: 'var(--text-primary)',
              }}
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: 'var(--warn)' }}
              />
              <div className="min-w-0">
                <span className="font-bold" style={{ color: 'var(--warn)' }}>
                  Bạn đang mở trong {env.inAppName}:
                </span>{' '}
                hãy bấm nút <strong>⋯ / ⋮</strong> ở góc màn hình rồi chọn{' '}
                <strong>
                  {env.platform === 'ios' ? 'Mở bằng Safari' : 'Mở bằng Chrome'}
                </strong>{' '}
                để cài đặt được nhé!
              </div>
            </div>
          )}

          {/* 1-Tap Native Install CTA (when supported by browser) */}
          {nativeInstallReady && !installedOk && (
            <button
              type="button"
              disabled={installing}
              onClick={handleNativeInstall}
              className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
            >
              <Download className="h-4.5 w-4.5 shrink-0" />
              {installing ? 'Đang mở hộp thoại cài đặt...' : 'Cài đặt ứng dụng ngay (1 chạm)'}
            </button>
          )}

          {installedOk && (
            <div
              className="flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold"
              style={{
                borderColor: 'var(--ok)',
                backgroundColor: 'var(--ok-soft)',
                color: 'var(--ok)',
              }}
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              Đã cài đặt thành công! Bạn có thể mở từ màn hình chính.
            </div>
          )}

          {/* Platform Switcher: iPhone / Android / Desktop */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Chọn dòng máy & trình duyệt của bạn:
            </div>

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
                      <span>
                        iPhone<span className="hidden sm:inline"> / iPad</span>
                      </span>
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

            {/* Browser Sub-Tabs */}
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
                    className="btn-secondary flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                    style={{
                      borderColor: selected ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                      color: selected ? 'var(--accent)' : 'var(--text-primary)',
                      boxShadow: 'none',
                    }}
                  >
                    <span>{g.label}</span>
                    {g.badge && (
                      <span
                        className="rounded px-1 py-0.2 text-[10px] font-bold"
                        style={{
                          backgroundColor: selected ? 'var(--accent)' : 'var(--bg-surface)',
                          color: selected ? 'var(--accent-text)' : 'var(--text-secondary)',
                        }}
                      >
                        {g.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step-by-Step Instructions Card */}
          <div className="surface-subtle space-y-2.5 p-3.5">
            {activeGuide.steps.map((step, i) => (
              <div key={i} className="flex items-start gap-2.5 text-sm leading-snug">
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-text)',
                  }}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 break-words">{step}</span>
              </div>
            ))}
          </div>

          {/* Video Tutorial CTA Buttons */}
          <div className="space-y-2">
            <a
              href={activeGuide.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sfx.click()}
              className="btn-primary flex w-full items-center justify-center gap-2 px-3.5 py-2.5 text-center text-sm font-bold leading-snug no-underline"
            >
              <PlayCircle className="h-4.5 w-4.5 shrink-0" />
              <span>{activeGuide.videoLabel}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-85" />
            </a>

            <a
              href={ALL_DEVICES_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sfx.click()}
              className="btn-secondary flex w-full items-center justify-center gap-2 px-3 py-2 text-center text-xs font-semibold leading-snug no-underline sm:text-sm"
            >
              <PlayCircle className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>Video hướng dẫn cài PWA cho mọi dòng máy & trình duyệt</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" />
            </a>
          </div>

          {/* Footer Dismiss Controls */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-3.5"
            style={{ borderColor: 'var(--border)' }}
          >
            {isAutoPrompt && onDismissForever ? (
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onDismissForever();
                }}
                className="cursor-pointer border-0 bg-transparent px-1 py-1.5 text-xs font-semibold hover:underline"
                style={{ color: 'var(--text-muted)' }}
              >
                Không hiện lại
              </button>
            ) : (
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Mở lại bất kì lúc nào trong Cài đặt & PDF
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                sfx.click();
                onClose();
              }}
              className="btn-secondary px-4 py-2 text-sm font-semibold"
            >
              {isAutoPrompt ? 'Để sau, vào học ngay' : 'Đóng'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
