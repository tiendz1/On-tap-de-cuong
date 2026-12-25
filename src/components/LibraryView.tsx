import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Cloud,
  Database,
  HardDriveDownload,
  RefreshCw,
  Search,
  Share2,
  WifiOff,
} from 'lucide-react';
import type { DeckProgress, StudyDeck, StudyTab } from '../types';
import { formatOfflineSyncTime } from '../utils/offlineDeckCache';
import { sfx } from '../utils/sfx';
import { isCardDue } from '../utils/srs';
import { motion } from 'framer-motion';
import { DeckProgressPie } from './DeckProgressPie';
import {
  T3_CARD_SPRING,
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
  offlineSyncedAt: string | null;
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
  offlineSyncedAt,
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

  const totalAllQuestions = activeDeck
    ? activeDeck.mcq.length +
      activeDeck.trueFalse.length +
      activeDeck.shortAnswer.length +
      activeDeck.essay.length
    : 0;
  const totalAllDone = activeDeck
    ? [
        ...activeDeck.mcq.map((q) => q.id),
        ...activeDeck.trueFalse.map((q) => q.id),
        ...activeDeck.shortAnswer.map((q) => q.id),
        ...activeDeck.essay.map((q) => q.id),
      ].filter((id) => Boolean(currentProgress?.attempts[id])).length
    : 0;

  const practiceKinds = activeDeck
    ? [
        ...(totalAllQuestions > 0
          ? [
              {
                tab: 'practice_all' as StudyTab,
                label: 'Làm cả đề',
                desc: 'Toàn bộ câu hỏi liền mạch',
                stat: { done: totalAllDone, total: totalAllQuestions },
              },
            ]
          : []),
        {
          tab: 'mcq' as StudyTab,
          label: 'Trắc nghiệm',
          desc: 'Đáp án A–D',
          stat: calcKindDone(activeDeck.mcq.map((q) => q.id), currentProgress),
        },
        {
          tab: 'true_false' as StudyTab,
          label: 'Đúng / Sai',
          desc: 'Chấm từng ý a–d',
          stat: calcKindDone(activeDeck.trueFalse.map((q) => q.id), currentProgress),
        },
        {
          tab: 'short_answer' as StudyTab,
          label: 'Trả lời ngắn',
          desc: 'Nhập đáp án',
          stat: calcKindDone(activeDeck.shortAnswer.map((q) => q.id), currentProgress),
        },
        {
          tab: 'essay' as StudyTab,
          label: 'Tự luận',
          desc: 'Chấm theo ý',
          stat: calcKindDone(activeDeck.essay.map((q) => q.id), currentProgress),
        },
      ].filter((k) => k.stat.total > 0)
    : [];

  const firstActionTab: StudyTab = practiceKinds[0]?.tab ?? 'outline';

  return (
    <div className="mx-auto w-full max-w-[780px] space-y-5">
      {/* Active Deck as a clean Things 3 "Project" View */}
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
                <div className="mt-1.5">
                  <DeckProgressPie percent={activePct} size={24} />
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
                  Luyện tiếp
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              )}
            </motion.div>
          </div>

          {/* Checklist: Dạng bài tập */}
          {onNavigate && practiceKinds.length > 0 && (
            <div className="surface-card p-5 sm:p-6">
              <h2
                className="mb-1.5 border-b pb-1.5 text-sm font-bold"
                style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}
              >
                Dạng bài tập
              </h2>
              <motion.div
                variants={T3_LIST_CONTAINER}
                initial="hidden"
                animate="show"
                className="divide-y"
                style={{ borderColor: 'var(--border)' }}
              >
                {practiceKinds.map((item) => {
                  const completed = item.stat.done >= item.stat.total && item.stat.total > 0;
                  return (
                    <motion.button
                      key={item.tab}
                      variants={T3_LIST_ITEM}
                      whileTap={{ scale: 0.992 }}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onNavigate(item.tab);
                      }}
                      className="t3-row -mx-2 w-[calc(100%+1rem)] px-2 sm:-mx-3 sm:w-[calc(100%+1.5rem)] sm:px-3"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className={`t3-checkbox mt-0.5 ${completed ? 'is-done' : ''}`}>
                          {completed && <Check className="h-3 w-3" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium" style={{ color: 'var(--text-primary)' }}>
                            {item.label}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {item.desc}
                          </div>
                        </div>
                      </div>
                      <span
                        className="shrink-0 text-xs font-medium tabular-nums"
                        style={{ color: item.stat.done > 0 ? 'var(--accent)' : 'var(--text-muted)' }}
                      >
                        {item.stat.done} / {item.stat.total}
                      </span>
                    </motion.button>
                  );
                })}
              </motion.div>
            </div>
          )}

          {/* Checklist: Công cụ ôn tập */}
          {onNavigate && (
            <div className="surface-card p-5 sm:p-6">
              <h2
                className="mb-1.5 border-b pb-1.5 text-sm font-bold"
                style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}
              >
                Công cụ ôn tập
              </h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    onNavigate('flashcards');
                  }}
                  className="t3-row -mx-2 w-[calc(100%+1rem)] px-2 sm:-mx-3 sm:w-[calc(100%+1.5rem)] sm:px-3"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center gap-3">
                    <span className="t3-checkbox" />
                    <span className="text-[15px] font-medium" style={{ color: 'var(--text-primary)' }}>
                      Flashcards
                    </span>
                  </div>
                  <span
                    className="shrink-0 text-xs font-semibold tabular-nums"
                    style={{ color: dueFlashcards > 0 ? 'var(--accent)' : 'var(--text-muted)' }}
                  >
                    {dueFlashcards > 0 ? `${dueFlashcards} đến hạn` : `${activeDeck.flashcards.length} thẻ`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    onNavigate('outline');
                  }}
                  className="t3-row -mx-2 w-[calc(100%+1rem)] px-2 sm:-mx-3 sm:w-[calc(100%+1.5rem)] sm:px-3"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center gap-3">
                    <span className="t3-checkbox" />
                    <span className="text-[15px] font-medium" style={{ color: 'var(--text-primary)' }}>
                      Đề cương
                    </span>
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Đọc, xuất PDF
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    onNavigate('exam');
                  }}
                  className="t3-row -mx-2 w-[calc(100%+1rem)] px-2 sm:-mx-3 sm:w-[calc(100%+1.5rem)] sm:px-3"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center gap-3">
                    <span className="t3-checkbox" />
                    <span className="text-[15px] font-medium" style={{ color: 'var(--text-primary)' }}>
                      Thi thử bấm giờ
                    </span>
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Trộn đề
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    onNavigate('mistakes');
                  }}
                  className="t3-row -mx-2 w-[calc(100%+1rem)] px-2 sm:-mx-3 sm:w-[calc(100%+1.5rem)] sm:px-3"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center gap-3">
                    <span className="t3-checkbox" />
                    <span className="text-[15px] font-medium" style={{ color: 'var(--text-primary)' }}>
                      Sổ tay câu sai
                    </span>
                  </div>
                  <span
                    className="shrink-0 text-xs font-semibold tabular-nums"
                    style={{ color: mistakeCount > 0 ? 'var(--err)' : 'var(--ok)' }}
                  >
                    {mistakeCount > 0 ? `${mistakeCount} câu sai` : '0 câu'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Full Searchable Deck Library List */}
      <section aria-label="Tất cả đề cương trong thư viện" className="surface-card space-y-4 p-5 sm:p-6">
        <div
          className="flex flex-col justify-between gap-2 border-b pb-3 sm:flex-row sm:items-end"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
              Kho đề cương chung
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {!isCloudMode
                ? 'Lưu trên trình duyệt.'
                : !isOnline
                ? `Ngoại tuyến · ${cachedDeckCount} bộ đề`
                : 'Đồng bộ Firebase.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium"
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
                  ? 'Lưu cục bộ'
                  : !isOnline
                  ? `Offline · ${cachedDeckCount} đề`
                  : cachedDeckCount > 0
                  ? `Offline sẵn (${cachedDeckCount}${
                      offlineSyncedAt ? ` · ${formatOfflineSyncTime(offlineSyncedAt)}` : ''
                    })`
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
