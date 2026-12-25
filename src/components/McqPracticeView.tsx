import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Flag,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type { DeckProgress, McqQuestion, OptionKey } from '../types';
import { T3_EASE, T3_QUESTION_MOTION, T3_REVEAL_MOTION } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { shuffleMcqQuestions } from '../utils/shuffle';
import { CelebrationBurst } from './CelebrationBurst';
import { IconTooltipButton } from './IconTooltipButton';
import { QuestionImage } from './QuestionImage';
import { QuestionNavBar } from './QuestionNavBar';
import { RichText } from './RichText';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface McqPracticeViewProps {
  questions: McqQuestion[];
  progress: DeckProgress;
  initialQuestionNumber?: number;
  onActiveQuestionChange?: (questionNumber: number) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean, score: number) => void;
  onToggleFlag: (questionId: string) => void;
}

export function McqPracticeView({
  questions,
  progress,
  initialQuestionNumber,
  onActiveQuestionChange,
  onRecordAttempt,
  onToggleFlag,
}: McqPracticeViewProps) {
  const [viewMode, setViewMode] = useState<'single' | 'list'>('single');
  const [workingQuestions, setWorkingQuestions] = useState<McqQuestion[]>(() => questions);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(0);
  const [index, setIndex] = useState(() => {
    if (!initialQuestionNumber || questions.length === 0) return 0;
    const byNum = questions.findIndex((q) => q.number === initialQuestionNumber);
    if (byNum >= 0) return byNum;
    return Math.min(Math.max(0, initialQuestionNumber - 1), questions.length - 1);
  });
  const [selectedMap, setSelectedMap] = useState<Record<string, OptionKey>>({});
  const [filterFlagged, setFilterFlagged] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [burstTarget, setBurstTarget] = useState<{ qId: string; key: OptionKey } | null>(null);
  const [correctStreak, setCorrectStreak] = useState(0);
  const lastReportedNumRef = useRef<number | undefined>(initialQuestionNumber);

  useEffect(() => {
    setWorkingQuestions(questions);
    setIsShuffled(false);
    if (initialQuestionNumber && questions.length > 0) {
      const byNum = questions.findIndex((q) => q.number === initialQuestionNumber);
      setIndex(
        byNum >= 0
          ? byNum
          : Math.min(Math.max(0, initialQuestionNumber - 1), questions.length - 1)
      );
    } else {
      setIndex(0);
    }
    setSelectedMap({});
    setBurstTarget(null);
    setCorrectStreak(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  useEffect(() => {
    if (!initialQuestionNumber || initialQuestionNumber === lastReportedNumRef.current) return;
    if (workingQuestions.length === 0) return;
    const byNum = workingQuestions.findIndex((q) => q.number === initialQuestionNumber);
    const targetIdx =
      byNum >= 0
        ? byNum
        : Math.min(Math.max(0, initialQuestionNumber - 1), workingQuestions.length - 1);
    lastReportedNumRef.current = initialQuestionNumber;
    setIndex(targetIdx);
  }, [initialQuestionNumber, workingQuestions]);

  const orderedQuestions = useMemo(() => {
    let list = workingQuestions;
    if (filterFlagged) {
      list = list.filter((q) => progress.attempts[q.id]?.flagged);
    }
    return list;
  }, [workingQuestions, filterFlagged, progress.attempts]);

  const safeIndex = Math.min(index, Math.max(0, orderedQuestions.length - 1));
  const currentQ = orderedQuestions[safeIndex];

  useEffect(() => {
    if (viewMode !== 'single' || !currentQ || !onActiveQuestionChange) return;
    const qNum = currentQ.number || safeIndex + 1;
    if (lastReportedNumRef.current !== qNum) {
      lastReportedNumRef.current = qNum;
      onActiveQuestionChange(qNum);
    }
  }, [viewMode, currentQ, safeIndex, onActiveQuestionChange]);

  function handleSelect(q: McqQuestion, key: OptionKey) {
    if (selectedMap[q.id]) return;
    setSelectedMap((prev) => ({ ...prev, [q.id]: key }));
    const ok = key === q.correctKey;
    if (ok) {
      const nextStreak = correctStreak + 1;
      setCorrectStreak(nextStreak);
      setBurstTarget({ qId: q.id, key });
      setBurstKey((k) => k + 1);
      sfx.correct(nextStreak);
    } else {
      setCorrectStreak(0);
      setBurstTarget(null);
      sfx.wrong();
    }
    onRecordAttempt(q.id, ok, ok ? 1 : 0);
  }

  function handleShuffle() {
    sfx.flip();
    setWorkingQuestions(shuffleMcqQuestions(questions));
    setIsShuffled(true);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setSelectedMap({});
    setBurstTarget(null);
    setCorrectStreak(0);
  }

  function handleUnshuffle() {
    sfx.click();
    setWorkingQuestions(questions);
    setIsShuffled(false);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setSelectedMap({});
    setBurstTarget(null);
    setCorrectStreak(0);
  }

  function handleResetSession() {
    sfx.click();
    setSelectedMap({});
    setIndex(0);
    setBurstTarget(null);
    setCorrectStreak(0);
  }

  // Keyboard shortcuts for single question mode
  useEffect(() => {
    if (viewMode !== 'single' || !currentQ) return;
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const keyMap: Record<string, OptionKey> = {
        '1': 'A',
        '2': 'B',
        '3': 'C',
        '4': 'D',
        a: 'A',
        b: 'B',
        c: 'C',
        d: 'D',
      };
      const mapped = keyMap[e.key.toLowerCase()];
      if (mapped && !selectedMap[currentQ.id]) {
        const hasOpt = currentQ.options.some((o) => o.key === mapped);
        if (hasOpt) handleSelect(currentQ, mapped);
      } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && selectedMap[currentQ.id])) {
        setIndex((prev) => Math.min(orderedQuestions.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setIndex((prev) => Math.max(0, prev - 1));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (questions.length === 0) {
    return (
      <div className="surface-card p-8 text-center">
        <h2 className="text-xl font-bold">Chưa có câu hỏi trắc nghiệm</h2>
        <p className="mt-2 text-base" style={{ color: 'var(--text-secondary)' }}>
          Hãy tải file đề cương (.pdf, .docx, .txt) hoặc thêm câu hỏi mới ở mục Quản lý đề.
        </p>
      </div>
    );
  }

  const sessionDone = Object.keys(selectedMap).length;
  const sessionCorrect = Object.entries(selectedMap).filter(([id, ans]) => {
    const q = workingQuestions.find((item) => item.id === id);
    return q?.correctKey === ans;
  }).length;

  function renderQuestionCard(q: McqQuestion, displayIdx: number) {
    const chosen = selectedMap[q.id];
    const isFlagged = Boolean(progress.attempts[q.id]?.flagged);

    return (
      <motion.div
        key={`${q.id}-${shuffleTick}`}
        {...(viewMode === 'single' ? T3_QUESTION_MOTION : {})}
        className={`surface-card p-5 sm:p-6${viewMode === 'list' ? ' list-card-virtual' : ''}`}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="text-sm font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
            Câu {q.number || displayIdx + 1}
            {q.topic ? ` · ${q.topic}` : ''}
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.select();
              onToggleFlag(q.id);
            }}
            className="btn-secondary flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1 text-xs sm:text-sm"
            style={
              isFlagged
                ? { borderColor: 'var(--warn)', color: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }
                : undefined
            }
          >
            <Flag className="h-3.5 w-3.5 shrink-0" />
            <span>{isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
          </button>
        </div>

        <p className="mb-4 text-base font-medium leading-relaxed">
          <RichText text={q.prompt} />
        </p>
        <QuestionImage src={q.imageUrl} caption={q.imageCaption} />

        <div className="space-y-2.5">
          {q.options.map((opt) => {
            const isChosen = chosen === opt.key;
            const isAnswer = q.correctKey === opt.key;
            let borderColor = 'var(--border)';
            let bgColor = 'var(--bg-surface)';
            let textColor = 'var(--text-primary)';

            if (chosen) {
              if (isAnswer) {
                borderColor = 'var(--ok)';
                bgColor = 'var(--ok-soft)';
              } else if (isChosen && !isAnswer) {
                borderColor = 'var(--err)';
                bgColor = 'var(--err-soft)';
              } else {
                textColor = 'var(--text-secondary)';
              }
            }

            const showBurstHere =
              Boolean(chosen) &&
              isChosen &&
              isAnswer &&
              burstTarget?.qId === q.id &&
              burstTarget?.key === opt.key;

            return (
              <motion.button
                key={opt.key}
                type="button"
                disabled={Boolean(chosen)}
                whileTap={chosen ? undefined : { scale: 0.99 }}
                onClick={() => handleSelect(q, opt.key)}
                className={`option-btn flex w-full items-start gap-3 rounded-xl border-[1.5px] px-4 py-3.5 text-left text-base ${
                  chosen && isChosen && isAnswer
                    ? 'animate-correct-burst'
                    : chosen && isChosen && !isAnswer
                    ? 'animate-wrong-thud'
                    : chosen && !isChosen && isAnswer
                    ? 'animate-correct-hint'
                    : ''
                }`}
                style={{
                  borderColor,
                  backgroundColor: bgColor,
                  color: textColor,
                  cursor: chosen ? 'default' : 'pointer',
                }}
              >
                <span className="mt-0.5 shrink-0 font-bold">{opt.key}.</span>
                <span className="min-w-0 flex-1 break-words">
                  <RichText text={opt.text} />
                </span>
                {chosen && isAnswer && (
                  <span className="relative mt-0.5 flex shrink-0 items-center">
                    <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--ok)' }} />
                    {showBurstHere && (
                      <CelebrationBurst
                        triggerKey={burstKey}
                        label={correctStreak >= 3 ? `+1 · Chuỗi ${correctStreak}` : '+1'}
                      />
                    )}
                  </span>
                )}
                {chosen && isChosen && !isAnswer && (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--err)' }} />
                )}
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence initial={false}>
          {chosen && (
            <motion.div
              {...T3_REVEAL_MOTION}
              className="mt-4 rounded-xl border p-4 text-sm"
              style={{
                borderColor: chosen === q.correctKey ? 'var(--ok)' : 'var(--err)',
                backgroundColor: 'var(--bg-subtle)',
              }}
            >
              <div className="font-semibold">
                {chosen === q.correctKey
                  ? `Chính xác! Đáp án đúng là ${q.correctKey}.`
                  : `Chưa chính xác. Đáp án đúng là ${q.correctKey}.`}
              </div>
              {q.explanation && (
                <p className="mt-1 text-base" style={{ color: 'var(--text-secondary)' }}>
                  <RichText text={q.explanation} />
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Trắc nghiệm</h1>
          <p className="mt-0.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {sessionDone}/{questions.length}
            {sessionDone > 0
              ? ` · Đúng ${sessionCorrect} (${Math.round((sessionCorrect / sessionDone) * 100)}%)`
              : ''}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.select();
                setFilterFlagged((f) => !f);
                setIndex(0);
              }}
              aria-label="Chỉ câu đánh dấu"
              className="btn-secondary flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 text-xs sm:px-3 sm:text-sm"
              style={
                filterFlagged
                  ? { borderColor: 'var(--warn)', color: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }
                  : undefined
              }
            >
              <Flag className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Chỉ câu đánh dấu</span>
              <span className="sm:hidden">Đánh dấu</span>
            </button>

            <IconTooltipButton
              tooltip={isShuffled ? 'Giữ 1.5s về thứ tự gốc' : 'Trộn câu, đáp án'}
              active={isShuffled}
              onClick={handleShuffle}
              onHold={isShuffled ? handleUnshuffle : undefined}
            >
              <Shuffle key={shuffleTick} className={`h-4 w-4 ${shuffleTick > 0 ? 'animate-shuffle-spin' : ''}`} />
            </IconTooltipButton>

            <IconTooltipButton
              tooltip="Làm lại"
              onClick={handleResetSession}
            >
              <RotateCcw className="h-4 w-4" />
            </IconTooltipButton>
          </div>

          <div className="ml-auto shrink-0">
            <SlidingSegmentedControl
              value={viewMode}
              size="sm"
              onChange={(next) => {
                sfx.select();
                setViewMode(next);
              }}
              options={[
                { value: 'single', label: 'Từng câu' },
                { value: 'list', label: 'Danh sách' },
              ]}
            />
          </div>
        </div>
      </div>

      {orderedQuestions.length === 0 ? (
        <div className="surface-card p-8 text-center text-base" style={{ color: 'var(--text-secondary)' }}>
          Chưa có câu nào được đánh dấu. Bỏ bộ lọc để xem toàn bộ câu hỏi.
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'single' && currentQ ? (
            <motion.div
              key="mode-single"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: T3_EASE }}
              className="space-y-4"
            >
              <QuestionNavBar
                items={orderedQuestions.map((q, idx) => {
                  const ans = selectedMap[q.id];
                  return {
                    id: q.id,
                    label: q.number || idx + 1,
                    status: ans ? (ans === q.correctKey ? 'correct' : 'wrong') : 'idle',
                  };
                })}
                currentIndex={safeIndex}
                onSelectIndex={setIndex}
              />

              <AnimatePresence mode="wait" initial={false}>
                {renderQuestionCard(currentQ, safeIndex)}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              key="mode-list"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: T3_EASE }}
              className="space-y-4"
            >
              {orderedQuestions.map((q, idx) => renderQuestionCard(q, idx))}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
