import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Shuffle, Trash2 } from 'lucide-react';
import type { DeckProgress, StudyDeck, StudyTab } from '../types';
import { T3_CARD_SPRING } from '../utils/motion';
import { sfx } from '../utils/sfx';
import {
  shuffleEssayQuestions,
  shuffleMcqQuestions,
  shuffleShortAnswerQuestions,
  shuffleTrueFalseQuestions,
} from '../utils/shuffle';
import { IconTooltipButton } from './IconTooltipButton';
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
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Câu làm sai</h1>
          {total > 0 && (
            <p className="mt-0.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {total} câu cần ôn lại
            </p>
          )}
        </div>

        {total > 0 && (
          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={onClearAll}
              className="btn-secondary flex h-[34px] items-center gap-1.5 px-3 text-sm"
            >
              <Trash2 className="h-4 w-4" />
              <span>Xóa tất cả</span>
            </button>
            <IconTooltipButton
              tooltip="Trộn câu sai"
              active={Boolean(shuffledData)}
              onClick={handleShuffleMistakes}
            >
              <Shuffle className="h-4 w-4" />
            </IconTooltipButton>
          </div>
        )}
      </div>

      {total === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={T3_CARD_SPRING}
          className="surface-card p-10 text-center"
        >
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10" style={{ color: 'var(--ok)' }} />
          <h2 className="text-xl font-bold">Chưa có câu làm sai</h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Câu trả lời sai sẽ tự lưu tại đây.
          </p>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {wrongMcq.length > 0 && (
            <section className="surface-card list-card-virtual overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
                <h2 className="flex items-baseline gap-2 text-lg font-bold">
                  <span>Trắc nghiệm</span>
                  <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {wrongMcq.length} câu
                  </span>
                </h2>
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
            <section className="surface-card list-card-virtual overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
                <h2 className="flex items-baseline gap-2 text-lg font-bold">
                  <span>Đúng / Sai</span>
                  <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {wrongTf.length} câu
                  </span>
                </h2>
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
            <section className="surface-card list-card-virtual overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
                <h2 className="flex items-baseline gap-2 text-lg font-bold">
                  <span>Trả lời ngắn</span>
                  <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {wrongSa.length} câu
                  </span>
                </h2>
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
            <section className="surface-card list-card-virtual overflow-hidden">
              <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
                <h2 className="flex items-baseline gap-2 text-lg font-bold">
                  <span>Tự luận dưới 70%</span>
                  <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {wrongEssay.length} câu
                  </span>
                </h2>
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
