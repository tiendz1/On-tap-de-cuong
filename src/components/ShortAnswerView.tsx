import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { DeckProgress, ShortAnswerQuestion } from '../types';
import { evaluateShortAnswer } from '../utils/essayGrader';
import { CelebrationBurst } from './CelebrationBurst';
import { QuestionImage } from './QuestionImage';
import { RichText } from './RichText';

interface ShortAnswerViewProps {
  questions: ShortAnswerQuestion[];
  progress: DeckProgress;
  onRecordAttempt: (questionId: string, isCorrect: boolean, score: number) => void;
  onToggleFlag: (questionId: string) => void;
}

export function ShortAnswerView({
  questions,
  progress,
  onRecordAttempt,
  onToggleFlag,
}: ShortAnswerViewProps) {
  const [index, setIndex] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<{ checked: boolean; isCorrect: boolean } | null>(null);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    setIndex(0);
    setInputVal('');
    setShowHint(false);
    setResult(null);
  }, [questions]);

  if (questions.length === 0) {
    return (
      <div className="surface-card p-8 text-center">
        <h2 className="text-xl font-bold">Chưa có câu hỏi Trả lời ngắn</h2>
        <p className="mt-2 text-base" style={{ color: 'var(--text-secondary)' }}>
          Bạn có thể tải file có phần Trả lời ngắn hoặc thêm câu hỏi nhanh tại mục Tải file & Quản lý đề.
        </p>
      </div>
    );
  }

  const safeIndex = Math.min(index, questions.length - 1);
  const currentQ = questions[safeIndex];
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
    if (evalRes.isCorrect) setBurstKey((k) => k + 1);
    onRecordAttempt(currentQ.id, evalRes.isCorrect, evalRes.isCorrect ? 1 : 0);
  }

  function handleSelfConfirmCorrect() {
    setResult({ checked: true, isCorrect: true });
    onRecordAttempt(currentQ.id, true, 1);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Luyện tập Trả lời ngắn</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Hỗ trợ đối chiếu không phân biệt hoa thường, bỏ dấu tiếng Việt và các biến thể tương đương.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleFlag(currentQ.id)}
          className="btn-secondary flex items-center gap-1.5 self-start px-3 py-1.5 text-sm"
          style={
            isFlagged
              ? { borderColor: 'var(--warn)', color: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }
              : undefined
          }
        >
          <Flag className="h-4 w-4" />
          {isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}
        </button>
      </div>

      <div className="surface-card p-5 sm:p-6">
        <div className="mb-2 text-sm font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
          Câu {currentQ.number || safeIndex + 1} / {questions.length}
          {currentQ.topic ? ` · ${currentQ.topic}` : ''}
        </div>

        <p className="mb-4 text-base font-medium leading-relaxed">
          <RichText text={currentQ.prompt} />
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
              <button
                type="submit"
                disabled={!inputVal.trim()}
                className="btn-primary px-5 py-2.5 text-sm"
              >
                Kiểm tra
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setInputVal('');
                  setResult(null);
                }}
                className="btn-secondary flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Thử lại
              </button>
            )}
          </div>

          {currentQ.hint && !result?.checked && (
            <div>
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="flex items-center gap-1.5 text-sm font-medium"
                style={{ color: 'var(--accent)' }}
              >
                <Lightbulb className="h-4 w-4" />
                {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
              </button>
              {showHint && (
                <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Gợi ý: <RichText text={currentQ.hint} />
                </p>
              )}
            </div>
          )}
        </form>

        {result?.checked && (
          <div
            className={`mt-5 rounded-xl border p-4 ${
              result.isCorrect ? 'animate-answer-pop' : 'animate-gentle-shake'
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
                  <CelebrationBurst triggerKey={burstKey} />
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
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t pt-4" style={{ borderColor: 'var(--border)' }}>
          <button
            type="button"
            disabled={safeIndex === 0}
            onClick={() => goTo(safeIndex - 1)}
            className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-sm"
          >
            <ChevronLeft className="h-4 w-4" />
            Câu trước
          </button>
          <span className="text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {safeIndex + 1} / {questions.length}
          </span>
          <button
            type="button"
            disabled={safeIndex >= questions.length - 1}
            onClick={() => goTo(safeIndex + 1)}
            className="btn-primary flex items-center gap-1.5 px-3.5 py-2 text-sm"
          >
            Câu tiếp
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
