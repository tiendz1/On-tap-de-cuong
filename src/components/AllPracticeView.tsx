import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Lightbulb,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type {
  DeckProgress,
  EssayQuestion,
  McqQuestion,
  OptionKey,
  QuestionKind,
  ShortAnswerQuestion,
  StatementKey,
  StudyDeck,
  TrueFalseQuestion,
} from '../types';
import {
  evaluateEssayAnswer,
  evaluateShortAnswer,
  type EssayEvaluationResult,
} from '../utils/essayGrader';
import { T3_EASE, T3_QUESTION_MOTION, T3_REVEAL_MOTION } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { shuffleArray, shuffleMcqOptions, shuffleTrueFalseStatements } from '../utils/shuffle';
import { calculateThptTrueFalseScore } from '../utils/srs';
import { CelebrationBurst } from './CelebrationBurst';
import { IconTooltipButton } from './IconTooltipButton';
import { QuestionImage } from './QuestionImage';
import { QuestionNavBar } from './QuestionNavBar';
import { RichText } from './RichText';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

type UnifiedQuestionItem =
  | { key: string; kind: 'mcq'; data: McqQuestion }
  | { key: string; kind: 'true_false'; data: TrueFalseQuestion }
  | { key: string; kind: 'short_answer'; data: ShortAnswerQuestion }
  | { key: string; kind: 'essay'; data: EssayQuestion };

const KIND_LABELS: Record<QuestionKind, string> = {
  mcq: 'Trắc nghiệm',
  true_false: 'Đúng / Sai',
  short_answer: 'Trả lời ngắn',
  essay: 'Tự luận',
};

interface AllPracticeViewProps {
  deck: StudyDeck;
  progress: DeckProgress;
  initialQuestionNumber?: number;
  onActiveQuestionChange?: (questionNumber: number) => void;
  onRecordAttempt: (
    kind: QuestionKind,
    questionId: string,
    isCorrect: boolean,
    score0to1: number
  ) => void;
  onToggleFlag: (kind: QuestionKind, questionId: string) => void;
}

function buildInitialItems(deck: StudyDeck): UnifiedQuestionItem[] {
  const items: UnifiedQuestionItem[] = [];
  for (const q of deck.mcq) {
    items.push({ key: `mcq-${q.id}`, kind: 'mcq', data: q });
  }
  for (const q of deck.trueFalse) {
    items.push({ key: `tf-${q.id}`, kind: 'true_false', data: q });
  }
  for (const q of deck.shortAnswer) {
    items.push({ key: `sa-${q.id}`, kind: 'short_answer', data: q });
  }
  for (const q of deck.essay) {
    items.push({ key: `essay-${q.id}`, kind: 'essay', data: q });
  }
  return items;
}

