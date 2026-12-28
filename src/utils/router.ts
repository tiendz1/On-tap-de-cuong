import type { StudyTab } from '../types';

export type AdminSubTab = 'upload' | 'paste' | 'edit' | 'homework';
export type OutlineSection = 'questions' | 'summary' | 'notes';

export interface AppRoute {
  tab: StudyTab;
  deckId?: string;
  questionNumber?: number;
  outlineSection?: OutlineSection;
  adminSubTab?: AdminSubTab;
}

const TAB_TO_SLUG: Partial<Record<StudyTab, string>> = {
  outline: 'de-cuong',
  practice_all: 'lam-ca-de',
  mcq: 'trac-nghiem',
  true_false: 'dung-sai',
  short_answer: 'tra-loi-ngan',
  essay: 'tu-luan',
  flashcards: 'flashcards',
  exam: 'thi-thu',
  mistakes: 'cau-sai',
};

const SLUG_TO_TAB: Record<string, StudyTab> = {
  'de-cuong': 'outline',
  outline: 'outline',
  'lam-ca-de': 'practice_all',
  'tat-ca': 'practice_all',
  'practice-all': 'practice_all',
  'trac-nghiem': 'mcq',
  mcq: 'mcq',
  'dung-sai': 'true_false',
  'true-false': 'true_false',
  'tra-loi-ngan': 'short_answer',
  'short-answer': 'short_answer',
  'tu-luan': 'essay',
  essay: 'essay',
  flashcards: 'flashcards',
  'thi-thu': 'exam',
  exam: 'exam',
  'cau-sai': 'mistakes',
  mistakes: 'mistakes',
};

const ADMIN_TAB_TO_SLUG: Record<AdminSubTab, string> = {
  upload: 'tai-len',
  paste: 'dan-van-ban',
  edit: 'chinh-sua',
  homework: 'bai-tap',
};

const SLUG_TO_ADMIN_TAB: Record<string, AdminSubTab> = {
  'tai-len': 'upload',
  upload: 'upload',
  'dan-van-ban': 'paste',
  paste: 'paste',
  'chinh-sua': 'edit',
  edit: 'edit',
  'bai-tap': 'homework',
  homework: 'homework',
};

const OUTLINE_TO_SLUG: Record<OutlineSection, string> = {
  questions: 'cau-hoi',
  summary: 'tom-tat',
  notes: 'ghi-chu',
};

const SLUG_TO_OUTLINE: Record<string, OutlineSection> = {
  'cau-hoi': 'questions',
  questions: 'questions',
  'tom-tat': 'summary',
  summary: 'summary',
  'ghi-chu': 'notes',
  notes: 'notes',
};

/**
 * Returns the app's base path without trailing slash (e.g. '/On-tap-de-cuong' or '').
 */
export function getBasePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  if (raw === './' || raw === '.') return '';
  return raw.replace(/\/+$/, '');
}

/**
 * Resolves relative public asset paths (e.g. './images/foo.svg' or 'icons/bar.png')
 * against the app's root BASE_URL so images keep loading at any nested URL depth.
 */
