import { useMemo, useState } from 'react';
import { Eye, EyeOff, FileCheck2, FileText, Search, StickyNote } from 'lucide-react';
import type { StudyDeck } from '../types';
import { exportDeckToPdf } from '../utils/pdfExporter';
import { sfx } from '../utils/sfx';
import { QuestionImage } from './QuestionImage';
import { RichText } from './RichText';

function renderInlineEmphasis(line: string) {
  const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          <RichText text={tok.slice(2, -2)} />
        </strong>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={i}>
          <RichText text={tok.slice(1, -1)} />
        </em>
      );
    }
    return <RichText key={i} text={tok} />;
  });
}

function SummaryNotesRenderer({ notes }: { notes: string }) {
  const lines = notes.split('\n');
  return (
    <div className="max-w-[68ch] space-y-2 text-base leading-relaxed">
      {lines.map((raw, idx) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <div key={idx} className="h-2" />;
        const h3 = line.match(/^#{2,3}\s+(.+)$/);
        if (h3) {
          return (
            <h3
              key={idx}
              className="mt-4 pt-2 text-lg font-bold first:mt-0 first:pt-0"
              style={{ color: 'var(--text-primary)' }}
            >
              {renderInlineEmphasis(h3[1])}
            </h3>
          );
        }
        const subBullet = line.match(/^\s{2,}[+-]\s+(.+)$/);
        if (subBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-6 text-base" style={{ color: 'var(--text-secondary)' }}>
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: 'var(--text-muted)' }} />
              <span>{renderInlineEmphasis(subBullet[1])}</span>
            </div>
          );
        }
        const bullet = line.match(/^[-+•]\s+(.+)$/);
        if (bullet) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2 text-base">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
              <span>{renderInlineEmphasis(bullet[1])}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="m-0">
            {renderInlineEmphasis(line)}
          </p>
        );
      })}
    </div>
  );
}

interface OutlineViewProps {
  deck: StudyDeck;
  onUpdateUserNotes: (notes: string) => void;
}

