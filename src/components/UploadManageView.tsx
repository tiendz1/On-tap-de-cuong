import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cloud,
  CloudUpload,
  Download,
  FileText,
  FileUp,
  ImagePlus,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppSettings, HomeworkItem, OptionKey, QuestionKind, StudyDeck } from '../types';
import type { AdminSubTab } from '../utils/router';
import {
  T3_CARD_SPRING,
  T3_PILL_SPRING,
  T3_REVEAL_MOTION,
  T3_VIEW_TRANSITION,
} from '../utils/motion';
import { HomeworkManageTab } from './HomeworkManageTab';
import { PdfImageCropper } from './PdfImageCropper';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';
import {
  autoFillMissingAnswersWithGemini,
  detectMissingAnswers,
  reformatTextForFilterWithGemini,
} from '../utils/autoSolver';
import { extractAutoKeywords } from '../utils/essayGrader';
import {
  extractAnnotatedTextFromFile,
  generateDeckWithGemini,
  parseRawTextToDeck,
} from '../utils/fileParser';

type BatchFileStatus = 'pending' | 'processing' | 'done' | 'error';

interface BatchFileItem {
  id: string;
  fileName: string;
  status: BatchFileStatus;
  detail?: string;
}

const SUPPORTED_EXTS = ['.pdf', '.docx', '.txt', '.md', '.json'];

function isSupportedFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return SUPPORTED_EXTS.some((ext) => lower.endsWith(ext));
}

interface UploadManageViewProps {
  decks: StudyDeck[];
  activeDeck: StudyDeck;
  homeworks: HomeworkItem[];
  settings: AppSettings;
  isCloudMode: boolean;
  initialSubTab?: AdminSubTab;
  onSubTabChange?: (subTab: AdminSubTab) => void;
  currentUser: User | null;
  isAdmin: boolean;
  checkingAdmin: boolean;
  onSelectDeck: (id: string) => void;
  onPublishNewDeck: (deck: StudyDeck) => Promise<void>;
  onSaveDeckChanges: (deck: StudyDeck) => Promise<void>;
  onDeleteDeck: (id: string) => Promise<void>;
  onSaveHomework: (item: HomeworkItem, isUpdate: boolean) => Promise<void>;
  onDeleteHomework: (id: string) => Promise<void>;
  onSeedSampleDeck: () => Promise<void>;
  onOpenSettings: () => void;
  onOpenAdminLogin: () => void;
  onGoToLibrary: () => void;
}

