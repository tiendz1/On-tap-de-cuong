import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AppSettings,
  OptionKey,
  StudyDeck,
} from '../types';
import { extractAutoKeywords } from '../utils/essayGrader';
import {
  generateDeckWithGemini,
  parseRawTextToDeck,
  parseUploadedFile,
} from '../utils/fileParser';

interface UploadManageViewProps {
  decks: StudyDeck[];
  activeDeck: StudyDeck;
  settings: AppSettings;
  onSelectDeck: (id: string) => void;
  onAddDeck: (deck: StudyDeck) => void;
  onUpdateActiveDeck: (deck: StudyDeck) => void;
  onDeleteDeck: (id: string) => void;
  onOpenSettings: () => void;
}

export function UploadManageView({
  decks,
  activeDeck,
  settings,
  onSelectDeck,
  onAddDeck,
  onUpdateActiveDeck,
  onDeleteDeck,
  onOpenSettings,
}: UploadManageViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [subTab, setSubTab] = useState<'upload' | 'paste' | 'edit'>('upload');

  // Quick Add Question states inside 'edit' subTab
  const [addKind, setAddKind] = useState<'mcq' | 'short_answer' | 'essay'>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctKey, setCorrectKey] = useState<OptionKey>('A');
  const [saAnswers, setSaAnswers] = useState('');
  const [essayModel, setEssayModel] = useState('');
  const [essayPts, setEssayPts] = useState(2);

  async function processFile(file: File) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setWarnings([]);
    try {
      const parsed = await parseUploadedFile(file);
      onAddDeck(parsed.deck);
      setWarnings(parsed.warnings);
      setStatusMsg(
        `Đã nạp thành công "${parsed.deck.title}": ${parsed.deck.mcq.length} câu Trắc nghiệm, ${parsed.deck.trueFalse.length} câu Đúng/Sai, ${parsed.deck.shortAnswer.length} câu Trả lời ngắn, ${parsed.deck.essay.length} câu Tự luận.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đọc file này.');
    } finally {
      setBusy(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }

  function handleParsePastedLocal() {
    if (!pasteText.trim()) return;
    setErrorMsg(null);
    setWarnings([]);
    const parsed = parseRawTextToDeck(pasteText, pasteTitle.trim() || 'Đề cương dán tay');
    onAddDeck(parsed.deck);
    setWarnings(parsed.warnings);
    setStatusMsg(
      `Đã phân tích "${parsed.deck.title}": ${parsed.deck.mcq.length} TN, ${parsed.deck.trueFalse.length} Đ-S, ${parsed.deck.shortAnswer.length} TLN, ${parsed.deck.essay.length} Tự luận.`
    );
    setPasteText('');
    setPasteTitle('');
  }

  async function handleParsePastedAi() {
    if (!settings.geminiApiKey) {
      onOpenSettings();
      return;
    }
    if (!pasteText.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setWarnings([]);
    try {
      const deck = await generateDeckWithGemini(
        settings.geminiApiKey,
        settings.geminiModel,
        pasteText,
        pasteTitle.trim() || 'Đề cương tạo bởi AI'
      );
      onAddDeck(deck);
      setStatusMsg(
        `Gemini AI đã biên soạn xong "${deck.title}": ${deck.mcq.length} TN, ${deck.trueFalse.length} Đ-S, ${deck.shortAnswer.length} TLN, ${deck.essay.length} Tự luận.`
      );
      setPasteText('');
      setPasteTitle('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi khi gọi Gemini AI.');
    } finally {
      setBusy(false);
    }
  }

  function handleExportDeck(deck: StudyDeck) {
    const blob = new Blob([JSON.stringify(deck, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deck.title.replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-') || 'de-cuong'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qPrompt.trim()) return;

    if (addKind === 'mcq') {
      const newMcq = {
        id: `custom-mcq-${Date.now()}`,
        number: activeDeck.mcq.length + 1,
        prompt: qPrompt.trim(),
        options: [
          { key: 'A' as OptionKey, text: optA.trim() || 'Phương án A' },
          { key: 'B' as OptionKey, text: optB.trim() || 'Phương án B' },
          { key: 'C' as OptionKey, text: optC.trim() || 'Phương án C' },
          { key: 'D' as OptionKey, text: optD.trim() || 'Phương án D' },
        ],
        correctKey,
      };
      onUpdateActiveDeck({
        ...activeDeck,
        mcq: [...activeDeck.mcq, newMcq],
        updatedAt: new Date().toISOString(),
      });
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
    } else if (addKind === 'short_answer') {
      const answers = saAnswers
        .split(/[;|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const newSa = {
        id: `custom-sa-${Date.now()}`,
        number: activeDeck.shortAnswer.length + 1,
        prompt: qPrompt.trim(),
        acceptedAnswers: answers.length > 0 ? answers : ['Đáp án'],
      };
      onUpdateActiveDeck({
        ...activeDeck,
        shortAnswer: [...activeDeck.shortAnswer, newSa],
        updatedAt: new Date().toISOString(),
      });
      setSaAnswers('');
    } else {
      const lines = essayModel
        .split(/\r?\n/)
        .map((l) => l.replace(/^[-•+*]\s*/, '').trim())
        .filter((l) => l.length >= 6);
      const ideaPoints = lines.map((line, i) => ({
        id: `custom-idea-${Date.now()}-${i}`,
        text: line,
        keywords: extractAutoKeywords(line),
        weight: 1,
      }));
      const newEssay = {
        id: `custom-es-${Date.now()}`,
        number: activeDeck.essay.length + 1,
        prompt: qPrompt.trim(),
        maxPoints: essayPts,
        modelAnswer: essayModel.trim(),
        ideaPoints,
      };
      onUpdateActiveDeck({
        ...activeDeck,
        essay: [...activeDeck.essay, newEssay],
        updatedAt: new Date().toISOString(),
      });
      setEssayModel('');
    }

    setQPrompt('');
    setStatusMsg('Đã thêm câu hỏi mới vào bộ đề hiện tại.');
  }

  function handleChangeMcqKey(qId: string, nextKey: OptionKey) {
    onUpdateActiveDeck({
      ...activeDeck,
      mcq: activeDeck.mcq.map((q) => (q.id === qId ? { ...q, correctKey: nextKey } : q)),
      updatedAt: new Date().toISOString(),
    });
  }

  function handleToggleTfStatement(qId: string, stmtKey: string) {
    onUpdateActiveDeck({
      ...activeDeck,
      trueFalse: activeDeck.trueFalse.map((q) =>
        q.id === qId
          ? {
              ...q,
              statements: q.statements.map((s) =>
                s.key === stmtKey ? { ...s, isTrue: !s.isTrue } : s
              ),
            }
          : q
      ),
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Tải file đề cương & Quản lý bộ đề</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Xử lý trực tiếp trên trình duyệt (không cần server): hỗ trợ .pdf, .docx, .txt, .md, .json và tự nhận diện đáp án in đậm.
          </p>
        </div>

        <div className="flex rounded-lg border p-0.5 text-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}>
          <button
            type="button"
            onClick={() => setSubTab('upload')}
            className="rounded-md px-3 py-1.5 font-medium"
            style={{
              backgroundColor: subTab === 'upload' ? 'var(--accent-soft)' : 'transparent',
              color: subTab === 'upload' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            Tải file lên
          </button>
          <button
            type="button"
            onClick={() => setSubTab('paste')}
            className="rounded-md px-3 py-1.5 font-medium"
            style={{
              backgroundColor: subTab === 'paste' ? 'var(--accent-soft)' : 'transparent',
              color: subTab === 'paste' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            Dán văn bản / AI
          </button>
          <button
            type="button"
            onClick={() => setSubTab('edit')}
            className="rounded-md px-3 py-1.5 font-medium"
            style={{
              backgroundColor: subTab === 'edit' ? 'var(--accent-soft)' : 'transparent',
              color: subTab === 'edit' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            Chỉnh sửa đề hiện tại
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className="flex items-start gap-2.5 rounded-xl border p-4 text-sm"
          style={{ borderColor: 'var(--ok)', backgroundColor: 'var(--ok-soft)' }}
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--ok)' }} />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          className="flex items-start gap-2.5 rounded-xl border p-4 text-sm"
          style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)', color: 'var(--err)' }}
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {warnings.length > 0 && (
        <div
          className="rounded-xl border p-4 text-sm"
          style={{ borderColor: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }}
        >
          <div className="mb-1 font-semibold" style={{ color: 'var(--warn)' }}>
            Lưu ý sau khi phân tích file ({warnings.length}):
          </div>
          <ul className="m-0 list-disc space-y-1 pl-5">
            {warnings.slice(0, 6).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {subTab === 'upload' && (
        <div className="space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="surface-card flex cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 py-12 text-center"
            style={{
              borderColor: dragging ? 'var(--accent)' : 'var(--border-strong)',
              backgroundColor: dragging ? 'var(--accent-soft)' : 'var(--bg-surface)',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            {busy ? (
              <Loader2 className="mb-3 h-10 w-10 animate-spin" style={{ color: 'var(--accent)' }} />
            ) : (
              <FileUp className="mb-3 h-10 w-10" style={{ color: 'var(--accent)' }} />
            )}
            <div className="text-lg font-bold">
              {busy ? 'Đang phân tích cấu trúc đề cương...' : 'Kéo thả file đề cương vào đây hoặc bấm để chọn file'}
            </div>
            <p className="mt-1.5 max-w-xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Hỗ trợ PDF, Word (.docx), Text (.txt), Markdown (.md) và file sao lưu (.json). Các đáp án được in đậm trong file Word/PDF (như <strong>A.</strong> hoặc <strong>a)</strong>) sẽ được tự động nhận diện.
            </p>
          </div>

          <section className="surface-card overflow-hidden">
            <div className="border-b px-5 py-4" style={{ borderColor: 'var(--border)' }}>
              <h2 className="text-xl font-bold">Thư viện bộ đề đã lưu ({decks.length})</h2>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {decks.map((d) => {
                const isActive = d.id === activeDeck.id;
                return (
                  <div
                    key={d.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-base font-semibold">
                        <FileText className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                        <span className="truncate">{d.title}</span>
                      </div>
                      <div className="mt-1 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                        {d.mcq.length} Trắc nghiệm · {d.trueFalse.length} Đúng/Sai · {d.shortAnswer.length} Trả lời ngắn ·{' '}
                        {d.essay.length} Tự luận · {d.flashcards.length} Flashcards
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectDeck(d.id)}
                          className="btn-primary px-3 py-1.5 text-sm"
                        >
                          Học bộ này
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleExportDeck(d)}
                        className="btn-secondary flex items-center gap-1 px-3 py-1.5 text-sm"
                        title="Tải file JSON để chia sẻ với bạn bè hoặc lưu lên GitHub"
                      >
                        <Download className="h-4 w-4" />
                        JSON
                      </button>
                      {decks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteDeck(d.id)}
                          className="btn-secondary p-1.5"
                          title="Xóa bộ đề này"
                        >
                          <Trash2 className="h-4 w-4" style={{ color: 'var(--err)' }} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {subTab === 'paste' && (
        <section className="surface-card space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-sm font-semibold">Tên bộ đề cương</label>
            <input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Ví dụ: Đề cương Địa lí 11 - Giữa kì I"
              className="input-field w-full px-3.5 py-2 text-base"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">Nội dung đề cương hoặc bài giảng</label>
            <textarea
              rows={11}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`Dán nội dung đề cương vào đây. Mẹo định dạng nhanh khi phân tích ngoại tuyến:\nPHẦN I. TRẮC NGHIỆM\nCâu 1. Nội dung câu hỏi...\n*A. Đáp án đúng đánh dấu sao hoặc **in đậm**\nB. Phương án nhiễu...\n\nPHẦN II. ĐÚNG SAI\nCâu 1. Đọc đoạn tư liệu...\na) Nhận định đúng (Đ)\nb) Nhận định sai (S)\n\nPHẦN III. TRẢ LỜI NGẮN\nCâu 1. Năm diễn ra sự kiện X?\nĐáp án: 1945\n\nPHẦN IV. TỰ LUẬN\nCâu 1. Phân tích ý nghĩa... (2 điểm)\n- Ý chính 1...\n- Ý chính 2...`}
              className="input-field w-full p-4 text-sm leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!pasteText.trim() || busy}
              onClick={handleParsePastedLocal}
              className="btn-primary px-5 py-2.5 text-sm"
            >
              Phân tích tự động (Ngoại tuyến)
            </button>
            <button
              type="button"
              disabled={!pasteText.trim() || busy}
              onClick={handleParsePastedAi}
              className="btn-secondary flex items-center gap-1.5 px-4 py-2.5 text-sm"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              )}
              {settings.geminiApiKey
                ? 'Biên soạn đủ 4 dạng bằng Gemini AI'
                : 'Dùng Gemini AI cho bài giảng tự do'}
            </button>
          </div>
        </section>
      )}

      {subTab === 'edit' && (
        <div className="space-y-6">
          {/* Quick add question */}
          <form onSubmit={handleAddQuestion} className="surface-card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Thêm câu hỏi vào "{activeDeck.title}"</h2>
              <div className="flex rounded-lg border p-0.5 text-sm" style={{ borderColor: 'var(--border)' }}>
                <button
                  type="button"
                  onClick={() => setAddKind('mcq')}
                  className="rounded px-3 py-1 font-medium"
                  style={{
                    backgroundColor: addKind === 'mcq' ? 'var(--accent-soft)' : 'transparent',
                    color: addKind === 'mcq' ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  Trắc nghiệm
                </button>
                <button
                  type="button"
                  onClick={() => setAddKind('short_answer')}
                  className="rounded px-3 py-1 font-medium"
                  style={{
                    backgroundColor: addKind === 'short_answer' ? 'var(--accent-soft)' : 'transparent',
                    color: addKind === 'short_answer' ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  Trả lời ngắn
                </button>
                <button
                  type="button"
                  onClick={() => setAddKind('essay')}
                  className="rounded px-3 py-1 font-medium"
                  style={{
                    backgroundColor: addKind === 'essay' ? 'var(--accent-soft)' : 'transparent',
                    color: addKind === 'essay' ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  Tự luận
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Nội dung câu hỏi</label>
              <textarea
                rows={2}
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                placeholder="Nhập câu hỏi..."
                className="input-field w-full p-3 text-sm"
              />
            </div>

            {addKind === 'mcq' && (
              <div className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Phương án A" className="input-field px-3 py-2 text-sm" />
                  <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Phương án B" className="input-field px-3 py-2 text-sm" />
                  <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Phương án C" className="input-field px-3 py-2 text-sm" />
                  <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Phương án D" className="input-field px-3 py-2 text-sm" />
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="font-medium">Đáp án đúng:</span>
                  {(['A', 'B', 'C', 'D'] as OptionKey[]).map((k) => (
                    <label key={k} className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="correctKey"
                        checked={correctKey === k}
                        onChange={() => setCorrectKey(k)}
                      />
                      {k}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {addKind === 'short_answer' && (
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Đáp án chấp nhận (ngăn cách nhiều biến thể bằng dấu chấm phẩy ;)
                </label>
                <input
                  value={saAnswers}
                  onChange={(e) => setSaAnswers(e.target.value)}
                  placeholder="Ví dụ: 1986 ; năm 1986 ; tháng 12/1986"
                  className="input-field w-full px-3 py-2 text-sm"
                />
              </div>
            )}

            {addKind === 'essay' && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Thang điểm</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="10"
                    value={essayPts}
                    onChange={(e) => setEssayPts(Number(e.target.value) || 2)}
                    className="input-field w-28 px-3 py-1.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Đáp án chuẩn (mỗi gạch đầu dòng sẽ tự động tách thành 1 ý chính để chấm)
                  </label>
                  <textarea
                    rows={5}
                    value={essayModel}
                    onChange={(e) => setEssayModel(e.target.value)}
                    placeholder={`- Ý chính 1...\n- Ý chính 2...\n- Ý chính 3...`}
                    className="input-field w-full p-3 text-sm"
                  />
                </div>
              </div>
            )}

            <button type="submit" disabled={!qPrompt.trim()} className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm">
              <Plus className="h-4 w-4" />
              Lưu câu hỏi vào đề
            </button>
          </form>

          {/* Fast answer key reviewer for uploaded files */}
          {activeDeck.mcq.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-3 text-xl font-bold">Rà soát nhanh đáp án Trắc nghiệm</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {activeDeck.mcq.map((q) => (
                  <div key={q.id} className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
                    <div className="truncate text-sm">
                      <span className="font-bold">Câu {q.number}.</span> {q.prompt}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {(['A', 'B', 'C', 'D'] as OptionKey[]).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleChangeMcqKey(q.id, k)}
                          className="h-7 w-8 rounded border text-sm font-semibold"
                          style={{
                            borderColor: q.correctKey === k ? 'var(--accent)' : 'var(--border)',
                            backgroundColor: q.correctKey === k ? 'var(--accent)' : 'transparent',
                            color: q.correctKey === k ? 'var(--accent-text)' : 'var(--text-secondary)',
                          }}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeDeck.trueFalse.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-3 text-xl font-bold">Rà soát nhanh đáp án Đúng / Sai</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {activeDeck.trueFalse.map((q) => (
                  <div key={q.id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
                    <div className="text-sm font-semibold">Câu {q.number}</div>
                    <div className="flex flex-wrap gap-2">
                      {q.statements.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => handleToggleTfStatement(q.id, s.key)}
                          className="rounded border px-2.5 py-1 text-sm font-semibold"
                          style={{
                            borderColor: s.isTrue ? 'var(--ok)' : 'var(--err)',
                            backgroundColor: s.isTrue ? 'var(--ok-soft)' : 'var(--err-soft)',
                            color: s.isTrue ? 'var(--ok)' : 'var(--err)',
                          }}
                        >
                          {s.key}) {s.isTrue ? 'Đúng' : 'Sai'}
                        </button>
                      ))}
                    </div>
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