export function AllPracticeView({
  deck,
  progress,
  initialQuestionNumber,
  onActiveQuestionChange,
  onRecordAttempt,
  onToggleFlag,
}: AllPracticeViewProps) {
  const [workingItems, setWorkingItems] = useState<UnifiedQuestionItem[]>(() =>
    buildInitialItems(deck)
  );
  const [viewMode, setViewMode] = useState<'single' | 'list'>('single');
  const [filterFlagged, setFilterFlagged] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(0);
  const [index, setIndex] = useState(() => {
    const total =
      deck.mcq.length + deck.trueFalse.length + deck.shortAnswer.length + deck.essay.length;
    if (initialQuestionNumber && initialQuestionNumber >= 1 && initialQuestionNumber <= total) {
      return initialQuestionNumber - 1;
    }
    return 0;
  });

  // Per-question session states
  const [mcqSelected, setMcqSelected] = useState<Record<string, OptionKey>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<string, Partial<Record<StatementKey, boolean>>>>({});
  const [tfChecked, setTfChecked] = useState<Record<string, boolean>>({});
  const [saInputs, setSaInputs] = useState<Record<string, string>>({});
  const [saResults, setSaResults] = useState<Record<string, { checked: boolean; isCorrect: boolean }>>({});
  const [saShowHint, setSaShowHint] = useState<Record<string, boolean>>({});
  const [essayDrafts, setEssayDrafts] = useState<Record<string, string>>({});
  const [essayEvals, setEssayEvals] = useState<Record<string, EssayEvaluationResult>>({});
  const [essayShowHints, setEssayShowHints] = useState<Record<string, boolean>>({});
  const [essayShowModel, setEssayShowModel] = useState<Record<string, boolean>>({});

  // Celebration feedback
  const [streak, setStreak] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [burstId, setBurstId] = useState<string | null>(null);

  const syncedDeckIdRef = useRef<string>(deck.id);
  const syncedDeckRef = useRef<StudyDeck>(deck);

  // Reset cleanly only when switching to a different deck (skip redundant initial mount reset)
  useEffect(() => {
    if (syncedDeckIdRef.current === deck.id) return;
    const initial = buildInitialItems(deck);
    setWorkingItems(initial);
    setIsShuffled(false);
    setMcqSelected({});
    setTfAnswers({});
    setTfChecked({});
    setSaInputs({});
    setSaResults({});
    setSaShowHint({});
    setEssayDrafts({});
    setEssayEvals({});
    setEssayShowHints({});
    setEssayShowModel({});
    setStreak(0);
    setBurstId(null);

    if (initialQuestionNumber && initialQuestionNumber >= 1 && initialQuestionNumber <= initial.length) {
      setIndex(initialQuestionNumber - 1);
    } else {
      setIndex(0);
    }
    syncedDeckIdRef.current = deck.id;
    syncedDeckRef.current = deck;
  }, [deck.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep synced only if the same deck object actually changed
  useEffect(() => {
    if (syncedDeckIdRef.current === deck.id && syncedDeckRef.current !== deck && !isShuffled) {
      syncedDeckRef.current = deck;
      setWorkingItems(buildInitialItems(deck));
    }
  }, [deck, isShuffled]);

  const orderedItems = useMemo(() => {
    if (!filterFlagged) return workingItems;
    return workingItems.filter((item) => Boolean(progress.attempts[item.data.id]?.flagged));
  }, [workingItems, filterFlagged, progress.attempts]);

  const safeIndex = Math.min(index, Math.max(0, orderedItems.length - 1));
  const currentItem = orderedItems[safeIndex];

  useEffect(() => {
    if (viewMode === 'single' && currentItem && !filterFlagged && !isShuffled) {
      onActiveQuestionChange?.(safeIndex + 1);
    }
  }, [safeIndex, viewMode, currentItem, filterFlagged, isShuffled, onActiveQuestionChange]);

  function getItemStatus(item: UnifiedQuestionItem): 'idle' | 'correct' | 'wrong' {
    if (item.kind === 'mcq') {
      const chosen = mcqSelected[item.data.id];
      if (!chosen) return 'idle';
      return chosen === item.data.correctKey ? 'correct' : 'wrong';
    }
    if (item.kind === 'true_false') {
      if (!tfChecked[item.data.id]) return 'idle';
      const ans = tfAnswers[item.data.id] || {};
      return item.data.statements.every((s) => ans[s.key] === s.isTrue) ? 'correct' : 'wrong';
    }
    if (item.kind === 'short_answer') {
      const res = saResults[item.data.id];
      if (!res?.checked) return 'idle';
      return res.isCorrect ? 'correct' : 'wrong';
    }
    const ev = essayEvals[item.data.id];
    if (!ev) return 'idle';
    return ev.overallScorePct >= 70 ? 'correct' : 'wrong';
  }

  const sessionStats = useMemo(() => {
    let done = 0;
    let correct = 0;
    for (const item of workingItems) {
      const status = getItemStatus(item);
      if (status !== 'idle') {
        done += 1;
        if (status === 'correct') correct += 1;
      }
    }
    const total = workingItems.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, correct, pct };
  }, [workingItems, mcqSelected, tfChecked, tfAnswers, saResults, essayEvals]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleMcqSelect(q: McqQuestion, key: OptionKey) {
    if (mcqSelected[q.id]) return;
    const isCorrect = key === q.correctKey;
    setMcqSelected((prev) => ({ ...prev, [q.id]: key }));
    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBurstKey((k) => k + 1);
      setBurstId(`mcq-${q.id}-${key}`);
      sfx.correct(nextStreak);
    } else {
      setStreak(0);
      sfx.wrong();
    }
    onRecordAttempt('mcq', q.id, isCorrect, isCorrect ? 1 : 0);
  }

  function handleTfCheck(q: TrueFalseQuestion) {
    const ans = tfAnswers[q.id] || {};
    const rightCount = q.statements.filter((s) => ans[s.key] === s.isTrue).length;
    const score = calculateThptTrueFalseScore(rightCount);
    const isAllCorrect = rightCount === q.statements.length;
    setTfChecked((prev) => ({ ...prev, [q.id]: true }));
    if (isAllCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBurstKey((k) => k + 1);
      setBurstId(`tf-${q.id}`);
      sfx.correct(nextStreak);
    } else {
      setStreak(0);
      sfx.wrong();
    }
    onRecordAttempt('true_false', q.id, isAllCorrect, score);
  }

  function handleSaCheck(q: ShortAnswerQuestion, e: React.FormEvent) {
    e.preventDefault();
    const val = (saInputs[q.id] || '').trim();
    if (!val) return;
    const evalRes = evaluateShortAnswer(q.acceptedAnswers, val);
    setSaResults((prev) => ({
      ...prev,
      [q.id]: { checked: true, isCorrect: evalRes.isCorrect },
    }));
    if (evalRes.isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBurstKey((k) => k + 1);
      setBurstId(`sa-${q.id}`);
      sfx.correct(nextStreak);
    } else {
      setStreak(0);
      sfx.wrong();
    }
    onRecordAttempt('short_answer', q.id, evalRes.isCorrect, evalRes.isCorrect ? 1 : 0);
  }

  function handleEssayCheck(q: EssayQuestion) {
    const draft = essayDrafts[q.id] || '';
    const result = evaluateEssayAnswer(q, draft);
    setEssayEvals((prev) => ({ ...prev, [q.id]: result }));
    const isPass = result.overallScorePct >= 70;
    if (isPass) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBurstKey((k) => k + 1);
      setBurstId(`essay-${q.id}`);
      sfx.correct(nextStreak);
    } else {
      setStreak(0);
      sfx.select();
    }
    onRecordAttempt('essay', q.id, isPass, Math.max(0, Math.min(1, result.overallScorePct / 100)));
  }

  function handleShuffle() {
    sfx.flip();
    const shuffled = shuffleArray(buildInitialItems(deck)).map((item) => {
      if (item.kind === 'mcq') {
        return { ...item, data: shuffleMcqOptions(item.data) };
      }
      if (item.kind === 'true_false') {
        return { ...item, data: shuffleTrueFalseStatements(item.data) };
      }
      return item;
    });
    setWorkingItems(shuffled);
    setIsShuffled(true);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setMcqSelected({});
    setTfAnswers({});
    setTfChecked({});
    setSaResults({});
    setEssayEvals({});
    setStreak(0);
    setBurstId(null);
  }

  function handleUnshuffle() {
    sfx.click();
    setWorkingItems(buildInitialItems(deck));
    setIsShuffled(false);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setMcqSelected({});
    setTfAnswers({});
    setTfChecked({});
    setSaResults({});
    setEssayEvals({});
    setStreak(0);
    setBurstId(null);
  }

  function handleReset() {
    sfx.click();
    setWorkingItems(buildInitialItems(deck));
    setIsShuffled(false);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setMcqSelected({});
    setTfAnswers({});
    setTfChecked({});
    setSaInputs({});
    setSaResults({});
    setSaShowHint({});
    setEssayDrafts({});
    setEssayEvals({});
    setEssayShowHints({});
    setEssayShowModel({});
    setStreak(0);
    setBurstId(null);
  }

  // Keyboard shortcuts in single mode (1-4 for MCQ options, Enter to move next)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (viewMode !== 'single' || !currentItem) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (currentItem.kind === 'mcq' && !mcqSelected[currentItem.data.id]) {
        const keyMap: Record<string, OptionKey> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
        const mapped = keyMap[e.key];
        if (mapped && currentItem.data.options.some((o) => o.key === mapped)) {
          e.preventDefault();
          handleMcqSelect(currentItem.data, mapped);
          return;
        }
      }
      if (e.key === 'Enter' && getItemStatus(currentItem) !== 'idle') {
        if (safeIndex < orderedItems.length - 1) {
          e.preventDefault();
          sfx.click();
          setIndex((i) => Math.min(orderedItems.length - 1, i + 1));
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (workingItems.length === 0) {
    return (
      <div className="surface-card p-10 text-center">
        <h2 className="text-xl font-bold">Bộ đề này chưa có câu hỏi nào</h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Hãy thêm câu hỏi hoặc chọn một bộ đề khác từ danh sách bên trái.
        </p>
      </div>
    );
  }

  function renderUnifiedCard(item: UnifiedQuestionItem, displayIdx: number) {
    const isFlagged = Boolean(progress.attempts[item.data.id]?.flagged);

    return (
      <motion.div
        key={`${item.key}-${shuffleTick}`}
        {...(viewMode === 'single' ? T3_QUESTION_MOTION : {})}
        className={`surface-card p-5 sm:p-6${viewMode === 'list' ? ' list-card-virtual' : ''}`}
      >
        {/* Clean Things 3 Question Header */}
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold tabular-nums">
            <span style={{ color: 'var(--accent)' }}>
              Câu {displayIdx + 1} / {orderedItems.length}
            </span>
            <span
              className="rounded-md px-2 py-0.5 text-[11.5px] font-medium"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {KIND_LABELS[item.kind]}
            </span>
            {item.data.topic && (
              <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                · {item.data.topic}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.select();
              onToggleFlag(item.kind, item.data.id);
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

        {/* Prompt */}
        <p className="mb-4 text-base font-medium leading-relaxed">
          <RichText text={item.data.prompt} preserveNewlines={item.kind === 'short_answer'} />
        </p>
        <QuestionImage src={item.data.imageUrl} caption={item.data.imageCaption} />

        {/* === MCQ BODY === */}
        {item.kind === 'mcq' && (() => {
          const q = item.data;
          const chosen = mcqSelected[q.id];
          return (
            <>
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
                  const showBurst =
                    Boolean(chosen) &&
                    isChosen &&
                    isAnswer &&
                    burstId === `mcq-${q.id}-${opt.key}`;

                  return (
                    <motion.button
                      key={opt.key}
                      type="button"
                      disabled={Boolean(chosen)}
                      whileTap={chosen ? undefined : { scale: 0.99 }}
                      onClick={() => handleMcqSelect(q, opt.key)}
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
                          {showBurst && (
                            <CelebrationBurst
                              triggerKey={burstKey}
                              label={streak >= 3 ? `+1 · Chuỗi ${streak}` : '+1'}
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
            </>
          );
        })()}

        {/* === TRUE/FALSE BODY === */}
        {item.kind === 'true_false' && (() => {
          const q = item.data;
          const currentAns = tfAnswers[q.id] || {};
          const checked = Boolean(tfChecked[q.id]);
          const allSelected = q.statements.every((s) => typeof currentAns[s.key] === 'boolean');
          const rightCount = q.statements.filter((s) => currentAns[s.key] === s.isTrue).length;
          const thptScore = calculateThptTrueFalseScore(rightCount);

          return (
            <>
              {q.passage && (
                <blockquote
                  className="font-passage mb-5 rounded-lg border-l-4 px-5 py-4 text-base leading-relaxed"
                  style={{
                    borderColor: 'var(--accent)',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <p className="m-0">
                    <RichText text={q.passage} preserveNewlines />
                  </p>
                  {q.source && (
                    <footer className="mt-2 text-right text-sm italic" style={{ color: 'var(--text-secondary)' }}>
                      ({q.source})
                    </footer>
                  )}
                </blockquote>
              )}

              <div className="divide-y rounded-lg border" style={{ borderColor: 'var(--border)' }}>
                {q.statements.map((stmt) => {
                  const picked = currentAns[stmt.key];
                  const isRight = checked && picked === stmt.isTrue;
                  const isWrong = checked && picked !== stmt.isTrue;

                  return (
                    <div
                      key={stmt.key}
                      className={`p-4 ${isRight ? 'animate-correct-burst' : isWrong ? 'animate-wrong-thud' : ''}`}
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: isRight ? 'var(--ok-soft)' : isWrong ? 'var(--err-soft)' : 'transparent',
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
                            onChange={(v) => {
                              sfx.select();
                              setTfAnswers((prev) => ({
                                ...prev,
                                [q.id]: { ...prev[q.id], [stmt.key]: v === 'true' },
                              }));
                            }}
                            variant="accent"
                            size="sm"
                            disabled={checked}
                            options={[
                              { value: 'true', label: 'Đúng' },
                              { value: 'false', label: 'Sai' },
                            ]}
                          />
                          {checked &&
                            (isRight ? (
                              <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--ok)' }} />
                            ) : (
                              <XCircle className="h-5 w-5" style={{ color: 'var(--err)' }} />
                            ))}
                        </div>
                      </div>

                      <AnimatePresence initial={false}>
                        {checked && (
                          <motion.div
                            {...T3_REVEAL_MOTION}
                            className="mt-2 text-sm"
                            style={{ color: 'var(--text-secondary)' }}
                          >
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
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                {!checked ? (
                  <motion.button
                    type="button"
                    whileTap={!allSelected ? undefined : { scale: 0.975 }}
                    disabled={!allSelected}
                    onClick={() => handleTfCheck(q)}
                    className="btn-primary px-5 py-2 text-sm"
                  >
                    Chấm câu này
                  </motion.button>
                ) : (
                  <motion.div {...T3_REVEAL_MOTION} className="text-sm font-semibold tabular-nums sm:text-base">
                    Kết quả: đúng {rightCount}/{q.statements.length} ý · Điểm chuẩn:{' '}
                    <span style={{ color: 'var(--accent)' }}>{thptScore.toFixed(2)} / 1.00</span>
                    {rightCount === q.statements.length && burstId === `tf-${q.id}` && (
                      <CelebrationBurst triggerKey={burstKey} label="+1.00đ" />
                    )}
                  </motion.div>
                )}
              </div>
            </>
          );
        })()}

        {/* === SHORT ANSWER BODY === */}
        {item.kind === 'short_answer' && (() => {
          const q = item.data;
          const val = saInputs[q.id] || '';
          const res = saResults[q.id];
          const showHint = Boolean(saShowHint[q.id]);

          return (
            <>
              <form onSubmit={(e) => handleSaCheck(q, e)} className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => setSaInputs((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Nhập câu trả lời ngắn của bạn..."
                    className="input-field flex-1 px-4 py-2.5 text-base"
                    disabled={Boolean(res?.checked)}
                  />
                  {!res?.checked ? (
                    <motion.button
                      type="submit"
                      whileTap={!val.trim() ? undefined : { scale: 0.975 }}
                      disabled={!val.trim()}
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
                        setSaInputs((prev) => ({ ...prev, [q.id]: '' }));
                        setSaResults((prev) => {
                          const next = { ...prev };
                          delete next[q.id];
                          return next;
                        });
                      }}
                      className="btn-secondary flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Thử lại
                    </motion.button>
                  )}
                </div>

                {q.hint && !res?.checked && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        sfx.select();
                        setSaShowHint((prev) => ({ ...prev, [q.id]: !prev[q.id] }));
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
                          Gợi ý: <RichText text={q.hint} />
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </form>

              <AnimatePresence initial={false}>
                {res?.checked && (
                  <motion.div
                    {...T3_REVEAL_MOTION}
                    className={`mt-4 rounded-xl border-[1.5px] p-4 ${
                      res.isCorrect ? 'animate-correct-burst' : 'animate-wrong-thud'
                    }`}
                    style={{
                      borderColor: res.isCorrect ? 'var(--ok)' : 'var(--err)',
                      backgroundColor: res.isCorrect ? 'var(--ok-soft)' : 'var(--err-soft)',
                    }}
                  >
                    <div className="flex items-center gap-2 text-base font-semibold">
                      {res.isCorrect ? (
                        <>
                          <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--ok)' }} />
                          Chính xác!
                          {burstId === `sa-${q.id}` && <CelebrationBurst triggerKey={burstKey} label="+1" />}
                        </>
                      ) : (
                        <>
                          <XCircle className="h-5 w-5" style={{ color: 'var(--err)' }} />
                          Chưa khớp đáp án mẫu
                        </>
                      )}
                    </div>
                    <div className="mt-1.5 text-sm">
                      <span className="font-semibold">Đáp án chấp nhận: </span>
                      <RichText text={q.acceptedAnswers.join(' / ')} />
                    </div>
                    {q.explanation && (
                      <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        <RichText text={q.explanation} />
                      </p>
                    )}
                    {!res.isCorrect && (
                      <button
                        type="button"
                        onClick={() => {
                          sfx.correct(1);
                          setSaResults((prev) => ({ ...prev, [q.id]: { checked: true, isCorrect: true } }));
                          onRecordAttempt('short_answer', q.id, true, 1);
                        }}
                        className="btn-secondary mt-3 px-3 py-1.5 text-sm"
                      >
                        Câu trả lời của tôi đồng nghĩa (Đánh dấu đúng)
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          );
        })()}

        {/* === ESSAY BODY === */}
        {item.kind === 'essay' && (() => {
          const q = item.data;
          const draft = essayDrafts[q.id] || '';
          const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;
          const ev = essayEvals[q.id];
          const showHints = Boolean(essayShowHints[q.id]);
          const showModel = Boolean(essayShowModel[q.id]);

          return (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                <span>
                  Thang điểm {q.maxPoints} điểm · {q.ideaPoints.length} ý trọng tâm
                </span>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="mr-1">{wordCount} từ</span>
                  {q.ideaPoints.length > 0 && (
                    <IconTooltipButton
                      tooltip={showHints ? 'Ẩn gợi ý' : 'Gợi ý'}
                      active={showHints}
                      onClick={() => {
                        sfx.select();
                        setEssayShowHints((prev) => ({ ...prev, [q.id]: !prev[q.id] }));
                      }}
                    >
                      <Lightbulb className="h-4 w-4" />
                    </IconTooltipButton>
                  )}
                  {q.modelAnswer && (
                    <IconTooltipButton
                      tooltip={showModel ? 'Ẩn đáp án mẫu' : 'Đáp án mẫu'}
                      active={showModel}
                      onClick={() => {
                        sfx.select();
                        setEssayShowModel((prev) => ({ ...prev, [q.id]: !prev[q.id] }));
                      }}
                    >
                      {showModel ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </IconTooltipButton>
                  )}
                </div>
              </div>

              <AnimatePresence initial={false}>
                {showHints && (
                  <motion.div
                    key="essay-hints"
                    initial={{ height: 0, opacity: 0, y: -4 }}
                    animate={{ height: 'auto', opacity: 1, y: 0 }}
                    exit={{ height: 0, opacity: 0, y: -4 }}
                    transition={{ duration: 0.22, ease: T3_EASE }}
                    className="overflow-hidden"
                  >
                    <div className="surface-subtle p-3.5 text-sm">
                      <ul className="m-0 list-disc space-y-1 pl-5" style={{ color: 'var(--text-secondary)' }}>
                        {q.ideaPoints.map((pt, idx) => (
                          <li key={pt.id}>
                            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                              Ý {idx + 1}{pt.section ? ` (${pt.section})` : ''}:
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
                rows={6}
                value={draft}
                onChange={(e) => setEssayDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Trình bày câu trả lời của bạn tại đây..."
                className="input-field w-full resize-y p-3.5 text-base leading-relaxed"
              />

              <div className="flex flex-wrap items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={wordCount < 2 ? undefined : { scale: 0.975 }}
                  disabled={wordCount < 2}
                  onClick={() => handleEssayCheck(q)}
                  className="btn-primary px-4 py-2 text-sm"
                >
                  Chấm độ đầy đủ ý
                </motion.button>
              </div>

              <AnimatePresence initial={false}>
                {showModel && q.modelAnswer && (
                  <motion.div
                    key="essay-model"
                    initial={{ height: 0, opacity: 0, y: -4 }}
                    animate={{ height: 'auto', opacity: 1, y: 0 }}
                    exit={{ height: 0, opacity: 0, y: -4 }}
                    transition={{ duration: 0.24, ease: T3_EASE }}
                    className="overflow-hidden"
                  >
                    <div
                      className="rounded-lg border p-4 text-sm leading-relaxed"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <div className="mb-1 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                        Đáp án mẫu tham khảo
                      </div>
                      <RichText text={q.modelAnswer} preserveNewlines />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence initial={false}>
                {ev && (
                  <motion.div
                    {...T3_REVEAL_MOTION}
                    className="overflow-hidden rounded-xl border"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                      <div className="text-sm font-semibold">
                        Ước lượng điểm:{' '}
                        <span style={{ color: 'var(--accent)' }}>
                          {ev.estimatedPoints.toFixed(2)} / {ev.maxPoints}
                        </span>{' '}
                        <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          · {ev.overallScorePct}%
                        </span>
                        {ev.completenessPct >= 80 && burstId === `essay-${q.id}` && (
                          <CelebrationBurst triggerKey={burstKey} label="Đạt chuẩn!" />
                        )}
                      </div>
                      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Đủ {ev.coveredCount}/{q.ideaPoints.length} ý
                      </span>
                    </div>
                    <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                      {ev.pointResults.map((pr, idx) => (
                        <div key={pr.point.id} className="flex items-start gap-2 px-4 py-2.5 text-sm" style={{ borderColor: 'var(--border)' }}>
                          {pr.status === 'covered' ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--ok)' }} />
                          ) : pr.status === 'partial' ? (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--warn)' }} />
                          ) : (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--err)' }} />
                          )}
                          <div className="min-w-0 flex-1">
                            <div>
                              <span className="font-semibold">Ý {idx + 1}:</span> <RichText text={pr.point.text} />
                            </div>
                            {pr.missingKeywords.length > 0 && (
                              <div className="mt-0.5 text-xs" style={{ color: 'var(--err)' }}>
                                Cần bổ sung: {pr.missingKeywords.join(', ')}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })()}
      </motion.div>
    );
  }

  const navItems = useMemo(
    () =>
      orderedItems.map((item, idx) => ({
        id: item.key,
        label: idx + 1,
        status: getItemStatus(item),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orderedItems, mcqSelected, tfChecked, tfAnswers, saResults, essayEvals]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Làm cả đề</h1>
          <p className="mt-0.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {sessionStats.done}/{sessionStats.total}
            {sessionStats.done > 0 ? ` · Đúng ${sessionStats.correct}` : ''}
          </p>
        </div>

        {/* Thin session progress bar */}
        <div
          className="h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <motion.div
            className="h-full w-full origin-left rounded-full"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: sessionStats.pct / 100 }}
            transition={{ duration: 0.35, ease: T3_EASE }}
            style={{
              backgroundColor:
                sessionStats.pct === 100 && sessionStats.total > 0
                  ? 'var(--ok)'
                  : 'var(--accent)',
            }}
          />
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
              tooltip={isShuffled ? 'Giữ 1.5s về thứ tự gốc' : 'Trộn toàn bộ'}
              active={isShuffled}
              onClick={handleShuffle}
              onHold={isShuffled ? handleUnshuffle : undefined}
            >
              <Shuffle className="h-4 w-4" />
            </IconTooltipButton>

            <IconTooltipButton
              tooltip="Làm lại"
              onClick={handleReset}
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

      {orderedItems.length === 0 ? (
        <div className="surface-card p-8 text-center text-base" style={{ color: 'var(--text-secondary)' }}>
          Chưa có câu nào được đánh dấu. Bỏ bộ lọc để xem toàn bộ đề.
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'single' && currentItem ? (
            <motion.div
              key="mode-single"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: T3_EASE }}
              className="space-y-4"
            >
              <QuestionNavBar
                items={navItems}
                currentIndex={safeIndex}
                onSelectIndex={setIndex}
              />

              <AnimatePresence mode="wait" initial={false}>
                {renderUnifiedCard(currentItem, safeIndex)}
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
              {orderedItems.map((item, idx) => renderUnifiedCard(item, idx))}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