export function UploadManageView({
  decks,
  activeDeck,
  homeworks,
  settings,
  isCloudMode,
  initialSubTab = 'upload',
  onSubTabChange,
  currentUser,
  isAdmin,
  checkingAdmin,
  onSelectDeck,
  onPublishNewDeck,
  onSaveDeckChanges,
  onDeleteDeck,
  onSaveHomework,
  onDeleteHomework,
  onSeedSampleDeck,
  onOpenSettings,
  onOpenAdminLogin,
  onGoToLibrary,
}: UploadManageViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progressNote, setProgressNote] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [batchQueue, setBatchQueue] = useState<BatchFileItem[]>([]);
  const [autoSolveOnUpload, setAutoSolveOnUpload] = useState(true);
  const [aiReformatOnUpload, setAiReformatOnUpload] = useState(true);

  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [subTab, setSubTab] = useState<AdminSubTab>(initialSubTab);
  const lastDeckSubTabRef = useRef<'upload' | 'paste' | 'edit'>(
    initialSubTab === 'homework' ? 'upload' : initialSubTab
  );

  useEffect(() => {
    setSubTab(initialSubTab);
    if (initialSubTab !== 'homework') {
      lastDeckSubTabRef.current = initialSubTab;
    }
  }, [initialSubTab]);

  function handleChangeSubTab(next: AdminSubTab) {
    setSubTab(next);
    if (next !== 'homework') {
      lastDeckSubTabRef.current = next;
    }
    onSubTabChange?.(next);
  }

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

  // Image cropper modal target
  const [imageTarget, setImageTarget] = useState<{
    kind: QuestionKind;
    id: string;
    label: string;
    currentUrl?: string;
  } | null>(null);

  const missingInfo = useMemo(() => detectMissingAnswers(activeDeck), [activeDeck]);
  const canManage = !isCloudMode || isAdmin;

  // Strict Admin Gate when connected to Firebase Cloud
  if (isCloudMode && !isAdmin) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={T3_CARD_SPRING}
          className="surface-card p-6 text-center sm:p-8"
        >
          <div
            className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold">Khu vực quản trị</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {checkingAdmin
              ? 'Đang xác thực quyền...'
              : currentUser
              ? `${currentUser.email || currentUser.uid} chưa có quyền quản trị.`
              : 'Đăng nhập để tải lên hoặc chỉnh sửa đề cương.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.975 }}
              onClick={onOpenAdminLogin}
              className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm"
            >
              <ShieldCheck className="h-4 w-4" />
              {currentUser ? 'Đổi tài khoản' : 'Đăng nhập'}
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.975 }}
              onClick={onGoToLibrary}
              className="btn-secondary px-4 py-2.5 text-sm"
            >
              Về thư viện
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }

  async function finalizeAndPublish(
    parsedDeck: StudyDeck,
    parseWarnings: string[],
    options?: { silent?: boolean; prefix?: string }
  ): Promise<{ deck: StudyDeck; warnings: string[]; summary: string }> {
    const prefix = options?.prefix ? `${options.prefix} ` : '';
    let finalDeck = parsedDeck;
    const localWarnings = [...parseWarnings];
    const missing = detectMissingAnswers(parsedDeck);
    let autoSolvedNote = '';

    if (missing.totalMissing > 0 && autoSolveOnUpload && settings.geminiApiKey) {
      setProgressNote(
        `${prefix}Phát hiện ${missing.totalMissing} câu thiếu đáp án. Đang tự động tìm và điền đáp án bằng Gemini AI...`
      );
      try {
        const solved = await autoFillMissingAnswersWithGemini(
          parsedDeck,
          settings.geminiApiKey,
          settings.geminiModel,
          (msg) => setProgressNote(`${prefix}${msg}`),
          false
        );
        finalDeck = solved.deck;
        if (solved.solvedCount > 0) {
          autoSolvedNote = ` Đã tự động giải và điền đáp án cho ${solved.solvedCount} câu thiếu đáp án.`;
        }
        if (solved.partialError) {
          localWarnings.push(
            `Một phần câu còn lại chưa giải kịp do máy chủ AI bận: ${solved.partialError}`
          );
        }
      } catch (aiErr) {
        localWarnings.push(
          `Chưa tự động giải được bằng AI: ${
            aiErr instanceof Error ? aiErr.message : 'Lỗi kết nối Gemini.'
          }`
        );
      }
    } else if (missing.totalMissing > 0 && !settings.geminiApiKey) {
      localWarnings.unshift(
        `Phát hiện ${missing.totalMissing} câu chưa có đáp án. Hãy nhập Gemini API Key ở mục Cài đặt rồi bấm nút "Điền đáp án thiếu" bên dưới.`
      );
    }

    setProgressNote(
      `${prefix}${isCloudMode ? 'Đang lưu bộ đề lên Firebase Database...' : 'Đang lưu bộ đề...'}`
    );
    await onPublishNewDeck(finalDeck);

    const shortCounts = `${finalDeck.mcq.length} TN · ${finalDeck.trueFalse.length} Đ-S · ${finalDeck.shortAnswer.length} TLN · ${finalDeck.essay.length} Tự luận`;
    if (!options?.silent) {
      setWarnings(localWarnings);
      setStatusMsg(
        `Đã nạp${isCloudMode ? ' và đăng lên thư viện chung' : ''} "${finalDeck.title}": ${
          finalDeck.mcq.length
        } TN, ${finalDeck.trueFalse.length} Đ-S, ${finalDeck.shortAnswer.length} TLN, ${
          finalDeck.essay.length
        } Tự luận.${autoSolvedNote}`
      );
    }
    return {
      deck: finalDeck,
      warnings: localWarnings,
      summary: `${finalDeck.title} (${shortCounts})${autoSolvedNote}`,
    };
  }

  async function processSingleFile(file: File, index: number, total: number) {
    const prefix = total > 1 ? `[${index + 1}/${total} · ${file.name}]` : '';
    setProgressNote(`${prefix ? `${prefix} ` : ''}Đang đọc nội dung file...`);

    const extracted = await extractAnnotatedTextFromFile(file);
    if (extracted.kind === 'json') {
      return await finalizeAndPublish(extracted.deck, [], {
        silent: total > 1,
        prefix,
      });
    }

    let textToParse = extracted.annotatedText;
    let reformattedByAi = false;
    const preWarnings: string[] = [];

    if (aiReformatOnUpload && settings.geminiApiKey) {
      setProgressNote(
        `${prefix ? `${prefix} ` : ''}AI đang chuẩn hóa toàn bộ định dạng câu hỏi, đánh dấu đáp án cho bộ lọc đọc...`
      );
      try {
        textToParse = await reformatTextForFilterWithGemini(
          extracted.annotatedText,
          settings.geminiApiKey,
          settings.geminiModel,
          (msg) => setProgressNote(`${prefix ? `${prefix} ` : ''}${msg}`)
        );
        reformattedByAi = true;
      } catch (aiErr) {
        preWarnings.push(
          `AI chưa chuẩn hóa được form (${
            aiErr instanceof Error ? aiErr.message : 'Lỗi kết nối'
          }), hệ thống đã chuyển sang bộ lọc đọc trực tiếp.`
        );
      }
    }

    const parsed = parseRawTextToDeck(textToParse, file.name);
    // Preserve original raw text in summaryNotes so Admin can re-run AI reformat anytime
    if (!reformattedByAi) {
      parsed.deck.summaryNotes = extracted.annotatedText;
    }
    return await finalizeAndPublish(parsed.deck, [...preWarnings, ...parsed.warnings], {
      silent: total > 1,
      prefix,
    });
  }

  async function processFiles(incoming: File[]) {
    if (incoming.length === 0 || busy) return;

    const validFiles: File[] = [];
    const skippedNames: string[] = [];
    for (const f of incoming) {
      if (isSupportedFile(f)) {
        validFiles.push(f);
      } else {
        skippedNames.push(f.name);
      }
    }

    if (validFiles.length === 0) {
      setErrorMsg(
        `Không có file hợp lệ. Chỉ hỗ trợ định dạng: ${SUPPORTED_EXTS.join(', ')}.`
      );
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setWarnings([]);

    if (validFiles.length === 1) {
      setBatchQueue([]);
      try {
        const res = await processSingleFile(validFiles[0], 0, 1);
        if (skippedNames.length > 0) {
          setWarnings([
            ...res.warnings,
            `Đã bỏ qua ${skippedNames.length} file không hỗ trợ: ${skippedNames.join(', ')}`,
          ]);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể đọc hoặc lưu file này.');
      } finally {
        setBusy(false);
        setProgressNote(null);
      }
      return;
    }

    // Multi-file batch mode
    const initialQueue: BatchFileItem[] = validFiles.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${f.name}`,
      fileName: f.name,
      status: 'pending',
    }));
    setBatchQueue(initialQueue);

    const aggregatedWarnings: string[] = [];
    if (skippedNames.length > 0) {
      aggregatedWarnings.push(
        `Đã bỏ qua ${skippedNames.length} file không hỗ trợ: ${skippedNames.join(', ')}`
      );
    }

    let okCount = 0;
    let failCount = 0;

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      const itemId = initialQueue[i].id;
      setBatchQueue((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? { ...item, status: 'processing', detail: 'Đang xử lý, lưu...' }
            : item
        )
      );

      try {
        const result = await processSingleFile(file, i, validFiles.length);
        okCount++;
        for (const w of result.warnings) {
          aggregatedWarnings.push(`[${file.name}] ${w}`);
        }
        setBatchQueue((prev) =>
          prev.map((item) =>
            item.id === itemId
              ? { ...item, status: 'done', detail: result.summary }
              : item
          )
        );
      } catch (err) {
        failCount++;
        const msg = err instanceof Error ? err.message : 'Không thể đọc hoặc lưu file này.';
        setBatchQueue((prev) =>
          prev.map((item) =>
            item.id === itemId ? { ...item, status: 'error', detail: msg } : item
          )
        );
      }
    }

    setWarnings(aggregatedWarnings);
    if (okCount > 0) {
      setStatusMsg(
        `Hoàn tất tải hàng loạt: thành công ${okCount}/${validFiles.length} file${
          isCloudMode ? ' (đã đồng bộ lên thư viện chung Firebase)' : ''
        }${failCount > 0 ? `, lỗi ${failCount} file` : ''}.`
      );
    }
    if (failCount > 0 && okCount === 0) {
      setErrorMsg(`Tất cả ${failCount} file đều gặp lỗi khi tải lên. Xem chi tiết trong danh sách bên dưới.`);
    }
    setBusy(false);
    setProgressNote(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) processFiles(files);
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) processFiles(files);
  }

  async function handleParsePastedLocal() {
    if (!pasteText.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setWarnings([]);
    setProgressNote('Đang phân tích nội dung văn bản...');
    try {
      let textToParse = pasteText;
      if (aiReformatOnUpload && settings.geminiApiKey) {
        setProgressNote('AI đang chuẩn hóa định dạng, đánh dấu đáp án...');
        textToParse = await reformatTextForFilterWithGemini(
          pasteText,
          settings.geminiApiKey,
          settings.geminiModel,
          (msg) => setProgressNote(msg)
        );
      }
      const parsed = parseRawTextToDeck(textToParse, pasteTitle.trim() || 'Đề cương dán tay');
      await finalizeAndPublish(parsed.deck, [...parsed.warnings]);
      setPasteText('');
      setPasteTitle('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể phân tích hoặc lưu đề.');
    } finally {
      setBusy(false);
      setProgressNote(null);
    }
  }

  async function handleReformatActiveDeck() {
    if (!settings.geminiApiKey) {
      onOpenSettings();
      return;
    }
    const sourceRaw = activeDeck.summaryNotes?.trim();
    if (!sourceRaw) {
      setErrorMsg(
        'Bộ đề này chưa có văn bản gốc lưu kèm. Hãy tải lại file đề cương ở tab "Tải file lên" với tùy chọn AI chuẩn hóa đang bật.'
      );
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setWarnings([]);
    setProgressNote('AI đang chuẩn hóa lại form toàn bộ bộ đề và đánh lại đáp án...');
    try {
      const reformatted = await reformatTextForFilterWithGemini(
        sourceRaw,
        settings.geminiApiKey,
        settings.geminiModel,
        (msg) => setProgressNote(msg)
      );
      const parsed = parseRawTextToDeck(reformatted, activeDeck.title);
      const updated: StudyDeck = {
        ...activeDeck,
        mcq: parsed.deck.mcq,
        trueFalse: parsed.deck.trueFalse,
        shortAnswer: parsed.deck.shortAnswer,
        essay: parsed.deck.essay,
        flashcards: parsed.deck.flashcards,
        summaryNotes: reformatted,
        updatedAt: new Date().toISOString(),
      };
      setProgressNote(
        isCloudMode ? 'Đang cập nhật bộ đề đã chuẩn hóa lên Firebase Database...' : 'Đang lưu...'
      );
      await onSaveDeckChanges(updated);
      setStatusMsg(
        `Đã chuẩn hóa xong "${updated.title}": ${updated.mcq.length} TN, ${updated.trueFalse.length} Đ-S, ${updated.shortAnswer.length} TLN, ${updated.essay.length} Tự luận.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi khi AI chuẩn hóa lại bộ đề.');
    } finally {
      setBusy(false);
      setProgressNote(null);
    }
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
    setProgressNote('Gemini AI đang biên soạn bộ đề 4 dạng kèm đáp án đầy đủ...');
    try {
      const deck = await generateDeckWithGemini(
        settings.geminiApiKey,
        settings.geminiModel,
        pasteText,
        pasteTitle.trim() || 'Đề cương tạo bởi AI'
      );
      await onPublishNewDeck(deck);
      setStatusMsg(
        `Gemini AI đã biên soạn và lưu "${deck.title}": ${deck.mcq.length} TN, ${deck.trueFalse.length} Đ-S, ${deck.shortAnswer.length} TLN, ${deck.essay.length} Tự luận.`
      );
      setPasteText('');
      setPasteTitle('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi khi gọi Gemini AI.');
    } finally {
      setBusy(false);
      setProgressNote(null);
    }
  }

  async function handleAutoSolveActiveDeck(solveAll: boolean) {
    if (!settings.geminiApiKey) {
      onOpenSettings();
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setProgressNote('Đang khởi động trình tự động tìm và điền đáp án bằng Gemini AI...');
    try {
      const { deck: updated, solvedCount, partialError } = await autoFillMissingAnswersWithGemini(
        activeDeck,
        settings.geminiApiKey,
        settings.geminiModel,
        (msg) => setProgressNote(msg),
        solveAll
      );
      if (solvedCount === 0) {
        setStatusMsg('Bộ đề hiện tại đã có đầy đủ đáp án cho tất cả câu hỏi.');
      } else {
        setProgressNote(isCloudMode ? 'Đang cập nhật đáp án mới lên Firebase Database...' : 'Đang lưu đáp án mới...');
        await onSaveDeckChanges(updated);
        setStatusMsg(
          `Đã tự động giải và điền đáp án + giải thích cho ${solvedCount} câu trong "${updated.title}"${
            isCloudMode ? ' và đồng bộ lên Database chung.' : '.'
          }`
        );
        if (partialError) {
          setErrorMsg(
            `Đã lưu ${solvedCount} câu giải được trước khi bị gián đoạn. Chi tiết: ${partialError}`
          );
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi khi tự động giải đáp án bằng AI.');
    } finally {
      setBusy(false);
      setProgressNote(null);
    }
  }

  function handleExportDeck(deck: StudyDeck) {
    const blob = new Blob([JSON.stringify(deck, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${
      deck.title.replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-') || 'de-cuong'
    }.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qPrompt.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      let nextDeck: StudyDeck = activeDeck;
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
          needsAnswer: false,
        };
        nextDeck = {
          ...activeDeck,
          mcq: [...activeDeck.mcq, newMcq],
          updatedAt: new Date().toISOString(),
        };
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
          acceptedAnswers: answers.length > 0 ? answers : ['(Chưa có đáp án)'],
          needsAnswer: answers.length === 0,
        };
        nextDeck = {
          ...activeDeck,
          shortAnswer: [...activeDeck.shortAnswer, newSa],
          updatedAt: new Date().toISOString(),
        };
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
          needsAnswer: !essayModel.trim() || ideaPoints.length === 0,
        };
        nextDeck = {
          ...activeDeck,
          essay: [...activeDeck.essay, newEssay],
          updatedAt: new Date().toISOString(),
        };
        setEssayModel('');
      }

      await onSaveDeckChanges(nextDeck);
      setQPrompt('');
      setStatusMsg('Đã thêm câu hỏi mới và lưu cập nhật.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể lưu câu hỏi mới.');
    } finally {
      setBusy(false);
    }
  }

  async function handleChangeMcqKey(qId: string, nextKey: OptionKey) {
    try {
      await onSaveDeckChanges({
        ...activeDeck,
        mcq: activeDeck.mcq.map((q) =>
          q.id === qId ? { ...q, correctKey: nextKey, needsAnswer: false } : q
        ),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể cập nhật đáp án.');
    }
  }

  async function handleToggleTfStatement(qId: string, stmtKey: string) {
    try {
      await onSaveDeckChanges({
        ...activeDeck,
        trueFalse: activeDeck.trueFalse.map((q) =>
          q.id === qId
            ? {
                ...q,
                needsAnswer: false,
                statements: q.statements.map((s) =>
                  s.key === stmtKey ? { ...s, isTrue: !s.isTrue } : s
                ),
              }
            : q
        ),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể cập nhật đáp án.');
    }
  }

  async function handleSaveQuestionImage(
    kind: QuestionKind,
    qId: string,
    imageUrl: string | undefined,
    imageCaption?: string
  ) {
    const patch = <T extends { id: string; imageUrl?: string; imageCaption?: string }>(list: T[]) =>
      list.map((item) =>
        item.id === qId
          ? {
              ...item,
              imageUrl: imageUrl || undefined,
              imageCaption: imageUrl ? imageCaption : undefined,
            }
          : item
      );

    const updated: StudyDeck = {
      ...activeDeck,
      mcq: kind === 'mcq' ? patch(activeDeck.mcq) : activeDeck.mcq,
      trueFalse: kind === 'true_false' ? patch(activeDeck.trueFalse) : activeDeck.trueFalse,
      shortAnswer: kind === 'short_answer' ? patch(activeDeck.shortAnswer) : activeDeck.shortAnswer,
      essay: kind === 'essay' ? patch(activeDeck.essay) : activeDeck.essay,
      updatedAt: new Date().toISOString(),
    };

    await onSaveDeckChanges(updated);
    setStatusMsg(imageUrl ? 'Đã gắn ảnh minh họa vào câu hỏi và lưu cập nhật.' : 'Đã gỡ ảnh khỏi câu hỏi.');
  }

  async function handleDelete(deckId: string, title: string) {
    if (!window.confirm(`Xác nhận xóa bộ đề "${title}" khỏi thư viện?`)) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await onDeleteDeck(deckId);
      setStatusMsg(`Đã xóa bộ đề "${title}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể xóa bộ đề.');
    } finally {
      setBusy(false);
    }
  }

  const isHomeworkPage = subTab === 'homework';

  return (
    <div className="space-y-6">
      <div
        className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center"
        style={{ borderColor: 'var(--border)' }}
      >
        <div>
          <h1 className="text-2xl font-bold">Quản lý</h1>
          <p className="mt-0.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {isHomeworkPage ? `${homeworks.length} bài tập` : `${decks.length} đề cương`}
            {!isCloudMode ? ' · Lưu trên trình duyệt' : ''}
          </p>
        </div>

        <SlidingSegmentedControl<'decks' | 'homework'>
          size="sm"
          value={isHomeworkPage ? 'homework' : 'decks'}
          onChange={(section) =>
            handleChangeSubTab(section === 'homework' ? 'homework' : lastDeckSubTabRef.current)
          }
          options={[
            { value: 'decks', label: 'Đề cương' },
            { value: 'homework', label: 'Bài tập' },
          ]}
        />
      </div>

      {!isHomeworkPage && (
        <div
          className="inline-flex max-w-full rounded-lg border p-0.5 text-sm"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
          role="tablist"
          aria-label="Tác vụ quản lý đề"
        >
          {(
            [
              { id: 'upload', label: 'Tải file', tip: 'Tải đề cương từ file PDF, DOCX, TXT' },
              { id: 'paste', label: 'Dán văn bản', tip: 'Dán nội dung đề cương để tự bóc tách' },
              { id: 'edit', label: 'Chỉnh sửa', tip: 'Sửa câu hỏi, đáp án, ảnh và AI' },
            ] as Array<{ id: AdminSubTab; label: string; tip: string }>
          ).map((item) => {
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleChangeSubTab(item.id)}
                title={item.tip}
                className="relative cursor-pointer whitespace-nowrap rounded-md border-0 bg-transparent px-3 py-1.5 font-medium transition-colors"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="t3-admin-subtab-pill"
                    className="absolute inset-0 rounded-md"
                    style={{ backgroundColor: 'var(--accent-soft)' }}
                    transition={T3_PILL_SPRING}
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Auto-solve banner whenever active deck has missing answers */}
      <AnimatePresence initial={false}>
        {!isHomeworkPage && canManage && missingInfo.totalMissing > 0 && (
          <motion.div
            key="missing-banner"
            {...T3_REVEAL_MOTION}
            className="flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
            style={{ borderColor: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }}
          >
            <div className="flex items-start gap-2.5 text-sm">
              <Wand2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--warn)' }} />
              <div>
                <div className="font-semibold" style={{ color: 'var(--warn)' }}>
                  Thiếu {missingInfo.totalMissing} đáp án
                </div>
                <div className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {missingInfo.mcqMissing.length} TN · {missingInfo.tfMissing.length} Đ/S ·{' '}
                  {missingInfo.saMissing.length} TLN · {missingInfo.essayMissing.length} Tự luận
                </div>
              </div>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.975 }}
              disabled={busy}
              onClick={() => handleAutoSolveActiveDeck(false)}
              title={
                settings.geminiApiKey
                  ? `Tự động điền ${missingInfo.totalMissing} đáp án bằng AI`
                  : 'Nhập Gemini API Key trong Cài đặt'
              }
              className="btn-primary flex shrink-0 items-center gap-1.5 px-4 py-2 text-sm"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {settings.geminiApiKey ? 'Điền đáp án thiếu' : 'Cần Gemini Key'}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {progressNote && (
          <motion.div
            key="progress-banner"
            {...T3_REVEAL_MOTION}
            className="flex items-center gap-2.5 rounded-xl border p-4 text-sm font-medium"
            style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            <span>{progressNote}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {statusMsg && (
          <motion.div
            key="status-banner"
            {...T3_REVEAL_MOTION}
            className="flex items-start gap-2.5 rounded-xl border p-4 text-sm"
            style={{ borderColor: 'var(--ok)', backgroundColor: 'var(--ok-soft)' }}
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--ok)' }} />
            <span>{statusMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {errorMsg && (
          <motion.div
            key="error-banner"
            {...T3_REVEAL_MOTION}
            className="flex items-start gap-2.5 rounded-xl border p-4 text-sm"
            style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)', color: 'var(--err)' }}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {warnings.length > 0 && (
          <motion.div
            key="warnings-banner"
            {...T3_REVEAL_MOTION}
            className="rounded-xl border p-4 text-sm"
            style={{ borderColor: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }}
          >
            <div className="mb-1 flex items-baseline gap-2 font-semibold" style={{ color: 'var(--warn)' }}>
              <span>Lưu ý</span>
              <span className="text-xs font-medium tabular-nums opacity-75">{warnings.length}</span>
            </div>
            <ul className="m-0 list-disc space-y-1 pl-5">
              {warnings.slice(0, 6).map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
      {isHomeworkPage && (
        <motion.div
          key="admin-homework"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={T3_VIEW_TRANSITION}
        >
          <HomeworkManageTab
            homeworks={homeworks}
            decks={decks}
            isCloudMode={isCloudMode}
            canManage={canManage}
            onOpenAdminLogin={onOpenAdminLogin}
            onSaveHomework={onSaveHomework}
            onDeleteHomework={onDeleteHomework}
          />
        </motion.div>
      )}
      {subTab === 'upload' && (
        <motion.div
          key="admin-upload"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={T3_VIEW_TRANSITION}
          className="space-y-6"
        >
          <div className="surface-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <label
                className="flex cursor-pointer items-center gap-2.5 text-sm font-medium"
                title="Dùng AI tách dòng A/B/C/D, giữ nguyên văn 100%, tự đánh đáp án cho bộ lọc đọc"
              >
                <input
                  type="checkbox"
                  checked={aiReformatOnUpload}
                  onChange={(e) => setAiReformatOnUpload(e.target.checked)}
                />
                <span>Chuẩn hóa định dạng đề bằng AI</span>
              </label>
              <label
                className="flex cursor-pointer items-center gap-2.5 text-sm font-medium"
                title="Tự động dùng AI tìm, điền đáp án bổ sung nếu còn câu bị thiếu"
              >
                <input
                  type="checkbox"
                  checked={autoSolveOnUpload}
                  onChange={(e) => setAutoSolveOnUpload(e.target.checked)}
                />
                <span>Tự điền đáp án thiếu bằng AI</span>
              </label>
            </div>
            {!settings.geminiApiKey && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="btn-secondary shrink-0 px-3 py-1.5 text-sm"
              >
                Nhập Gemini API Key
              </button>
            )}
          </div>

          <div
            onDragEnter={(e) => {
              e.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDragging(false);
              }
            }}
            onDrop={handleDrop}
            onClick={() => !busy && fileInputRef.current?.click()}
            className="surface-card flex cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 py-12 text-center transition-[border-color,background-color,transform] duration-200"
            style={{
              borderColor: dragging ? 'var(--accent)' : 'var(--border-strong)',
              backgroundColor: dragging ? 'var(--accent-soft)' : 'var(--bg-surface)',
              transform: dragging ? 'scale(1.01)' : undefined,
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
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
              {busy
                ? 'Đang xử lý...'
                : dragging
                ? 'Thả file vào đây'
                : 'Kéo thả hoặc chọn file'}
            </div>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
              PDF, DOCX, TXT, MD, JSON
            </p>
          </div>

          {batchQueue.length > 0 && (
            <section className="surface-card overflow-hidden">
              <div
                className="flex items-center justify-between gap-3 border-b px-5 py-3.5"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2 text-sm font-bold tabular-nums">
                    <span>Tiến trình</span>
                    <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      {batchQueue.filter((i) => i.status === 'done' || i.status === 'error').length} / {batchQueue.length}
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-1.5 w-48 max-w-full overflow-hidden rounded-full sm:w-64"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.round(
                          (batchQueue.filter((i) => i.status === 'done' || i.status === 'error')
                            .length /
                            batchQueue.length) *
                            100
                        )}%`,
                      }}
                      transition={T3_CARD_SPRING}
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  </div>
                </div>
                {!busy && (
                  <button
                    type="button"
                    onClick={() => setBatchQueue([])}
                    className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-xs"
                  >
                    <X className="h-3.5 w-3.5" />
                    Đóng
                  </button>
                )}
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {batchQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 px-5 py-3 text-sm"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {item.status === 'processing' && (
                      <Loader2
                        className="mt-0.5 h-4 w-4 shrink-0 animate-spin"
                        style={{ color: 'var(--accent)' }}
                      />
                    )}
                    {item.status === 'done' && (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: 'var(--ok)' }}
                      />
                    )}
                    {item.status === 'error' && (
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: 'var(--err)' }}
                      />
                    )}
                    {item.status === 'pending' && (
                      <Clock
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{item.fileName}</div>
                      {item.detail && (
                        <div
                          className="mt-0.5 text-xs"
                          style={{
                            color:
                              item.status === 'error'
                                ? 'var(--err)'
                                : item.status === 'done'
                                ? 'var(--ok)'
                                : 'var(--text-secondary)',
                          }}
                        >
                          {item.detail}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="surface-card overflow-hidden">
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <h2 className="flex items-baseline gap-2 text-xl font-bold">
                <span>Kho đề</span>
                <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {decks.length}
                </span>
              </h2>
              {isCloudMode && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg(null);
                    try {
                      await onSeedSampleDeck();
                      setStatusMsg('Đã đẩy bộ đề mẫu Lịch sử 11 lên Firestore Database.');
                    } catch (err) {
                      setErrorMsg(err instanceof Error ? err.message : 'Không thể đẩy đề mẫu.');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
                >
                  <CloudUpload className="h-4 w-4" />
                  Đẩy đề mẫu lên Database
                </button>
              )}
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {decks.map((d) => {
                const isActive = d.id === activeDeck.id;
                const dMissing = detectMissingAnswers(d).totalMissing;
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
                        {isCloudMode ? (
                          <Cloud className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                        ) : (
                          <FileText className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                        )}
                        <span className="truncate">{d.title}</span>
                      </div>
                      <div className="mt-1 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                        {d.mcq.length} TN · {d.trueFalse.length} Đ-S · {d.shortAnswer.length} TLN ·{' '}
                        {d.essay.length} Tự luận · {d.flashcards.length} Flashcards
                        {dMissing > 0 && (
                          <span className="ml-2 font-semibold" style={{ color: 'var(--warn)' }}>
                            (Thiếu {dMissing} đáp án)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectDeck(d.id)}
                          className="btn-primary px-3 py-1.5 text-sm"
                        >
                          Chọn học
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleExportDeck(d)}
                        className="btn-secondary flex items-center gap-1 px-3 py-1.5 text-sm"
                        title="Tải file JSON sao lưu"
                      >
                        <Download className="h-4 w-4" />
                        JSON
                      </button>
                      {(isCloudMode || decks.length > 1) && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(d.id, d.title)}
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
        </motion.div>
      )}

      {subTab === 'paste' && (
        <motion.section
          key="admin-paste"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={T3_VIEW_TRANSITION}
          className="surface-card space-y-4 p-6"
        >
          <div>
            <label className="mb-1.5 block text-sm font-semibold">Tên bộ đề</label>
            <input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Ví dụ: Địa lí 11 - Giữa kì I"
              className="input-field w-full px-3.5 py-2 text-base"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">Nội dung đề cương</label>
            <textarea
              rows={11}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`PHẦN I. TRẮC NGHIỆM\nCâu 1. ...\nA. ...\nB. ...\nC. ...\nD. ...`}
              className="input-field w-full p-4 text-sm leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.975 }}
              disabled={!pasteText.trim() || busy}
              onClick={handleParsePastedLocal}
              title={
                autoSolveOnUpload && settings.geminiApiKey
                  ? 'Tự phân tích và điền đáp án còn thiếu bằng AI'
                  : 'Phân tích văn bản và lưu thành bộ đề mới'
              }
              className="btn-primary px-5 py-2.5 text-sm"
            >
              Phân tích và đăng đề
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.975 }}
              disabled={!pasteText.trim() || busy}
              onClick={handleParsePastedAi}
              title="Dùng Gemini AI biên soạn đủ 4 dạng câu hỏi"
              className="btn-secondary flex items-center gap-1.5 px-4 py-2.5 text-sm"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              )}
              Tạo 4 dạng bằng AI
            </motion.button>
          </div>
        </motion.section>
      )}

      {subTab === 'edit' && (
        <motion.div
          key="admin-edit"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={T3_VIEW_TRANSITION}
          className="space-y-6"
        >
          {/* AI auto-solve action bar */}
          <section className="surface-card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold">Công cụ AI</h2>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.975 }}
                disabled={busy}
                onClick={handleReformatActiveDeck}
                title="Dùng AI chuẩn hóa lại định dạng và đáp án cho bộ đề hiện tại"
                className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
              >
                <Sparkles className="h-4 w-4" />
                Chuẩn hóa đề
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.975 }}
                disabled={busy || missingInfo.totalMissing === 0}
                onClick={() => handleAutoSolveActiveDeck(false)}
                title={`Dùng AI điền ${missingInfo.totalMissing} câu còn thiếu đáp án`}
                className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-sm"
              >
                <Wand2 className="h-4 w-4" />
                Điền câu thiếu
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.975 }}
                disabled={busy}
                onClick={() => handleAutoSolveActiveDeck(true)}
                title="Dùng AI giải lại toàn bộ đáp án trong bộ đề"
                className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-sm"
              >
                Giải lại tất cả
              </motion.button>
            </div>
          </section>

          {/* Quick add question */}
          <form onSubmit={handleAddQuestion} className="surface-card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Thêm câu hỏi</h2>
              <div className="flex rounded-lg border p-0.5 text-sm" style={{ borderColor: 'var(--border)' }}>
                {(
                  [
                    { id: 'mcq', label: 'Trắc nghiệm' },
                    { id: 'short_answer', label: 'Trả lời ngắn' },
                    { id: 'essay', label: 'Tự luận' },
                  ] as Array<{ id: 'mcq' | 'short_answer' | 'essay'; label: string }>
                ).map((item) => {
                  const active = addKind === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAddKind(item.id)}
                      className="relative cursor-pointer rounded border-0 bg-transparent px-3 py-1 font-medium transition-colors"
                      style={{
                        color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="t3-admin-addkind-pill"
                          className="absolute inset-0 rounded"
                          style={{ backgroundColor: 'var(--accent-soft)' }}
                          transition={T3_PILL_SPRING}
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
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
                  Đáp án chấp nhận (cách nhau bằng ;)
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
                    Đáp án chuẩn (mỗi gạch đầu dòng là 1 ý)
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

            <button
              type="submit"
              disabled={!qPrompt.trim() || busy}
              className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              <Plus className="h-4 w-4" />
              Lưu câu hỏi vào đề
            </button>
          </form>

          {/* Fast answer key & image manager */}
          {activeDeck.mcq.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-3 text-xl font-bold">Đáp án Trắc nghiệm</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {activeDeck.mcq.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0 flex-1 truncate text-sm">
                      <span className="font-bold">Câu {q.number}.</span> {q.prompt}
                      {q.needsAnswer && (
                        <span className="ml-2 font-semibold" style={{ color: 'var(--warn)' }}>
                          [Thiếu đáp án]
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setImageTarget({
                            kind: 'mcq',
                            id: q.id,
                            label: `Trắc nghiệm Câu ${q.number}`,
                            currentUrl: q.imageUrl,
                          })
                        }
                        className="btn-secondary flex items-center gap-1 px-2 py-1 text-xs"
                        style={
                          q.imageUrl
                            ? { borderColor: 'var(--accent)', color: 'var(--accent)' }
                            : undefined
                        }
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {q.imageUrl ? 'Đổi ảnh' : 'Thêm ảnh'}
                      </button>
                      {q.imageUrl && (
                        <button
                          type="button"
                          onClick={() => handleSaveQuestionImage('mcq', q.id, undefined)}
                          className="btn-secondary px-2 py-1 text-xs"
                          style={{ color: 'var(--err)' }}
                        >
                          Xóa ảnh
                        </button>
                      )}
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
              <h2 className="mb-3 text-xl font-bold">Đáp án Đúng / Sai</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {activeDeck.trueFalse.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0 flex-1 text-sm font-semibold">
                      Câu {q.number}
                      {q.needsAnswer && (
                        <span className="ml-2" style={{ color: 'var(--warn)' }}>
                          [Thiếu đáp án]
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setImageTarget({
                            kind: 'true_false',
                            id: q.id,
                            label: `Đúng/Sai Câu ${q.number}`,
                            currentUrl: q.imageUrl,
                          })
                        }
                        className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-xs"
                        style={
                          q.imageUrl
                            ? { borderColor: 'var(--accent)', color: 'var(--accent)' }
                            : undefined
                        }
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {q.imageUrl ? 'Đổi ảnh' : 'Cắt/Thêm ảnh'}
                      </button>
                      {q.imageUrl && (
                        <button
                          type="button"
                          onClick={() => handleSaveQuestionImage('true_false', q.id, undefined)}
                          className="btn-secondary px-2 py-1 text-xs"
                          style={{ color: 'var(--err)' }}
                        >
                          Xóa ảnh
                        </button>
                      )}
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

          {activeDeck.shortAnswer.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-3 text-xl font-bold">Ảnh Trả lời ngắn</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {activeDeck.shortAnswer.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0 flex-1 truncate text-sm">
                      <span className="font-bold">Câu {q.number}.</span> {q.prompt}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setImageTarget({
                            kind: 'short_answer',
                            id: q.id,
                            label: `Trả lời ngắn Câu ${q.number}`,
                            currentUrl: q.imageUrl,
                          })
                        }
                        className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-xs"
                        style={
                          q.imageUrl
                            ? { borderColor: 'var(--accent)', color: 'var(--accent)' }
                            : undefined
                        }
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {q.imageUrl ? 'Đổi ảnh' : 'Thêm ảnh'}
                      </button>
                      {q.imageUrl && (
                        <button
                          type="button"
                          onClick={() => handleSaveQuestionImage('short_answer', q.id, undefined)}
                          className="btn-secondary px-2 py-1 text-xs"
                          style={{ color: 'var(--err)' }}
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeDeck.essay.length > 0 && (
            <section className="surface-card p-5">
              <h2 className="mb-3 text-xl font-bold">Ảnh Tự luận</h2>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {activeDeck.essay.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0 flex-1 truncate text-sm">
                      <span className="font-bold">Câu {q.number}.</span> {q.prompt}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setImageTarget({
                            kind: 'essay',
                            id: q.id,
                            label: `Tự luận Câu ${q.number}`,
                            currentUrl: q.imageUrl,
                          })
                        }
                        className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-xs"
                        style={
                          q.imageUrl
                            ? { borderColor: 'var(--accent)', color: 'var(--accent)' }
                            : undefined
                        }
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {q.imageUrl ? 'Đổi ảnh' : 'Thêm ảnh'}
                      </button>
                      {q.imageUrl && (
                        <button
                          type="button"
                          onClick={() => handleSaveQuestionImage('essay', q.id, undefined)}
                          className="btn-secondary px-2 py-1 text-xs"
                          style={{ color: 'var(--err)' }}
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </motion.div>
      )}
      </AnimatePresence>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {imageTarget && (
              <PdfImageCropper
                key="pdf-image-cropper"
                questionLabel={imageTarget.label}
                initialImageUrl={imageTarget.currentUrl}
                onSaveImage={(url, cap) =>
                  handleSaveQuestionImage(imageTarget.kind, imageTarget.id, url, cap)
                }
                onClose={() => setImageTarget(null)}
              />
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
