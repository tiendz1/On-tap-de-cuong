import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Flag,
  Lightbulb,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type { DeckProgress, ShortAnswerQuestion } from '../types';
import { evaluateShortAnswer } from '../utils/essayGrader';
import { T3_QUESTION_MOTION, T3_REVEAL_MOTION } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { shuffleShortAnswerQuestions } from '../utils/shuffle';
import { CelebrationBurst } from './CelebrationBurst';
import { IconTooltipButton } from './IconTooltipButton';
import { QuestionImage } from './QuestionImage';
import { QuestionNavBar } from './QuestionNavBar';
import { RichText } from './RichText';

interface ShortAnswerViewProps {
  questions: ShortAnswerQuestion[];
  progress: DeckProgress;
  initialQuestionNumber?: number;
  onActiveQuestionChange?: (questionNumber: number) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean, score: number) => void;
  onToggleFlag: (questionId: string) => void;
}

export function ShortAnswerView({
  questions,
  progress,
  initialQuestionNumber,
  onActiveQuestionChange,
  onRecordAttempt,
  onToggleFlag,
}: ShortAnswerViewProps) {
  const [workingQuestions, setWorkingQuestions] = useState<ShortAnswerQuestion[]>(() => questions);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(0);
  const [index, setIndex] = useState(() => {
    if (!initialQuestionNumber || questions.length === 0) return 0;
    const byNum = questions.findIndex((q) => q.number === initialQuestionNumber);
    if (byNum >= 0) return byNum;
    return Math.min(Math.max(0, initialQuestionNumber - 1), questions.length - 1);
  });
  const [inputVal, setInputVal] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<{ checked: boolean; isCorrect: boolean } | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [streak, setStreak] = useState(0);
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
    setInputVal('');
    setShowHint(false);
    setResult(null);
    setStreak(0);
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

  useEffect(() => {
    if (!onActiveQuestionChange || workingQuestions.length === 0) return;
    const idx = Math.min(index, workingQuestions.length - 1);
    const qNum = workingQuestions[idx]?.number || idx + 1;
    if (lastReportedNumRef.current !== qNum) {
      lastReportedNumRef.current = qNum;
      onActiveQuestionChange(qNum);
    }
  }, [index, workingQuestions, onActiveQuestionChange]);

  function handleShuffle() {
    sfx.flip();
    setWorkingQuestions(shuffleShortAnswerQuestions(questions));
    setIsShuffled(true);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setInputVal('');
    setShowHint(false);
    setResult(null);
    setStreak(0);
  }

  function handleUnshuffle() {
    sfx.click();
    setWorkingQuestions(questions);
    setIsShuffled(false);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setInputVal('');
    setShowHint(false);
    setResult(null);
    setStreak(0);
  }

  if (workingQuestions.length === 0) {
    return (
      <div className="surface-card p-8 text-center">
        <h2 className="text-xl font-bold">Chưa có câu hỏi Trả lời ngắn</h2>
        <p className="mt-2 text-base" style={{ color: 'var(--text-secondary)' }}>
          Bạn có thể tải file có phần Trả lời ngắn hoặc thêm câu hỏi nhanh tại mục Quản lý đề.
        </p>
      </div>
    );
  }

  const safeIndex = Math.min(index, workingQuestions.length - 1);
  const currentQ = workingQuestions[safeIndex];
  const isFlagged = Boolean(progress.attempts[currentQ.id]?.flagged);

  function goTo(nextIdx: number) {
    setIndex(nextIdx);
    setInputVal('');
    setShowHint(false);
    setResult(null);
  }

  function handleCheck(e?: React.FormEvent) {
    e?.preventDefault();
    if (!inputVal.trim()) return;
    const evalRes = evaluateShortAnswer(currentQ.acceptedAnswers, inputVal);
    setResult({ checked: true, isCorrect: evalRes.isCorrect });
    if (evalRes.isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBurstKey((k) => k + 1);
      sfx.correct(nextStreak);
    } else {
      setStreak(0);
      sfx.wrong();
    }
    onRecordAttempt(currentQ.id, evalRes.isCorrect, evalRes.isCorrect ? 1 : 0);
  }

  function handleSelfConfirmCorrect() {
    setResult({ checked: true, isCorrect: true });
    setBurstKey((k) => k + 1);
    sfx.correct(1);
    onRecordAttempt(currentQ.id, true, 1);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Trả lời ngắn</h1>
          <p
            className="mt-0.5 text-sm tabular-nums"
            style={{ color: 'var(--text-secondary)' }}
            title="Không phân biệt hoa thường, dấu tiếng Việt và hỗ trợ biến thể tương đương"
          >
            {workingQuestions.filter((q) => Boolean(progress.attempts[q.id])).length}/{workingQuestions.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              sfx.select();
              onToggleFlag(currentQ.id);
            }}
            className="btn-secondary flex h-[34px] items-center gap-1.5 px-3 text-sm"
            style={
              isFlagged
                ? { borderColor: 'var(--warn)', color: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }
                : undefined
            }
          >
            <Flag className="h-4 w-4" />
            <span>{isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
          </button>

          <IconTooltipButton
            tooltip={isShuffled ? 'Giữ 1.5s về thứ tự gốc' : 'Trộn câu, ý'}
            active={isShuffled}
            onClick={handleShuffle}
            onHold={isShuffled ? handleUnshuffle : undefined}
          >
            <Shuffle key={shuffleTick} className={`h-4 w-4 ${shuffleTick > 0 ? 'animate-shuffle-spin' : ''}`} />
          </IconTooltipButton>
        </div>
      </div>

      <QuestionNavBar
        items={workingQuestions.map((q, idx) => {
          const att = progress.attempts[q.id];
          return {
            id: q.id,
            label: q.number || idx + 1,
            status: att ? (att.lastScore >= 0.75 ? 'correct' : 'wrong') : 'idle',
          };
        })}
        currentIndex={safeIndex}
        onSelectIndex={goTo}
      />

      <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={`${currentQ.id}-${shuffleTick}`}
        {...T3_QUESTION_MOTION}
        className="surface-card p-5 sm:p-6"
      >
        <div className="mb-2 text-sm font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
          Câu {currentQ.number || safeIndex + 1} / {workingQuestions.length}
          {currentQ.topic ? ` · ${currentQ.topic}` : ''}
        </div>

        <p className="mb-4 text-base font-medium leading-relaxed">
          <RichText text={currentQ.prompt} preserveNewlines />
        </p>
        <QuestionImage src={currentQ.imageUrl} caption={currentQ.imageCaption} />

        <form onSubmit={handleCheck} className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Nhập câu trả lời ngắn của bạn..."
              className="input-field flex-1 px-4 py-2.5 text-base"
              disabled={Boolean(result?.checked)}
            />
            {!result?.checked ? (
              <motion.button
                type="submit"
                whileTap={!inputVal.trim() ? undefined : { scale: 0.975 }}
                disabled={!inputVal.trim()}
                className="btn-primary px-5 py-2.5 text-sm"
              >
                Kiểm tra
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.975 }}
                onClick={() => {
                  sfx.click();
                  setInputVal('');
                  setResult(null);
                }}
                className="btn-secondary flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Thử lại
              </motion.button>
            )}
          </div>

          {currentQ.hint && !result?.checked && (
            <div>
              <button
                type="button"
                onClick={() => {
                  sfx.select();
                  setShowHint((h) => !h);
                }}
                className="flex items-center gap-1.5 text-sm font-medium"
                style={{ color: 'var(--accent)' }}
              >
                <Lightbulb className="h-4 w-4" />
                {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
              </button>
              <AnimatePresence initial={false}>
                {showHint && (
                  <motion.p
                    {...T3_REVEAL_MOTION}
                    className="mt-1.5 text-sm"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Gợi ý: <RichText text={currentQ.hint} />
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          )}
        </form>

        <AnimatePresence initial={false}>
          {result?.checked && (
            <motion.div
              {...T3_REVEAL_MOTION}
              className={`mt-5 rounded-xl border-[1.5px] p-4 ${
                result.isCorrect ? 'animate-correct-burst' : 'animate-wrong-thud'
              }`}
              style={{
                borderColor: result.isCorrect ? 'var(--ok)' : 'var(--err)',
                backgroundColor: result.isCorrect ? 'var(--ok-soft)' : 'var(--err-soft)',
              }}
            >
              <div className="flex items-center gap-2 text-base font-semibold">
                {result.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--ok)' }} />
                    Chính xác!
                    <CelebrationBurst triggerKey={burstKey} label="+1" />
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5" style={{ color: 'var(--err)' }} />
                    Chưa khớp đáp án mẫu
                  </>
                )}
              </div>

              <div className="mt-2 text-sm">
                <span className="font-semibold">Đáp án chấp nhận: </span>
                <RichText text={currentQ.acceptedAnswers.join(' / ')} />
              </div>

              {currentQ.explanation && (
                <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <RichText text={currentQ.explanation} />
                </p>
              )}

              {!result.isCorrect && (
                <button
                  type="button"
                  onClick={handleSelfConfirmCorrect}
                  className="btn-secondary mt-3 px-3 py-1.5 text-sm"
                >
                  Câu trả lời của tôi đồng nghĩa (Đánh dấu đúng)
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      </AnimatePresence>
    </div>
  );
}
