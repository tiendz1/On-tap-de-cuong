import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type { DeckProgress, McqQuestion, OptionKey } from '../types';
import { shuffleMcqQuestions } from '../utils/shuffle';
import { CelebrationBurst } from './CelebrationBurst';
import { QuestionImage } from './QuestionImage';
import { RichText } from './RichText';

interface McqPracticeViewProps {
  questions: McqQuestion[];
  progress: DeckProgress;
  onRecordAttempt: (questionId: string, isCorrect: boolean, score: number) => void;
  onToggleFlag: (questionId: string) => void;
}

export function McqPracticeView({
  questions,
  progress,
  onRecordAttempt,
  onToggleFlag,
}: McqPracticeViewProps) {
  const [viewMode, setViewMode] = useState<'single' | 'list'>('single');
  const [workingQuestions, setWorkingQuestions] = useState<McqQuestion[]>(() => questions);
  const [isShuffled, setIsShuffled] = useState(false);
  const [index, setIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, OptionKey>>({});
  const [filterFlagged, setFilterFlagged] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    setWorkingQuestions(questions);
    setIsShuffled(false);
    setIndex(0);
    setSelectedMap({});
  }, [questions]);

  const orderedQuestions = useMemo(() => {
    let list = workingQuestions;
    if (filterFlagged) {
      list = list.filter((q) => progress.attempts[q.id]?.flagged);
    }
    return list;
  }, [workingQuestions, filterFlagged, progress.attempts]);

  const safeIndex = Math.min(index, Math.max(0, orderedQuestions.length - 1));
  const currentQ = orderedQuestions[safeIndex];

  function handleSelect(q: McqQuestion, key: OptionKey) {
    if (selectedMap[q.id]) return;
    setSelectedMap((prev) => ({ ...prev, [q.id]: key }));
    const ok = key === q.correctKey;
    if (ok) setBurstKey((k) => k + 1);
    onRecordAttempt(q.id, ok, ok ? 1 : 0);
  }

  function handleShuffle() {
    setWorkingQuestions(shuffleMcqQuestions(questions));
    setIsShuffled(true);
    setIndex(0);
    setSelectedMap({});
  }

  function handleResetSession() {
    setSelectedMap({});
    setIndex(0);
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
          Hãy tải file đề cương (.pdf, .docx, .txt) hoặc thêm câu hỏi mới ở mục Tải file & Quản lý đề.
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
      <div key={q.id} className="surface-card p-5 sm:p-6">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="text-sm font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
            Câu {q.number || displayIdx + 1}
            {q.topic ? ` · ${q.topic}` : ''}
          </div>
          <button
            type="button"
            onClick={() => onToggleFlag(q.id)}
            className="btn-secondary flex items-center gap-1.5 px-2.5 py-1 text-sm"
            style={
              isFlagged
                ? { borderColor: 'var(--warn)', color: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }
                : undefined
            }
          >
            <Flag className="h-3.5 w-3.5" />
            {isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}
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

            return (
              <button
                key={opt.key}
                type="button"
                disabled={Boolean(chosen)}
                onClick={() => handleSelect(q, opt.key)}
                className={`option-btn flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left text-base ${
                  chosen && isChosen && isAnswer
                    ? 'animate-answer-pop'
                    : chosen && isChosen && !isAnswer
                    ? 'animate-gentle-shake'
                    : ''
                }`}
                style={{
                  borderColor,
                  backgroundColor: bgColor,
                  color: textColor,
                  cursor: chosen ? 'default' : 'pointer',
                }}
              >
                <span className="mt-0.5 font-bold">{opt.key}.</span>
                <span className="flex-1">
                  <RichText text={opt.text} />
                </span>
                {chosen && isAnswer && (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--ok)' }} />
                )}
                {chosen && isChosen && !isAnswer && (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--err)' }} />
                )}
              </button>
            );
          })}
        </div>

        {chosen && (
          <div
            className="mt-4 rounded-lg border p-4 text-sm"
            style={{
              borderColor: chosen === q.correctKey ? 'var(--ok)' : 'var(--err)',
              backgroundColor: 'var(--bg-subtle)',
            }}
          >
            <div className="font-semibold">
              {chosen === q.correctKey
                ? `Chính xác! Đáp án đúng là ${q.correctKey}.`
                : `Chưa chính xác. Đáp án đúng là ${q.correctKey}.`}
              {chosen === q.correctKey && <CelebrationBurst triggerKey={burstKey} />}
            </div>
            {q.explanation && (
              <p className="mt-1 text-base" style={{ color: 'var(--text-secondary)' }}>
                <RichText text={q.explanation} />
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Trắc nghiệm nhiều lựa chọn</h1>
          <p className="mt-0.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            Phiên này: đã làm {sessionDone}/{questions.length} câu, đúng {sessionCorrect} câu
            {sessionDone > 0 ? ` (${Math.round((sessionCorrect / sessionDone) * 100)}%)` : ''}
            {viewMode === 'single' ? ' · Phím tắt: 1-4 chọn đáp án, Enter qua câu tiếp' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border p-0.5 text-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}>
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className="rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: viewMode === 'single' ? 'var(--accent-soft)' : 'transparent',
                color: viewMode === 'single' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Từng câu
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className="rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: viewMode === 'list' ? 'var(--accent-soft)' : 'transparent',
                color: viewMode === 'list' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Danh sách
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setFilterFlagged((f) => !f);
              setIndex(0);
            }}
            className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
            style={
              filterFlagged
                ? { borderColor: 'var(--warn)', color: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }
                : undefined
            }
          >
            <Flag className="h-4 w-4" />
            Chỉ câu đánh dấu
          </button>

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
            <Shuffle className="h-4 w-4" />
            Trộn câu & đáp án
          </button>

          <button
            type="button"
            onClick={handleResetSession}
            className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Làm lại
          </button>
        </div>
      </div>

      {orderedQuestions.length === 0 ? (
        <div className="surface-card p-8 text-center text-base" style={{ color: 'var(--text-secondary)' }}>
          Chưa có câu nào được đánh dấu. Bỏ bộ lọc để xem toàn bộ câu hỏi.
        </div>
      ) : viewMode === 'single' && currentQ ? (
        <div className="space-y-4">
          {renderQuestionCard(currentQ, safeIndex)}

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="btn-secondary flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              <ChevronLeft className="h-4 w-4" />
              Câu trước
            </button>
            <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {safeIndex + 1} / {orderedQuestions.length}
            </span>
            <button
              type="button"
              disabled={safeIndex >= orderedQuestions.length - 1}
              onClick={() => setIndex((i) => Math.min(orderedQuestions.length - 1, i + 1))}
              className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              Câu tiếp
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Quick jump palette */}
          <div className="surface-card p-4">
            <div className="mb-2.5 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              Điều hướng nhanh
            </div>
            <div className="flex flex-wrap gap-1.5">
              {orderedQuestions.map((q, idx) => {
                const ans = selectedMap[q.id];
                const isActive = idx === safeIndex;
                let bg = 'var(--bg-subtle)';
                let color = 'var(--text-primary)';
                if (ans) {
                  bg = ans === q.correctKey ? 'var(--ok-soft)' : 'var(--err-soft)';
                  color = ans === q.correctKey ? 'var(--ok)' : 'var(--err)';
                }
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setIndex(idx)}
                    className="h-8 w-9 rounded-md border text-sm font-semibold tabular-nums"
                    style={{
                      backgroundColor: bg,
                      color,
                      borderColor: isActive ? 'var(--accent)' : 'var(--border)',
                    }}
                  >
                    {q.number || idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orderedQuestions.map((q, idx) => renderQuestionCard(q, idx))}
        </div>
      )}
    </div>
  );
}
