import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Flag, RotateCcw, Shuffle, XCircle } from 'lucide-react';
import type { DeckProgress, StatementKey, TrueFalseQuestion } from '../types';
import { sfx } from '../utils/sfx';
import { shuffleTrueFalseQuestions } from '../utils/shuffle';
import { calculateThptTrueFalseScore } from '../utils/srs';
import { CelebrationBurst } from './CelebrationBurst';
import { QuestionImage } from './QuestionImage';
import { QuestionNavBar } from './QuestionNavBar';
import { RichText } from './RichText';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface TrueFalsePracticeViewProps {
  questions: TrueFalseQuestion[];
  progress: DeckProgress;
  initialQuestionNumber?: number;
  onActiveQuestionChange?: (questionNumber: number) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean, score: number) => void;
  onToggleFlag: (questionId: string) => void;
}

export function TrueFalsePracticeView({
  questions,
  progress,
  initialQuestionNumber,
  onActiveQuestionChange,
  onRecordAttempt,
  onToggleFlag,
}: TrueFalsePracticeViewProps) {
  const [workingQuestions, setWorkingQuestions] = useState<TrueFalseQuestion[]>(() => questions);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(0);
  const [index, setIndex] = useState(() => {
    if (!initialQuestionNumber || questions.length === 0) return 0;
    const byNum = questions.findIndex((q) => q.number === initialQuestionNumber);
    if (byNum >= 0) return byNum;
    return Math.min(Math.max(0, initialQuestionNumber - 1), questions.length - 1);
  });
  const [answersMap, setAnswersMap] = useState<
    Record<string, Partial<Record<StatementKey, boolean>>>
  >({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [burstKey, setBurstKey] = useState(0);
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
    setAnswersMap({});
    setCheckedMap({});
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
    setWorkingQuestions(shuffleTrueFalseQuestions(questions));
    setIsShuffled(true);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setAnswersMap({});
    setCheckedMap({});
  }

  if (workingQuestions.length === 0) {
    return (
      <div className="surface-card p-8 text-center">
        <h2 className="text-xl font-bold">Chưa có câu hỏi Đúng / Sai</h2>
        <p className="mt-2 text-base" style={{ color: 'var(--text-secondary)' }}>
          Tải file đề cương có phần Đúng/Sai hoặc thêm câu mới tại mục Tải file & Quản lý đề.
        </p>
      </div>
    );
  }

  const safeIndex = Math.min(index, workingQuestions.length - 1);
  const currentQ = workingQuestions[safeIndex];
  const currentAnswers = answersMap[currentQ.id] || {};
  const isChecked = Boolean(checkedMap[currentQ.id]);
  const isFlagged = Boolean(progress.attempts[currentQ.id]?.flagged);

  const allSelected = currentQ.statements.every((s) => typeof currentAnswers[s.key] === 'boolean');

  function handleSelectStatement(stmtKey: StatementKey, value: boolean) {
    if (isChecked) return;
    sfx.select();
    setAnswersMap((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...(prev[currentQ.id] || {}),
        [stmtKey]: value,
      },
    }));
  }

  function handleCheck() {
    const correctCount = currentQ.statements.filter(
      (s) => currentAnswers[s.key] === s.isTrue
    ).length;
    const thptScore = calculateThptTrueFalseScore(correctCount);
    setCheckedMap((prev) => ({ ...prev, [currentQ.id]: true }));
    if (correctCount === currentQ.statements.length) {
      setBurstKey((k) => k + 1);
      sfx.complete();
    } else if (correctCount >= 2) {
      sfx.correct(1);
    } else {
      sfx.wrong();
    }
    onRecordAttempt(currentQ.id, correctCount === currentQ.statements.length, thptScore);
  }

  function handleRetryQuestion() {
    sfx.click();
    setAnswersMap((prev) => {
      const next = { ...prev };
      delete next[currentQ.id];
      return next;
    });
    setCheckedMap((prev) => {
      const next = { ...prev };
      delete next[currentQ.id];
      return next;
    });
  }

  const correctCount = currentQ.statements.filter(
    (s) => currentAnswers[s.key] === s.isTrue
  ).length;
  const thptScore = calculateThptTrueFalseScore(correctCount);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Trắc nghiệm Đúng / Sai</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Thang điểm chuẩn THPT: đúng 1 ý = 0.1đ, 2 ý = 0.25đ, 3 ý = 0.5đ, 4 ý = 1.0đ.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShuffle}
            className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
            style={
              isShuffled
                ? { borderColor: 'var(--accent)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }
                : undefined
            }
          >
            <Shuffle key={shuffleTick} className={`h-4 w-4 ${shuffleTick > 0 ? 'animate-shuffle-spin' : ''}`} />
            Trộn câu & ý
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.select();
              onToggleFlag(currentQ.id);
            }}
            className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
            style={
              isFlagged
                ? { borderColor: 'var(--warn)', color: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }
                : undefined
            }
          >
            <Flag className="h-4 w-4" />
            {isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}
          </button>
          <button
            type="button"
            onClick={handleRetryQuestion}
            className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Làm lại câu này
          </button>
        </div>
      </div>

      <QuestionNavBar
        items={workingQuestions.map((q, idx) => {
          const checked = Boolean(checkedMap[q.id]);
          const ans = answersMap[q.id] || {};
          const rightAll = checked && q.statements.every((s) => ans[s.key] === s.isTrue);
          return {
            id: q.id,
            label: `Câu ${q.number || idx + 1}`,
            status: checked ? (rightAll ? 'correct' : 'wrong') : 'idle',
          };
        })}
        currentIndex={safeIndex}
        onSelectIndex={setIndex}
      />

      <div key={`${currentQ.id}-${shuffleTick}`} className="surface-card animate-question-swap p-5 sm:p-6">
        <div className="mb-2 text-sm font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
          Câu {currentQ.number || safeIndex + 1} / {workingQuestions.length}
          {currentQ.topic ? ` · ${currentQ.topic}` : ''}
        </div>
        <p className="mb-4 text-base font-semibold">
          <RichText text={currentQ.prompt} />
        </p>
        <QuestionImage src={currentQ.imageUrl} caption={currentQ.imageCaption} />

        {currentQ.passage && (
          <blockquote
            className="font-passage mb-6 rounded-lg border-l-4 px-5 py-4 text-base leading-relaxed"
            style={{
              borderColor: 'var(--accent)',
              backgroundColor: 'var(--bg-subtle)',
            }}
          >
            <p className="m-0">
              <RichText text={currentQ.passage} preserveNewlines />
            </p>
            {currentQ.source && (
              <footer className="mt-2.5 text-right text-sm italic" style={{ color: 'var(--text-secondary)' }}>
                ({currentQ.source})
              </footer>
            )}
          </blockquote>
        )}

        <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border)' }}>
          {currentQ.statements.map((stmt) => {
            const picked = currentAnswers[stmt.key];
            const isRight = isChecked && picked === stmt.isTrue;
            const isWrong = isChecked && picked !== stmt.isTrue;

            return (
              <div
                key={stmt.key}
                className={`p-4 ${
                  isRight ? 'animate-correct-burst' : isWrong ? 'animate-wrong-thud' : ''
                }`}
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: isRight
                    ? 'var(--ok-soft)'
                    : isWrong
                    ? 'var(--err-soft)'
                    : 'transparent',
                }}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1 break-words text-base leading-relaxed">
                    <span className="mr-1.5 font-bold">{stmt.key})</span>
                    <RichText text={stmt.text} />
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <SlidingSegmentedControl
                      value={typeof picked === 'boolean' ? (picked ? 'true' : 'false') : null}
                      onChange={(v) => handleSelectStatement(stmt.key, v === 'true')}
                      variant="accent"
                      size="sm"
                      disabled={isChecked}
                      options={[
                        { value: 'true', label: 'Đúng' },
                        { value: 'false', label: 'Sai' },
                      ]}
                    />

                    {isChecked &&
                      (isRight ? (
                        <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--ok)' }} />
                      ) : (
                        <XCircle className="h-5 w-5" style={{ color: 'var(--err)' }} />
                      ))}
                  </div>
                </div>

                {isChecked && (
                  <div className="animate-reveal-down mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Đáp án: {stmt.isTrue ? 'Đúng' : 'Sai'}.
                    </span>{' '}
                    <RichText
                      text={
                        stmt.explanation
                          ? stmt.explanation.replace(/^(Đúng|Sai)\.\s*/i, '')
                          : ''
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {!isChecked ? (
            <button
              type="button"
              disabled={!allSelected}
              onClick={handleCheck}
              className="btn-primary px-5 py-2.5 text-sm"
            >
              Chấm câu này
            </button>
          ) : (
            <div className="text-base font-semibold tabular-nums">
              Kết quả: đúng {correctCount}/{currentQ.statements.length} ý · Điểm chuẩn:{' '}
              <span style={{ color: 'var(--accent)' }}>{thptScore.toFixed(2)} / 1.00</span>
              {correctCount === currentQ.statements.length && (
                <CelebrationBurst triggerKey={burstKey} label="+1.00đ" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
