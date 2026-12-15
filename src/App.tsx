import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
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
  ShieldCheck,
  Target,
  Type,
  X,
} from 'lucide-react';
import { SAMPLE_DECK_ID, SAMPLE_STUDY_DECK } from './data/sampleDeck';
import { AdminAuthModal } from './components/AdminAuthModal';
import { BrandMark } from './components/BrandMark';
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
import { SettingsModal } from './components/SettingsModal';
import { ShortAnswerView } from './components/ShortAnswerView';
import { ThemePalettePicker } from './components/ThemePalettePicker';
import { TrueFalsePracticeView } from './components/TrueFalsePracticeView';
import { UploadManageView } from './components/UploadManageView';
import {
  deleteDeckFromCloud,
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

function loadUserNotesMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(USER_NOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [localDecks, setLocalDecks] = useState<StudyDeck[]>(() =>
    loadDecks(SAMPLE_STUDY_DECK)
  );
  const [cloudDecks, setCloudDecks] = useState<StudyDeck[]>([]);
  const [cloudLoading, setCloudLoading] = useState<boolean>(isFirebaseConfigured);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [checkingAdmin, setCheckingAdmin] = useState<boolean>(false);

  const [activeDeckId, setActiveDeckId] = useState<string>(() =>
    loadActiveDeckId(SAMPLE_DECK_ID)
  );
  const [allProgress, setAllProgress] = useState<Record<string, DeckProgress>>(() =>
    loadAllProgress()
  );
  const [userNotesMap, setUserNotesMap] = useState<Record<string, string>>(() =>
    loadUserNotesMap()
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeTab, setActiveTab] = useState<StudyTab>('dashboard');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [deckMenuOpen, setDeckMenuOpen] = useState(false);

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

  // Subscribe in realtime to Firestore shared `decks` collection
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    setCloudLoading(true);
    const unsub = subscribeCloudDecks(
      (list) => {
        setCloudDecks(list);
        setCloudError(null);
        setCloudLoading(false);
      },
      (err) => {
        setCloudError(err.message);
        setCloudLoading(false);
      }
    );
    return unsub;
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
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      saveDecks(localDecks);
    }
  }, [localDecks]);

  useEffect(() => {
    saveActiveDeckId(activeDeck.id);
  }, [activeDeck.id]);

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

  const practiceTabIds: StudyTab[] = [
    'mcq',
    'true_false',
    'short_answer',
    'essay',
    'flashcards',
    'outline',
    'upload',
  ];
  const isPracticeTabActive = practiceTabIds.includes(activeTab);

  function selectTab(tab: StudyTab) {
    setActiveTab(tab);
    setMobileSheetOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  return (
    <div className="relative min-h-screen" style={{ color: 'var(--text-primary)' }}>
      {/* Animated Solid Brand Loadscreen */}
      <LoadScreen ready={!cloudLoading} />

      {/* Solid Crisp Single-Line Top Header with Safe-Area Top Inset */}
      <header
        className="solid-bar safe-header sticky top-0 z-30 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-2 px-3.5 sm:h-15 sm:gap-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3.5">
            <button
              type="button"
              onClick={() => selectTab('dashboard')}
              className="group flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-0 bg-transparent p-0 text-left sm:gap-2.5"
            >
              <span className="transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                <BrandMark size={28} />
              </span>
              <span
                className="text-base font-extrabold tracking-tight sm:text-xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Ôn Đề Cương
              </span>
            </button>

            <div className="hidden h-5 w-px md:block" style={{ backgroundColor: 'var(--border)' }} />

            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setDeckMenuOpen((o) => !o)}
                aria-label="Chọn bộ đề cương"
                aria-expanded={deckMenuOpen}
                className="btn-secondary flex h-9 w-[265px] items-center justify-between gap-2 px-3 text-left text-sm font-medium"
              >
                <span className="truncate">{activeDeck.title}</span>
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
                    className="surface-popover animate-popover-in absolute left-0 top-11 z-50 max-h-72 w-80 overflow-y-auto p-1.5"
                    role="listbox"
                  >
                    {decks.map((d) => {
                      const selected = d.id === activeDeck.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setActiveDeckId(d.id);
                            setDeckMenuOpen(false);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium"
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
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="btn-secondary hidden h-9 items-center gap-1.5 px-3 text-sm sm:flex"
              style={
                isAdmin
                  ? {
                      borderColor: 'var(--accent)',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }
                  : undefined
              }
              title="Cổng đăng nhập Quản trị viên (Admin)"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{isAdmin ? 'Admin' : 'Đăng nhập Admin'}</span>
            </button>

            <PomodoroControl
              focusMinutes={settings.pomodoroFocusMin}
              breakMinutes={settings.pomodoroBreakMin}
              onMinuteCompleted={handlePomodoroMinute}
            />

            <ThemePalettePicker
              theme={settings.theme}
              accentPreset={settings.accentPreset}
              customAccentHex={settings.customAccentHex}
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
            />

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="btn-secondary flex h-9 w-9 items-center justify-center p-0"
              aria-label="Cài đặt AI và sao lưu"
              title="Cài đặt AI, Pomodoro & Xuất file"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Horizontal Desktop Navigation Bar */}
      <nav
        className="hidden border-b lg:block"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border)',
        }}
        aria-label="Điều hướng chế độ học"
      >
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-5 py-2">
          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const shortDesktopLabels: Partial<Record<StudyTab, string>> = {
                library: 'Thư viện',
                outline: 'Đề cương',
                essay: 'Tự luận',
                flashcards: 'Flashcards',
                exam: 'Thi thử',
                mistakes: 'Câu sai',
                upload: isFirebaseConfigured ? 'Quản trị' : 'Tải đề',
              };
              const label = shortDesktopLabels[item.id] || item.label;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className="nav-tab-h flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                    color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                    fontWeight: isActive ? 600 : 500,
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                  {typeof item.count === 'number' && (
                    <span
                      className="rounded-md px-1.5 py-0.5 text-xs tabular-nums"
                      style={{
                        backgroundColor:
                          item.id === 'mistakes' && item.count > 0
                            ? 'var(--err-soft)'
                            : isActive
                            ? 'var(--bg-surface)'
                            : 'var(--bg-subtle)',
                        color:
                          item.id === 'mistakes' && item.count > 0
                            ? 'var(--err)'
                            : isActive
                            ? 'var(--accent)'
                            : 'var(--text-secondary)',
                        fontWeight: item.id === 'mistakes' && item.count > 0 ? 700 : 600,
                      }}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Compact Horizontal Progress Meter */}
          <div
            className="hidden shrink-0 items-center gap-2.5 border-l pl-4 xl:flex"
            style={{ borderColor: 'var(--border)' }}
            title={`Đã đạt chuẩn ${masteredDeckCount} / ${totalDeckQuestions} câu hỏi`}
          >
            <div className="text-right">
              <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                {deckMasteryPct}% nắm vững
              </div>
              <div
                className="mt-1 h-1.5 w-24 overflow-hidden rounded-full"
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
      </nav>

      {/* Main Centered Study Workspace */}
      <div className="relative z-10 mx-auto max-w-[1140px] px-3.5 py-5 sm:px-5 sm:py-6">
        <main className="mobile-main-pad min-w-0 lg:pb-12">
          <div key={`${activeDeck.id}-${activeTab}`} className="animate-view-enter">
            {activeTab === 'dashboard' && (
              <DashboardView
                deck={activeDeck}
                progress={activeProgress}
                settings={settings}
                canUpload={canUpload}
                onNavigate={selectTab}
              />
            )}

            {activeTab === 'library' && (
              <LibraryView
                decks={decks}
                activeDeckId={activeDeck.id}
                isCloudMode={isFirebaseConfigured}
                cloudLoading={cloudLoading}
                cloudError={cloudError}
                onSelectDeck={(id) => {
                  setActiveDeckId(id);
                  setActiveTab('dashboard');
                }}
              />
            )}

            {activeTab === 'upload' && (
              <UploadManageView
                decks={decks}
                activeDeck={activeDeck}
                settings={settings}
                isCloudMode={isFirebaseConfigured}
                currentUser={currentUser}
                isAdmin={isAdmin}
                checkingAdmin={checkingAdmin}
                onSelectDeck={(id) => {
                  setActiveDeckId(id);
                  setActiveTab('dashboard');
                }}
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
                onRecordAttempt={(id, ok, sc) => recordAttempt('mcq', id, ok, sc)}
                onToggleFlag={(id) => toggleFlag('mcq', id)}
              />
            )}

            {activeTab === 'true_false' && (
              <TrueFalsePracticeView
                questions={activeDeck.trueFalse}
                progress={activeProgress}
                onRecordAttempt={(id, ok, sc) => recordAttempt('true_false', id, ok, sc)}
                onToggleFlag={(id) => toggleFlag('true_false', id)}
              />
            )}

            {activeTab === 'short_answer' && (
              <ShortAnswerView
                questions={activeDeck.shortAnswer}
                progress={activeProgress}
                onRecordAttempt={(id, ok, sc) => recordAttempt('short_answer', id, ok, sc)}
                onToggleFlag={(id) => toggleFlag('short_answer', id)}
              />
            )}

            {activeTab === 'essay' && (
              <EssayPracticeView
                questions={activeDeck.essay}
                progress={activeProgress}
                settings={settings}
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
            className="animate-sheet-up surface-popover w-full rounded-b-none rounded-t-2xl p-4 pb-6"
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
                onChange={(e) => setActiveDeckId(e.target.value)}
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

      {/* Solid Crisp Mobile Bottom Navigation Dock */}
      <nav
        className="solid-bar mobile-dock fixed inset-x-0 bottom-0 z-30 border-t lg:hidden"
        style={{ borderColor: 'var(--border)' }}
        aria-label="Thanh điều hướng di động"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5">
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
                onClick={() =>
                  isSheet ? setMobileSheetOpen((o) => !o) : selectTab(tab.id)
                }
                className="dock-tab relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-xs font-medium"
                style={{
                  color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <span
                  className="dock-pill relative flex h-7 w-11 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                    transform: isActive ? 'scale(1.04)' : 'scale(1)',
                  }}
                >
                  <Icon className="h-4.5 w-4.5" />
                  {mistakeCount > 0 && (
                    <span
                      className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white tabular-nums"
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

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          activeDeck={activeDeck}
          onUpdateSettings={setSettings}
          onResetSampleDeck={handleResetSampleDeck}
          onClose={() => setSettingsOpen(false)}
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
