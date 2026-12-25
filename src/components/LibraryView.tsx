import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Cloud,
  Database,
  HardDriveDownload,
  Layers,
  ListChecks,
  PenLine,
  RefreshCw,
  Search,
  Share2,
  Target,
  Type,
  WifiOff,
} from 'lucide-react';
import type { DeckProgress, StudyDeck, StudyTab } from '../types';
import { sfx } from '../utils/sfx';
import { isCardDue } from '../utils/srs';
import { motion } from 'framer-motion';
import { DeckProgressPie } from './DeckProgressPie';
import {
  T3_CARD_SPRING,
  T3_EASE,
  T3_LIST_CONTAINER,
  T3_LIST_ITEM,
} from '../utils/motion';

interface LibraryViewProps {
  decks: StudyDeck[];
  activeDeckId: string;
  activeProgress?: DeckProgress;
  allProgress?: Record<string, DeckProgress>;
  isCloudMode: boolean;
  isOnline: boolean;
  cachedDeckCount: number;
  syncingOffline: boolean;
  cloudLoading: boolean;
  cloudError: string | null;
  onSyncOffline: () => void;
  onShareDeck?: (deck: StudyDeck) => void;
  onSelectDeck: (deckId: string) => void;
  onNavigate?: (tab: StudyTab) => void;
}

function getDeckPercent(d: StudyDeck, p?: DeckProgress): number {
  const total =
    d.mcq.length + d.trueFalse.length + d.shortAnswer.length + d.essay.length;
  if (total === 0 || !p) return 0;
  const mastered = Object.values(p.attempts).filter((a) => a.lastScore >= 0.75).length;
  return Math.round((mastered / total) * 100);
}

function calcKindDone(ids: string[], p?: DeckProgress) {
  const done = ids.filter((id) => Boolean(p?.attempts[id])).length;
  return { done, total: ids.length };
}

