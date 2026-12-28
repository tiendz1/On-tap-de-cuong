import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Flag,
  Search,
  Star,
} from 'lucide-react';
import type {
  AppSettings,
  DeckProgress,
  StudyDeck,
  StudyTab,
} from '../types';
import { sfx } from '../utils/sfx';
import { isCardDue } from '../utils/srs';
import type { HomeworkTodoSummary } from '../utils/homeworkFormat';
import { motion } from 'framer-motion';
import { DeckProgressPie } from './DeckProgressPie';
import {
  T3_CARD_SPRING,
  T3_EASE,
  T3_LIST_CONTAINER,
  T3_LIST_ITEM,
} from '../utils/motion';

interface DashboardViewProps {
  deck: StudyDeck;
  decks: StudyDeck[];
  progress: DeckProgress;
  allProgress?: Record<string, DeckProgress>;
  settings: AppSettings;
  canUpload: boolean;
  homeworkSummary?: HomeworkTodoSummary;
  onNavigate: (tab: StudyTab) => void;
  onSelectDeck: (deckId: string, targetTab?: StudyTab) => void;
  onOpenSearch?: () => void;
  onShareDeck?: () => void;
  onQuickAnswerMcq: (questionId: string, isCorrect: boolean) => void;
}

function getDeckSummary(d: StudyDeck, p?: DeckProgress) {
  const total =
    d.mcq.length + d.trueFalse.length + d.shortAnswer.length + d.essay.length;
  const attempts = p?.attempts ?? {};
  const attempted = Object.keys(attempts).length;
  const mastered = Object.values(attempts).filter(
    (a) => a.lastScore >= 0.75
  ).length;
  const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
  const remaining = Math.max(0, total - attempted);
  return { total, attempted, mastered, pct, remaining };
}

function pickNextUnfinishedTab(deck: StudyDeck, progress: DeckProgress): {
  tab: StudyTab;
  label: string;
  done: number;
  total: number;
} {
  const candidates: Array<{ tab: StudyTab; label: string; ids: string[] }> = (
    [
      { tab: 'mcq', label: 'Trắc nghiệm', ids: deck.mcq.map((q) => q.id) },
      { tab: 'true_false', label: 'Đúng / Sai', ids: deck.trueFalse.map((q) => q.id) },
      { tab: 'short_answer', label: 'Trả lời ngắn', ids: deck.shortAnswer.map((q) => q.id) },
      { tab: 'essay', label: 'Tự luận', ids: deck.essay.map((q) => q.id) },
    ] as Array<{ tab: StudyTab; label: string; ids: string[] }>
  ).filter((c) => c.ids.length > 0);

  for (const c of candidates) {
    const done = c.ids.filter((id) => Boolean(progress.attempts[id])).length;
    if (done < c.ids.length) {
      return { tab: c.tab, label: c.label, done, total: c.ids.length };
    }
  }

  if (candidates.length > 0) {
    const first = candidates[0];
    return {
      tab: first.tab,
      label: first.label,
      done: first.ids.length,
      total: first.ids.length,
    };
  }

  return { tab: 'outline', label: 'Đề cương', done: 0, total: 0 };
}

function formatBreakdown(d: StudyDeck): string {
  const parts: string[] = [];
  if (d.mcq.length > 0) parts.push(`${d.mcq.length} Trắc nghiệm`);
  if (d.trueFalse.length > 0) parts.push(`${d.trueFalse.length} Đúng/Sai`);
  if (d.shortAnswer.length > 0) parts.push(`${d.shortAnswer.length} Trả lời ngắn`);
  if (d.essay.length > 0) parts.push(`${d.essay.length} Tự luận`);
  if (parts.length === 0 && d.flashcards.length > 0) {
    return `${d.flashcards.length} Flashcards`;
  }
  return parts.join(', ') || 'Chưa có câu hỏi';
}

