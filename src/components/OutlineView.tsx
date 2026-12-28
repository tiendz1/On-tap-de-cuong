import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Eye, EyeOff, FileCheck2, FileText, Search, StickyNote } from 'lucide-react';
import type { StudyDeck } from '../types';
import { T3_CARD_SPRING, T3_VIEW_TRANSITION } from '../utils/motion';
import type { OutlineSection } from '../utils/router';
import { sfx } from '../utils/sfx';
import { QuestionImage } from './QuestionImage';
import { RichText } from './RichText';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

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
  initialSection?: OutlineSection;
  onSectionChange?: (section: OutlineSection) => void;
  onUpdateUserNotes: (notes: string) => void;
}

export function OutlineView({
  deck,
  initialSection = 'questions',
  onSectionChange,
  onUpdateUserNotes,
}: OutlineViewProps) {
  const [hideAnswers, setHideAnswers] = useState(false);
  const [pdfMenuOpen, setPdfMenuOpen] = useState(false);
  const pdfMenuRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState<OutlineSection>(initialSection);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (!pdfMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (pdfMenuRef.current && !pdfMenuRef.current.contains(e.target as Node)) {
        setPdfMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setPdfMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [pdfMenuOpen]);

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
      <div className="flex flex-col gap-3 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Đề cương</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Câu hỏi, tóm tắt và ghi chú.
          </p>
        </div>

        <div className="no-scrollbar w-fit max-w-full shrink-0 overflow-x-auto pb-0.5">
          <SlidingSegmentedControl
            value={activeSection}
            onChange={(next) => {
              sfx.select();
              setActiveSection(next);
              onSectionChange?.(next);
            }}
            size="sm"
            options={[
              { value: 'questions', label: 'Câu hỏi' },
              { value: 'summary', label: 'Tóm tắt' },
              { value: 'notes', label: 'Ghi chú riêng' },
            ]}
          />
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
      {activeSection === 'questions' && (
        <motion.div
          key="outline-questions"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={T3_VIEW_TRANSITION}
          className="space-y-5"
        >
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
                placeholder="Tìm từ khóa, khái niệm..."
                className="input-field w-full py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div ref={pdfMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setPdfMenuOpen((o) => !o);
                  }}
                  aria-haspopup="menu"
                  aria-expanded={pdfMenuOpen}
                  className="btn-secondary flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm"
                  title="Xuất đề cương sang PDF"
                >
                  <FileText className="h-4 w-4" />
                  <span>Xuất PDF</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      pdfMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {pdfMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={T3_CARD_SPRING}
                      style={{ transformOrigin: 'top right' }}
                      className="surface-popover absolute left-0 top-[calc(100%+6px)] z-30 w-48 overflow-hidden p-1.5 sm:left-auto sm:right-0"
                      role="menu"
                      aria-label="Chọn kiểu xuất PDF"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          sfx.click();
                          setPdfMenuOpen(false);
                          void import('../utils/pdfExporter').then((m) =>
                            m.exportDeckToPdf(deck, 'exam')
                          );
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-subtle)]"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <FileText className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                        <span>Không đáp án</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          sfx.click();
                          setPdfMenuOpen(false);
                          void import('../utils/pdfExporter').then((m) =>
                            m.exportDeckToPdf(deck, 'answer_key')
                          );
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-subtle)]"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <FileCheck2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                        <span>Có đáp án</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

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
          </div>

          {filteredMcq.length > 0 && (
            <section className="surface-card list-card-virtual p-5">
              <h2 className="mb-4 flex items-baseline gap-2 text-xl font-bold">
                <span>Phần I. Trắc nghiệm</span>
                <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {filteredMcq.length} câu
                </span>
              </h2>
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
                      <div className="mt-1.5 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2" style={{ color: 'var(--text-secondary)' }}>
                        {q.options.map((o) => (
                          <div key={o.key} className="min-w-0 break-words">
                            <span className="font-semibold">{o.key}.</span>{' '}
                            <RichText text={o.text} />
                          </div>
                        ))}
                      </div>
                      <div className="mt-2">
                        <span
                          tabIndex={hideAnswers ? 0 : undefined}
                          className={`spoiler-answer inline-block max-w-full px-1.5 py-0.5 text-sm font-semibold ${hideAnswers ? 'spoiler-hidden' : '-mx-1.5'}`}
                          style={{ ['--spoiler-color' as string]: 'var(--accent)' }}
                        >
                          Đáp án: {q.correctKey}. <RichText text={ans?.text} />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {filteredTf.length > 0 && (
            <section className="surface-card list-card-virtual p-5">
              <h2 className="mb-4 flex items-baseline gap-2 text-xl font-bold">
                <span>Phần II. Đúng / Sai</span>
                <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {filteredTf.length} câu
                </span>
              </h2>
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
                            tabIndex={hideAnswers ? 0 : undefined}
                            className={`spoiler-answer w-[4.5rem] shrink-0 whitespace-nowrap px-2 py-0.5 text-center font-semibold ${hideAnswers ? 'spoiler-hidden' : ''}`}
                            style={{ ['--spoiler-color' as string]: s.isTrue ? 'var(--ok)' : 'var(--err)' }}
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
            <section className="surface-card list-card-virtual p-5">
              <h2 className="mb-4 flex items-baseline gap-2 text-xl font-bold">
                <span>Phần III. Trả lời ngắn</span>
                <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {filteredSa.length} câu
                </span>
              </h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredSa.map((q) => (
                  <div key={q.id} className="py-3 first:pt-0 last:pb-0" style={{ borderColor: 'var(--border)' }}>
                    <div className="text-base font-medium">
                      <span className="font-bold">Câu {q.number}.</span>{' '}
                      <RichText text={q.prompt} preserveNewlines />
                    </div>
                    <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                    <div className="mt-1">
                      <span
                        tabIndex={hideAnswers ? 0 : undefined}
                        className={`spoiler-answer inline-block max-w-full px-1.5 py-0.5 text-sm font-semibold ${hideAnswers ? 'spoiler-hidden' : '-mx-1.5'}`}
                        style={{ ['--spoiler-color' as string]: 'var(--accent)' }}
                      >
                        Đáp án: <RichText text={q.acceptedAnswers.join(' / ')} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {filteredEssay.length > 0 && (
            <section className="surface-card list-card-virtual p-5">
              <h2 className="mb-4 flex items-baseline gap-2 text-xl font-bold">
                <span>Phần IV. Tự luận</span>
                <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {filteredEssay.length} câu
                </span>
              </h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {filteredEssay.map((q) => (
                  <div key={q.id} className="py-4 first:pt-0 last:pb-0" style={{ borderColor: 'var(--border)' }}>
                    <div className="mb-2 text-base font-bold">
                      Câu {q.number}. <RichText text={q.prompt} />
                    </div>
                    <QuestionImage src={q.imageUrl} caption={q.imageCaption} />
                    <div>
                      <span
                        tabIndex={hideAnswers ? 0 : undefined}
                        className={`spoiler-answer inline-block max-w-full px-1.5 py-0.5 text-base leading-relaxed ${hideAnswers ? 'spoiler-hidden' : '-mx-1.5'}`}
                        style={{ ['--spoiler-color' as string]: 'var(--text-secondary)' }}
                      >
                        <RichText text={q.modelAnswer} preserveNewlines />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </motion.div>
      )}

      {activeSection === 'summary' && (
        <motion.section
          key="outline-summary"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={T3_VIEW_TRANSITION}
          className="surface-card p-6"
        >
          <h2 className="mb-3 text-xl font-bold">Hệ thống hóa kiến thức trọng tâm</h2>
          {deck.summaryNotes ? (
            <SummaryNotesRenderer notes={deck.summaryNotes} />
          ) : (
            <p className="text-base" style={{ color: 'var(--text-secondary)' }}>
              Bộ đề này chưa có trang tóm tắt riêng. Bạn có thể chuyển sang tab Ghi chú riêng để tự tổng hợp.
            </p>
          )}
        </motion.section>
      )}

      {activeSection === 'notes' && (
        <motion.section
          key="outline-notes"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={T3_VIEW_TRANSITION}
          className="surface-card p-6"
        >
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
        </motion.section>
      )}
      </AnimatePresence>
    </div>
  );
}
