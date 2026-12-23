import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileUp,
  Grid2x2,
  LayoutDashboard,
  Layers,
  Library,
  PenLine,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SAMPLE_DECK_ID, SAMPLE_STUDY_DECK } from './data/sampleDeck';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { BrandMark } from './components/BrandMark';
import { useSlidingIndicator } from './hooks/useSlidingIndicator';
import { DashboardView } from './components/DashboardView';
import { EssayPracticeView } from './components/EssayPracticeView';
import { ExamSimulatorView } from './components/ExamSimulatorView';
import { FlashcardsView } from './components/FlashcardsView';
import { LibraryView } from './components/LibraryView';
import { LoadScreen } from './components/LoadScreen';
import { McqPracticeView } from './components/McqPracticeView';
import { MistakeBankView } from './components/MistakeBankView';
import { OutlineView } from './components/OutlineView';
import { PomodoroControl } from './components/PomodoroControl';
import { PwaInstallGuideModal } from './components/PwaInstallGuideModal';
import { SettingsModal } from './components/SettingsModal';
import { ShortAnswerView } from './components/ShortAnswerView';
import { ThemePalettePicker } from './components/ThemePalettePicker';
import { TrueFalsePracticeView } from './components/TrueFalsePracticeView';
import { UploadManageView } from './components/UploadManageView';
import {
  deleteDeckFromCloud,
  fetchAllCloudDecks,
  saveDeckToCloud,
  subscribeCloudDecks,
} from './services/deckRepository';
import {
  checkUserIsAdmin,
  isFirebaseConfigured,
  subscribeAuthState,
} from './services/firebase';
import type {
  AppSettings,
  DeckProgress,
  ExamRecord,
  QuestionKind,
  StudyDeck,
  StudyTab,
} from './types';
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
  markPwaGuideDismissedForever,
  markPwaGuideSnoozed,
  shouldAutoShowPwaGuide,
} from './utils/pwa';
import { reviewSrsCard } from './utils/srs';
import { applyThemePalette } from './utils/themePalettes';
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
const TOOLBAR_OPEN_KEY = 'on_de_cuong_toolbar_open_v1';

function loadToolbarOpen(): boolean {
  try {
    const raw = localStorage.getItem(TOOLBAR_OPEN_KEY);
    if (raw !== null) return raw === '1';
  } catch {
    // Ignore
  }
  return typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
}

function loadUserNotesMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(USER_NOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

const PRACTICE_TAB_IDS: StudyTab[] = [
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
  const [offlineHydrated, setOfflineHydrated] = useState<boolean>(!isFirebaseConfigured);
  const [offlineSyncedAt, setOfflineSyncedAt] = useState<string | null>(null);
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
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [pwaGuideOpen, setPwaGuideOpen] = useState(false);
  const [pwaGuideAuto, setPwaGuideAuto] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [deckMenuOpen, setDeckMenuOpen] = useState(false);
  const [toolbarOpen, setToolbarOpen] = useState<boolean>(() => loadToolbarOpen());
  const [toolbarOverflowReady, setToolbarOverflowReady] = useState<boolean>(() => loadToolbarOpen());
  const [lastPracticeTab, setLastPracticeTab] = useState<StudyTab>(() =>
    PRACTICE_TAB_IDS.includes(initialRoute.tab) ? initialRoute.tab : 'mcq'
  );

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
          setOfflineSyncedAt(cached.syncedAt);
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
              .then((ts) => {
                hasSavedCache = true;
                if (!cancelled) setOfflineSyncedAt(ts);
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
    applyThemePalette(settings.theme, settings.accentPreset, settings.customAccentHex);
    configureSfx({
      enabled: settings.soundEnabled ?? true,
      volume: settings.soundVolume ?? 0.7,
    });
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(TOOLBAR_OPEN_KEY, toolbarOpen ? '1' : '0');
    } catch {
      // Ignore
    }
    if (!toolbarOpen) {
      setToolbarOverflowReady(false);
      setDeckMenuOpen(false);
      return;
    }
    const t = window.setTimeout(() => setToolbarOverflowReady(true), 230);
    return () => window.clearTimeout(t);
  }, [toolbarOpen]);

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
      setDeckMenuOpen(false);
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

  // Auto-open mobile PWA install guide popup right after initial LoadScreen finishes
  useEffect(() => {
    if (!shouldAutoShowPwaGuide()) return;
    const t = window.setTimeout(() => {
      if (shouldAutoShowPwaGuide()) {
        setPwaGuideAuto(true);
        setPwaGuideOpen(true);
      }
    }, 1150);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    saveAllProgress(allProgress);
  }, [allProgress]);

  useEffect(() => {
    try {
      localStorage.setItem(USER_NOTES_KEY, JSON.stringify(userNotesMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [userNotesMap]);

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
        const ts = await saveCachedCloudDecks(fresh);
        setOfflineSyncedAt(ts);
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
    { id: 'library', label: 'Thư viện đề chung', count: decks.length, icon: Library },
    { id: 'outline', label: 'Đề cương & Ghi chú', icon: BookOpen },
    { id: 'mcq', label: 'Trắc nghiệm', count: activeDeck.mcq.length, icon: CheckCircle2 },
    { id: 'true_false', label: 'Đúng / Sai', count: activeDeck.trueFalse.length, icon: Target },
    { id: 'short_answer', label: 'Trả lời ngắn', count: activeDeck.shortAnswer.length, icon: Type },
    { id: 'essay', label: 'Tự luận (Chấm ý)', count: activeDeck.essay.length, icon: PenLine },
    { id: 'flashcards', label: 'Flashcards SRS', count: activeDeck.flashcards.length, icon: Layers },
    { id: 'exam', label: 'Thi thử tổng hợp', icon: ClipboardCheck },
    {
      id: 'mistakes',
      label: 'Sổ tay câu sai',
      count: activeProgress.mistakeIds.length,
      icon: AlertCircle,
    },
    {
      id: 'upload',
      label: isFirebaseConfigured ? 'Quản trị đề (Admin)' : 'Tải file & Quản lý đề',
      icon: FileUp,
    },
  ];

  const practiceSubTabs: Array<{
    id: StudyTab;
    label: string;
    count?: number;
    icon: typeof CheckCircle2;
  }> = [
    { id: 'mcq', label: 'Trắc nghiệm', count: activeDeck.mcq.length, icon: CheckCircle2 },
    { id: 'true_false', label: 'Đúng / Sai', count: activeDeck.trueFalse.length, icon: Target },
    { id: 'short_answer', label: 'Trả lời ngắn', count: activeDeck.shortAnswer.length, icon: Type },
    { id: 'essay', label: 'Tự luận', count: activeDeck.essay.length, icon: PenLine },
    { id: 'flashcards', label: 'Flashcards', count: activeDeck.flashcards.length, icon: Layers },
    { id: 'outline', label: 'Đề cương', icon: BookOpen },
    {
      id: 'upload',
      label: isFirebaseConfigured ? 'Quản trị đề' : 'Tải & Sửa đề',
      icon: FileUp,
    },
  ];

  const practiceTabIds = PRACTICE_TAB_IDS;
  const isPracticeTabActive = practiceTabIds.includes(activeTab);

  const navigateTo = useCallback(
    (
      next: Partial<AppRoute>,
      options?: { replace?: boolean; scrollTop?: boolean }
    ) => {
      const targetTab = next.tab ?? activeTab;
      const targetDeckId =
        targetTab === 'library' || targetTab === 'upload'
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
      setActiveTab(targetTab);
      if (targetDeckId) {
        setActiveDeckId(targetDeckId);
      }
      setRouteQuestionNumber(targetQuestion);
      if (targetOutline) {
        setOutlineSection(targetOutline);
      }
      if (targetAdminSub) {
        setAdminSubTab(targetAdminSub);
      }
      setMobileSheetOpen(false);
      setDeckMenuOpen(false);

      navigateRoute(
        {
          tab: targetTab,
          deckId: targetDeckId,
          questionNumber: targetQuestion,
          outlineSection: targetOutline,
          adminSubTab: targetAdminSub,
        },
        { replace: options?.replace }
      );

      if (options?.scrollTop !== false) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [activeTab, activeDeck.id, outlineSection, adminSubTab]
  );

  function selectTab(tab: StudyTab) {
    sfx.click();
    navigateTo({
      tab,
      deckId: tab === 'library' || tab === 'upload' ? undefined : activeDeck.id,
      questionNumber: undefined,
      outlineSection: tab === 'outline' ? 'questions' : undefined,
    });
  }

  function selectDeck(deckId: string, targetTab?: StudyTab) {
    const nextTab =
      targetTab ?? (activeTab === 'library' || activeTab === 'upload' ? 'dashboard' : activeTab);
    navigateTo({
      tab: nextTab,
      deckId,
      questionNumber: undefined,
      outlineSection: nextTab === 'outline' ? 'questions' : undefined,
    });
  }

  const handleActiveQuestionChange = useCallback(
    (qNum: number) => {
      setRouteQuestionNumber(qNum);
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
        deckId: activeTab === 'library' || activeTab === 'upload' ? undefined : activeDeck.id,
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

  function handleToggleToolbar() {
    const next = !toolbarOpen;
    sfx.toggle(next);
    setToolbarOpen(next);
  }

  const primaryDesktopNav: Array<{
    id: 'dashboard' | 'library' | 'practice' | 'exam' | 'mistakes';
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'dashboard',
      label: 'Tổng quan',
      icon: LayoutDashboard,
      active: activeTab === 'dashboard',
      onClick: () => selectTab('dashboard'),
    },
    {
      id: 'library',
      label: 'Thư viện',
      icon: Library,
      count: decks.length,
      active: activeTab === 'library',
      onClick: () => selectTab('library'),
    },
    {
      id: 'practice',
      label: 'Luyện tập',
      icon: Grid2x2,
      active: isPracticeTabActive,
      onClick: () => selectTab(lastPracticeTab),
    },
    {
      id: 'exam',
      label: 'Thi thử',
      icon: ClipboardCheck,
      active: activeTab === 'exam',
      onClick: () => selectTab('exam'),
    },
    {
      id: 'mistakes',
      label: 'Câu sai',
      icon: AlertCircle,
      count: activeProgress.mistakeIds.length,
      active: activeTab === 'mistakes',
      onClick: () => selectTab('mistakes'),
    },
  ];

  const activePrimaryNavId =
    activeTab === 'dashboard'
      ? 'dashboard'
      : activeTab === 'library'
      ? 'library'
      : activeTab === 'exam'
      ? 'exam'
      : activeTab === 'mistakes'
      ? 'mistakes'
      : 'practice';

  const desktopNavSlider = useSlidingIndicator<HTMLElement>(activePrimaryNavId, [
    decks.length,
    activeProgress.mistakeIds.length,
  ]);
  const practiceSubSlider = useSlidingIndicator<HTMLDivElement>(
    isPracticeTabActive ? activeTab : null,
    [
      isPracticeTabActive,
      activeDeck.id,
      activeDeck.mcq.length,
      activeDeck.trueFalse.length,
      activeDeck.shortAnswer.length,
      activeDeck.essay.length,
      activeDeck.flashcards.length,
    ]
  );
  const activeMobileDockId =
    mobileSheetOpen || isPracticeTabActive
      ? 'practice_sheet'
      : activeTab;
  const mobileDockSlider = useSlidingIndicator<HTMLDivElement>(activeMobileDockId, [
    activeProgress.mistakeIds.length,
  ]);

  return (
    <div className="relative min-h-screen" style={{ color: 'var(--text-primary)' }}>
      {/* Living Architectural Studio Backdrop (Dot-Grid + Themed Floating Particles) */}
      <AmbientBackdrop
        theme={settings.theme}
        accentKey={`${settings.accentPreset}-${settings.customAccentHex}`}
        backdropPreset={settings.backdropPreset ?? 'math'}
        customBackdropIcons={settings.customBackdropIcons ?? '❄️ 🎄 ⭐ ✨'}
      />

      {/* Atmospheric Floating-Particle Loadscreen */}
      <LoadScreen
        ready={!cloudLoading}
        backdropPreset={settings.backdropPreset ?? 'math'}
        customBackdropIcons={settings.customBackdropIcons ?? '❄️ 🎄 ⭐ ✨'}
      />

      {/* Single-Row Crisp Primary Navigation Bar */}
      <header
        className="solid-bar safe-header sticky top-0 z-30 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-2 px-3.5 sm:px-5">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => selectTab('dashboard')}
            className="group flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-0 bg-transparent p-0 text-left sm:gap-2.5"
          >
            <span className="transition-transform duration-150 group-hover:-translate-y-0.5 group-active:scale-95">
              <BrandMark size={28} />
            </span>
            <span
              className="text-lg font-extrabold tracking-tight sm:text-xl"
              style={{ color: 'var(--text-primary)', letterSpacing: '-0.025em' }}
            >
              Ôn Đề Cương
            </span>
          </button>

          {/* Primary 5-Item Desktop Navigation with Smooth Sliding Pill */}
          <nav
            ref={desktopNavSlider.containerRef}
            className="relative hidden items-center gap-1 lg:flex"
            aria-label="Điều hướng chính"
          >
            <div
              data-slide-pill="true"
              aria-hidden="true"
              className="sliding-pill rounded-lg"
              style={{
                ...desktopNavSlider.pillStyle,
                backgroundColor: 'var(--accent-soft)',
                boxShadow: 'inset 0 0 0 1px var(--accent-ring)',
              }}
            />
            {primaryDesktopNav.map((item) => {
              const Icon = item.icon;
              const isMistakeAlert = item.id === 'mistakes' && (item.count ?? 0) > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-slide-active={item.active ? 'true' : undefined}
                  onClick={item.onClick}
                  className="nav-tab-h relative z-10 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'transparent',
                    color: item.active ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (item.id !== 'mistakes' || item.count > 0) && (
                    <span
                      className="rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums"
                      style={{
                        backgroundColor: isMistakeAlert
                          ? 'var(--err)'
                          : item.active
                          ? 'var(--bg-surface)'
                          : 'var(--bg-subtle)',
                        color: isMistakeAlert
                          ? '#ffffff'
                          : item.active
                          ? 'var(--accent)'
                          : 'var(--text-secondary)',
                      }}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Always-Accessible Quick Actions: Sound Toggle + Collapsible Utility Bar Toggle */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleToggleSound}
              className="btn-secondary flex h-9 items-center gap-1.5 px-2.5 text-sm sm:px-3"
              style={
                settings.soundEnabled
                  ? {
                      borderColor: 'var(--accent)',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }
                  : undefined
              }
              aria-pressed={settings.soundEnabled}
              title={settings.soundEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
            >
              {settings.soundEnabled ? (
                <Volume2 className="h-4 w-4 shrink-0" />
              ) : (
                <VolumeX className="h-4 w-4 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {settings.soundEnabled ? 'Âm thanh' : 'Đã tắt tiếng'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleToolbar}
              className="btn-secondary flex h-9 items-center gap-1.5 px-2.5 text-sm sm:px-3"
              style={
                toolbarOpen
                  ? {
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--bg-subtle)',
                    }
                  : undefined
              }
              aria-expanded={toolbarOpen}
              aria-controls="collapsible-utility-bar"
              title={toolbarOpen ? 'Thu gọn thanh tiện ích' : 'Mở thanh tiện ích'}
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" />
              <span>Tiện ích</span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0"
                style={{
                  transform: toolbarOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Collapsible Utility Toolbar — Clear Labeled Controls, Hideable for Pure Focus */}
      <div
        id="collapsible-utility-bar"
        className={`utility-collapse relative z-20 border-b ${toolbarOpen ? 'is-open' : ''} ${
          toolbarOverflowReady ? 'allow-overflow' : ''
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: toolbarOpen ? 'var(--border)' : 'transparent',
        }}
      >
        <div className="utility-collapse-inner">
          <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-2.5 px-3.5 py-2.5 sm:px-5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
            {/* Deck Switcher — 100% width row on mobile, fixed compact width on desktop */}
            <div className="relative w-full min-w-0 lg:w-[270px] lg:flex-none">
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setDeckMenuOpen((o) => !o);
                }}
                aria-label="Chọn bộ đề cương"
                aria-expanded={deckMenuOpen}
                className="btn-secondary flex h-9 w-full min-w-0 items-center justify-between gap-2 px-3 text-left text-sm font-medium"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="truncate">{activeDeck.title}</span>
                </span>
                <ChevronDown
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                />
              </button>
              {deckMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setDeckMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    className="surface-popover animate-popover-in absolute left-0 top-11 z-50 max-h-72 w-full max-w-[calc(100vw-1.75rem)] overflow-y-auto p-1.5 sm:w-80"
                    role="listbox"
                  >
                    {decks.map((d) => {
                      const selected = d.id === activeDeck.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            sfx.select();
                            selectDeck(d.id);
                            setDeckMenuOpen(false);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium"
                          style={{
                            backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                            color: selected ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <span className="truncate">{d.title}</span>
                          <span
                            className="shrink-0 text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {d.subject}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Clearly Labeled Utility Buttons */}
            <div className="flex w-full min-w-0 flex-wrap items-center gap-2 lg:w-auto">
              <PomodoroControl
                focusMinutes={settings.pomodoroFocusMin}
                breakMinutes={settings.pomodoroBreakMin}
                onMinuteCompleted={handlePomodoroMinute}
              />

              <ThemePalettePicker
                theme={settings.theme}
                accentPreset={settings.accentPreset}
                customAccentHex={settings.customAccentHex}
                backdropPreset={settings.backdropPreset ?? 'math'}
                customBackdropIcons={settings.customBackdropIcons ?? '❄️ 🎄 ⭐ ✨'}
                onToggleTheme={() =>
                  setSettings((s) => ({ ...s, theme: s.theme === 'light' ? 'dark' : 'light' }))
                }
                onChange={(preset, customHex) =>
                  setSettings((s) => ({
                    ...s,
                    accentPreset: preset,
                    customAccentHex: customHex ?? s.customAccentHex,
                  }))
                }
                onChangeBackdrop={(preset, customIcons) =>
                  setSettings((s) => ({
                    ...s,
                    backdropPreset: preset,
                    customBackdropIcons:
                      customIcons !== undefined ? customIcons : s.customBackdropIcons,
                  }))
                }
              />

              <button
                type="button"
                onClick={handleShareCurrentPage}
                className="btn-secondary flex h-9 items-center gap-1.5 px-3 text-sm"
                style={
                  shareToast
                    ? {
                        borderColor: 'var(--ok)',
                        backgroundColor: 'var(--ok-soft)',
                        color: 'var(--ok)',
                      }
                    : undefined
                }
                title="Sao chép đường dẫn chia sẻ trang / câu hỏi đang xem"
              >
                {shareToast ? (
                  <Check className="h-4 w-4 shrink-0" />
                ) : (
                  <Share2 className="h-4 w-4 shrink-0" />
                )}
                <span>{shareToast ? 'Đã chép' : 'Chia sẻ'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setSettingsOpen(true);
                }}
                className="btn-secondary flex h-9 items-center gap-1.5 px-3 text-sm"
                title="Cài đặt âm thanh, AI, Pomodoro và xuất PDF"
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>Cài đặt & PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  if (canUpload) {
                    selectTab('upload');
                  } else {
                    setAdminModalOpen(true);
                  }
                }}
                className="btn-secondary flex h-9 items-center gap-1.5 px-3 text-sm"
                style={
                  isAdmin || activeTab === 'upload'
                    ? {
                        borderColor: 'var(--accent)',
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }
                    : undefined
                }
                title="Quản trị kho đề & Đăng nhập Admin"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{canUpload ? 'Quản trị đề' : 'Đăng nhập Admin'}</span>
              </button>

              {isFirebaseConfigured && isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setAdminModalOpen(true);
                  }}
                  className="btn-secondary flex h-9 items-center gap-1.5 px-2.5 text-sm"
                  title="Tài khoản Quản trị viên"
                >
                  <span>Tài khoản</span>
                </button>
              )}
            </div>

            {/* Compact Mastery Indicator on Wide Screens */}
            <div
              className="hidden shrink-0 items-center gap-2.5 border-l pl-4 xl:flex"
              style={{ borderColor: 'var(--border)' }}
              title={`Đã nắm vững ${masteredDeckCount} / ${totalDeckQuestions} câu hỏi`}
            >
              <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                {deckMasteryPct}%
              </span>
              <div
                className="h-1.5 w-20 overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div
                  className="progress-fill h-full rounded-full"
                  style={{
                    width: `${deckMasteryPct}%`,
                    backgroundColor: 'var(--accent)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Wide Study Workspace */}
      <div className="relative z-10 mx-auto w-full min-w-0 max-w-[1380px] px-3.5 py-5 sm:px-5 sm:py-6">
        {/* Contextual Practice Mode Sub-Strip with Sliding Active Pill */}
        {isPracticeTabActive && (
          <div
            ref={practiceSubSlider.containerRef}
            className="no-scrollbar relative mb-5 hidden items-center gap-1 overflow-x-auto rounded-xl border p-1 lg:flex"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border)',
              boxShadow: 'var(--shadow-sm)',
            }}
            role="tablist"
            aria-label="Chọn dạng bài luyện tập"
          >
            <div
              data-slide-pill="true"
              aria-hidden="true"
              className="sliding-pill rounded-lg"
              style={{
                ...practiceSubSlider.pillStyle,
                backgroundColor: 'var(--accent)',
                boxShadow: '0 2px 0 0 var(--accent-deep)',
              }}
            />
            {practiceSubTabs.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-slide-active={isActive ? 'true' : undefined}
                  onClick={() => selectTab(item.id)}
                  className="nav-tab-h relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: 'transparent',
                    color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (
                    <span
                      className="text-xs tabular-nums"
                      style={{ opacity: isActive ? 0.88 : 0.72 }}
                    >
                      ({item.count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        <main className="mobile-main-pad w-full min-w-0 lg:pb-12">
          <div key={`${activeDeck.id}-${activeTab}`} className="animate-view-enter min-w-0">
            {activeTab === 'dashboard' && (
              <DashboardView
                deck={activeDeck}
                decks={decks}
                progress={activeProgress}
                settings={settings}
                canUpload={canUpload}
                onNavigate={selectTab}
                onSelectDeck={(id) => selectDeck(id, 'dashboard')}
                onShareDeck={() => handleShareSpecificDeck(activeDeck)}
                onQuickAnswerMcq={(id, ok) => recordAttempt('mcq', id, ok, ok ? 1 : 0)}
              />
            )}

            {activeTab === 'library' && (
              <LibraryView
                decks={decks}
                activeDeckId={activeDeck.id}
                isCloudMode={isFirebaseConfigured}
                isOnline={isOnline}
                offlineSyncedAt={offlineSyncedAt}
                cachedDeckCount={cloudDecks.length}
                syncingOffline={syncingOffline}
                cloudLoading={cloudLoading}
                cloudError={cloudError}
                onSyncOffline={handleManualSyncOffline}
                onShareDeck={handleShareSpecificDeck}
                onSelectDeck={(id) => selectDeck(id, 'dashboard')}
              />
            )}

            {activeTab === 'upload' && (
              <UploadManageView
                decks={decks}
                activeDeck={activeDeck}
                settings={settings}
                isCloudMode={isFirebaseConfigured}
                initialSubTab={adminSubTab}
                onSubTabChange={handleAdminSubTabChange}
                currentUser={currentUser}
                isAdmin={isAdmin}
                checkingAdmin={checkingAdmin}
                onSelectDeck={(id) => selectDeck(id, 'dashboard')}
                onPublishNewDeck={handlePublishNewDeck}
                onSaveDeckChanges={handleSaveDeckChanges}
                onDeleteDeck={handleDeleteDeck}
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
              <ExamSimulatorView deck={activeDeck} onSaveExamRecord={handleSaveExam} />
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
          </div>
        </main>
      </div>

      {/* Mobile Bottom Sheet for Practice Modes & Deck Switcher */}
      {mobileSheetOpen && (
        <div
          className="animate-backdrop-fade fixed inset-0 z-40 flex items-end bg-black/50 lg:hidden"
          onClick={() => setMobileSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Chọn chế độ luyện tập"
        >
          <div
            className="animate-sheet-up surface-popover max-h-[85dvh] w-full overflow-y-auto rounded-b-none rounded-t-2xl p-4 pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-base font-bold">Chế độ học & Tiện ích</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    setAdminModalOpen(true);
                  }}
                  className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-xs font-semibold"
                  style={isAdmin ? { color: 'var(--accent)', borderColor: 'var(--accent)' } : undefined}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {isAdmin ? 'Admin' : 'Đăng nhập Admin'}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  className="btn-secondary p-1.5"
                  aria-label="Đóng"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mb-3">
              <label
                className="mb-1 block text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Bộ đề đang chọn
              </label>
              <select
                value={activeDeck.id}
                onChange={(e) => selectDeck(e.target.value)}
                className="input-field w-full px-3 py-2 text-sm"
              >
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {navItems
                .filter((i) => !['dashboard', 'library', 'exam', 'mistakes'].includes(i.id))
                .map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const shortLabels: Partial<Record<StudyTab, string>> = {
                    outline: 'Đề cương',
                    essay: 'Tự luận',
                    flashcards: 'Flashcards',
                    upload: isFirebaseConfigured ? 'Quản trị đề' : 'Tải & Sửa đề',
                  };
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className="flex items-center justify-between rounded-xl border px-3 py-3 text-left text-sm font-medium"
                      style={{
                        borderColor: isActive ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--bg-surface)',
                        color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{shortLabels[item.id] || item.label}</span>
                      </span>
                      {typeof item.count === 'number' && (
                        <span className="ml-1 shrink-0 text-xs font-semibold tabular-nums">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Solid Crisp Mobile Bottom Navigation Dock with Sliding Active Capsule */}
      <nav
        className="solid-bar mobile-dock fixed inset-x-0 bottom-0 z-30 border-t lg:hidden"
        style={{ borderColor: 'var(--border)' }}
        aria-label="Thanh điều hướng di động"
      >
        <div
          ref={mobileDockSlider.containerRef}
          className="relative mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5"
        >
          <div
            data-slide-pill="true"
            aria-hidden="true"
            className="sliding-pill rounded-xl"
            style={{
              ...mobileDockSlider.pillStyle,
              backgroundColor: 'var(--accent-soft)',
            }}
          />
          {[
            { id: 'dashboard' as StudyTab, label: 'Tổng quan', icon: LayoutDashboard },
            { id: 'library' as StudyTab, label: 'Thư viện', icon: Library },
            { id: 'practice_sheet' as const, label: 'Luyện bài', icon: Grid2x2 },
            { id: 'exam' as StudyTab, label: 'Thi thử', icon: ClipboardCheck },
            { id: 'mistakes' as StudyTab, label: 'Câu sai', icon: AlertCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSheet = tab.id === 'practice_sheet';
            const isActive = isSheet
              ? mobileSheetOpen || isPracticeTabActive
              : activeTab === tab.id;
            const mistakeCount =
              tab.id === 'mistakes' ? activeProgress.mistakeIds.length : 0;

            return (
              <button
                key={tab.id}
                type="button"
                data-slide-active={isActive ? 'true' : undefined}
                onClick={() => {
                  if (isSheet) {
                    sfx.click();
                    setMobileSheetOpen((o) => !o);
                  } else {
                    selectTab(tab.id);
                  }
                }}
                className="dock-tab relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-xs font-medium"
                style={{
                  color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <span className="relative flex h-6 w-11 items-center justify-center">
                  <Icon className="h-4.5 w-4.5" />
                  {mistakeCount > 0 && (
                    <span
                      className="absolute -right-0.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white tabular-nums"
                      style={{ backgroundColor: 'var(--err)' }}
                    >
                      {mistakeCount}
                    </span>
                  )}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {shareToast && (
        <div
          className="surface-popover animate-reveal-down fixed bottom-20 left-1/2 z-50 flex max-w-[calc(100vw-1.75rem)] -translate-x-1/2 items-center gap-2.5 px-4 py-2.5 text-sm lg:bottom-6"
          style={{ borderColor: 'var(--ok)' }}
          role="status"
          aria-live="polite"
        >
          <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--ok)' }} />
          <div className="min-w-0">
            <div className="truncate font-semibold">{shareToast.label}</div>
            <div
              className="truncate font-mono text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              {shareToast.path}
            </div>
          </div>
        </div>
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          activeDeck={activeDeck}
          onUpdateSettings={setSettings}
          onResetSampleDeck={handleResetSampleDeck}
          onOpenPwaGuide={() => {
            setSettingsOpen(false);
            setPwaGuideAuto(false);
            setPwaGuideOpen(true);
          }}
          onClose={() => setSettingsOpen(false)}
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
    </div>
  );
}