export function DashboardView({
  deck,
  decks,
  progress,
  allProgress = {},
  settings,
  homeworkSummary,
  onNavigate,
  onSelectDeck,
  onOpenSearch,
}: DashboardViewProps) {
  const [deckQuery, setDeckQuery] = useState('');

  const activeStats = useMemo(
    () => getDeckSummary(deck, progress),
    [deck, progress]
  );

  const nextMode = useMemo(
    () => pickNextUnfinishedTab(deck, progress),
    [deck, progress]
  );

  const dueFlashcards = useMemo(
    () => deck.flashcards.filter((c) => isCardDue(progress.srs[c.id])).length,
    [deck.flashcards, progress.srs]
  );

  const flaggedCount = useMemo(
    () => Object.values(progress.attempts).filter((a) => a.flagged).length,
    [progress.attempts]
  );

  const mistakeCount = progress.mistakeIds.length;

  // Dynamic "Cần làm hôm nay" items computed directly from real local progress
  const todayItems = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      rightLabel: string;
      rightColor: string;
      tab: StudyTab;
    }> = [];

    if (nextMode.total > 0 && nextMode.done < nextMode.total) {
      const left = nextMode.total - nextMode.done;
      items.push({
        id: 'continue-active',
        title: `Tiếp tục ${nextMode.label} — còn ${left} câu`,
        subtitle: `${nextMode.done}/${nextMode.total}`,
        rightLabel: 'Học tiếp',
        rightColor: 'var(--accent)',
        tab: nextMode.tab,
      });
    }

    if (dueFlashcards > 0) {
      items.push({
        id: 'due-flashcards',
        title: `Ôn ${dueFlashcards} thẻ Flashcards`,
        subtitle: 'Đến hạn hôm nay',
        rightLabel: `${dueFlashcards} thẻ`,
        rightColor: 'var(--accent)',
        tab: 'flashcards',
      });
    }

    if (mistakeCount > 0) {
      items.push({
        id: 'mistakes',
        title: `Sửa ${mistakeCount} câu làm sai`,
        subtitle: 'Tự xóa khi làm đúng',
        rightLabel: `${mistakeCount} câu`,
        rightColor: 'var(--err)',
        tab: 'mistakes',
      });
    }

    if (flaggedCount > 0) {
      items.push({
        id: 'flagged',
        title: `Xem ${flaggedCount} câu đã đánh dấu`,
        subtitle: 'Đã cắm cờ',
        rightLabel: `${flaggedCount} câu`,
        rightColor: 'var(--warn)',
        tab: nextMode.tab,
      });
    }

    return items;
  }, [nextMode, deck.subject, dueFlashcards, mistakeCount, flaggedCount]);

  // Global summary across all decks (quiet single line at bottom)
  const globalTotals = useMemo(() => {
    let masteredAll = 0;
    let totalAll = 0;
    for (const d of decks) {
      const s = getDeckSummary(d, d.id === deck.id ? progress : allProgress[d.id]);
      masteredAll += s.mastered;
      totalAll += s.total;
    }
    return { masteredAll, totalAll };
  }, [decks, deck.id, progress, allProgress]);

  const filteredDecks = useMemo(() => {
    const q = deckQuery.trim().toLowerCase();
    if (!q) return decks;
    return decks.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.subject || '').toLowerCase().includes(q) ||
        (d.scope || '').toLowerCase().includes(q)
    );
  }, [decks, deckQuery]);

  return (
    <div className="mx-auto w-full max-w-[780px] space-y-5">
      {/* Classic Things 3 "Hôm nay" Header */}
      <div className="surface-card flex items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <Star
            className="h-7 w-7 shrink-0 fill-current"
            style={{ color: 'var(--today-star)' }}
            aria-hidden="true"
          />
          <h1
            className="text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]"
            style={{ color: 'var(--text-primary)' }}
          >
            Hôm nay
          </h1>
        </div>
        {onOpenSearch && (
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onOpenSearch();
            }}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm"
          >
            <Search className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <span>Đổi bộ đề</span>
          </button>
        )}
      </div>

      {/* Strict Active Deck Prominent Card (never auto-switches away from user's chosen deck) */}
      <motion.section
        initial={{ y: 12, scale: 0.99 }}
        animate={{ y: 0, scale: 1 }}
        transition={T3_CARD_SPRING}
        className="surface-card p-5 sm:p-6"
        aria-label="Bộ đề đang học dở"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: 'var(--accent)' }}
            >
              Đang học dở · {deck.subject || 'Đề cương'}
            </div>
            <h2
              className="mt-1.5 break-words text-xl font-bold leading-snug tracking-tight sm:text-2xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {deck.title}
            </h2>
            {deck.scope && (
              <p
                className="mt-1 line-clamp-2 text-sm leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {deck.scope}
              </p>
            )}
          </div>
          <div className="hidden shrink-0 flex-col items-center gap-1 sm:flex">
            <DeckProgressPie percent={activeStats.pct} size={34} />
            <span
              className="text-xs font-semibold tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              {activeStats.pct}%
            </span>
          </div>
        </div>

        {/* Thin Progress Line */}
        <div className="mt-5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span style={{ color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{activeStats.mastered}/{activeStats.total}</strong> câu
              {activeStats.remaining > 0 ? ` · còn ${activeStats.remaining}` : ''}
            </span>
            <span className="font-semibold sm:hidden" style={{ color: 'var(--accent)' }}>
              {activeStats.pct}%
            </span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${activeStats.pct}%` }}
              transition={{ duration: 0.45, ease: T3_EASE }}
              style={{
                backgroundColor: activeStats.pct === 100 && activeStats.total > 0 ? 'var(--ok)' : 'var(--accent)',
              }}
            />
          </div>
        </div>

        {/* Clear Single Primary CTA + Quiet Secondary Link */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.975 }}
            onClick={() => {
              sfx.click();
              onNavigate(nextMode.tab);
            }}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm"
          >
            <span>
              {activeStats.attempted > 0
                ? `Tiếp tục ${nextMode.label}`
                : `Bắt đầu ${nextMode.label}`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.975 }}
            onClick={() => {
              sfx.click();
              onNavigate('library');
            }}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-sm"
          >
            Xem đề
          </motion.button>
        </div>
      </motion.section>

      {/* Dynamic "Cần làm hôm nay" Things 3 Checklist */}
      {homeworkSummary && homeworkSummary.unfinishedHomeworksCount > 0 && (
        <section
          className="surface-card flex flex-wrap items-center justify-between gap-3 px-5 py-4"
          aria-label="Tóm tắt bài tập về nhà"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor:
                  homeworkSummary.overdueHomeworksCount > 0
                    ? 'var(--err-soft)'
                    : 'var(--accent-soft)',
                color:
                  homeworkSummary.overdueHomeworksCount > 0
                    ? 'var(--err)'
                    : 'var(--accent)',
              }}
            >
              <ClipboardList className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <div
                className="truncate text-sm font-bold tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              >
                {homeworkSummary.unfinishedHomeworksCount} bài tập chưa xong
                {homeworkSummary.overdueHomeworksCount > 0
                  ? ` · ${homeworkSummary.overdueHomeworksCount} quá hạn`
                  : ''}
              </div>
              {homeworkSummary.nextDueItem && (
                <div
                  className="truncate text-xs tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Gần nhất: {homeworkSummary.nextDueItem.homework.subject} ·{' '}
                  {homeworkSummary.nextDueItem.deadlineInfo.label}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onNavigate('homework');
            }}
            className="btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
          >
            <span>Mở bài tập</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      <section aria-label="Cần làm hôm nay" className="surface-card p-5 sm:p-6">
        <div
          className="mb-1.5 flex items-center justify-between border-b pb-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
            Cần làm hôm nay
          </h2>
          <span
            className="text-xs font-medium tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            {todayItems.length > 0 ? `${todayItems.length} việc` : 'Đã xong'}
          </span>
        </div>

        {todayItems.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 py-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: 'var(--ok)' }}
              />
              <div>
                <div className="text-[15px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  Đã xong mục tiêu hôm nay.
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Thi thử hoặc chọn đề khác để ôn tiếp.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onNavigate('exam');
              }}
              className="btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
            >
              <ClipboardCheck className="h-4 w-4" />
              Thi thử
            </button>
          </div>
        ) : (
          <motion.div
            variants={T3_LIST_CONTAINER}
            initial="hidden"
            animate="show"
            className="divide-y"
            style={{ borderColor: 'var(--border)' }}
          >
            {todayItems.map((item) => (
              <motion.button
                key={item.id}
                variants={T3_LIST_ITEM}
                whileTap={{ scale: 0.992 }}
                type="button"
                onClick={() => {
                  sfx.click();
                  onNavigate(item.tab);
                }}
                className="t3-row w-full px-3"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="t3-checkbox mt-0.5">
                    {item.id === 'flagged' && (
                      <Flag className="h-2.5 w-2.5" style={{ color: 'var(--warn)' }} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div
                      className="line-clamp-2 text-[15px] font-medium leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <span
                  className="shrink-0 whitespace-nowrap text-xs font-semibold tabular-nums"
                  style={{ color: item.rightColor }}
                >
                  {item.rightLabel}
                </span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </section>

      {/* "Tất cả bộ đề cương" — Find ANY deck immediately */}
      <section aria-label="Tất cả bộ đề cương" className="surface-card p-5 sm:p-6">
        <div
          className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b pb-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
            Tất cả bộ đề cương
          </h2>
          <span
            className="text-xs font-medium tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            {decks.length} bộ đề
          </span>
        </div>

        {decks.length > 4 && (
          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={deckQuery}
              onChange={(e) => setDeckQuery(e.target.value)}
              placeholder="Lọc nhanh theo tên đề hoặc môn học..."
              className="input-field w-full py-2 pl-9 pr-3 text-sm"
            />
          </div>
        )}

        <motion.div
          variants={T3_LIST_CONTAINER}
          initial="hidden"
          animate="show"
          className="divide-y"
          style={{ borderColor: 'var(--border)' }}
        >
          {filteredDecks.map((d) => {
            const p = d.id === deck.id ? progress : allProgress[d.id];
            const stat = getDeckSummary(d, p);
            const isSelected = d.id === deck.id;
            return (
              <motion.button
                key={d.id}
                variants={T3_LIST_ITEM}
                whileTap={{ scale: 0.992 }}
                type="button"
                onClick={() => {
                  sfx.select();
                  onSelectDeck(d.id, 'library');
                }}
                className="t3-row w-full px-3"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: isSelected ? 'var(--accent-soft)' : undefined,
                }}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-1">
                    <DeckProgressPie percent={stat.pct} size={17} />
                  </div>
                  <div className="min-w-0">
                    <div
                      className="line-clamp-2 text-[15px] font-semibold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {d.title}
                    </div>
                    <div
                      className="mt-0.5 text-xs leading-relaxed"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {d.subject} · {formatBreakdown(d)}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isSelected && (
                    <Check
                      className="hidden h-4 w-4 sm:inline"
                      style={{ color: 'var(--accent)' }}
                    />
                  )}
                  <span
                    className="whitespace-nowrap text-xs font-medium tabular-nums"
                    style={{
                      color:
                        isSelected || stat.pct > 0
                          ? isSelected
                            ? 'var(--accent)'
                            : 'var(--text-secondary)'
                          : 'var(--text-muted)',
                    }}
                  >
                    {stat.pct > 0 ? `${stat.pct}%` : 'Chưa làm'}
                  </span>
                </div>
              </motion.button>
            );
          })}

          {filteredDecks.length === 0 && (
            <div className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Không tìm thấy bộ đề phù hợp với “{deckQuery}”.
            </div>
          )}
        </motion.div>
      </section>

      {/* Quiet Single-Line Study Summary */}
      <footer
        className="surface-card flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5 text-xs tabular-nums"
        style={{ color: 'var(--text-muted)' }}
      >
        <span>
          Chuỗi:{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            {settings.streakDays} ngày
          </strong>
        </span>
        <span>
          Đã ôn:{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            {settings.totalStudyMinutes} phút
          </strong>
        </span>
        <span>
          Hoàn thành:{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            {globalTotals.masteredAll}/{globalTotals.totalAll}
          </strong>
        </span>
      </footer>
    </div>
  );
}
