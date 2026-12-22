import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Play, RotateCcw, Send, Shuffle } from 'lucide-react';
import type {
  EssayQuestion,
  ExamRecord,
  McqQuestion,
  OptionKey,
  ShortAnswerQuestion,
  StatementKey,
  StudyDeck,
  TrueFalseQuestion,
} from '../types';
import { evaluateEssayAnswer, evaluateShortAnswer, type EssayEvaluationResult } from '../utils/essayGrader';
import { sfx } from '../utils/sfx';
import {
  shuffleEssayQuestions,
  shuffleMcqQuestions,
  shuffleShortAnswerQuestions,
  shuffleTrueFalseQuestions,
} from '../utils/shuffle';
import { calculateThptTrueFalseScore } from '../utils/srs';
import { QuestionImage } from './QuestionImage';
import { RichText } from './RichText';

interface ExamSimulatorViewProps {
  deck: StudyDeck;
  onSaveExamRecord: (record: ExamRecord) => void;
}

export function ExamSimulatorView({ deck, onSaveExamRecord }: ExamSimulatorViewProps) {
  const [stage, setStage] = useState<'setup' | 'running' | 'finished'>('setup');
  const [durationMin, setDurationMin] = useState(45);
  const [includeMcq, setIncludeMcq] = useState(deck.mcq.length > 0);
  const [includeTf, setIncludeTf] = useState(deck.trueFalse.length > 0);
  const [includeSa, setIncludeSa] = useState(deck.shortAnswer.length > 0);
  const [includeEssay, setIncludeEssay] = useState(deck.essay.length > 0);
  const [shuffleExam, setShuffleExam] = useState(true);

  const [examMcq, setExamMcq] = useState<McqQuestion[]>(() => deck.mcq);
  const [examTf, setExamTf] = useState<TrueFalseQuestion[]>(() => deck.trueFalse);
  const [examSa, setExamSa] = useState<ShortAnswerQuestion[]>(() => deck.shortAnswer);
  const [examEssay, setExamEssay] = useState<EssayQuestion[]>(() => deck.essay);

  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [startedAt, setStartedAt] = useState<number>(0);

  const [mcqAns, setMcqAns] = useState<Record<string, OptionKey>>({});
  const [tfAns, setTfAns] = useState<Record<string, Partial<Record<StatementKey, boolean>>>>({});
  const [saAns, setSaAns] = useState<Record<string, string>>({});
  const [essayAns, setEssayAns] = useState<Record<string, string>>({});

  const [report, setReport] = useState<{
    record: ExamRecord;
    essayDetails: Record<string, EssayEvaluationResult>;
  } | null>(null);

  useEffect(() => {
    setStage('setup');
    setIncludeMcq(deck.mcq.length > 0);
    setIncludeTf(deck.trueFalse.length > 0);
    setIncludeSa(deck.shortAnswer.length > 0);
    setIncludeEssay(deck.essay.length > 0);
  }, [deck.id, deck.mcq.length, deck.trueFalse.length, deck.shortAnswer.length, deck.essay.length]);

  useEffect(() => {
    if (stage !== 'running') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  });

  function handleStart() {
    sfx.flip();
    const nextMcq = (shuffleExam ? shuffleMcqQuestions(deck.mcq) : deck.mcq).map((q, idx) => ({
      ...q,
      number: idx + 1,
    }));
    const nextTf = (shuffleExam ? shuffleTrueFalseQuestions(deck.trueFalse) : deck.trueFalse).map(
      (q, idx) => ({ ...q, number: idx + 1 })
    );
    const nextSa = (shuffleExam ? shuffleShortAnswerQuestions(deck.shortAnswer) : deck.shortAnswer).map(
      (q, idx) => ({ ...q, number: idx + 1 })
    );
    const nextEssay = (shuffleExam ? shuffleEssayQuestions(deck.essay) : deck.essay).map((q, idx) => ({
      ...q,
      number: idx + 1,
    }));

    setExamMcq(nextMcq);
    setExamTf(nextTf);
    setExamSa(nextSa);
    setExamEssay(nextEssay);
    setMcqAns({});
    setTfAns({});
    setSaAns({});
    setEssayAns({});
    setReport(null);
    setSecondsLeft(durationMin * 60);
    setStartedAt(Date.now());
    setStage('running');
  }

  function handleSubmitExam() {
    const activeMcq = includeMcq ? examMcq : [];
    const activeTf = includeTf ? examTf : [];
    const activeSa = includeSa ? examSa : [];
    const activeEssay = includeEssay ? examEssay : [];

    // Scoring: MCQ 0.25 each, TF up to 1.0 each (THPT rule), SA 0.25 each, Essay maxPoints each
    let mcqScore = 0;
    const mcqMax = activeMcq.length * 0.25;
    for (const q of activeMcq) {
      if (mcqAns[q.id] === q.correctKey) mcqScore += 0.25;
    }

    let tfScore = 0;
    const tfMax = activeTf.length * 1.0;
    for (const q of activeTf) {
      const picked = tfAns[q.id] || {};
      const correctStmts = q.statements.filter((s) => picked[s.key] === s.isTrue).length;
      tfScore += calculateThptTrueFalseScore(correctStmts);
    }

    let saScore = 0;
    const saMax = activeSa.length * 0.25;
    for (const q of activeSa) {
      if (evaluateShortAnswer(q.acceptedAnswers, saAns[q.id] || '').isCorrect) {
        saScore += 0.25;
      }
    }

    let essayScore = 0;
    const essayMax = activeEssay.reduce((acc, q) => acc + q.maxPoints, 0);
    const essayDetails: Record<string, EssayEvaluationResult> = {};
    for (const q of activeEssay) {
      const ev = evaluateEssayAnswer(q, essayAns[q.id] || '');
      essayDetails[q.id] = ev;
      essayScore += ev.estimatedPoints;
    }

    const totalScore = mcqScore + tfScore + saScore + essayScore;
    const maxScore = mcqMax + tfMax + saMax + essayMax;
    const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));

    const record: ExamRecord = {
      id: `exam-${Date.now()}`,
      date: new Date().toISOString(),
      durationSec,
      score: Number(totalScore.toFixed(2)),
      maxScore: Number(maxScore.toFixed(2)),
      mcqScore: Number(mcqScore.toFixed(2)),
      tfScore: Number(tfScore.toFixed(2)),
      saScore: Number(saScore.toFixed(2)),
      essayScore: Number(essayScore.toFixed(2)),
    };

    onSaveExamRecord(record);
    setReport({ record, essayDetails });
    setStage('finished');
    sfx.complete();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const canStart =
    (includeMcq && deck.mcq.length > 0) ||
    (includeTf && deck.trueFalse.length > 0) ||
    (includeSa && deck.shortAnswer.length > 0) ||
    (includeEssay && deck.essay.length > 0);

  if (stage === 'setup') {
    return (
      <div className="space-y-5">
        <div className="border-b pb-4" style={{ borderColor: 'var(--border)' }}>
          <h1 className="text-2xl font-bold">Thi thử tổng hợp có bấm giờ</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Mô phỏng bài kiểm tra học kì đầy đủ các phần, chấm tự động Trắc nghiệm (0.25đ/câu), Đúng/Sai (thang THPT 0.1-0.25-0.5-1.0), Trả lời ngắn và Tự luận.
          </p>
        </div>

        <div className="surface-card max-w-2xl space-y-5 p-6">
          <div>
            <label className="mb-1.5 block text-sm font-semibold">Thời gian làm bài (phút)</label>
            <input
              type="number"
              min={5}
              max={180}
              value={durationMin}
              onChange={(e) => setDurationMin(Math.max(5, Number(e.target.value) || 45))}
              className="input-field w-36 px-3 py-2 text-base tabular-nums"
            />
          </div>

          <div className="space-y-2.5">
            <div className="text-sm font-semibold">Chọn các phần đưa vào bài thi</div>
            <label className="flex items-center gap-2.5 text-base">
              <input
                type="checkbox"
                checked={includeMcq}
                disabled={deck.mcq.length === 0}
                onChange={(e) => setIncludeMcq(e.target.checked)}
              />
              Phần I. Trắc nghiệm ({deck.mcq.length} câu · {(deck.mcq.length * 0.25).toFixed(2)}đ)
            </label>
            <label className="flex items-center gap-2.5 text-base">
              <input
                type="checkbox"
                checked={includeTf}
                disabled={deck.trueFalse.length === 0}
                onChange={(e) => setIncludeTf(e.target.checked)}
              />
              Phần II. Đúng / Sai ({deck.trueFalse.length} câu · {deck.trueFalse.length.toFixed(2)}đ)
            </label>
            <label className="flex items-center gap-2.5 text-base">
              <input
                type="checkbox"
                checked={includeSa}
                disabled={deck.shortAnswer.length === 0}
                onChange={(e) => setIncludeSa(e.target.checked)}
              />
              Phần III. Trả lời ngắn ({deck.shortAnswer.length} câu · {(deck.shortAnswer.length * 0.25).toFixed(2)}đ)
            </label>
            <label className="flex items-center gap-2.5 text-base">
              <input
                type="checkbox"
                checked={includeEssay}
                disabled={deck.essay.length === 0}
                onChange={(e) => setIncludeEssay(e.target.checked)}
              />
              Phần IV. Tự luận ({deck.essay.length} câu ·{' '}
              {deck.essay.reduce((acc, q) => acc + q.maxPoints, 0).toFixed(2)}đ)
            </label>
          </div>

          <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
            <label className="flex cursor-pointer items-center gap-2.5 text-base font-medium">
              <input
                type="checkbox"
                checked={shuffleExam}
                onChange={(e) => setShuffleExam(e.target.checked)}
              />
              <Shuffle className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>Trộn thứ tự câu hỏi và đảo vị trí đáp án / ý con (tất cả các phần)</span>
            </label>
          </div>

          <button
            type="button"
            disabled={!canStart}
            onClick={handleStart}
            className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm"
          >
            <Play className="h-4 w-4" />
            Bắt đầu tính giờ làm bài
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sticky Exam Status Bar — aligned cleanly to h-14 header */}
      <div
        className="surface-card sticky z-20 flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 shadow-sm"
        style={{ top: 'calc(3.65rem + env(safe-area-inset-top, 0px))' }}
      >
        <div className="flex items-center gap-3">
          <Clock className="h-5 w-5" style={{ color: secondsLeft < 300 ? 'var(--err)' : 'var(--accent)' }} />
          <span className="text-xl font-bold tabular-nums">
            {stage === 'running' ? `${mins}:${secs}` : 'Đã nộp bài'}
          </span>
        </div>

        {stage === 'running' ? (
          <button
            type="button"
            onClick={handleSubmitExam}
            className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
          >
            <Send className="h-4 w-4" />
            Nộp bài & Chấm điểm
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStage('setup')}
            className="btn-secondary flex items-center gap-1.5 px-4 py-2 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Thi lượt mới
          </button>
        )}
      </div>

      {/* Final Score Sheet */}
      {stage === 'finished' && report && (
        <section className="surface-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
            <div>
              <h2 className="text-xl font-bold">Bảng điểm bài thi thử</h2>
              <p className="mt-1 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                Hoàn thành trong {Math.floor(report.record.durationSec / 60)} phút{' '}
                {report.record.durationSec % 60} giây · Đã lưu vào lịch sử tổng quan.
              </p>
            </div>
            <div className="text-3xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
              {report.record.score.toFixed(2)} / {report.record.maxScore.toFixed(2)}đ
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="surface-subtle p-3.5">
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Trắc nghiệm</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">{report.record.mcqScore.toFixed(2)}đ</div>
            </div>
            <div className="surface-subtle p-3.5">
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Đúng / Sai</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">{report.record.tfScore.toFixed(2)}đ</div>
            </div>
            <div className="surface-subtle p-3.5">
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Trả lời ngắn</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">{report.record.saScore.toFixed(2)}đ</div>
            </div>
            <div className="surface-subtle p-3.5">
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Tự luận</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">{report.record.essayScore.toFixed(2)}đ</div>
            </div>
          </div>
        </section>
      )}

      {/* Section I: MCQ */}
      {includeMcq && examMcq.length > 0 && (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold">Phần I. Câu trắc nghiệm nhiều phương án lựa chọn</h2>
          <div className="space-y-5">
            {examMcq.map((q) => {
              const picked = mcqAns[q.id];
              return (
                <div key={q.id} className="border-b pb-4 last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                  <p className="mb-3 text-base font-medium">
                    <span className="font-bold">Câu {q.number}.</span>{' '}
                    <RichText text={q.prompt} />
                  </p>
                  <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((o) => {
                      const isPicked = picked === o.key;
                      const isRight = stage === 'finished' && o.key === q.correctKey;
                      const isWrongPicked = stage === 'finished' && isPicked && o.key !== q.correctKey;
                      return (
                        <button
                          key={o.key}
                          type="button"
                          disabled={stage === 'finished'}
                          onClick={() => {
                            sfx.select();
                            setMcqAns((p) => ({ ...p, [q.id]: o.key }));
                          }}
                          className="option-btn rounded-lg border-[1.5px] px-3.5 py-2.5 text-left text-sm"
                          style={{
                            borderColor: isRight
                              ? 'var(--ok)'
                              : isWrongPicked
                              ? 'var(--err)'
                              : isPicked
                              ? 'var(--accent)'
                              : 'var(--border)',
                            backgroundColor: isRight
                              ? 'var(--ok-soft)'
                              : isWrongPicked
                              ? 'var(--err-soft)'
                              : isPicked
                              ? 'var(--accent-soft)'
                              : 'var(--bg-surface)',
                          }}
                        >
                          <span className="font-bold">{o.key}.</span>{' '}
                          <RichText text={o.text} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section II: True / False */}
      {includeTf && examTf.length > 0 && (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold">Phần II. Câu trắc nghiệm Đúng / Sai</h2>
          <div className="space-y-6">
            {examTf.map((q) => (
              <div key={q.id} className="border-b pb-5 last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                <div className="mb-2 text-base font-bold">
                  Câu {q.number}. <RichText text={q.prompt} />
                </div>
                <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                {q.passage && (
                  <blockquote
                    className="font-passage mb-3 rounded-lg border-l-4 px-4 py-3 text-base"
                    style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <RichText text={q.passage} preserveNewlines />
                  </blockquote>
                )}
                <div className="space-y-2">
                  {q.statements.map((s) => {
                    const picked = tfAns[q.id]?.[s.key];
                    return (
                      <div
                        key={s.key}
                        className="flex flex-col justify-between gap-2 rounded-lg border p-3 sm:flex-row sm:items-center"
                        style={{
                          borderColor:
                            stage === 'finished'
                              ? picked === s.isTrue
                                ? 'var(--ok)'
                                : 'var(--err)'
                              : 'var(--border)',
                        }}
                      >
                        <div className="text-sm sm:text-base">
                          <span className="font-bold">{s.key})</span>{' '}
                          <RichText text={s.text} />
                          {stage === 'finished' && (
                            <span className="ml-2 text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                              [Đáp án: {s.isTrue ? 'Đúng' : 'Sai'}]
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 gap-1.5">
                          <button
                            type="button"
                            disabled={stage === 'finished'}
                            onClick={() => {
                              sfx.select();
                              setTfAns((p) => ({
                                ...p,
                                [q.id]: { ...(p[q.id] || {}), [s.key]: true },
                              }));
                            }}
                            className="tf-toggle-btn rounded border px-3 py-1 text-sm font-semibold"
                            style={{
                              borderColor: picked === true ? 'var(--accent)' : 'var(--border)',
                              backgroundColor: picked === true ? 'var(--accent)' : 'transparent',
                              color: picked === true ? 'var(--accent-text)' : 'var(--text-primary)',
                            }}
                          >
                            Đúng
                          </button>
                          <button
                            type="button"
                            disabled={stage === 'finished'}
                            onClick={() => {
                              sfx.select();
                              setTfAns((p) => ({
                                ...p,
                                [q.id]: { ...(p[q.id] || {}), [s.key]: false },
                              }));
                            }}
                            className="tf-toggle-btn rounded border px-3 py-1 text-sm font-semibold"
                            style={{
                              borderColor: picked === false ? 'var(--accent)' : 'var(--border)',
                              backgroundColor: picked === false ? 'var(--accent)' : 'transparent',
                              color: picked === false ? 'var(--accent-text)' : 'var(--text-primary)',
                            }}
                          >
                            Sai
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section III: Short Answer */}
      {includeSa && examSa.length > 0 && (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold">Phần III. Câu hỏi Trả lời ngắn</h2>
          <div className="space-y-4">
            {examSa.map((q) => {
              const val = saAns[q.id] || '';
              const ok =
                stage === 'finished' && evaluateShortAnswer(q.acceptedAnswers, val).isCorrect;
              return (
                <div key={q.id}>
                  <label className="mb-1.5 block text-base font-medium">
                    <span className="font-bold">Câu {q.number}.</span>{' '}
                    <RichText text={q.prompt} preserveNewlines />
                  </label>
                  <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                  <input
                    type="text"
                    disabled={stage === 'finished'}
                    value={val}
                    onChange={(e) => setSaAns((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Nhập đáp án ngắn..."
                    className="input-field w-full max-w-md px-3.5 py-2 text-base"
                  />
                  {stage === 'finished' && (
                    <div
                      className="mt-1 flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: ok ? 'var(--ok)' : 'var(--err)' }}
                    >
                      {ok && <CheckCircle2 className="h-4 w-4" />}
                      {ok ? 'Chính xác' : `Đáp án chuẩn: ${q.acceptedAnswers.join(' / ')}`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section IV: Essay */}
      {includeEssay && examEssay.length > 0 && (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold">Phần IV. Tự luận</h2>
          <div className="space-y-6">
            {examEssay.map((q) => {
              const ev = report?.essayDetails[q.id];
              return (
                <div key={q.id}>
                  <p className="mb-2 text-base font-semibold">
                    Câu {q.number}. <RichText text={q.prompt} />
                  </p>
                  <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                  <textarea
                    rows={6}
                    disabled={stage === 'finished'}
                    value={essayAns[q.id] || ''}
                    onChange={(e) => setEssayAns((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Trình bày câu trả lời tự luận của bạn..."
                    className="input-field w-full p-3.5 text-base leading-relaxed"
                  />
                  {stage === 'finished' && ev && (
                    <div className="surface-subtle mt-3 p-4 text-sm">
                      <div className="font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                        Đầy đủ ý: {ev.completenessPct}% · Chính xác: {ev.accuracyPct}% · Điểm ước tính:{' '}
                        {ev.estimatedPoints.toFixed(2)} / {q.maxPoints.toFixed(2)}đ
                      </div>
                      <p className="mt-1 mb-0" style={{ color: 'var(--text-secondary)' }}>
                        {ev.summaryFeedback}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
