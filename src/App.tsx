import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  LayoutDashboard,
  Layers,
  Library,
  Menu,
  Moon,
  PenLine,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  Type,
  X,
} from 'lucide-react';
import { SAMPLE_DECK_ID, SAMPLE_STUDY_DECK } from './data/sampleDeck';
import { AdminAuthModal } from './components/AdminAuthModal';
import { DashboardView } from './components/DashboardView';
import { EssayPracticeView } from './components/EssayPracticeView';
import { ExamSimulatorView } from './components/ExamSimulatorView';
import { FlashcardsView } from './components/FlashcardsView';
import { LibraryView } from './components/LibraryView';
import { McqPracticeView } from './components/McqPracticeView';
import { MistakeBankView } from './components/MistakeBankView';
import { OutlineView } from './components/OutlineView';
import { PomodoroControl } from './components/PomodoroControl';
import { SettingsModal } from './components/SettingsModal';
import { ShortAnswerView } from './components/ShortAnswerView';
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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
    document.documentElement.setAttribute('data-theme', settings.theme);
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
      await saveDeckToCloud(deck, currentUser, false);
      setActiveDeckId(deck.id);
    } else {
      setLocalDecks((prev) => [deck, ...prev]);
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

  function selectTab(tab: StudyTab) {
    setActiveTab(tab);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      {/* Single-line sticky top header */}
      <header
        className="sticky top-0 z-30 border-b"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              className="btn-secondary shrink-0 p-1.5 lg:hidden"
              aria-label="Mở trình đơn"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => selectTab('dashboard')}
              className="shrink-0 cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 text-left text-lg font-bold tracking-tight sm:text-xl"
              style={{ color: 'var(--accent)' }}
            >
              Ôn Đề Cương
            </button>

            <select
              value={activeDeck.id}
              onChange={(e) => setActiveDeckId(e.target.value)}
              aria-label="Chọn bộ đề cương"
              className="input-field hidden h-9 max-w-[260px] truncate px-2.5 text-sm md:block"
            >
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="btn-secondary flex h-9 items-center gap-1.5 px-2.5 text-sm sm:px-3"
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
              <span className="hidden sm:inline">{isAdmin ? 'Admin' : 'Đăng nhập Admin'}</span>
            </button>

            <PomodoroControl
              focusMinutes={settings.pomodoroFocusMin}
              breakMinutes={settings.pomodoroBreakMin}
              onMinuteCompleted={handlePomodoroMinute}
            />

            <button
              type="button"
              onClick={() =>
                setSettings((s) => ({ ...s, theme: s.theme === 'light' ? 'dark' : 'light' }))
              }
              className="btn-secondary p-2"
              aria-label="Chuyển giao diện sáng tối"
              title={
                settings.theme === 'light'
                  ? 'Chuyển sang giao diện tối'
                  : 'Chuyển sang giao diện sáng'
              }
            >
              {settings.theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="btn-secondary p-2"
              aria-label="Cài đặt AI và sao lưu"
              title="Cài đặt AI, Pomodoro & Xuất file"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Nav */}
      {mobileNavOpen && (
        <div
          className="fixed inset-x-0 bottom-0 top-14 z-30 overflow-y-auto border-t p-4 lg:hidden"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
        >
          <div className="mb-3">
            <label
              className="mb-1 block text-sm font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Bộ đề đang học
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
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className="nav-item flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-base font-medium"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                    color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Main 2-column Desktop Workspace */}
      <div className="mx-auto flex max-w-[1380px] gap-6 px-4 py-6">
        <aside className="hidden w-60 shrink-0 lg:block">
          <nav className="sticky top-20 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className="nav-item flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm font-medium"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                    color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className="text-sm tabular-nums"
                      style={{
                        color:
                          item.id === 'mistakes' && item.count > 0
                            ? 'var(--err)'
                            : isActive
                            ? 'var(--accent)'
                            : 'var(--text-secondary)',
                        fontWeight: item.id === 'mistakes' && item.count > 0 ? 700 : 500,
                      }}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 pb-12">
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
        </main>
      </div>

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
