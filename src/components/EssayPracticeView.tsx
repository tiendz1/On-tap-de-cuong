import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { T3_QUESTION_MOTION, T3_REVEAL_MOTION } from '../utils/motion';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Lightbulb,
  Loader2,
  Shuffle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { AppSettings, DeckProgress, EssayQuestion } from '../types';
import {
  evaluateEssayAnswer,
  gradeEssayWithGemini,
  type EssayEvaluationResult,
} from '../utils/essayGrader';
import { sfx } from '../utils/sfx';
import { shuffleEssayQuestions } from '../utils/shuffle';
import { CelebrationBurst } from './CelebrationBurst';
import { IconTooltipButton } from './IconTooltipButton';
import { QuestionImage } from './QuestionImage';
import { QuestionNavBar } from './QuestionNavBar';
import { RichText } from './RichText';

interface EssayPracticeViewProps {
  questions: EssayQuestion[];
  progress: DeckProgress;
  settings: AppSettings;
  initialQuestionNumber?: number;
  onActiveQuestionChange?: (questionNumber: number) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean, score: number) => void;
  onToggleFlag: (questionId: string) => void;
  onOpenSettings: () => void;
}

interface AiGradingState {
  loading: boolean;
  error?: string;
  data?: {
    completenessPct: number;
    accuracyPct: number;
    estimatedPoints: number;
    feedback: string;
    strengths: string[];
    missingIdeas: string[];
    suggestion: string;
  };
}