export function LibraryView({
  decks,
  activeDeckId,
  activeProgress,
  allProgress = {},
  isCloudMode,
  isOnline,
  cachedDeckCount,
  syncingOffline,
  cloudLoading,
  cloudError,
  onSyncOffline,
  onShareDeck,
  onSelectDeck,
  onNavigate,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [copiedDeckId, setCopiedDeckId] = useState<string | null>(null);

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) || decks[0],
    [decks, activeDeckId]
  );

  const currentProgress = activeProgress ?? allProgress[activeDeck?.id ?? ''];
  const activePct = activeDeck ? getDeckPercent(activeDeck, currentProgress) : 0;

  const subjects = useMemo(() => {
    const set = new Set<string>();
    decks.forEach((d) => {
      if (d.subject) set.add(d.subject);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [decks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return decks.filter((d) => {
      if (subjectFilter !== 'ALL' && d.subject !== subjectFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.subject || '').toLowerCase().includes(q) ||
        (d.scope || '').toLowerCase().includes(q)
      );
    });
  }, [decks, query, subjectFilter]);

  const dueFlashcards = activeDeck
    ? activeDeck.flashcards.filter((c) => isCardDue(currentProgress?.srs[c.id])).length
    : 0;

  const mistakeCount = currentProgress?.mistakeIds.length ?? 0;

  const allQuestionIds = activeDeck
    ? [
        ...activeDeck.mcq.map((q) => q.id),
        ...activeDeck.trueFalse.map((q) => q.id),
        ...activeDeck.shortAnswer.map((q) => q.id),
        ...activeDeck.essay.map((q) => q.id),
      ]
    : [];
  const totalAllQuestions = allQuestionIds.length;
  const totalAllDone = allQuestionIds.filter((id) =>
    Boolean(currentProgress?.attempts[id])
  ).length;
  const activeMastered = currentProgress
    ? Object.values(currentProgress.attempts).filter((a) => a.lastScore >= 0.75).length
    : 0;

  const practiceKinds = activeDeck
    ? [
        {
          tab: 'mcq' as StudyTab,
          label: 'Trắc nghiệm',
          desc: 'Đáp án A–D',
          icon: CheckCircle2,
          stat: calcKindDone(activeDeck.mcq.map((q) => q.id), currentProgress),
        },
        {
          tab: 'true_false' as StudyTab,
          label: 'Đúng / Sai',
          desc: 'Chấm từng ý a–d',
          icon: Target,
          stat: calcKindDone(activeDeck.trueFalse.map((q) => q.id), currentProgress),
        },
        {
          tab: 'short_answer' as StudyTab,
          label: 'Trả lời ngắn',
          desc: 'Nhập đáp án',
          icon: Type,
          stat: calcKindDone(activeDeck.shortAnswer.map((q) => q.id), currentProgress),
        },
        {
          tab: 'essay' as StudyTab,
          label: 'Tự luận',
          desc: 'Chấm theo ý',
          icon: PenLine,
          stat: calcKindDone(activeDeck.essay.map((q) => q.id), currentProgress),
        },
      ].filter((k) => k.stat.total > 0)
    : [];

  const studyTools = activeDeck
    ? [
        {
          tab: 'flashcards' as StudyTab,
          label: 'Flashcards',
          meta:
            dueFlashcards > 0
              ? `${dueFlashcards} đến hạn`
              : `${activeDeck.flashcards.length} thẻ`,
          metaColor: dueFlashcards > 0 ? 'var(--accent)' : 'var(--text-muted)',
          icon: Layers,
          iconBg: 'var(--bg-subtle)',
          iconColor: 'var(--accent)',
        },
        {
          tab: 'outline' as StudyTab,
          label: 'Đề cương',
          meta: 'Đọc, xuất PDF',
          metaColor: 'var(--text-muted)',
          icon: BookOpen,
          iconBg: 'var(--bg-subtle)',
          iconColor: 'var(--text-secondary)',
        },
        {
          tab: 'exam' as StudyTab,
          label: 'Thi thử bấm giờ',
          meta: 'Trộn đề',
          metaColor: 'var(--text-muted)',
          icon: ClipboardCheck,
          iconBg: 'var(--bg-subtle)',
          iconColor: 'var(--text-secondary)',
        },
        {
          tab: 'mistakes' as StudyTab,
          label: 'Sổ tay câu sai',
          meta: mistakeCount > 0 ? `${mistakeCount} câu sai` : '0 câu',
          metaColor: mistakeCount > 0 ? 'var(--err)' : 'var(--ok)',
          icon: AlertCircle,
          iconBg: mistakeCount > 0 ? 'var(--err-soft)' : 'var(--ok-soft)',
          iconColor: mistakeCount > 0 ? 'var(--err)' : 'var(--ok)',
        },
      ]
    : [];

  const firstActionTab: StudyTab =
    totalAllQuestions > 0 ? 'practice_all' : practiceKinds[0]?.tab ?? 'outline';

  return (
    <div className="mx-auto w-full max-w-[780px] space-y-5">
      {/* Active Deck Header & Progress */}
      {activeDeck && !cloudLoading && (
        <section aria-label="Bộ đề đang học" className="space-y-5">
          <div className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              {onNavigate ? (
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    onNavigate('dashboard');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs font-medium hover:underline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Hôm nay
                </button>
              ) : (
                <span />
              )}

              {onShareDeck && (
                <button
                  type="button"
                  onClick={() => {
                    onShareDeck(activeDeck);
                    setCopiedDeckId(activeDeck.id);
                    window.setTimeout(() => {
                      setCopiedDeckId((curr) => (curr === activeDeck.id ? null : curr));
                    }, 1800);
                  }}
                  className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs"
                  style={
                    copiedDeckId === activeDeck.id
                      ? { borderColor: 'var(--ok)', color: 'var(--ok)', backgroundColor: 'var(--ok-soft)' }
                      : undefined
                  }
                >
                  {copiedDeckId === activeDeck.id ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                  {copiedDeckId === activeDeck.id ? 'Đã chép link' : 'Chia sẻ'}
                </button>
              )}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={T3_CARD_SPRING}
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="mt-1">
                  <DeckProgressPie percent={activePct} size={26} />
                </div>
                <div className="min-w-0">
                  <h1
                    className="break-words text-2xl font-bold leading-snug tracking-tight sm:text-[28px]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {activeDeck.title}
                  </h1>
                  <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {activeDeck.subject}
                    {activeDeck.scope ? ` · ${activeDeck.scope}` : ''}
                  </p>
                </div>
              </div>

              {onNavigate && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.975 }}
                  onClick={() => {
                    sfx.click();
                    onNavigate(firstActionTab);
                  }}
                  className="btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 px-4 py-2 text-sm"
                >
                  {totalAllDone > 0 ? 'Luyện tiếp' : 'Bắt đầu'}
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              )}
            </motion.div>

            {totalAllQuestions > 0 && (
              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {activeMastered}/{totalAllQuestions}
                    </strong>{' '}
                    câu
                  </span>
                  <span
                    className="font-semibold"
                    style={{ color: activePct === 100 ? 'var(--ok)' : 'var(--accent)' }}
                  >
                    {activePct}%
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${activePct}%` }}
                    transition={{ duration: 0.45, ease: T3_EASE }}
                    style={{
                      backgroundColor: activePct === 100 ? 'var(--ok)' : 'var(--accent)',
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Practice Modes — icon tiles with progress bars (no todo checkboxes) */}
          {onNavigate && (totalAllQuestions > 0 || practiceKinds.length > 0) && (
            <div className="surface-card space-y-3 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
                  Dạng bài tập
                </h2>
                <span
                  className="text-xs font-medium tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {totalAllDone}/{totalAllQuestions} đã làm
                </span>
              </div>

              {totalAllQuestions > 0 && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.992 }}
                  onClick={() => {
                    sfx.click();
                    onNavigate('practice_all');
                  }}
                  className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors hover:border-[var(--border-strong)]"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor:
                          totalAllDone >= totalAllQuestions
                            ? 'var(--ok-soft)'
                            : 'var(--accent-soft)',
                        color:
                          totalAllDone >= totalAllQuestions
                            ? 'var(--ok)'
                            : 'var(--accent)',
                      }}
                    >
                      <ListChecks className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0">
                      <div
                        className="text-[15px] font-semibold leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Làm cả đề
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Toàn bộ câu hỏi liền mạch
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className="text-xs font-semibold tabular-nums"
                      style={{
                        color:
                          totalAllDone >= totalAllQuestions
                            ? 'var(--ok)'
                            : totalAllDone > 0
                            ? 'var(--accent)'
                            : 'var(--text-muted)',
                      }}
                    >
                      {totalAllDone}/{totalAllQuestions}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    />
                  </div>
                </motion.button>
              )}

              {practiceKinds.length > 0 && (
                <motion.div
                  variants={T3_LIST_CONTAINER}
                  initial="hidden"
                  animate="show"
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {practiceKinds.map((item) => {
                    const Icon = item.icon;
                    const completed =
                      item.stat.done >= item.stat.total && item.stat.total > 0;
                    const pct =
                      item.stat.total > 0
                        ? Math.round((item.stat.done / item.stat.total) * 100)
                        : 0;
                    return (
                      <motion.button
                        key={item.tab}
                        variants={T3_LIST_ITEM}
                        whileTap={{ scale: 0.988 }}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          onNavigate(item.tab);
                        }}
                        className="group flex cursor-pointer flex-col gap-3 rounded-xl border p-3.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                        style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--bg-surface)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor: completed
                                ? 'var(--ok-soft)'
                                : 'var(--bg-subtle)',
                              color: completed ? 'var(--ok)' : 'var(--accent)',
                            }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span
                            className="mt-0.5 text-xs font-semibold tabular-nums"
                            style={{
                              color: completed
                                ? 'var(--ok)'
                                : item.stat.done > 0
                                ? 'var(--accent)'
                                : 'var(--text-muted)',
                            }}
                          >
                            {item.stat.done}/{item.stat.total}
                          </span>
                        </div>

                        <div>
                          <div
                            className="text-[15px] font-semibold leading-snug"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {item.label}
                          </div>
                          <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                            {item.desc}
                          </div>
                        </div>

                        <div
                          className="h-1 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: 'var(--bg-subtle)' }}
                        >
                          <div
                            className="h-full rounded-full transition-[width] duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: completed ? 'var(--ok)' : 'var(--accent)',
                            }}
                          />
                        </div>
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </div>
          )}

          {/* Study Tools — compact 2x2 grid with real icons (no todo checkboxes) */}
          {onNavigate && (
            <div className="surface-card space-y-3 p-5 sm:p-6">
              <h2 className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
                Công cụ ôn tập
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {studyTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <motion.button
                      key={tool.tab}
                      whileTap={{ scale: 0.988 }}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onNavigate(tool.tab);
                      }}
                      className="group flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: tool.iconBg,
                            color: tool.iconColor,
                          }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div
                            className="truncate text-[14.5px] font-semibold leading-snug"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {tool.label}
                          </div>
                          <div
                            className="truncate text-xs font-medium tabular-nums"
                            style={{ color: tool.metaColor }}
                          >
                            {tool.meta}
                          </div>
                        </div>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      />
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Full Searchable Deck Library List */}
      <section aria-label="Tất cả đề cương trong thư viện" className="surface-card space-y-4 p-5 sm:p-6">
        <div
          className="flex flex-col justify-between gap-2 border-b pb-3 sm:flex-row sm:items-center"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
              Kho đề cương chung
            </h2>
            {!isCloudMode && (
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                Lưu trên trình duyệt.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium tabular-nums"
              style={{
                borderColor: !isOnline ? 'var(--warn)' : 'var(--border)',
                color: !isOnline ? 'var(--warn)' : 'var(--text-secondary)',
              }}
            >
              {!isCloudMode ? (
                <Database className="h-3.5 w-3.5" />
              ) : !isOnline ? (
                <WifiOff className="h-3.5 w-3.5" />
              ) : cachedDeckCount > 0 ? (
                <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--ok)' }} />
              ) : (
                <Cloud className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              )}
              <span>
                {!isCloudMode
                  ? 'Lưu trên máy'
                  : !isOnline
                  ? `Ngoại tuyến · ${cachedDeckCount} đề`
                  : cachedDeckCount > 0
                  ? `Đã lưu ${cachedDeckCount} đề`
                  : 'Trực tuyến'}
              </span>
            </span>

            {isCloudMode && isOnline && (
              <button
                type="button"
                disabled={syncingOffline}
                onClick={() => {
                  sfx.click();
                  onSyncOffline();
                }}
                className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium"
              >
                {syncingOffline ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <HardDriveDownload className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                )}
                {syncingOffline ? 'Đang lưu...' : 'Lưu offline'}
              </button>
            )}
          </div>
        </div>

        {cloudError && isOnline && (
          <div
            className="rounded-lg border px-3.5 py-2.5 text-sm"
            style={{
              borderColor: 'var(--err)',
              backgroundColor: 'var(--err-soft)',
              color: 'var(--err)',
            }}
          >
            Lỗi đồng bộ thư viện: {cloudError}
          </div>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên đề, môn học, phạm vi bài..."
              className="input-field w-full py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => {
              sfx.select();
              setSubjectFilter(e.target.value);
            }}
            aria-label="Lọc theo môn học"
            className="input-field h-[38px] px-3 text-sm sm:w-48"
          >
            <option value="ALL">Tất cả môn ({decks.length})</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>

        {cloudLoading ? (
          <div className="space-y-2 py-4">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-14 animate-pulse rounded-lg"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Không tìm thấy đề cương phù hợp. Thử đổi từ khóa hoặc chọn “Tất cả môn”.
          </div>
        ) : (
          <motion.div
            variants={T3_LIST_CONTAINER}
            initial="hidden"
            animate="show"
            className="divide-y"
            style={{ borderColor: 'var(--border)' }}
          >
            {filtered.map((d) => {
              const isActive = d.id === activeDeckId;
              const pct = getDeckPercent(d, d.id === activeDeckId ? currentProgress : allProgress[d.id]);
              return (
                <motion.div
                  key={d.id}
                  variants={T3_LIST_ITEM}
                  whileTap={{ scale: 0.992 }}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    sfx.select();
                    onSelectDeck(d.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      sfx.select();
                      onSelectDeck(d.id);
                    }
                  }}
                  className="t3-row -mx-2 w-[calc(100%+1rem)] px-2 sm:-mx-3 sm:w-[calc(100%+1.5rem)] sm:px-3"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: isActive ? 'var(--accent-soft)' : undefined,
                  }}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-1">
                      <DeckProgressPie percent={pct} size={17} />
                    </div>
                    <div className="min-w-0">
                      <div className="line-clamp-2 text-[15px] font-semibold leading-snug">
                        {d.title}
                      </div>
                      <div className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {d.subject} · {d.mcq.length} TN · {d.trueFalse.length} Đ/S · {d.shortAnswer.length} TLN · {d.essay.length} TL
                      </div>
                    </div>
                  </div>
                  <span
                    className="shrink-0 whitespace-nowrap text-xs font-medium tabular-nums"
                    style={{ color: isActive ? 'var(--accent)' : 'var(--text-secondary)' }}
                  >
                    {isActive ? 'Đang chọn' : `${pct}%`}
                  </span>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </section>
    </div>
  );
}