export function resolveAssetUrl(src?: string): string {
  if (!src) return '';
  if (
    /^(https?:|data:|blob:|\/\/)/i.test(src) ||
    src.startsWith('/')
  ) {
    return src;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base === './' || base === '.' ? '/' : base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${src.replace(/^\.\//, '')}`;
}

function stripBasePath(pathname: string): string {
  const base = getBasePath();
  if (!base) return pathname || '/';
  if (pathname.toLowerCase() === base.toLowerCase()) return '/';
  if (pathname.toLowerCase().startsWith(`${base.toLowerCase()}/`)) {
    return pathname.slice(base.length) || '/';
  }
  return pathname || '/';
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function parsePositiveInt(val: string | null): number | undefined {
  if (!val) return undefined;
  const n = Number.parseInt(val, 10);
  return Number.isFinite(n) && n >= 1 ? n : undefined;
}

/**
 * Parses the current browser URL into a typed AppRoute.
 * Supports:
 *  - /                                 -> dashboard (active deck)
 *  - /thu-vien                         -> library
 *  - /quan-tri[/:subTab]               -> upload/admin
 *  - /de/:deckId                       -> dashboard for deckId
 *  - /de/:deckId/:modeSlug[?cau=N]     -> specific study mode & question for deckId
 *  - /:modeSlug[?cau=N]                -> shorthand mode on active deck
 */
export function parseCurrentRoute(
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
  search: string = typeof window !== 'undefined' ? window.location.search : ''
): AppRoute {
  const relPath = stripBasePath(pathname);
  const segments = relPath.split('/').filter(Boolean);
  const params = new URLSearchParams(search);
  const questionNumber = parsePositiveInt(params.get('cau') || params.get('q'));
  const outlineRaw = params.get('muc');
  const outlineSection = outlineRaw ? SLUG_TO_OUTLINE[outlineRaw.toLowerCase()] : undefined;

  if (segments.length === 0) {
    return { tab: 'dashboard' };
  }

  const first = segments[0].toLowerCase();

  if (first === 'thu-vien' || first === 'library') {
    return { tab: 'library' };
  }

  if (first === 'bai-tap' || first === 'homework' || first === 'btvn') {
    return { tab: 'homework' };
  }

  if (first === 'quan-tri' || first === 'admin' || first === 'upload') {
    const subSlug = segments[1]?.toLowerCase();
    return {
      tab: 'upload',
      adminSubTab: (subSlug && SLUG_TO_ADMIN_TAB[subSlug]) || 'upload',
    };
  }

  if (first === 'de' && segments[1]) {
    const deckId = safeDecode(segments[1]);
    const modeSlug = segments[2]?.toLowerCase();
    if (!modeSlug) {
      return { tab: 'dashboard', deckId };
    }
    const tab = SLUG_TO_TAB[modeSlug];
    if (tab) {
      return {
        tab,
        deckId,
        questionNumber:
          tab === 'practice_all' ||
          tab === 'mcq' ||
          tab === 'true_false' ||
          tab === 'short_answer' ||
          tab === 'essay'
            ? questionNumber
            : undefined,
        outlineSection: tab === 'outline' ? outlineSection : undefined,
      };
    }
    return { tab: 'dashboard', deckId };
  }

  // Shorthand mode directly under root (e.g. /trac-nghiem?cau=3)
  const shorthandTab = SLUG_TO_TAB[first];
  if (shorthandTab) {
    return {
      tab: shorthandTab,
      questionNumber,
      outlineSection: shorthandTab === 'outline' ? outlineSection : undefined,
    };
  }

  return { tab: 'dashboard' };
}

/**
 * Builds the canonical pathname + search string (prefixed with app BASE_URL).
 */
export function buildRoutePath(route: AppRoute): string {
  const base = getBasePath();
  let subPath = '/';
  const params = new URLSearchParams();

  if (route.tab === 'library') {
    subPath = '/thu-vien';
  } else if (route.tab === 'homework') {
    subPath = '/bai-tap';
  } else if (route.tab === 'upload') {
    const subSlug =
      route.adminSubTab && route.adminSubTab !== 'upload'
        ? `/${ADMIN_TAB_TO_SLUG[route.adminSubTab]}`
        : '';
    subPath = `/quan-tri${subSlug}`;
  } else if (route.deckId) {
    const encodedId = encodeURIComponent(route.deckId);
    if (route.tab === 'dashboard') {
      subPath = `/de/${encodedId}`;
    } else {
      const modeSlug = TAB_TO_SLUG[route.tab];
      subPath = modeSlug ? `/de/${encodedId}/${modeSlug}` : `/de/${encodedId}`;
    }

    if (
      route.questionNumber &&
      route.questionNumber >= 2 &&
      (route.tab === 'practice_all' ||
        route.tab === 'mcq' ||
        route.tab === 'true_false' ||
        route.tab === 'short_answer' ||
        route.tab === 'essay')
    ) {
      params.set('cau', String(route.questionNumber));
    }

    if (route.tab === 'outline' && route.outlineSection && route.outlineSection !== 'questions') {
      params.set('muc', OUTLINE_TO_SLUG[route.outlineSection]);
    }
  } else {
    const modeSlug = TAB_TO_SLUG[route.tab];
    subPath = modeSlug ? `/${modeSlug}` : '/';
  }

  const fullPath = `${base}${subPath}` || '/';
  const queryStr = params.toString();
  return queryStr ? `${fullPath}?${queryStr}` : fullPath;
}

/**
 * Builds an absolute shareable URL for any deck / study tab / question.
 */
export function buildShareUrl(route: AppRoute): string {
  const path = buildRoutePath(route);
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

/**
 * Updates browser address bar using History API without full page reload.
 */
export function navigateRoute(
  route: AppRoute,
  options?: { replace?: boolean }
): string {
  const nextUrl = buildRoutePath(route);
  if (typeof window === 'undefined') return nextUrl;
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (currentUrl !== nextUrl) {
    if (options?.replace) {
      window.history.replaceState(null, '', nextUrl);
    } else {
      window.history.pushState(null, '', nextUrl);
    }
  }
  return nextUrl;
}

const TAB_TITLES: Record<StudyTab, string> = {
  dashboard: 'Tổng quan',
  homework: 'Bài tập về nhà',
  library: 'Thư viện đề cương',
  outline: 'Đề cương',
  practice_all: 'Làm cả đề',
  mcq: 'Trắc nghiệm',
  true_false: 'Đúng / Sai',
  short_answer: 'Trả lời ngắn',
  essay: 'Tự luận',
  flashcards: 'Flashcards',
  exam: 'Thi thử',
  mistakes: 'Sổ tay câu sai',
  upload: 'Quản lý',
};

export function buildPageTitle(route: AppRoute, deckTitle?: string): string {
  const appName = 'Ôn Đề Cương';
  if (route.tab === 'homework') return `Bài tập về nhà | ${appName}`;
  if (route.tab === 'library') return `Thư viện đề cương | ${appName}`;
  if (route.tab === 'upload') return `Quản lý | ${appName}`;
  const modeLabel = TAB_TITLES[route.tab] || 'Ôn tập';
  const qPart = route.questionNumber ? ` (Câu ${route.questionNumber})` : '';
  if (deckTitle) {
    if (route.tab === 'dashboard') {
      return `${deckTitle} | ${appName}`;
    }
    return `${modeLabel}${qPart} · ${deckTitle} | ${appName}`;
  }
  return `${modeLabel}${qPart} | ${appName}`;
}
