import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, MotionConfig, MotionGlobalConfig, motion } from 'framer-motion';
import { useSlidingIndicator } from './hooks/useSlidingIndicator';
import { T3_CARD_SPRING, T3_EASE, T3_PAGE_MOTION, T3_PILL_SPRING } from './utils/motion';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileUp,
  Grid2x2,
  Inbox,
  Info,
  KeyRound,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  Moon,
  Palette,
  PenLine,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Star,
  Sun,
  Target,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SAMPLE_DECK_ID, SAMPLE_STUDY_DECK } from './data/sampleDeck';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { BrandMark } from './components/BrandMark';
import { DashboardView } from './components/DashboardView';
import { DeckProgressPie } from './components/DeckProgressPie';
import { LibraryView } from './components/LibraryView';
import { LoadScreen } from './components/LoadScreen';
import { PomodoroControl } from './components/PomodoroControl';
import type { SettingsSection } from './components/SettingsModal';
import { ThemeInspectorOverlay } from './components/ThemeInspectorOverlay';

// Lazy-load secondary views & closed-by-default modals so initial boot JS stays lean
const AdminAuthModal = lazy(() =>
  import('./components/AdminAuthModal').then((m) => ({ default: m.AdminAuthModal }))
);
const AllPracticeView = lazy(() =>
  import('./components/AllPracticeView').then((m) => ({ default: m.AllPracticeView }))
);
const EssayPracticeView = lazy(() =>
  import('./components/EssayPracticeView').then((m) => ({ default: m.EssayPracticeView }))
);
const ExamSimulatorView = lazy(() =>
  import('./components/ExamSimulatorView').then((m) => ({ default: m.ExamSimulatorView }))
);
const FlashcardsView = lazy(() =>
  import('./components/FlashcardsView').then((m) => ({ default: m.FlashcardsView }))
);
const HomeworkView = lazy(() =>
  import('./components/HomeworkView').then((m) => ({ default: m.HomeworkView }))
);
const McqPracticeView = lazy(() =>
  import('./components/McqPracticeView').then((m) => ({ default: m.McqPracticeView }))
);
const MistakeBankView = lazy(() =>
  import('./components/MistakeBankView').then((m) => ({ default: m.MistakeBankView }))
);
const OutlineView = lazy(() =>
  import('./components/OutlineView').then((m) => ({ default: m.OutlineView }))
);
const PwaInstallGuideModal = lazy(() =>
  import('./components/PwaInstallGuideModal').then((m) => ({ default: m.PwaInstallGuideModal }))
);
const QuickSearchModal = lazy(() =>
  import('./components/QuickSearchModal').then((m) => ({ default: m.QuickSearchModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const ShortAnswerView = lazy(() =>
  import('./components/ShortAnswerView').then((m) => ({ default: m.ShortAnswerView }))
);
const TrueFalsePracticeView = lazy(() =>
  import('./components/TrueFalsePracticeView').then((m) => ({ default: m.TrueFalsePracticeView }))
);
const UploadManageView = lazy(() =>
  import('./components/UploadManageView').then((m) => ({ default: m.UploadManageView }))
);
import {
  deleteDeckFromCloud,
  fetchAllCloudDecks,
  saveDeckToCloud,
  subscribeCloudDecks,
} from './services/deckRepository';
import {
  deleteHomeworkFromCloud,
  saveHomeworkToCloud,
  subscribeCloudHomeworks,
} from './services/homeworkRepository';
import {
  checkUserIsAdmin,
  isFirebaseConfigured,
  subscribeAuthState,
} from './services/firebase';
import type {
  AppSettings,
  DeckProgress,
  ExamRecord,
  HomeworkItem,
  HomeworkTodoState,
  QuestionKind,
  StudyDeck,
  StudyTab,
  ThemeMode,
} from './types';
import {
  makeTaskKey,
  syncHomeworkTodoSummary,
} from './utils/homeworkFormat';
import {
  loadCachedHomeworks,
  loadHomeworkTodoState,
  saveCachedHomeworks,
  saveHomeworkTodoState,
} from './utils/offlineHomeworkCache';
import { configureSfx, sfx } from './utils/sfx';
import {
  buildPageTitle,
  buildRoutePath,
  buildShareUrl,
  navigateRoute,
  parseCurrentRoute,
  type AdminSubTab,
  type AppRoute,
  type OutlineSection,
} from './utils/router';
import {
  loadCachedCloudDecks,
  saveCachedCloudDecks,
} from './utils/offlineDeckCache';
import {
  checkShouldAutoShowPwaGuide,
  markPwaGuideDismissedForever,
  markPwaGuideShownOnFirstVisit,
  markPwaGuideSnoozed,
  shouldAutoShowPwaGuide,
} from './utils/pwa';
import { reviewSrsCard } from './utils/srs';
import {
  applyCardBlurStyle,
  applyThemePalette,
  resolveEditablePalette,
  resolveThemeMode,
  runThemeViewTransition,
  type ThemeSlotKey,
} from './utils/themePalettes';
import { APP_VERSION_LABEL } from './version';
import {
  createEmptyProgress,
  loadActiveDeckId,
  loadAllProgress,
  loadDecks,
  loadSettings,
  saveActiveDeckId,
  saveAllProgress,
  saveDecks,
  saveSettings,
} from './utils/storage';

const USER_NOTES_KEY = 'on_de_cuong_user_notes_v1';

function loadUserNotesMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(USER_NOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

const PRACTICE_TAB_IDS: StudyTab[] = [
  'practice_all',
  'mcq',
  'true_false',
  'short_answer',
  'essay',
  'flashcards',
  'outline',
  'upload',
];

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const initialRoute = useMemo(() => parseCurrentRoute(), []);
  const [localDecks, setLocalDecks] = useState<StudyDeck[]>(() =>
    loadDecks(SAMPLE_STUDY_DECK)
  );
  const [cloudDecks, setCloudDecks] = useState<StudyDeck[]>([]);
  const [cloudLoading, setCloudLoading] = useState<boolean>(isFirebaseConfigured);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>(() => loadCachedHomeworks());
  const [homeworksLoading, setHomeworksLoading] = useState<boolean>(isFirebaseConfigured);
  const [homeworksError, setHomeworksError] = useState<string | null>(null);
  const [homeworkTodoState, setHomeworkTodoState] = useState<HomeworkTodoState>(() =>
    loadHomeworkTodoState()
  );
  const [offlineHydrated, setOfflineHydrated] = useState<boolean>(!isFirebaseConfigured);
  const [syncingOffline, setSyncingOffline] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const cachedDecksCountRef = useRef<number>(0);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [checkingAdmin, setCheckingAdmin] = useState<boolean>(false);

  const [activeDeckId, setActiveDeckId] = useState<string>(
    () => initialRoute.deckId || loadActiveDeckId(SAMPLE_DECK_ID)
  );
  const [allProgress, setAllProgress] = useState<Record<string, DeckProgress>>(() =>
    loadAllProgress()
  );
  const [userNotesMap, setUserNotesMap] = useState<Record<string, string>>(() =>
    loadUserNotesMap()
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeTab, setActiveTab] = useState<StudyTab>(() => initialRoute.tab);
  const [routeQuestionNumber, setRouteQuestionNumber] = useState<number | undefined>(
    () => initialRoute.questionNumber
  );
  const [outlineSection, setOutlineSection] = useState<OutlineSection>(
    () => initialRoute.outlineSection || 'questions'
  );
  const [adminSubTab, setAdminSubTab] = useState<AdminSubTab>(
    () => initialRoute.adminSubTab || 'upload'
  );
  const [shareToast, setShareToast] = useState<{ label: string; path: string } | null>(null);
  const shareToastTimerRef = useRef<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialSection, setSettingsInitialSection] =
    useState<SettingsSection>('appearance');
  const [themeInspectSlot, setThemeInspectSlot] = useState<ThemeSlotKey | null>(null);
  const openSettingsModal = useCallback((section: SettingsSection = 'appearance') => {
    setSettingsInitialSection(section);
    setSettingsOpen(true);
  }, []);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [pwaGuideOpen, setPwaGuideOpen] = useState(false);
  const [pwaGuideAuto, setPwaGuideAuto] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [utilitiesOpen, setUtilitiesOpen] = useState(false);
  const [utilitiesBlurReady, setUtilitiesBlurReady] = useState(false);

  useEffect(() => {
    if (!utilitiesOpen) setUtilitiesBlurReady(false);
  }, [utilitiesOpen]);
  const [lastPracticeTab, setLastPracticeTab] = useState<StudyTab>(() =>
    PRACTICE_TAB_IDS.includes(initialRoute.tab) ? initialRoute.tab : 'practice_all'
  );

  const pendingScrollTopRef = useRef(false);
  const hasUserNavigatedRef = useRef(false);
  const hasExamStageChangedRef = useRef(false);
  const [examStage, setExamStage] = useState<'setup' | 'running' | 'finished'>('setup');

  // Reveal viewport scrollbar thumb only while scrolling
  useEffect(() => {
    let hideTimer: number | null = null;
    const onScroll = () => {
      document.documentElement.classList.add('is-scrolling');
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        document.documentElement.classList.remove('is-scrolling');
      }, 850);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      document.documentElement.classList.remove('is-scrolling');
    };
  }, []);

  // Global Cmd/Ctrl+K shortcut for instant deck search
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((o) => !o);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Subscribe to Firebase Auth & verify Admin status against Firestore `admins`
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = subscribeAuthState((user) => {
      setCurrentUser(user);
      if (!user) {
        setIsAdmin(false);
        setCheckingAdmin(false);
        return;
      }
      setCheckingAdmin(true);
      checkUserIsAdmin(user)
        .then((ok) => setIsAdmin(ok))
        .catch(() => setIsAdmin(false))
        .finally(() => setCheckingAdmin(false));
    });
    return unsub;
  }, []);

  // Track browser online/offline status for seamless offline study UX
  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
    }
    function handleOffline() {
      setIsOnline(false);
    }
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Hydrate cached cloud decks from IndexedDB immediately + subscribe in realtime to Firestore
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let cancelled = false;
    let receivedLiveSnapshot = false;
    let hasSavedCache = false;
    setCloudLoading(true);

    // 1. Hydrate from local IndexedDB immediately so offline mode opens full library instantly
    loadCachedCloudDecks()
      .then((cached) => {
        if (cancelled) return;
        if (cached && cached.decks.length > 0 && !receivedLiveSnapshot) {
          hasSavedCache = true;
          cachedDecksCountRef.current = cached.decks.length;
          setCloudDecks(cached.decks);
          setCloudError(null);
          setCloudLoading(false);
        } else if (!navigator.onLine) {
          setCloudLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled && !navigator.onLine) {
          setCloudLoading(false);
        }
      })
      .finally(() => {
        if (!cancelled) setOfflineHydrated(true);
      });

    // Safety guard so offline startup never stays stuck in skeleton loading
    const offlineGuard = window.setTimeout(() => {
      if (!cancelled && !navigator.onLine) {
        setCloudLoading(false);
      }
    }, 2000);

    // 2. Subscribe to Firestore (and persist every live update back to IndexedDB)
    const unsub = subscribeCloudDecks(
      (list, meta) => {
        if (cancelled) return;
        if (list.length > 0) {
          if (!meta.fromCache) {
            receivedLiveSnapshot = true;
          }
          cachedDecksCountRef.current = list.length;
          setCloudDecks(list);
          setCloudError(null);
          setCloudLoading(false);

          // Persist to IndexedDB whenever we get fresh server data or if cache was empty
          if (!meta.fromCache || !hasSavedCache) {
            saveCachedCloudDecks(list)
              .then(() => {
                hasSavedCache = true;
              })
              .catch(() => {
                // Ignore background cache write errors
              });
          }
        } else if (!meta.fromCache && navigator.onLine) {
          // Server genuinely has 0 decks
          receivedLiveSnapshot = true;
          cachedDecksCountRef.current = 0;
          setCloudDecks([]);
          setCloudError(null);
          setCloudLoading(false);
        } else {
          // Offline / empty Firestore cache: preserve already-hydrated IndexedDB decks
          setCloudLoading(false);
        }
      },
      (err) => {
        if (cancelled) return;
        // When offline or when cached decks are already available, suppress error noise
        if (!navigator.onLine || cachedDecksCountRef.current > 0) {
          setCloudError(null);
        } else {
          setCloudError(err.message);
        }
        setCloudLoading(false);
      }
    );

    return () => {
      cancelled = true;
      window.clearTimeout(offlineGuard);
      unsub();
    };
  }, []);

  const decks = useMemo(() => {
    if (isFirebaseConfigured) {
      return cloudDecks.length > 0 ? cloudDecks : [SAMPLE_STUDY_DECK];
    }
    return localDecks;
  }, [cloudDecks, localDecks]);

  const activeDeck = useMemo(() => {
    const base = decks.find((d) => d.id === activeDeckId) || decks[0];
    return {
      ...base,
      userNotes: userNotesMap[base.id] ?? base.userNotes ?? '',
    };
  }, [decks, activeDeckId, userNotesMap]);

  const activeProgress = useMemo(
    () => allProgress[activeDeck.id] || createEmptyProgress(),
    [allProgress, activeDeck.id]
  );

  useEffect(() => {
    const reduce = Boolean(settings.reduceEffects);
    MotionGlobalConfig.skipAnimations = reduce;
    applyThemePalette(
      settings.theme,
      settings.accentPreset,
      settings.customAccentHex,
      settings.surfaceTheme ?? 'default',
      settings.customTheme
    );
    applyCardBlurStyle(
      !reduce && (settings.cardBlur ?? true),
      settings.cardBlurStrength ?? 55,
      settings.theme
    );
    document.documentElement.setAttribute(
      'data-reduce-effects',
      reduce ? 'true' : 'false'
    );
    configureSfx({
      enabled: settings.soundEnabled ?? true,
      volume: settings.soundVolume ?? 0.7,
    });
    saveSettings(settings);
  }, [settings]);

  // Follow OS color scheme changes live when themeMode is 'system'
  useEffect(() => {
    const mode = settings.themeMode ?? settings.theme;
    if (mode !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      const nextTheme = mq.matches ? 'dark' : 'light';
      setSettings((s) => (s.theme === nextTheme ? s : { ...s, theme: nextTheme }));
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [settings.themeMode, settings.theme]);

  const handleChangeThemeMode = useCallback(
    (nextMode: ThemeMode, origin?: { clientX: number; clientY: number }) => {
      const nextTheme = resolveThemeMode(nextMode, settings.theme);
      const changed = nextTheme !== settings.theme;
      const applyUpdate = () => {
        setSettings((s) => ({
          ...s,
          themeMode: nextMode,
          theme: nextTheme,
        }));
      };
      if (changed) {
        runThemeViewTransition(origin, applyUpdate, Boolean(settings.reduceEffects));
      } else {
        applyUpdate();
      }
    },
    [settings.theme, settings.reduceEffects]
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      saveDecks(localDecks);
    }
  }, [localDecks]);

  useEffect(() => {
    if (cloudLoading || !offlineHydrated) return;
    saveActiveDeckId(activeDeck.id);
  }, [activeDeck.id, cloudLoading, offlineHydrated]);

  // Listen to browser Back / Forward navigation (popstate)
  useEffect(() => {
    function handlePopState() {
      hasUserNavigatedRef.current = true;
      const next = parseCurrentRoute();
      setActiveTab(next.tab);
      if (next.deckId) {
        setActiveDeckId(next.deckId);
      }
      setRouteQuestionNumber(next.questionNumber);
      if (next.outlineSection) {
        setOutlineSection(next.outlineSection);
      } else if (next.tab === 'outline') {
        setOutlineSection('questions');
      }
      if (next.adminSubTab) {
        setAdminSubTab(next.adminSubTab);
      }
      if (PRACTICE_TAB_IDS.includes(next.tab)) {
        setLastPracticeTab(next.tab);
      }
      setMobileSheetOpen(false);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Keep browser address bar canonical once decks are hydrated (without clobbering deep links during load)
  useEffect(() => {
    if (cloudLoading || !offlineHydrated) return;
    const canonicalRoute: AppRoute = {
      tab: activeTab,
      deckId: activeTab === 'library' || activeTab === 'upload' ? undefined : activeDeck.id,
      questionNumber: routeQuestionNumber,
      outlineSection: activeTab === 'outline' ? outlineSection : undefined,
      adminSubTab: activeTab === 'upload' ? adminSubTab : undefined,
    };
    navigateRoute(canonicalRoute, { replace: true });
    document.title = buildPageTitle(canonicalRoute, activeDeck.title);
  }, [
    cloudLoading,
    offlineHydrated,
    activeTab,
    activeDeck.id,
    activeDeck.title,
    routeQuestionNumber,
    outlineSection,
    adminSubTab,
  ]);

  useEffect(() => {
    return () => {
      if (shareToastTimerRef.current !== null) {
        window.clearTimeout(shareToastTimerRef.current);
      }
    };
  }, []);

  // Auto-open mobile PWA install guide popup strictly on first visit when app is not yet installed
  useEffect(() => {
    if (!shouldAutoShowPwaGuide()) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      void checkShouldAutoShowPwaGuide().then((shouldShow) => {
        if (cancelled || !shouldShow) return;
        markPwaGuideShownOnFirstVisit();
        setPwaGuideAuto(true);
        setPwaGuideOpen(true);
      });
    }, 1150);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, []);

  const latestProgressRef = useRef(allProgress);
  latestProgressRef.current = allProgress;
  const latestNotesRef = useRef(userNotesMap);
  latestNotesRef.current = userNotesMap;
  const latestHomeworkTodoRef = useRef(homeworkTodoState);
  latestHomeworkTodoRef.current = homeworkTodoState;

  // Persist local-only homework items when Firebase is not configured
  useEffect(() => {
    if (!isFirebaseConfigured) {
      saveCachedHomeworks(homeworks);
    }
  }, [homeworks]);

  // Subscribe realtime to Firestore `homeworks` collection (public read, local cache offline)
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setHomeworksLoading(false);
      return;
    }

    let cancelled = false;
    setHomeworksLoading(true);
    const unsub = subscribeCloudHomeworks(
      (items, meta) => {
        if (cancelled) return;
        setHomeworks(items);
        setHomeworksError(null);
        setHomeworksLoading(false);
        if (!meta.fromCache || items.length > 0) {
          saveCachedHomeworks(items);
        }
      },
      (err) => {
        if (cancelled) return;
        if (!navigator.onLine) {
          setHomeworksError(null);
        } else {
          setHomeworksError(err.message);
        }
        setHomeworksLoading(false);
      }
    );

    const guard = window.setTimeout(() => {
      if (!cancelled) setHomeworksLoading(false);
    }, 2500);

    return () => {
      cancelled = true;
      window.clearTimeout(guard);
      unsub();
    };
  }, []);

  // Debounce homework todo state persistence to localStorage
  useEffect(() => {
    const t = window.setTimeout(() => {
      saveHomeworkTodoState(homeworkTodoState);
    }, 200);
    return () => window.clearTimeout(t);
  }, [homeworkTodoState]);

  // Debounce localStorage serialization during rapid clicks/typing, with instant flush on tab exit
  useEffect(() => {
    const t = window.setTimeout(() => {
      saveAllProgress(allProgress);
    }, 250);
    return () => window.clearTimeout(t);
  }, [allProgress]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(USER_NOTES_KEY, JSON.stringify(userNotesMap));
      } catch {
        // Ignore storage quota errors
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [userNotesMap]);

  useEffect(() => {
    const flushNow = () => {
      saveAllProgress(latestProgressRef.current);
      saveHomeworkTodoState(latestHomeworkTodoRef.current);
      try {
        localStorage.setItem(USER_NOTES_KEY, JSON.stringify(latestNotesRef.current));
      } catch {
        // Ignore
      }
    };
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
    };
  }, []);

  const updateDeckProgress = useCallback(
    (updater: (prev: DeckProgress) => DeckProgress) => {
      setAllProgress((prevAll) => {
        const curr = prevAll[activeDeck.id] || createEmptyProgress();
        return {
          ...prevAll,
          [activeDeck.id]: updater(curr),
        };
      });
    },
    [activeDeck.id]
  );

  const recordAttempt = useCallback(
    (kind: QuestionKind, questionId: string, isCorrect: boolean, score: number) => {
      updateDeckProgress((prev) => {
        const existing = prev.attempts[questionId];
        const nextAttempts = {
          ...prev.attempts,
          [questionId]: {
            questionId,
            kind,
            attempts: (existing?.attempts || 0) + 1,
            correctCount: (existing?.correctCount || 0) + (isCorrect ? 1 : 0),
            lastScore: score,
            lastAttemptAt: new Date().toISOString(),
            flagged: existing?.flagged || false,
          },
        };
        const mistakeSet = new Set(prev.mistakeIds);
        if (!isCorrect || score < 0.7) {
          mistakeSet.add(questionId);
        } else {
          mistakeSet.delete(questionId);
        }
        return {
          ...prev,
          attempts: nextAttempts,
          mistakeIds: Array.from(mistakeSet),
        };
      });
    },
    [updateDeckProgress]
  );

  const toggleFlag = useCallback(
    (kind: QuestionKind, questionId: string) => {
      updateDeckProgress((prev) => {
        const existing = prev.attempts[questionId];
        return {
          ...prev,
          attempts: {
            ...prev.attempts,
            [questionId]: {
              questionId,
              kind,
              attempts: existing?.attempts || 0,
              correctCount: existing?.correctCount || 0,
              lastScore: existing?.lastScore || 0,
              lastAttemptAt: existing?.lastAttemptAt || new Date().toISOString(),
              flagged: !existing?.flagged,
            },
          },
        };
      });
    },
    [updateDeckProgress]
  );

  const handleRateFlashcard = useCallback(
    (cardId: string, quality: 1 | 3 | 4 | 5) => {
      updateDeckProgress((prev) => ({
        ...prev,
        srs: {
          ...prev.srs,
          [cardId]: reviewSrsCard(prev.srs[cardId], cardId, quality),
        },
      }));
    },
    [updateDeckProgress]
  );

  const handleSaveExam = useCallback(
    (record: ExamRecord) => {
      updateDeckProgress((prev) => ({
        ...prev,
        examHistory: [record, ...prev.examHistory].slice(0, 20),
      }));
    },
    [updateDeckProgress]
  );

  const handlePomodoroMinute = useCallback(() => {
    setSettings((s) => ({ ...s, totalStudyMinutes: s.totalStudyMinutes + 1 }));
  }, []);

  async function handleManualSyncOffline() {
    if (!isFirebaseConfigured) return;
    if (!navigator.onLine) {
      sfx.wrong();
      return;
    }
    setSyncingOffline(true);
    try {
      const fresh = await fetchAllCloudDecks();
      if (fresh.length > 0) {
        cachedDecksCountRef.current = fresh.length;
        setCloudDecks(fresh);
        await saveCachedCloudDecks(fresh);
        setCloudError(null);
        sfx.correct(1);
      }
    } catch (err) {
      if (cachedDecksCountRef.current === 0) {
        setCloudError(
          err instanceof Error ? err.message : 'Không thể đồng bộ thư viện đề.'
        );
      }
      sfx.wrong();
    } finally {
      setSyncingOffline(false);
    }
  }

  async function handlePublishNewDeck(deck: StudyDeck) {
    if (isFirebaseConfigured) {
      if (!currentUser || !isAdmin) {
        throw new Error('Chỉ Admin mới có quyền đăng đề mới lên Database.');
      }
      const existing = cloudDecks.find((d) => d.id === deck.id);
      const deckToSave: StudyDeck = existing
        ? {
            ...deck,
            createdAt: existing.createdAt,
            createdByUid: existing.createdByUid ?? currentUser.uid,
          }
        : deck;
      await saveDeckToCloud(deckToSave, currentUser, Boolean(existing));
      setActiveDeckId(deckToSave.id);
    } else {
      setLocalDecks((prev) => [deck, ...prev.filter((d) => d.id !== deck.id)]);
      setActiveDeckId(deck.id);
    }
  }

  async function handleSaveDeckChanges(updated: StudyDeck) {
    if (isFirebaseConfigured) {
      if (!currentUser || !isAdmin) {
        throw new Error('Chỉ Admin mới có quyền chỉnh sửa đề trên Database.');
      }
      const existsInCloud = cloudDecks.some((d) => d.id === updated.id);
      await saveDeckToCloud(updated, currentUser, existsInCloud);
    } else {
      setLocalDecks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    }
  }

  async function handleDeleteDeck(id: string) {
    if (isFirebaseConfigured) {
      if (!currentUser || !isAdmin) {
        throw new Error('Chỉ Admin mới có quyền xóa đề khỏi Database.');
      }
      await deleteDeckFromCloud(id);
      if (activeDeckId === id) {
        const remaining = cloudDecks.filter((d) => d.id !== id);
        setActiveDeckId(remaining[0]?.id || SAMPLE_DECK_ID);
      }
    } else {
      setLocalDecks((prev) => {
        const next = prev.filter((d) => d.id !== id);
        if (next.length === 0) return [SAMPLE_STUDY_DECK];
        if (activeDeckId === id) setActiveDeckId(next[0].id);
        return next;
      });
    }
  }

  async function handleSeedSampleDeck() {
    if (!currentUser || !isAdmin) {
      throw new Error('Chỉ Admin mới có quyền đẩy đề mẫu lên Database.');
    }
    await saveDeckToCloud(SAMPLE_STUDY_DECK, currentUser, false);
    setActiveDeckId(SAMPLE_DECK_ID);
  }

  function handleResetSampleDeck() {
    if (!isFirebaseConfigured) {
      setLocalDecks((prev) => {
        const exists = prev.some((d) => d.id === SAMPLE_DECK_ID);
        if (exists) {
          return prev.map((d) => (d.id === SAMPLE_DECK_ID ? SAMPLE_STUDY_DECK : d));
        }
        return [SAMPLE_STUDY_DECK, ...prev];
      });
      setActiveDeckId(SAMPLE_DECK_ID);
    }
  }

  async function handleAddFlashcard(front: string, back: string, tag?: string) {
    const updated: StudyDeck = {
      ...activeDeck,
      flashcards: [
        ...activeDeck.flashcards,
        { id: `fc-${Date.now()}`, front, back, tag },
      ],
      updatedAt: new Date().toISOString(),
    };
    if (!isFirebaseConfigured || (currentUser && isAdmin)) {
      await handleSaveDeckChanges(updated);
    }
  }

  const handleToggleHomeworkTask = useCallback((homeworkId: string, taskId: string) => {
    const key = makeTaskKey(homeworkId, taskId);
    setHomeworkTodoState((prev) => {
      const next = { ...prev.completedTaskKeys };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = new Date().toISOString();
      }
      return { ...prev, completedTaskKeys: next };
    });
  }, []);

  const handleAddPersonalTodo = useCallback((text: string) => {
    const clean = text.trim().slice(0, 200);
    if (!clean) return;
    setHomeworkTodoState((prev) => ({
      ...prev,
      personalTodos: [
        ...prev.personalTodos,
        {
          id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          text: clean,
          done: false,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  const handleTogglePersonalTodo = useCallback((id: string) => {
    setHomeworkTodoState((prev) => ({
      ...prev,
      personalTodos: prev.personalTodos.map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      ),
    }));
  }, []);

  const handleDeletePersonalTodo = useCallback((id: string) => {
    setHomeworkTodoState((prev) => ({
      ...prev,
      personalTodos: prev.personalTodos.filter((t) => t.id !== id),
    }));
  }, []);

  const handleClearDonePersonalTodos = useCallback(() => {
    setHomeworkTodoState((prev) => ({
      ...prev,
      personalTodos: prev.personalTodos.filter((t) => !t.done),
    }));
  }, []);

  async function handleSaveHomework(item: HomeworkItem, isUpdate: boolean) {
    if (isFirebaseConfigured) {
      if (!currentUser || !isAdmin) {
        throw new Error('Chỉ Admin mới có quyền đăng hoặc sửa bài tập.');
      }
      await saveHomeworkToCloud(item, currentUser, isUpdate);
    } else {
      setHomeworks((prev) => {
        const exists = prev.some((h) => h.id === item.id);
        return exists
          ? prev.map((h) => (h.id === item.id ? item : h))
          : [item, ...prev];
      });
    }
  }

  async function handleDeleteHomework(id: string) {
    if (isFirebaseConfigured) {
      if (!currentUser || !isAdmin) {
        throw new Error('Chỉ Admin mới có quyền xóa bài tập.');
      }
      await deleteHomeworkFromCloud(id);
    } else {
      setHomeworks((prev) => prev.filter((h) => h.id !== id));
    }
  }

  const homeworkSummary = useMemo(
    () => syncHomeworkTodoSummary(homeworks, homeworkTodoState),
    [homeworks, homeworkTodoState]
  );

  const canUpload = !isFirebaseConfigured || isAdmin;

  const totalDeckQuestions =
    activeDeck.mcq.length +
    activeDeck.trueFalse.length +
    activeDeck.shortAnswer.length +
    activeDeck.essay.length;
  const masteredDeckCount = Object.values(activeProgress.attempts).filter(
    (a) => a.lastScore >= 0.75
  ).length;
  const deckMasteryPct =
    totalDeckQuestions > 0
      ? Math.round((masteredDeckCount / totalDeckQuestions) * 100)
      : 0;

  const navItems: Array<{
    id: StudyTab;
    label: string;
    count?: number;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    {
      id: 'homework',
      label: 'Bài tập về nhà',
      count: homeworkSummary.unfinishedHomeworksCount > 0 ? homeworkSummary.unfinishedHomeworksCount : undefined,
      icon: ClipboardList,
    },
    { id: 'library', label: 'Thư viện đề chung', count: decks.length, icon: Library },
    { id: 'outline', label: 'Đề cương', icon: BookOpen },
    { id: 'practice_all', label: 'Làm cả đề', count: totalDeckQuestions, icon: ListChecks },
    { id: 'mcq', label: 'Trắc nghiệm', count: activeDeck.mcq.length, icon: CheckCircle2 },
    { id: 'true_false', label: 'Đúng / Sai', count: activeDeck.trueFalse.length, icon: Target },
    { id: 'short_answer', label: 'Trả lời ngắn', count: activeDeck.shortAnswer.length, icon: Type },
    { id: 'essay', label: 'Tự luận', count: activeDeck.essay.length, icon: PenLine },
    { id: 'flashcards', label: 'Flashcards', count: activeDeck.flashcards.length, icon: Layers },
    { id: 'exam', label: 'Thi thử tổng hợp', icon: ClipboardCheck },
    {
      id: 'mistakes',
      label: 'Câu làm sai',
      count: activeProgress.mistakeIds.length,
      icon: AlertCircle,
    },
    ...(canUpload
      ? [
          {
            id: 'upload' as StudyTab,
            label: 'Quản lý',
            icon: FileUp,
          },
        ]
      : []),
  ];

  const practiceSubTabs: Array<{
    id: StudyTab;
    label: string;
    count?: number;
    icon: typeof CheckCircle2;
  }> = [
    { id: 'practice_all', label: 'Làm cả đề', count: totalDeckQuestions, icon: ListChecks },
    { id: 'mcq', label: 'Trắc nghiệm', count: activeDeck.mcq.length, icon: CheckCircle2 },
    { id: 'true_false', label: 'Đúng / Sai', count: activeDeck.trueFalse.length, icon: Target },
    { id: 'short_answer', label: 'Trả lời ngắn', count: activeDeck.shortAnswer.length, icon: Type },
    { id: 'essay', label: 'Tự luận', count: activeDeck.essay.length, icon: PenLine },
    { id: 'flashcards', label: 'Flashcards', count: activeDeck.flashcards.length, icon: Layers },
    { id: 'outline', label: 'Đề cương', icon: BookOpen },
    ...(canUpload
      ? [
          {
            id: 'upload' as StudyTab,
            label: 'Quản lý',
            icon: FileUp,
          },
        ]
      : []),
  ];

  const practiceTabIds = PRACTICE_TAB_IDS;
  const isPracticeTabActive = practiceTabIds.includes(activeTab);
  const showPracticeBar = isPracticeTabActive && activeTab !== 'outline' && activeTab !== 'upload';
  const { containerRef: practiceTabsRef, pillStyle: practiceTabPillStyle } =
    useSlidingIndicator<HTMLDivElement>(showPracticeBar ? activeTab : null, [
      showPracticeBar,
      totalDeckQuestions,
    ]);

  const navigateTo = useCallback(
    (
      next: Partial<AppRoute>,
      options?: { replace?: boolean; scrollTop?: boolean }
    ) => {
      const targetTab = next.tab ?? activeTab;
      const routeDeckId =
        targetTab === 'library' || targetTab === 'upload' || targetTab === 'homework'
          ? undefined
          : next.deckId ?? activeDeck.id;
      const targetQuestion =
        'questionNumber' in next ? next.questionNumber : undefined;
      const targetOutline =
        targetTab === 'outline'
          ? next.outlineSection ?? outlineSection
          : undefined;
      const targetAdminSub =
        targetTab === 'upload'
          ? next.adminSubTab ?? adminSubTab
          : undefined;

      if (PRACTICE_TAB_IDS.includes(targetTab)) {
        setLastPracticeTab(targetTab);
      }
      hasUserNavigatedRef.current = true;
      setActiveTab(targetTab);
      if (next.deckId) {
        setActiveDeckId(next.deckId);
      }
      setRouteQuestionNumber(targetQuestion);
      if (targetOutline) {
        setOutlineSection(targetOutline);
      }
      if (targetAdminSub) {
        setAdminSubTab(targetAdminSub);
      }
      setMobileSheetOpen(false);

      navigateRoute(
        {
          tab: targetTab,
          deckId: routeDeckId,
          questionNumber: targetQuestion,
          outlineSection: targetOutline,
          adminSubTab: targetAdminSub,
        },
        { replace: options?.replace }
      );

      if (options?.scrollTop !== false) {
        if (settings.reduceEffects) {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        } else {
          pendingScrollTopRef.current = true;
        }
      }
    },
    [activeTab, activeDeck.id, outlineSection, adminSubTab, settings.reduceEffects]
  );

  function selectTab(tab: StudyTab) {
    sfx.click();
    navigateTo({
      tab,
      deckId:
        tab === 'library' || tab === 'upload' || tab === 'homework'
          ? undefined
          : activeDeck.id,
      questionNumber: undefined,
      outlineSection: tab === 'outline' ? 'questions' : undefined,
    });
  }

  function selectDeck(deckId: string, targetTab?: StudyTab) {
    const nextTab =
      targetTab ??
      (activeTab === 'library' || activeTab === 'upload' || activeTab === 'homework'
        ? 'dashboard'
        : activeTab);
    navigateTo({
      tab: nextTab,
      deckId,
      questionNumber: undefined,
      outlineSection: nextTab === 'outline' ? 'questions' : undefined,
    });
  }

  const handleActiveQuestionChange = useCallback(
    (qNum: number) => {
      setRouteQuestionNumber((prev) => (prev === qNum ? prev : qNum));
      navigateRoute(
        {
          tab: activeTab,
          deckId: activeDeck.id,
          questionNumber: qNum,
        },
        { replace: true }
      );
    },
    [activeTab, activeDeck.id]
  );

  const handleOutlineSectionChange = useCallback(
    (sec: OutlineSection) => {
      setOutlineSection(sec);
      navigateRoute(
        {
          tab: 'outline',
          deckId: activeDeck.id,
          outlineSection: sec,
        },
        { replace: true }
      );
    },
    [activeDeck.id]
  );

  const handleAdminSubTabChange = useCallback((sub: AdminSubTab) => {
    setAdminSubTab(sub);
    navigateRoute({
      tab: 'upload',
      adminSubTab: sub,
    });
  }, []);

  async function shareRoute(route: AppRoute, label?: string) {
    const fullUrl = buildShareUrl(route);
    const shortPath = buildRoutePath(route);
    const copied = await copyTextToClipboard(fullUrl);
    if (copied) {
      sfx.correct(1);
    } else {
      sfx.click();
    }
    setShareToast({
      label: copied ? label || 'Đã sao chép link chia sẻ!' : 'Đường dẫn hiện tại:',
      path: shortPath,
    });
    if (shareToastTimerRef.current !== null) {
      window.clearTimeout(shareToastTimerRef.current);
    }
    shareToastTimerRef.current = window.setTimeout(() => {
      setShareToast(null);
    }, 2600);
  }

  function handleShareCurrentPage() {
    void shareRoute(
      {
        tab: activeTab,
        deckId:
          activeTab === 'library' || activeTab === 'upload' || activeTab === 'homework'
            ? undefined
            : activeDeck.id,
        questionNumber: routeQuestionNumber,
        outlineSection: activeTab === 'outline' ? outlineSection : undefined,
        adminSubTab: activeTab === 'upload' ? adminSubTab : undefined,
      },
      'Đã sao chép link trang hiện tại!'
    );
  }

  function handleShareSpecificDeck(deck: StudyDeck) {
    void shareRoute(
      { tab: 'dashboard', deckId: deck.id },
      `Đã sao chép link "${deck.title}"`
    );
  }

  function handleToggleSound() {
    const next = !(settings.soundEnabled ?? true);
    configureSfx({ enabled: next, volume: settings.soundVolume ?? 0.7 });
    if (next) sfx.toggle(true, true);
    setSettings((s) => ({ ...s, soundEnabled: next }));
  }

  const activeTodayCount = useMemo(() => {
    let n = 0;
    const hasUnfinished =
      activeDeck.mcq.some((q) => !activeProgress.attempts[q.id]) ||
      activeDeck.trueFalse.some((q) => !activeProgress.attempts[q.id]) ||
      activeDeck.shortAnswer.some((q) => !activeProgress.attempts[q.id]) ||
      activeDeck.essay.some((q) => !activeProgress.attempts[q.id]);
    if (hasUnfinished) n += 1;
    if (activeProgress.mistakeIds.length > 0) n += 1;
    if (Object.values(activeProgress.attempts).some((a) => a.flagged)) n += 1;
    return n;
  }, [activeDeck, activeProgress]);

  const deckProgressPctMap = useMemo(() => {
    const map: Record<string, { pct: number; remaining: number }> = {};
    for (const d of decks) {
      const p = d.id === activeDeck.id ? activeProgress : allProgress[d.id];
      const total =
        d.mcq.length + d.trueFalse.length + d.shortAnswer.length + d.essay.length;
      const attempts = p?.attempts ?? {};
      const attempted = Object.keys(attempts).length;
      const mastered = Object.values(attempts).filter((a) => a.lastScore >= 0.75).length;
      map[d.id] = {
        pct: total > 0 ? Math.round((mastered / total) * 100) : 0,
        remaining: Math.max(0, total - attempted),
      };
    }
    return map;
  }, [decks, activeDeck.id, activeProgress, allProgress]);

  useEffect(() => {
    setExamStage('setup');
  }, [activeTab, activeDeck.id]);

  const handleExamStageChange = useCallback((nextStage: 'setup' | 'running' | 'finished') => {
    if (nextStage !== 'setup') {
      hasExamStageChangedRef.current = true;
    }
    setExamStage(nextStage);
  }, []);

  const isWideView = activeTab === 'upload' || (activeTab === 'exam' && examStage !== 'setup');

  return (
    <MotionConfig reducedMotion={settings.reduceEffects ? 'always' : 'user'}>
    <div
      className="relative flex min-h-screen w-full"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      {/* Optional ambient backdrop (defaults to 'none' for pure Things 3 calm canvas) */}
      <AmbientBackdrop
        theme={settings.theme}
        accentKey={`${settings.accentPreset}-${settings.customAccentHex}`}
        backdropPreset={settings.reduceEffects ? 'none' : (settings.backdropPreset ?? 'none')}
        customBackdropIcons={settings.customBackdropIcons ?? '❄️ 🎄 ⭐ ✨'}
        reduceEffects={Boolean(settings.reduceEffects)}
      />

      {/* Loadscreen */}
      <LoadScreen
        ready={!cloudLoading}
        backdropPreset={settings.backdropPreset ?? 'none'}
        customBackdropIcons={settings.customBackdropIcons ?? '❄️ 🎄 ⭐ ✨'}
      />

      {/* DESKTOP LEFT SIDEBAR — Pure Things 3 Architecture */}
      <aside
        className="t3-sidebar z-20 hidden w-[256px] shrink-0 flex-col justify-between border-r p-3.5 lg:fixed lg:inset-y-0 lg:left-0 lg:flex"
        aria-label="Điều hướng chính"
      >
        <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto">
          {/* Brand + Search Trigger */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setAdminModalOpen(true);
              }}
              className="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-1.5 py-1 text-left transition-colors hover:bg-[var(--bg-subtle)]"
              title={isAdmin ? 'Đã đăng nhập quản trị' : 'Đăng nhập quản trị'}
              aria-label={isAdmin ? 'Quản trị viên (đã đăng nhập)' : 'Đăng nhập quản trị viên'}
            >
              <BrandMark size={24} />
              <span
                className="flex-1 truncate text-[15px] font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                Ôn Đề Cương
              </span>
              {isAdmin ? (
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--accent)' }}
                  aria-hidden="true"
                />
              ) : (
                <KeyRound
                  className="h-3.5 w-3.5 shrink-0 opacity-40 transition-opacity group-hover:opacity-85"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
              )}
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => {
                sfx.click();
                setQuickSearchOpen(true);
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[13px] transition"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-muted)',
              }}
              title="Tìm nhanh đề cương hoặc chế độ"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 truncate">Tìm đề cương…</span>
              <span className="font-mono text-[11px] tabular-nums">⌘K</span>
            </motion.button>
          </div>

          {/* Primary Smart Lists */}
          <nav className="space-y-0.5" aria-label="Danh mục ôn tập">
            {(
              [
                {
                  id: 'dashboard',
                  active: activeTab === 'dashboard',
                  onClick: () => selectTab('dashboard'),
                  label: 'Hôm nay',
                  icon: (
                    <Star
                      className="h-4 w-4 shrink-0 fill-current"
                      style={{ color: 'var(--today-star)' }}
                    />
                  ),
                  badge: activeTodayCount > 0 ? activeTodayCount : undefined,
                  badgeColor: 'var(--text-muted)',
                },
                {
                  id: 'homework',
                  active: activeTab === 'homework',
                  onClick: () => selectTab('homework'),
                  label: 'Bài tập',
                  icon: (
                    <ClipboardList
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--accent)' }}
                    />
                  ),
                  badge:
                    homeworkSummary.unfinishedHomeworksCount > 0
                      ? homeworkSummary.unfinishedHomeworksCount
                      : undefined,
                  badgeColor:
                    homeworkSummary.overdueHomeworksCount > 0
                      ? 'var(--err)'
                      : 'var(--accent-ink)',
                  badgeBold: homeworkSummary.overdueHomeworksCount > 0,
                },
                {
                  id: 'library',
                  active: activeTab === 'library',
                  onClick: () => selectTab('library'),
                  label: 'Bộ đề đang học',
                  icon: <Inbox className="h-4 w-4 shrink-0" style={{ color: 'var(--inbox-icon)' }} />,
                },
                {
                  id: 'practice',
                  active: ['practice_all', 'mcq', 'true_false', 'short_answer', 'essay', 'flashcards'].includes(activeTab),
                  onClick: () =>
                    selectTab(
                      lastPracticeTab === 'outline' || lastPracticeTab === 'upload'
                        ? 'practice_all'
                        : lastPracticeTab
                    ),
                  label: 'Luyện tập',
                  icon: <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--ok)' }} />,
                },
                {
                  id: 'outline',
                  active: activeTab === 'outline',
                  onClick: () => selectTab('outline'),
                  label: 'Đề cương',
                  icon: <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--violet)' }} />,
                },
                {
                  id: 'exam',
                  active: activeTab === 'exam',
                  onClick: () => selectTab('exam'),
                  label: 'Thi thử bấm giờ',
                  icon: <ClipboardCheck className="h-4 w-4 shrink-0" style={{ color: 'var(--warm)' }} />,
                },
                {
                  id: 'mistakes',
                  active: activeTab === 'mistakes',
                  onClick: () => selectTab('mistakes'),
                  label: 'Câu làm sai',
                  icon: <AlertCircle className="h-4 w-4 shrink-0" style={{ color: 'var(--err)' }} />,
                  badge: activeProgress.mistakeIds.length > 0 ? activeProgress.mistakeIds.length : undefined,
                  badgeColor: 'var(--err)',
                  badgeBold: true,
                },
                ...(canUpload
                  ? [
                      {
                        id: 'upload',
                        active: activeTab === 'upload',
                        onClick: () => selectTab('upload'),
                        label: 'Quản lý',
                        icon: <FileUp className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />,
                      },
                    ]
                  : []),
              ] as Array<{
                id: string;
                active: boolean;
                onClick: () => void;
                label: string;
                icon: React.ReactNode;
                badge?: number;
                badgeColor?: string;
                badgeBold?: boolean;
              }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`t3-nav-item ${item.active ? 'is-active' : ''}`}
              >
                {item.active && (
                  <motion.span
                    layoutId="t3-sidebar-nav-pill"
                    className="t3-nav-pill"
                    transition={T3_PILL_SPRING}
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`relative z-10 text-xs tabular-nums ${item.badgeBold ? 'font-semibold' : 'font-medium'}`}
                    style={{ color: item.badgeColor }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* All Decks Visible Immediately (Things 3 Projects List) */}
          <div className="pt-1">
            <div
              className="mb-1.5 flex items-center justify-between px-2.5 text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-muted)' }}
            >
              <span className="flex items-center gap-1.5">
                <span>Kho đề cương</span>
                <span className="tabular-nums opacity-65">{decks.length}</span>
              </span>
              <span
                className="tabular-nums"
                title={`Đang học: ${deckMasteryPct}% (${masteredDeckCount}/${totalDeckQuestions})`}
              >
                {deckMasteryPct}%
              </span>
            </div>

            <div className="space-y-0.5">
              {decks.map((d) => {
                const isActive = d.id === activeDeck.id;
                const info = deckProgressPctMap[d.id] || { pct: 0, remaining: 0 };
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      sfx.select();
                      selectDeck(d.id, activeTab === 'dashboard' ? 'library' : activeTab);
                    }}
                    className={`t3-nav-item ${isActive ? 'is-active' : ''}`}
                    title={d.title}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="t3-sidebar-deck-pill"
                        className="t3-nav-pill"
                        transition={T3_PILL_SPRING}
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                      <DeckProgressPie percent={info.pct} size={14} />
                      <span className="truncate">{d.title}</span>
                    </span>
                    {info.remaining > 0 && (
                      <span
                        className="relative z-10 shrink-0 text-[11.5px] font-medium tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {info.remaining}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pomodoro right above the footer separator */}
        <div className="mt-3 shrink-0 space-y-2.5">
          <PomodoroControl
            focusMinutes={settings.pomodoroFocusMin}
            breakMinutes={settings.pomodoroBreakMin}
            onMinuteCompleted={handlePomodoroMinute}
          />

          {/* Quiet Bottom Footer with Utilities Popover */}
          <div
            className="relative border-t pt-2.5"
            style={{ borderColor: 'var(--border)' }}
          >
          <div className="flex items-center justify-between gap-1 px-1">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className="flex min-w-0 items-center gap-1.5 truncate text-xs"
                style={{ color: 'var(--text-muted)' }}
                title={
                  !isFirebaseConfigured
                    ? 'Dữ liệu đang lưu trên trình duyệt'
                    : isOnline
                    ? cloudDecks.length > 0
                      ? 'Đã lưu bộ đề trên máy, học được khi mất mạng'
                      : 'Đang kết nối Firebase'
                    : 'Đang dùng bản lưu trên máy'
                }
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: isOnline ? 'var(--ok)' : 'var(--warn)' }}
                />
                <span className="truncate">
                  {!isFirebaseConfigured
                    ? 'Lưu máy'
                    : !isOnline
                    ? 'Ngoại tuyến'
                    : cloudDecks.length > 0
                    ? 'Offline sẵn'
                    : 'Trực tuyến'}
                </span>
              </span>

              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  openSettingsModal('about');
                }}
                className="shrink-0 cursor-pointer rounded border-0 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                }}
                title={`Phiên bản ${APP_VERSION_LABEL} — Xem cập nhật và đội ngũ`}
              >
                {APP_VERSION_LABEL}
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={handleToggleSound}
                className="cursor-pointer rounded-md border-0 bg-transparent p-1.5 hover:opacity-80"
                style={{ color: settings.soundEnabled ? 'var(--accent)' : 'var(--text-muted)' }}
                title={settings.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                aria-label="Bật tắt âm thanh"
              >
                {settings.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  sfx.click();
                  handleChangeThemeMode(
                    settings.theme === 'light' ? 'dark' : 'light',
                    { clientX: e.clientX, clientY: e.clientY }
                  );
                }}
                className="cursor-pointer rounded-md border-0 bg-transparent p-1.5 hover:opacity-80"
                style={{ color: 'var(--text-secondary)' }}
                title={settings.theme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
                aria-label="Đổi giao diện Sáng Tối"
              >
                {settings.theme === 'light' ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setUtilitiesOpen((o) => !o);
                }}
                className="cursor-pointer rounded-md border-0 bg-transparent p-1.5 hover:opacity-80"
                style={{ color: utilitiesOpen ? 'var(--accent)' : 'var(--text-secondary)' }}
                title="Tiện ích và cài đặt"
                aria-label="Tiện ích và cài đặt"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>

          <AnimatePresence>
            {utilitiesOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="fixed inset-0 z-40"
                  onClick={() => setUtilitiesOpen(false)}
                  aria-hidden="true"
                />
                <motion.div
                  key="utilities-popover-card"
                  data-blur-ready={utilitiesOpen && utilitiesBlurReady ? 'true' : 'false'}
                  initial={{ opacity: 0, scale: 0.9, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ duration: 0.2, ease: T3_EASE }}
                  onAnimationComplete={() => {
                    if (utilitiesOpen) setUtilitiesBlurReady(true);
                  }}
                  style={{ transformOrigin: 'bottom left' }}
                  className="surface-popover absolute bottom-12 left-0 z-50 w-72 space-y-2 p-3"
                  role="dialog"
                  aria-label="Tiện ích học tập"
                >
                <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                    Tiện ích học tập
                  </span>
                  <button
                    type="button"
                    onClick={() => setUtilitiesOpen(false)}
                    className="cursor-pointer rounded border-0 bg-transparent p-0.5"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label="Đóng tiện ích"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setUtilitiesOpen(false);
                      handleShareCurrentPage();
                    }}
                    className="btn-secondary flex h-9 items-center gap-2 px-3 text-sm"
                  >
                    <Share2 className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                    <span>Chia sẻ trang đang xem</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUtilitiesOpen(false);
                      sfx.click();
                      openSettingsModal('appearance');
                    }}
                    className="btn-secondary flex h-9 items-center gap-2 px-3 text-sm"
                  >
                    <Settings className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                    <span>Cài đặt</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUtilitiesOpen(false);
                      sfx.click();
                      openSettingsModal('about');
                    }}
                    className="btn-secondary flex h-9 items-center justify-between gap-2 px-3 text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <Info className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                      <span>Giới thiệu</span>
                    </span>
                    <span
                      className="font-mono text-[11px] font-semibold tabular-nums"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      {APP_VERSION_LABEL}
                    </span>
                  </button>
                </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT STAGE */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col lg:pl-[256px]">
        {/* Mobile Slim Header (only on < lg) */}
        <header
          className="solid-bar safe-header sticky top-0 z-30 border-b lg:hidden"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex h-12 items-center justify-between gap-2 px-4">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setAdminModalOpen(true);
              }}
              className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-1 py-0.5 text-left"
              title={isAdmin ? 'Đã đăng nhập quản trị' : 'Đăng nhập quản trị'}
              aria-label={isAdmin ? 'Quản trị viên (đã đăng nhập)' : 'Đăng nhập quản trị viên'}
            >
              <BrandMark size={22} />
              <span className="truncate text-[15px] font-bold tracking-tight">
                Ôn Đề Cương
              </span>
              {isAdmin ? (
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--accent)' }}
                  aria-hidden="true"
                />
              ) : (
                <KeyRound
                  className="h-3.5 w-3.5 shrink-0 opacity-45"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
              )}
            </button>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setQuickSearchOpen(true);
                }}
                className="btn-secondary flex h-8 items-center gap-1.5 px-2.5 text-xs"
                aria-label="Tìm đề cương"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Tìm đề</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setSettings((s) => ({
                    ...s,
                    theme: s.theme === 'light' ? 'dark' : 'light',
                  }));
                }}
                className="btn-secondary flex h-8 w-8 items-center justify-center p-0"
                title={
                  settings.theme === 'light'
                    ? 'Chuyển sang giao diện tối'
                    : 'Chuyển sang giao diện sáng'
                }
                aria-label="Đổi giao diện Sáng Tối"
              >
                {settings.theme === 'light' ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  openSettingsModal('general');
                }}
                className="btn-secondary flex h-8 w-8 items-center justify-center p-0"
                aria-label="Cài đặt"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content Column */}
        <main className="mobile-main-pad mx-auto w-full min-w-0 flex-1 px-4 pt-4 sm:px-8 sm:pt-7 lg:pt-12 lg:pb-14">
          <div
            className="mx-auto w-full min-w-0 motion-reduce:transition-none"
            style={{
              maxWidth:
                activeTab === 'homework'
                  ? '1180px'
                  : isWideView
                  ? '980px'
                  : isPracticeTabActive && activeTab !== 'outline'
                  ? '920px'
                  : '800px',
              transition:
                !settings.reduceEffects && (hasUserNavigatedRef.current || hasExamStageChangedRef.current)
                  ? 'max-width 360ms cubic-bezier(0.22, 1, 0.36, 1) 120ms'
                  : 'none',
            }}
          >
            {/* Practice Mode Navigation — Native CSS grid expand/collapse + GPU sliding pill */}
            <div
              className={`practice-bar-collapse ${showPracticeBar ? 'is-open' : ''}`}
              aria-hidden={!showPracticeBar}
            >
              <div className="practice-bar-collapse-inner">
                <div
                  ref={practiceTabsRef}
                  className="relative mb-4 grid grid-cols-3 gap-1 rounded-xl border p-1 sm:mb-6 xl:flex xl:flex-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border)',
                  }}
                  role="tablist"
                  aria-label="Chọn dạng bài luyện tập"
                >
                  <span
                    data-slide-pill="true"
                    aria-hidden="true"
                    className="sliding-pill z-0 rounded-lg"
                    style={{
                      ...practiceTabPillStyle,
                      backgroundColor: 'var(--accent)',
                    }}
                  />
                  {practiceSubTabs
                    .filter((item) => item.id !== 'outline' && item.id !== 'upload')
                    .map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          tabIndex={showPracticeBar ? 0 : -1}
                          aria-selected={isActive}
                          data-slide-active={isActive ? 'true' : undefined}
                          onClick={() => selectTab(item.id)}
                          className="relative z-10 flex min-w-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg border-0 bg-transparent px-1.5 py-1.5 text-[11.5px] font-semibold transition-colors sm:gap-1.5 sm:px-2 sm:py-2 sm:text-[12.5px] xl:flex-auto xl:px-3 xl:text-[13px]"
                          style={{
                            color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                          }}
                        >
                          <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block sm:h-4 sm:w-4" />
                          <span className="truncate xl:overflow-visible xl:text-clip">{item.label}</span>
                          {typeof item.count === 'number' && (
                            <span
                              className="shrink-0 text-[10.5px] font-medium tabular-nums sm:text-[11.5px] xl:text-xs"
                              style={{ opacity: isActive ? 0.78 : 0.6 }}
                            >
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            <AnimatePresence
              mode={settings.reduceEffects ? 'sync' : 'wait'}
              initial={false}
              onExitComplete={() => {
                if (pendingScrollTopRef.current) {
                  pendingScrollTopRef.current = false;
                  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                }
              }}
            >
              <motion.div
                key={`${activeDeck.id}-${activeTab}`}
                initial={!settings.reduceEffects && hasUserNavigatedRef.current ? T3_PAGE_MOTION.initial : false}
                animate={settings.reduceEffects ? { opacity: 1, y: 0, scale: 1, transition: { duration: 0 } } : T3_PAGE_MOTION.animate}
                exit={!settings.reduceEffects && hasUserNavigatedRef.current ? T3_PAGE_MOTION.exit : undefined}
                style={{ transformOrigin: 'top center' }}
                className="min-w-0"
              >
              <Suspense
                fallback={
                  <div
                    className="surface-card flex min-h-[220px] items-center justify-center p-8 text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Đang tải…
                  </div>
                }
              >
              {activeTab === 'dashboard' && (
                <DashboardView
                  deck={activeDeck}
                  decks={decks}
                  progress={activeProgress}
                  allProgress={allProgress}
                  settings={settings}
                  canUpload={canUpload}
                  homeworkSummary={homeworkSummary}
                  onNavigate={selectTab}
                  onSelectDeck={(id, target) => selectDeck(id, target ?? 'library')}
                  onOpenSearch={() => setQuickSearchOpen(true)}
                  onShareDeck={() => handleShareSpecificDeck(activeDeck)}
                  onQuickAnswerMcq={(id, ok) => recordAttempt('mcq', id, ok, ok ? 1 : 0)}
                />
              )}

              {activeTab === 'homework' && (
                <HomeworkView
                  homeworks={homeworks}
                  todoState={homeworkTodoState}
                  decks={decks}
                  isCloudMode={isFirebaseConfigured}
                  isOnline={isOnline}
                  loading={homeworksLoading}
                  error={homeworksError}
                  isAdmin={isAdmin}
                  onOpenManageHomework={() => navigateTo({ tab: 'upload', adminSubTab: 'homework' })}
                  onToggleTask={handleToggleHomeworkTask}
                  onAddPersonalTodo={handleAddPersonalTodo}
                  onTogglePersonalTodo={handleTogglePersonalTodo}
                  onDeletePersonalTodo={handleDeletePersonalTodo}
                  onClearDonePersonal={handleClearDonePersonalTodos}
                  onOpenLinkedDeck={(id) => selectDeck(id, 'library')}
                />
              )}

              {activeTab === 'library' && (
                <LibraryView
                  decks={decks}
                  activeDeckId={activeDeck.id}
                  activeProgress={activeProgress}
                  allProgress={allProgress}
                  isCloudMode={isFirebaseConfigured}
                  isOnline={isOnline}
                  cachedDeckCount={cloudDecks.length}
                  syncingOffline={syncingOffline}
                  cloudLoading={cloudLoading}
                  cloudError={cloudError}
                  onSyncOffline={handleManualSyncOffline}
                  onShareDeck={handleShareSpecificDeck}
                  onSelectDeck={(id) => selectDeck(id, 'library')}
                  onNavigate={selectTab}
                />
              )}

              {activeTab === 'upload' && (
                <UploadManageView
                  decks={decks}
                  activeDeck={activeDeck}
                  homeworks={homeworks}
                  settings={settings}
                  isCloudMode={isFirebaseConfigured}
                  initialSubTab={adminSubTab}
                  onSubTabChange={handleAdminSubTabChange}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  checkingAdmin={checkingAdmin}
                  onSelectDeck={(id) => selectDeck(id, 'library')}
                  onPublishNewDeck={handlePublishNewDeck}
                  onSaveDeckChanges={handleSaveDeckChanges}
                  onDeleteDeck={handleDeleteDeck}
                  onSaveHomework={handleSaveHomework}
                  onDeleteHomework={handleDeleteHomework}
                  onSeedSampleDeck={handleSeedSampleDeck}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onOpenAdminLogin={() => setAdminModalOpen(true)}
                  onGoToLibrary={() => selectTab('library')}
                />
              )}

              {activeTab === 'outline' && (
                <OutlineView
                  deck={activeDeck}
                  initialSection={outlineSection}
                  onSectionChange={handleOutlineSectionChange}
                  onUpdateUserNotes={(notes) =>
                    setUserNotesMap((prev) => ({
                      ...prev,
                      [activeDeck.id]: notes,
                    }))
                  }
                />
              )}

              {activeTab === 'practice_all' && (
                <AllPracticeView
                  deck={activeDeck}
                  progress={activeProgress}
                  initialQuestionNumber={routeQuestionNumber}
                  onActiveQuestionChange={handleActiveQuestionChange}
                  onRecordAttempt={(kind, id, ok, sc) => recordAttempt(kind, id, ok, sc)}
                  onToggleFlag={(kind, id) => toggleFlag(kind, id)}
                />
              )}

              {activeTab === 'mcq' && (
                <McqPracticeView
                  questions={activeDeck.mcq}
                  progress={activeProgress}
                  initialQuestionNumber={routeQuestionNumber}
                  onActiveQuestionChange={handleActiveQuestionChange}
                  onRecordAttempt={(id, ok, sc) => recordAttempt('mcq', id, ok, sc)}
                  onToggleFlag={(id) => toggleFlag('mcq', id)}
                />
              )}

              {activeTab === 'true_false' && (
                <TrueFalsePracticeView
                  questions={activeDeck.trueFalse}
                  progress={activeProgress}
                  initialQuestionNumber={routeQuestionNumber}
                  onActiveQuestionChange={handleActiveQuestionChange}
                  onRecordAttempt={(id, ok, sc) => recordAttempt('true_false', id, ok, sc)}
                  onToggleFlag={(id) => toggleFlag('true_false', id)}
                />
              )}

              {activeTab === 'short_answer' && (
                <ShortAnswerView
                  questions={activeDeck.shortAnswer}
                  progress={activeProgress}
                  initialQuestionNumber={routeQuestionNumber}
                  onActiveQuestionChange={handleActiveQuestionChange}
                  onRecordAttempt={(id, ok, sc) => recordAttempt('short_answer', id, ok, sc)}
                  onToggleFlag={(id) => toggleFlag('short_answer', id)}
                />
              )}

              {activeTab === 'essay' && (
                <EssayPracticeView
                  questions={activeDeck.essay}
                  progress={activeProgress}
                  settings={settings}
                  initialQuestionNumber={routeQuestionNumber}
                  onActiveQuestionChange={handleActiveQuestionChange}
                  onRecordAttempt={(id, ok, sc) => recordAttempt('essay', id, ok, sc)}
                  onToggleFlag={(id) => toggleFlag('essay', id)}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              )}

              {activeTab === 'flashcards' && (
                <FlashcardsView
                  cards={activeDeck.flashcards}
                  progress={activeProgress}
                  onRateCard={handleRateFlashcard}
                  onAddCard={handleAddFlashcard}
                />
              )}

              {activeTab === 'exam' && (
                <ExamSimulatorView
                  deck={activeDeck}
                  onSaveExamRecord={handleSaveExam}
                  onStageChange={handleExamStageChange}
                />
              )}

              {activeTab === 'mistakes' && (
                <MistakeBankView
                  deck={activeDeck}
                  progress={activeProgress}
                  onRemoveMistake={(id) =>
                    updateDeckProgress((prev) => ({
                      ...prev,
                      mistakeIds: prev.mistakeIds.filter((m) => m !== id),
                    }))
                  }
                  onClearAll={() =>
                    updateDeckProgress((prev) => ({ ...prev, mistakeIds: [] }))
                  }
                  onNavigate={selectTab}
                />
              )}
              </Suspense>
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Sheet for More Study Modes & Utilities */}
      <AnimatePresence>
        {mobileSheetOpen && (
          <div
            className="fixed inset-0 z-40 flex items-end lg:hidden"
            onClick={() => setMobileSheetOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Chọn chế độ luyện tập"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: T3_EASE }}
              className="pointer-events-none absolute inset-0 bg-black/35"
              aria-hidden="true"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={T3_CARD_SPRING}
              className="surface-popover relative z-10 max-h-[85dvh] w-full overflow-y-auto rounded-b-none rounded-t-2xl p-4 pb-6"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-base font-bold">Chế độ học</span>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="btn-secondary p-1.5"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 space-y-2.5">
              <PomodoroControl
                focusMinutes={settings.pomodoroFocusMin}
                breakMinutes={settings.pomodoroBreakMin}
                onMinuteCompleted={handlePomodoroMinute}
              />

              {/* Quick Utilities on Mobile (full parity with desktop sidebar) */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setSettings((s) => ({
                      ...s,
                      theme: s.theme === 'light' ? 'dark' : 'light',
                    }));
                  }}
                  className="btn-secondary flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium"
                >
                  {settings.theme === 'light' ? (
                    <>
                      <Moon className="h-3.5 w-3.5 shrink-0" />
                      <span>Chế độ Tối</span>
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5 shrink-0" />
                      <span>Chế độ Sáng</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleSound}
                  className="btn-secondary flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium"
                  style={{
                    color: settings.soundEnabled ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {settings.soundEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Âm thanh: Bật</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5 shrink-0" />
                      <span>Âm thanh: Tắt</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setMobileSheetOpen(false);
                    openSettingsModal('appearance');
                  }}
                  className="btn-secondary flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium"
                >
                  <Palette className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span>Giao diện</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    handleShareCurrentPage();
                  }}
                  className="btn-secondary flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Chia sẻ trang</span>
                </button>
              </div>
            </div>

            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {navItems
                .filter((i) => !['dashboard', 'library'].includes(i.id))
                .map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileTap={{ scale: 0.99 }}
                      onClick={() => selectTab(item.id)}
                      className="t3-row w-full px-2 py-2.5"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: isActive ? 'var(--accent-soft)' : undefined,
                      }}
                    >
                      <span className="flex items-center gap-3 text-sm font-medium">
                        <Icon
                          className="h-4 w-4 shrink-0"
                          style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}
                        />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && (
                        <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {item.count}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
            </div>

            {/* Mobile Version, Offline Status & Credits Footer */}
            <div
              className="mt-3 flex items-center justify-between gap-2 border-t pt-3"
              style={{ borderColor: 'var(--border)' }}
            >
              <span
                className="flex min-w-0 items-center gap-1.5 truncate text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: isOnline ? 'var(--ok)' : 'var(--warn)' }}
                />
                <span className="truncate">
                  {!isFirebaseConfigured
                    ? 'Lưu trên máy'
                    : !isOnline
                    ? 'Ngoại tuyến'
                    : cloudDecks.length > 0
                    ? 'Đã lưu offline'
                    : 'Trực tuyến'}
                </span>
              </span>

              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setMobileSheetOpen(false);
                  openSettingsModal('about');
                }}
                className="btn-secondary flex shrink-0 items-center gap-1.5 px-2.5 py-1 text-xs font-medium"
              >
                <Info className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                <span className="font-mono font-semibold tabular-nums">{APP_VERSION_LABEL}</span>
              </button>
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clean Mobile Bottom Bar (Things 3 style — 4 clear destinations + More) */}
      <nav
        className="solid-bar mobile-dock fixed inset-x-0 bottom-0 z-30 border-t lg:hidden"
        style={{ borderColor: 'var(--border)' }}
        aria-label="Thanh điều hướng di động"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5">
          {[
            { id: 'dashboard' as StudyTab, label: 'Hôm nay', icon: Star },
            { id: 'library' as StudyTab, label: 'Bộ đề', icon: Inbox },
            { id: 'practice_all' as StudyTab, label: 'Luyện tập', icon: CheckCircle2 },
            { id: 'outline' as StudyTab, label: 'Đề cương', icon: BookOpen },
            { id: 'more' as const, label: 'Thêm', icon: Grid2x2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isMore = tab.id === 'more';
            const isActive = isMore
              ? mobileSheetOpen || ['homework', 'exam', 'mistakes', 'upload'].includes(activeTab)
              : tab.id === 'practice_all'
              ? ['practice_all', 'mcq', 'true_false', 'short_answer', 'essay', 'flashcards'].includes(activeTab)
              : activeTab === tab.id;
            const mistakeBadge = isMore
              ? activeProgress.mistakeIds.length + homeworkSummary.overdueHomeworksCount
              : 0;

            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  if (isMore) {
                    sfx.click();
                    setMobileSheetOpen((o) => !o);
                  } else {
                    selectTab(tab.id);
                  }
                }}
                className="dock-tab relative flex flex-col items-center justify-center gap-0.5 border-0 bg-transparent py-1.5 text-[11px] font-medium"
                style={{
                  color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="t3-mobile-dock-bar"
                    className="absolute top-0 h-[2px] w-7 rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                    transition={T3_PILL_SPRING}
                    aria-hidden="true"
                  />
                )}
                <span className="relative flex h-5 w-8 items-center justify-center">
                  <Icon className="h-4.5 w-4.5" />
                  {mistakeBadge > 0 && (
                    <span
                      className="absolute -right-0.5 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white tabular-nums"
                      style={{ backgroundColor: 'var(--err)' }}
                    >
                      {mistakeBadge}
                    </span>
                  )}
                </span>
                <span>{tab.label}</span>
              </motion.button>
            );
          })}
        </div>
      </nav>

      {/* Subtle bottom-right keyboard shortcut hint (desktop only) */}
      <AnimatePresence initial={false}>
        {(activeTab === 'practice_all' || activeTab === 'mcq' || activeTab === 'flashcards') && (
          <motion.div
            key={`kbd-${activeTab}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18, ease: T3_EASE }}
            className="pointer-events-none fixed bottom-4 right-5 z-20 hidden items-center gap-3 rounded-lg border px-3 py-1.5 text-[11.5px] lg:flex"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
              backdropFilter: 'blur(8px)',
            }}
            aria-hidden="true"
          >
            {activeTab === 'flashcards' ? (
              <>
                <span className="flex items-center gap-1">
                  <kbd
                    className="rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-medium"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                  >
                    Space
                  </kbd>
                  <span>Lật thẻ</span>
                </span>
                <span className="flex items-center gap-1">
                  <kbd
                    className="rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-medium"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                  >
                    1–4
                  </kbd>
                  <span>Đánh giá</span>
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1">
                  <kbd
                    className="rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-medium"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                  >
                    1–4
                  </kbd>
                  <span>{activeTab === 'practice_all' ? 'Chọn TN' : 'Chọn đáp án'}</span>
                </span>
                <span className="flex items-center gap-1">
                  <kbd
                    className="rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-medium"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                  >
                    Enter
                  </kbd>
                  <span>Câu tiếp</span>
                </span>
                <span className="flex items-center gap-1">
                  <kbd
                    className="rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-medium"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                  >
                    ← →
                  </kbd>
                  <span>Chuyển</span>
                </span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {shareToast && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={T3_CARD_SPRING}
            className="surface-popover fixed bottom-20 left-1/2 z-50 flex max-w-[calc(100vw-1.75rem)] -translate-x-1/2 items-center gap-2.5 px-4 py-2.5 text-sm lg:bottom-6"
            style={{ borderColor: 'var(--ok)' }}
            role="status"
            aria-live="polite"
          >
            <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--ok)' }} />
            <div className="min-w-0">
              <div className="truncate font-semibold">{shareToast.label}</div>
              <div
                className="truncate font-mono text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                {shareToast.path}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Suspense fallback={null}>
        <AnimatePresence>
          {quickSearchOpen && (
            <QuickSearchModal
              decks={decks}
              activeDeckId={activeDeck.id}
              allProgress={allProgress}
              canUpload={canUpload}
              onSelectDeck={(id, target) => selectDeck(id, target ?? 'library')}
              onNavigate={selectTab}
              onOpenSettings={() => openSettingsModal('general')}
              onOpenAppearance={() => openSettingsModal('appearance')}
              onOpenAbout={() => openSettingsModal('about')}
              onClose={() => setQuickSearchOpen(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {settingsOpen && (
            <SettingsModal
              key="settings-modal"
              settings={settings}
              activeDeck={activeDeck}
              initialSection={settingsInitialSection}
              onUpdateSettings={setSettings}
              onChangeThemeMode={handleChangeThemeMode}
              onStartThemeInspect={(slot) => {
                setSettingsOpen(false);
                setThemeInspectSlot(slot);
              }}
              onResetSampleDeck={handleResetSampleDeck}
              onOpenPwaGuide={() => {
                setSettingsOpen(false);
                setPwaGuideAuto(false);
                setPwaGuideOpen(true);
              }}
              onClose={() => setSettingsOpen(false)}
            />
          )}
        </AnimatePresence>

        {themeInspectSlot && (
          <ThemeInspectorOverlay
            palette={resolveEditablePalette(
              settings.theme,
              settings.accentPreset,
              settings.customAccentHex,
              settings.surfaceTheme ?? 'default',
              settings.customTheme
            )}
            initialSlot={themeInspectSlot}
            onChangeColor={(slot, hex) => {
              setSettings((s) => {
                const current = resolveEditablePalette(
                  s.theme,
                  s.accentPreset,
                  s.customAccentHex,
                  s.surfaceTheme ?? 'default',
                  s.customTheme
                );
                return {
                  ...s,
                  surfaceTheme: 'custom',
                  customTheme: {
                    name: s.customTheme?.name || 'Theme tùy chỉnh',
                    ...s.customTheme,
                    [s.theme]: {
                      ...current,
                      ...(s.customTheme?.[s.theme] || {}),
                      [slot]: hex,
                    },
                  },
                };
              });
            }}
            onDone={() => {
              setThemeInspectSlot(null);
              openSettingsModal('appearance');
            }}
          />
        )}

        {pwaGuideOpen && (
          <PwaInstallGuideModal
            isAutoPrompt={pwaGuideAuto}
            onClose={() => {
              if (pwaGuideAuto) markPwaGuideSnoozed();
              setPwaGuideOpen(false);
            }}
            onDismissForever={() => {
              markPwaGuideDismissedForever();
              setPwaGuideOpen(false);
            }}
          />
        )}

        {adminModalOpen && (
          <AdminAuthModal
            currentUser={currentUser}
            isAdmin={isAdmin}
            checkingAdmin={checkingAdmin}
            onClose={() => setAdminModalOpen(false)}
          />
        )}
      </Suspense>
    </div>
    </MotionConfig>
  );
}