export function EssayPracticeView({
  questions,
  progress,
  settings,
  initialQuestionNumber,
  onActiveQuestionChange,
  onRecordAttempt,
  onToggleFlag,
  onOpenSettings,
}: EssayPracticeViewProps) {
  const [workingQuestions, setWorkingQuestions] = useState<EssayQuestion[]>(() => questions);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(0);
  const [index, setIndex] = useState(() => {
    if (!initialQuestionNumber || questions.length === 0) return 0;
    const byNum = questions.findIndex((q) => q.number === initialQuestionNumber);
    if (byNum >= 0) return byNum;
    return Math.min(Math.max(0, initialQuestionNumber - 1), questions.length - 1);
  });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<Record<string, EssayEvaluationResult>>({});
  const [showOutlineHints, setShowOutlineHints] = useState(false);
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [aiState, setAiState] = useState<Record<string, AiGradingState>>({});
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
    setShowOutlineHints(false);
    setShowModelAnswer(false);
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
    setWorkingQuestions(shuffleEssayQuestions(questions));
    setIsShuffled(true);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setShowModelAnswer(false);
  }

  function handleUnshuffle() {
    sfx.click();
    setWorkingQuestions(questions);
    setIsShuffled(false);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setShowModelAnswer(false);
  }

  if (workingQuestions.length === 0) {
    return (
      <div className="surface-card p-8 text-center">
        <h2 className="text-xl font-bold">Chưa có câu hỏi Tự luận</h2>
        <p className="mt-2 text-base" style={{ color: 'var(--text-secondary)' }}>
          Tải file đề cương có phần Tự luận hoặc thêm đề tự luận kèm hướng dẫn chấm ở mục Quản lý đề.
        </p>
      </div>
    );
  }

  const safeIndex = Math.min(index, workingQuestions.length - 1);
  const currentQ = workingQuestions[safeIndex];
  const draft = drafts[currentQ.id] || '';
  const evalResult = evaluations[currentQ.id];
  const currentAi = aiState[currentQ.id];
  const isFlagged = Boolean(progress.attempts[currentQ.id]?.flagged);
  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;

  function handleCheckLocal() {
    const res = evaluateEssayAnswer(currentQ, draft);
    setEvaluations((prev) => ({ ...prev, [currentQ.id]: res }));
    if (res.completenessPct >= 80) {
      setBurstKey((k) => k + 1);
      sfx.complete();
    } else if (res.overallScorePct >= 60) {
      sfx.correct(1);
    } else {
      sfx.wrong();
    }
    const ratio = res.overallScorePct / 100;
    onRecordAttempt(currentQ.id, ratio >= 0.7, ratio);
  }

  async function handleCheckAi() {
    if (!settings.geminiApiKey) {
      onOpenSettings();
      return;
    }
    if (!draft.trim()) return;
    setAiState((prev) => ({ ...prev, [currentQ.id]: { loading: true } }));
    try {
      const data = await gradeEssayWithGemini(
        settings.geminiApiKey,
        settings.geminiModel,
        currentQ,
        draft
      );
      setAiState((prev) => ({ ...prev, [currentQ.id]: { loading: false, data } }));
      const ratio = (data.completenessPct * 0.65 + data.accuracyPct * 0.35) / 100;
      if (ratio >= 0.8) {
        setBurstKey((k) => k + 1);
        sfx.complete();
      } else if (ratio >= 0.6) {
        sfx.correct(1);
      } else {
        sfx.wrong();
      }
      onRecordAttempt(currentQ.id, ratio >= 0.7, ratio);
    } catch (err) {
      setAiState((prev) => ({
        ...prev,
        [currentQ.id]: {
          loading: false,
          error: err instanceof Error ? err.message : 'Không thể gọi Gemini API.',
        },
      }));
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Tự luận</h1>
          <p
            className="mt-0.5 text-sm tabular-nums"
            style={{ color: 'var(--text-secondary)' }}
            title="Đối chiếu theo từng ý chính trong biểu điểm và cảnh báo mốc năm sai"
          >
            {
              workingQuestions.filter((q) =>
                Boolean(evaluations[q.id] || aiState[q.id]?.data || progress.attempts[q.id])
              ).length
            }
            /{workingQuestions.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onToggleFlag(currentQ.id)}
            className="btn-secondary flex h-[34px] shrink-0 items-center gap-1 whitespace-nowrap px-2.5 text-xs sm:gap-1.5 sm:px-3 sm:text-sm"
            style={
              isFlagged
                ? { borderColor: 'var(--warn)', color: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }
                : undefined
            }
          >
            <Flag className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span>{isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
          </button>

          <IconTooltipButton
            tooltip={showOutlineHints ? 'Ẩn gợi ý' : 'Gợi ý'}
            active={showOutlineHints}
            onClick={() => setShowOutlineHints((v) => !v)}
          >
            <Lightbulb className="h-4 w-4" />
          </IconTooltipButton>

          <IconTooltipButton
            tooltip={showModelAnswer ? 'Ẩn đáp án mẫu' : 'Đáp án mẫu'}
            active={showModelAnswer}
            onClick={() => setShowModelAnswer((v) => !v)}
          >
            {showModelAnswer ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </IconTooltipButton>

          {workingQuestions.length > 1 && (
            <IconTooltipButton
              tooltip={isShuffled ? 'Giữ 1.5s về thứ tự gốc' : 'Trộn câu'}
              active={isShuffled}
              onClick={handleShuffle}
              onHold={isShuffled ? handleUnshuffle : undefined}
            >
              <Shuffle key={shuffleTick} className={`h-4 w-4 ${shuffleTick > 0 ? 'animate-shuffle-spin' : ''}`} />
            </IconTooltipButton>
          )}
        </div>
      </div>

      {/* Horizontal Top Question Nav Bar */}
      {workingQuestions.length > 1 && (
        <QuestionNavBar
          items={workingQuestions.map((q, idx) => {
            const ev = evaluations[q.id];
            return {
              id: q.id,
              label: `Câu ${q.number || idx + 1} (${q.maxPoints}đ)`,
              status: ev ? (ev.overallScorePct >= 70 ? 'correct' : 'wrong') : 'idle',
            };
          })}
          currentIndex={safeIndex}
          onSelectIndex={(idx) => {
            setIndex(idx);
            setShowModelAnswer(false);
          }}
        />
      )}

      {/* Prompt & Writing studio */}
      <motion.div
        key={`${currentQ.id}-${shuffleTick}`}
        {...T3_QUESTION_MOTION}
        className="surface-card p-5 sm:p-6"
      >
        <div className="mb-2 flex items-center justify-between text-sm font-semibold">
          <span style={{ color: 'var(--accent)' }}>
            Câu {currentQ.number || safeIndex + 1} · Thang điểm {currentQ.maxPoints} điểm ·{' '}
            {currentQ.ideaPoints.length} ý trọng tâm
          </span>
          <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {wordCount} từ
          </span>
        </div>

        <p className="mb-4 text-base font-semibold leading-relaxed">
          <RichText text={currentQ.prompt} />
        </p>
        <QuestionImage src={currentQ.imageUrl} caption={currentQ.imageCaption} />

        <AnimatePresence initial={false}>
          {showOutlineHints && (
            <motion.div
              key="outline-hints"
              initial={{ height: 0, opacity: 0, y: -4 }}
              animate={{ height: 'auto', opacity: 1, y: 0 }}
              exit={{ height: 0, opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="surface-subtle mb-4 p-4">
                <div className="mb-2 text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                  Gợi ý các từ khóa cần có (tập triển khai thành câu hoàn chỉnh):
                </div>
                <ul className="m-0 list-disc space-y-1.5 pl-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {currentQ.ideaPoints.map((pt, idx) => (
                    <li key={pt.id}>
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        Ý {idx + 1}
                        {pt.section ? ` (${pt.section})` : ''}:
                      </span>{' '}
                      {pt.keywords.map((k) => k.split('|')[0]).join(' · ')}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <textarea
          rows={9}
          value={draft}
          onChange={(e) =>
            setDrafts((prev) => ({
              ...prev,
              [currentQ.id]: e.target.value,
            }))
          }
          placeholder="Trình bày câu trả lời của bạn tại đây (có thể gạch đầu dòng theo từng phần a, b...)..."
          className="input-field w-full resize-y p-4 text-base leading-relaxed"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCheckLocal}
              disabled={wordCount < 2}
              className="btn-primary px-5 py-2.5 text-sm"
            >
              Chấm bài
            </button>

            <button
              type="button"
              onClick={handleCheckAi}
              disabled={wordCount < 2 || currentAi?.loading}
              className="btn-secondary flex items-center gap-1.5 px-4 py-2.5 text-sm"
            >
              {currentAi?.loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              )}
              {settings.geminiApiKey ? 'Chấm sâu bằng Gemini AI' : 'Gắn Gemini AI để chấm sâu'}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Local Semantic Evaluation Result */}
      <AnimatePresence initial={false}>
        {evalResult && (
          <motion.section
            {...T3_REVEAL_MOTION}
            className="surface-card overflow-hidden"
          >
          <div className="border-b p-5" style={{ borderColor: 'var(--border)' }}>
            <h2 className="text-xl font-bold">
              Kết quả phân tích bài làm
              {evalResult.completenessPct >= 80 && (
                <CelebrationBurst triggerKey={burstKey} label="Đạt chuẩn!" />
              )}
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--text-secondary)' }}>
              {evalResult.summaryFeedback}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="surface-subtle p-4">
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Độ đầy đủ về ý
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                  {evalResult.completenessPct}%
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--border)' }}>
                  <div
                    className="progress-fill h-full rounded-full"
                    style={{ width: `${evalResult.completenessPct}%`, backgroundColor: 'var(--accent)' }}
                  />
                </div>
                <div className="mt-1.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  Đủ: {evalResult.coveredCount} · Một phần: {evalResult.partialCount} · Thiếu:{' '}
                  {evalResult.missingCount}
                </div>
              </div>

              <div className="surface-subtle p-4">
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Độ chính xác nội dung
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                  {evalResult.accuracyPct}%
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--border)' }}>
                  <div
                    className="progress-fill h-full rounded-full"
                    style={{ width: `${evalResult.accuracyPct}%`, backgroundColor: 'var(--ok)' }}
                  />
                </div>
                <div className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Thuật ngữ, mốc thời gian
                </div>
              </div>

              <div className="surface-subtle p-4">
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Điểm ước tính
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums">
                  {evalResult.estimatedPoints.toFixed(2)} / {evalResult.maxPoints.toFixed(2)}đ
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--border)' }}>
                  <div
                    className="progress-fill h-full rounded-full"
                    style={{ width: `${evalResult.overallScorePct}%`, backgroundColor: 'var(--warm)' }}
                  />
                </div>
                <div className="mt-1.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  Tổng hợp: {evalResult.overallScorePct}/100
                </div>
              </div>
            </div>

            {evalResult.dateWarnings.length > 0 && (
              <div
                className="mt-4 rounded-lg border p-3.5 text-sm"
                style={{ borderColor: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }}
              >
                <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--warn)' }}>
                  <AlertTriangle className="h-4 w-4" />
                  Cảnh báo mốc thời gian / số liệu
                </div>
                <ul className="mt-1 list-disc pl-5">
                  {evalResult.dateWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {evalResult.pointResults.map((pr, idx) => {
              const statusColor =
                pr.status === 'covered'
                  ? 'var(--ok)'
                  : pr.status === 'partial'
                  ? 'var(--warn)'
                  : 'var(--err)';
              const statusBg =
                pr.status === 'covered'
                  ? 'var(--ok-soft)'
                  : pr.status === 'partial'
                  ? 'var(--warn-soft)'
                  : 'var(--err-soft)';
              const statusLabel =
                pr.status === 'covered'
                  ? 'Đạt ý'
                  : pr.status === 'partial'
                  ? 'Thiếu chi tiết'
                  : 'Chưa có ý này';

              return (
                <div key={pr.point.id} className="p-4 sm:px-5" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-2.5">
                      {pr.status === 'covered' ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: statusColor }} />
                      ) : pr.status === 'partial' ? (
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: statusColor }} />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: statusColor }} />
                      )}
                      <div>
                        {pr.point.section && (
                          <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                            {pr.point.section}
                          </div>
                        )}
                        <p className="m-0 text-base leading-relaxed">
                          <span className="font-semibold">Ý {idx + 1}:</span>{' '}
                          <RichText text={pr.point.text} />
                        </p>
                      </div>
                    </div>

                    <span
                      className="shrink-0 self-start rounded-md px-2.5 py-1 text-sm font-semibold tabular-nums"
                      style={{ backgroundColor: statusBg, color: statusColor }}
                    >
                      {statusLabel} ({Math.round(pr.score * 100)}%)
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 pl-7 text-sm">
                    {pr.matchedKeywords.length > 0 && (
                      <div style={{ color: 'var(--ok)' }}>
                        Đã nêu: {pr.matchedKeywords.join(', ')}
                      </div>
                    )}
                    {pr.missingKeywords.length > 0 && (
                      <div style={{ color: 'var(--err)' }}>
                        Cần bổ sung: {pr.missingKeywords.join(', ')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Optional Gemini AI Deep Feedback */}
      {currentAi?.error && (
        <div
          className="rounded-xl border p-4 text-sm"
          style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)', color: 'var(--err)' }}
        >
          {currentAi.error}
        </div>
      )}

      {currentAi?.data && (
        <section className="surface-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Sparkles className="h-5 w-5" style={{ color: 'var(--accent)' }} />
              Đánh giá chuyên sâu từ Gemini AI
            </h2>
            <span className="text-base font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
              {currentAi.data.estimatedPoints.toFixed(2)} / {currentQ.maxPoints.toFixed(2)}đ
            </span>
          </div>

          <p className="text-base">{currentAi.data.feedback}</p>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="surface-subtle p-4">
              <div className="mb-1.5 text-sm font-semibold" style={{ color: 'var(--ok)' }}>
                Điểm làm tốt (Đầy đủ: {currentAi.data.completenessPct}%)
              </div>
              <ul className="m-0 list-disc space-y-1 pl-5 text-sm">
                {currentAi.data.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="surface-subtle p-4">
              <div className="mb-1.5 text-sm font-semibold" style={{ color: 'var(--err)' }}>
                Điểm còn thiếu / cần chỉnh (Chính xác: {currentAi.data.accuracyPct}%)
              </div>
              <ul className="m-0 list-disc space-y-1 pl-5 text-sm">
                {currentAi.data.missingIdeas.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          {currentAi.data.suggestion && (
            <div className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Gợi ý nâng điểm:
              </span>{' '}
              {currentAi.data.suggestion}
            </div>
          )}
        </section>
      )}

      {/* Model answer panel */}
      <AnimatePresence initial={false}>
        {showModelAnswer && (
          <motion.div
            key="model-answer"
            initial={{ height: 0, opacity: 0, y: -6 }}
            animate={{ height: 'auto', opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <section className="surface-card p-5">
              <h2 className="mb-3 text-xl font-bold">Hướng dẫn trả lời đầy đủ</h2>
              <div className="text-base leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                <RichText text={currentQ.modelAnswer} preserveNewlines />
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
