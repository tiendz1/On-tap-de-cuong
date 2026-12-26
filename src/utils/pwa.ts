export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type DevicePlatform = 'ios' | 'android' | 'desktop';
export type DetectedBrowser =
  | 'safari'
  | 'chrome'
  | 'edge'
  | 'samsung'
  | 'coccoc'
  | 'firefox'
  | 'zalo'
  | 'facebook'
  | 'tiktok'
  | 'other';

export interface DeviceEnvironment {
  platform: DevicePlatform;
  browser: DetectedBrowser;
  isMobile: boolean;
  isInAppBrowser: boolean;
  inAppName: string | null;
}

const PWA_DISMISSED_FOREVER_KEY = 'on_de_cuong_pwa_guide_dismissed_v1';
const PWA_SNOOZED_SESSION_KEY = 'on_de_cuong_pwa_guide_snoozed_v1';
const PWA_FIRST_VISIT_SHOWN_KEY = 'on_de_cuong_pwa_guide_first_visit_shown_v1';
const PWA_INSTALLED_KEY = 'on_de_cuong_pwa_installed_v1';

/**
 * Optional override: if you record your own all-in-one YouTube/TikTok tutorial video,
 * paste its URL here to use it as the primary video guide link.
 */
export const CUSTOM_ALL_DEVICES_VIDEO_URL = '';

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function initPwaListeners(): void {
  if (isRunningStandalone()) {
    markPwaInstalled();
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    markPwaInstalled();
    markPwaGuideDismissedForever();
    notify();
  });

  // Register Service Worker at the app root scope even when user enters via a deep shared route
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      const base =
        import.meta.env.BASE_URL && import.meta.env.BASE_URL !== './'
          ? import.meta.env.BASE_URL
          : '/';
      navigator.serviceWorker
        .register(`${base}sw.js`, { scope: base })
        .catch(() => {
          // Ignore registration errors in restricted contexts
        });
    });
  }
}

export function canPromptPwaInstall(): boolean {
  return deferredPrompt !== null;
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
    document.referrer.includes('android-app://')
  );
}

export function markPwaInstalled(): void {
  try {
    localStorage.setItem(PWA_INSTALLED_KEY, '1');
  } catch {
    // Ignore storage write errors
  }
}

export function isPwaAlreadyInstalled(): boolean {
  if (isRunningStandalone()) return true;
  try {
    return localStorage.getItem(PWA_INSTALLED_KEY) === '1';
  } catch {
    return false;
  }
}

export function detectDeviceEnvironment(): DeviceEnvironment {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    return {
      platform: 'desktop',
      browser: 'other',
      isMobile: false,
      isInAppBrowser: false,
      inAppName: null,
    };
  }

  const ua = navigator.userAgent || '';
  const maxTouch = navigator.maxTouchPoints || 0;
  const isIpadDesktopUa = /Macintosh/i.test(ua) && maxTouch > 1;
  const isIos = /iPhone|iPad|iPod/i.test(ua) || isIpadDesktopUa;
  const isAndroid = /Android/i.test(ua);
  const isMobileViewport = window.innerWidth < 768;
  const isMobile = isIos || isAndroid || /Mobile|Tablet/i.test(ua) || isMobileViewport;

  const platform: DevicePlatform = isIos
    ? 'ios'
    : isAndroid
    ? 'android'
    : isMobileViewport
    ? 'android'
    : 'desktop';

  let browser: DetectedBrowser = 'other';
  let inAppName: string | null = null;

  if (/Zalo/i.test(ua)) {
    browser = 'zalo';
    inAppName = 'Zalo';
  } else if (/FBAN|FBAV|Messenger|Instagram/i.test(ua)) {
    browser = 'facebook';
    inAppName = /Messenger/i.test(ua)
      ? 'Messenger'
      : /Instagram/i.test(ua)
      ? 'Instagram'
      : 'Facebook';
  } else if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) {
    browser = 'tiktok';
    inAppName = 'TikTok';
  } else if (/SamsungBrowser/i.test(ua)) {
    browser = 'samsung';
  } else if (/coc_coc_browser/i.test(ua)) {
    browser = 'coccoc';
  } else if (/Edg|EdgiOS|EdgA/i.test(ua)) {
    browser = 'edge';
  } else if (/FxiOS|Firefox/i.test(ua)) {
    browser = 'firefox';
  } else if (/CriOS|Chrome/i.test(ua)) {
    browser = 'chrome';
  } else if (/Safari/i.test(ua)) {
    browser = 'safari';
  }

  return {
    platform,
    browser,
    isMobile,
    isInAppBrowser: inAppName !== null,
    inAppName,
  };
}

export function shouldAutoShowPwaGuide(): boolean {
  if (typeof window === 'undefined') return false;
  if (isPwaAlreadyInstalled()) return false;
  const env = detectDeviceEnvironment();
  if (!env.isMobile) return false;
  try {
    // Only auto-show on a user's first visit before installing the app
    if (localStorage.getItem(PWA_FIRST_VISIT_SHOWN_KEY) === '1') return false;
    if (localStorage.getItem(PWA_DISMISSED_FOREVER_KEY) === '1') return false;
    if (sessionStorage.getItem(PWA_SNOOZED_SESSION_KEY) === '1') return false;
  } catch {
    // Ignore storage read errors
  }
  return true;
}

/**
 * Async check that also queries `navigator.getInstalledRelatedApps()` (when supported on Android Chrome/Edge)
 * so users who already installed the PWA never see the first-visit install popup even in a normal browser tab.
 */
export async function checkShouldAutoShowPwaGuide(): Promise<boolean> {
  if (!shouldAutoShowPwaGuide()) return false;
  try {
    const navWithApps = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<Array<{ id?: string; url?: string }>>;
    };
    if (typeof navWithApps.getInstalledRelatedApps === 'function') {
      const related = await navWithApps.getInstalledRelatedApps();
      if (Array.isArray(related) && related.length > 0) {
        markPwaInstalled();
        return false;
      }
    }
  } catch {
    // Ignore unsupported or restricted contexts
  }
  return shouldAutoShowPwaGuide();
}

export function markPwaGuideShownOnFirstVisit(): void {
  try {
    localStorage.setItem(PWA_FIRST_VISIT_SHOWN_KEY, '1');
  } catch {
    // Ignore
  }
}

export function markPwaGuideSnoozed(): void {
  markPwaGuideShownOnFirstVisit();
  try {
    sessionStorage.setItem(PWA_SNOOZED_SESSION_KEY, '1');
  } catch {
    // Ignore
  }
}

export function markPwaGuideDismissedForever(): void {
  markPwaGuideShownOnFirstVisit();
  try {
    localStorage.setItem(PWA_DISMISSED_FOREVER_KEY, '1');
  } catch {
    // Ignore
  }
}

export function subscribePwaInstallChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  notify();
  return choice.outcome;
}
