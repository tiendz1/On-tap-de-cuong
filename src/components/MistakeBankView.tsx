import { useEffect, useState } from 'react';
import { CheckCircle2, Shuffle, Trash2 } from 'lucide-react';
import type { DeckProgress, StudyDeck, StudyTab } from '../types';
import { sfx } from '../utils/sfx';
import {
  shuffleEssayQuestions,
  shuffleMcqQuestions,
  shuffleShortAnswerQuestions,
  shuffleTrueFalseQuestions,
} from '../utils/shuffle';
import { RichText } from './RichText';

interface MistakeBankViewProps {
  deck: StudyDeck;
  progress: DeckProgress;
  onRemoveMistake: (questionId: string) => void;
  onClearAll: () => void;
  onNavigate: (tab: StudyTab) => void;
}

export function MistakeBankView({
  deck,
  progress,
  onRemoveMistake,
  onClearAll,
  onNavigate,
}: MistakeBankViewProps) {
  const mistakeSet = new Set(progress.mistakeIds);

  const baseWrongMcq = deck.mcq.filter((q) => mistakeSet.has(q.id));
  const baseWrongTf = deck.trueFalse.filter((q) => mistakeSet.has(q.id));
  const baseWrongSa = deck.shortAnswer.filter((q) => mistakeSet.has(q.id));
  const baseWrongEssay = deck.essay.filter((q) => mistakeSet.has(q.id));

  const [shuffleTick, setShuffleTick] = useState(0);
  const [shuffledData, setShuffledData] = useState<{
    mcq: typeof baseWrongMcq;
    tf: typeof baseWrongTf;
    sa: typeof baseWrongSa;
    essay: typeof baseWrongEssay;
  } | null>(null);

  useEffect(() => {
    setShuffledData(null);
  }, [deck.id, progress.mistakeIds]);

  const wrongMcq = shuffledData ? shuffledData.mcq : baseWrongMcq;
  const wrongTf = shuffledData ? shuffledData.tf : baseWrongTf;
  const wrongSa = shuffledData ? shuffledData.sa : baseWrongSa;
  const wrongEssay = shuffledData ? shuffledData.essay : baseWrongEssay;

  const total = wrongMcq.length + wrongTf.length + wrongSa.length + wrongEssay.length;

  function handleShuffleMistakes() {
    sfx.flip();
    setShuffledData({
      mcq: shuffleMcqQuestions(baseWrongMcq),
      tf: shuffleTrueFalseQuestions(baseWrongTf),
      sa: shuffleShortAnswerQuestions(baseWrongSa),
      essay: shuffleEssayQuestions(baseWrongEssay),
    });
    setShuffleTick((t) => t + 1);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Sổ tay câu sai & điểm yếu</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Tự động ghi lại những câu làm sai hoặc bài tự luận dưới 70% để tập trung ôn dứt điểm.
          </p>
        </div>

        {total > 0 && (
          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={handleShuffleMistakes}
              className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-sm"
              style={
                shuffledData
                  ? { borderColor: 'var(--accent)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }
                  : undefined
              }
            >
              <Shuffle key={shuffleTick} className={`h-4 w-4 ${shuffleTick > 0 ? 'animate-shuffle-spin' : ''}`} />
              Trộn câu sai
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-sm"
            >
              <Trash2 className="h-4 w-4" />
              Xóa toàn bộ sổ sai
            </button>
          </div>
        )}
      </div>

      {total === 0 ? (
        <div className="surface-card p-10 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10" style={{ color: 'var(--ok)' }} />
          <h2 className="text-xl font-bold">Sổ tay câu sai đang trống</h2>
          <p className="mt-1 text-base" style={{ color: 'var(--text-secondary)' }}>
            Mỗi khi bạn trả lời sai ở Trắc nghiệm, Đúng/Sai, Trả lời ngắn hoặc Tự luận, câu hỏi sẽ tự động xuất hiện ở đây.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {wrongMcq.length > 0 && (
            <section className="surface-card overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
                <h2 className="text-lg font-bold">Trắc nghiệm ({wrongMcq.length} câu)</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('mcq')}
                  className="text-sm font-semibold hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  Luyện lại phần này
                </button>
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {wrongMcq.map((q) => {
                  const ans = q.options.find((o) => o.key === q.correctKey);
                  return (
                    <div key={q.id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-start" style={{ borderColor: 'var(--border)' }}>
                      <div>
                        <div className="text-base font-medium">
                          <span className="font-bold">Câu {q.number}.</span>{' '}
                          <RichText text={q.prompt} />
                        </div>
                        <div className="mt-1.5 text-sm font-semibold" style={{ color: 'var(--ok)' }}>
                          Đáp án đúng: {q.correctKey}. <RichText text={ans?.text} />
                        </div>
                        {q.explanation && (
                          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                            <RichText text={q.explanation} />
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveMistake(q.id)}
                        className="btn-secondary shrink-0 px-3 py-1.5 text-sm"
                      >
                        Đã thuộc
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {wrongTf.length > 0 && (
            <section className="surface-card overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
                <h2 className="text-lg font-bold">Đúng / Sai ({wrongTf.length} câu)</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('true_false')}
                  className="text-sm font-semibold hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  Luyện lại phần này
                </button>
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {wrongTf.map((q) => (
                  <div key={q.id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-start" style={{ borderColor: 'var(--border)' }}>
                    <div className="space-y-1.5">
                      <div className="text-base font-bold">
                        Câu {q.number}. <RichText text={q.prompt} />
                      </div>
                      {q.statements.map((s) => (
                        <div key={s.key} className="text-sm">
                          <span className="font-semibold">{s.key})</span>{' '}
                          <RichText text={s.text} />{' '}
                          <span className="font-bold" style={{ color: s.isTrue ? 'var(--ok)' : 'var(--err)' }}>
                            ({s.isTrue ? 'Đúng' : 'Sai'})
                          </span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveMistake(q.id)}
                      className="btn-secondary shrink-0 px-3 py-1.5 text-sm"
                    >
                      Đã thuộc
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {wrongSa.length > 0 && (
            <section className="surface-card overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
                <h2 className="text-lg font-bold">Trả lời ngắn ({wrongSa.length} câu)</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('short_answer')}
                  className="text-sm font-semibold hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  Luyện lại phần này
                </button>
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {wrongSa.map((q) => (
                  <div key={q.id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-start" style={{ borderColor: 'var(--border)' }}>
                    <div>
                      <div className="text-base font-medium">
                        <span className="font-bold">Câu {q.number}.</span>{' '}
                        <RichText text={q.prompt} preserveNewlines />
                      </div>
                      <div className="mt-1 text-sm font-semibold" style={{ color: 'var(--ok)' }}>
                        Đáp án: <RichText text={q.acceptedAnswers.join(' / ')} />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveMistake(q.id)}
                      className="btn-secondary shrink-0 px-3 py-1.5 text-sm"
                    >
                      Đã thuộc
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {wrongEssay.length > 0 && (
            <section className="surface-card overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
                <h2 className="text-lg font-bold">Tự luận dưới 70% ({wrongEssay.length} câu)</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('essay')}
                  className="text-sm font-semibold hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  Viết lại phần này
                </button>
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {wrongEssay.map((q) => (
                  <div key={q.id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-start" style={{ borderColor: 'var(--border)' }}>
                    <div>
                      <div className="text-base font-bold">
                        Câu {q.number}. <RichText text={q.prompt} />
                      </div>
                      <div className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        Số ý trọng tâm cần đủ: {q.ideaPoints.length} ý.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveMistake(q.id)}
                      className="btn-secondary shrink-0 px-3 py-1.5 text-sm"
                    >
                      Đã thuộc
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