export function OutlineView({ deck, onUpdateUserNotes }: OutlineViewProps) {
  const [hideAnswers, setHideAnswers] = useState(false);
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState<'summary' | 'questions' | 'notes'>('questions');

  const qLower = query.trim().toLowerCase();

  const filteredMcq = useMemo(() => {
    if (!qLower) return deck.mcq;
    return deck.mcq.filter(
      (q) =>
        q.prompt.toLowerCase().includes(qLower) ||
        q.options.some((o) => o.text.toLowerCase().includes(qLower))
    );
  }, [deck.mcq, qLower]);

  const filteredTf = useMemo(() => {
    if (!qLower) return deck.trueFalse;
    return deck.trueFalse.filter(
      (q) =>
        q.passage.toLowerCase().includes(qLower) ||
        q.statements.some((s) => s.text.toLowerCase().includes(qLower))
    );
  }, [deck.trueFalse, qLower]);

  const filteredSa = useMemo(() => {
    if (!qLower) return deck.shortAnswer;
    return deck.shortAnswer.filter(
      (q) =>
        q.prompt.toLowerCase().includes(qLower) ||
        q.acceptedAnswers.some((a) => a.toLowerCase().includes(qLower))
    );
  }, [deck.shortAnswer, qLower]);

  const filteredEssay = useMemo(() => {
    if (!qLower) return deck.essay;
    return deck.essay.filter(
      (q) =>
        q.prompt.toLowerCase().includes(qLower) ||
        q.modelAnswer.toLowerCase().includes(qLower)
    );
  }, [deck.essay, qLower]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Tài liệu đề cương & Ghi chú</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Đọc tổng hợp toàn bộ kiến thức, bật "Che đáp án" để tự nhẩm lại hoặc ghi chú điểm cần nhớ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border p-0.5 text-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}>
            <button
              type="button"
              onClick={() => {
                sfx.select();
                setActiveSection('questions');
              }}
              className="tf-toggle-btn rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: activeSection === 'questions' ? 'var(--accent-soft)' : 'transparent',
                color: activeSection === 'questions' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Toàn bộ câu hỏi
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.select();
                setActiveSection('summary');
              }}
              className="tf-toggle-btn rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: activeSection === 'summary' ? 'var(--accent-soft)' : 'transparent',
                color: activeSection === 'summary' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Tóm tắt kiến thức
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.select();
                setActiveSection('notes');
              }}
              className="tf-toggle-btn rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: activeSection === 'notes' ? 'var(--accent-soft)' : 'transparent',
                color: activeSection === 'notes' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Ghi chú riêng
            </button>
          </div>
        </div>
      </div>

      {activeSection === 'questions' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: 'var(--text-secondary)' }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm từ khóa, năm, khái niệm trong đề cương..."
                className="input-field w-full py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                sfx.click();
                exportDeckToPdf(deck, 'exam');
              }}
              className="btn-secondary flex items-center justify-center gap-1.5 px-3 py-2 text-sm"
              title="In hoặc lưu file PDF đề trắng không lộ đáp án"
            >
              <FileText className="h-4 w-4" />
              Xuất PDF đề
            </button>

            <button
              type="button"
              onClick={() => {
                sfx.click();
                exportDeckToPdf(deck, 'answer_key');
              }}
              className="btn-primary flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm"
              title="In hoặc lưu file PDF bảng đáp án & giải thích chi tiết"
            >
              <FileCheck2 className="h-4 w-4" />
              Xuất PDF đáp án
            </button>

            <button
              type="button"
              onClick={() => {
                sfx.toggle(!hideAnswers);
                setHideAnswers((h) => !h);
              }}
              className="btn-secondary flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm"
              style={
                hideAnswers
                  ? { borderColor: 'var(--accent)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }
                  : undefined
              }
            >
              {hideAnswers ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {hideAnswers ? 'Đang che đáp án' : 'Che đáp án'}
            </button>
          </div>

          {filteredMcq.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-4 text-xl font-bold">Phần I. Trắc nghiệm ({filteredMcq.length} câu)</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredMcq.map((q) => {
                  const ans = q.options.find((o) => o.key === q.correctKey);
                  return (
                    <div key={q.id} className="py-3.5 first:pt-0 last:pb-0" style={{ borderColor: 'var(--border)' }}>
                      <div className="text-base font-medium">
                        <span className="font-bold">Câu {q.number}.</span>{' '}
                        <RichText text={q.prompt} />
                      </div>
                      <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                      <div className="mt-1.5 grid gap-1 text-sm sm:grid-cols-2" style={{ color: 'var(--text-secondary)' }}>
                        {q.options.map((o) => (
                          <div key={o.key}>
                            <span className="font-semibold">{o.key}.</span>{' '}
                            <RichText text={o.text} />
                          </div>
                        ))}
                      </div>
                      <div
                        className={`mt-2 text-sm font-semibold ${hideAnswers ? 'spoiler-hidden' : ''}`}
                        style={{ color: 'var(--accent)' }}
                      >
                        Đáp án: {q.correctKey}. <RichText text={ans?.text} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {filteredTf.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-4 text-xl font-bold">Phần II. Đúng / Sai ({filteredTf.length} câu)</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredTf.map((q) => (
                  <div key={q.id} className="py-4 first:pt-0 last:pb-0" style={{ borderColor: 'var(--border)' }}>
                    <div className="mb-2 text-base font-bold">
                      Câu {q.number}. <RichText text={q.prompt} />
                    </div>
                    <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                    {q.passage && (
                      <p
                        className="font-passage mb-3 rounded-lg px-4 py-3 text-base"
                        style={{ backgroundColor: 'var(--bg-subtle)' }}
                      >
                        <RichText text={q.passage} preserveNewlines />
                      </p>
                    )}
                    <ul className="m-0 list-none space-y-1.5 p-0 text-base">
                      {q.statements.map((s) => (
                        <li key={s.key} className="flex items-start justify-between gap-3">
                          <span>
                            <span className="font-semibold">{s.key})</span>{' '}
                            <RichText text={s.text} />
                          </span>
                          <span
                            className={`shrink-0 font-semibold ${hideAnswers ? 'spoiler-hidden' : ''}`}
                            style={{ color: s.isTrue ? 'var(--ok)' : 'var(--err)' }}
                          >
                            {s.isTrue ? 'Đúng' : 'Sai'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {filteredSa.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-4 text-xl font-bold">Phần III. Trả lời ngắn ({filteredSa.length} câu)</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredSa.map((q) => (
                  <div key={q.id} className="py-3 first:pt-0 last:pb-0" style={{ borderColor: 'var(--border)' }}>
                    <div className="text-base font-medium">
                      <span className="font-bold">Câu {q.number}.</span>{' '}
                      <RichText text={q.prompt} preserveNewlines />
                    </div>
                    <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                    <div
                      className={`mt-1 text-sm font-semibold ${hideAnswers ? 'spoiler-hidden' : ''}`}
                      style={{ color: 'var(--accent)' }}
                    >
                      Đáp án: <RichText text={q.acceptedAnswers.join(' / ')} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {filteredEssay.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-4 text-xl font-bold">Phần IV. Tự luận ({filteredEssay.length} câu)</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredEssay.map((q) => (
                  <div key={q.id} className="py-4 first:pt-0 last:pb-0" style={{ borderColor: 'var(--border)' }}>
                    <div className="mb-2 text-base font-bold">
                      Câu {q.number}. <RichText text={q.prompt} />
                    </div>
                    <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                    <div
                      className={`text-base leading-relaxed ${hideAnswers ? 'spoiler-hidden' : ''}`}
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <RichText text={q.modelAnswer} preserveNewlines />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {activeSection === 'summary' && (
        <section className="surface-card p-6">
          <h2 className="mb-3 text-xl font-bold">Hệ thống hóa kiến thức trọng tâm</h2>
          {deck.summaryNotes ? (
            <SummaryNotesRenderer notes={deck.summaryNotes} />
          ) : (
            <p className="text-base" style={{ color: 'var(--text-secondary)' }}>
              Bộ đề này chưa có trang tóm tắt riêng. Bạn có thể chuyển sang tab Ghi chú riêng để tự tổng hợp.
            </p>
          )}
        </section>
      )}

      {activeSection === 'notes' && (
        <section className="surface-card p-6">
          <div className="mb-3 flex items-center gap-2">
            <StickyNote className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            <h2 className="text-xl font-bold">Ghi chú cá nhân (tự động lưu)</h2>
          </div>
          <p className="mb-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Ghi lại mẹo nhớ mốc năm, công thức hoặc các ý hay nhầm lẫn cho riêng bộ đề "{deck.title}".
          </p>
          <textarea
            rows={12}
            value={deck.userNotes || ''}
            onChange={(e) => onUpdateUserNotes(e.target.value)}
            placeholder="Ví dụ: Phân biệt 1922 (thành lập Liên Xô) và 1924 (Hiến pháp đầu tiên)..."
            className="input-field w-full p-4 text-base leading-relaxed"
          />
        </section>
      )}
    </div>
  );
}
