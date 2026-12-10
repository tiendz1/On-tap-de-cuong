import type {
  EssayIdeaPoint,
  EssayQuestion,
  McqQuestion,
  OptionKey,
  ShortAnswerQuestion,
  StatementKey,
  StudyDeck,
  TrueFalseQuestion,
} from '../types';
import { extractAutoKeywords } from './essayGrader';
import { generateFlashcardsFromDeck } from './fileParser';
import { callGeminiJson } from './geminiClient';

export interface MissingAnswersSummary {
  mcqMissing: McqQuestion[];
  tfMissing: TrueFalseQuestion[];
  saMissing: ShortAnswerQuestion[];
  essayMissing: EssayQuestion[];
  totalMissing: number;
}

export function detectMissingAnswers(deck: StudyDeck): MissingAnswersSummary {
  const mcqMissing = deck.mcq.filter((q) => q.needsAnswer === true);
  const tfMissing = deck.trueFalse.filter((q) => {
    if (q.needsAnswer === true) return true;
    // Also detect True/False sets where every statement defaulted to false with no explanations
    return (
      q.statements.length > 0 &&
      q.statements.every((s) => !s.isTrue && !s.explanation)
    );
  });
  const saMissing = deck.shortAnswer.filter(
    (q) =>
      q.needsAnswer === true ||
      q.acceptedAnswers.length === 0 ||
      q.acceptedAnswers.every((a) => !a.trim() || a.includes('Chưa có đáp án'))
  );
  const essayMissing = deck.essay.filter(
    (q) =>
      q.needsAnswer === true ||
      q.ideaPoints.length === 0 ||
      !q.modelAnswer.trim() ||
      q.modelAnswer.includes('Chưa có đáp án')
  );

  return {
    mcqMissing,
    tfMissing,
    saMissing,
    essayMissing,
    totalMissing:
      mcqMissing.length + tfMissing.length + saMissing.length + essayMissing.length,
  };
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Automatically solves and fills in all missing answers (MCQ, True/False, Short Answer, Essay)
 * using Gemini API in safe batches, keeping existing answers intact.
 * Includes gentle pacing between batches and partial-progress preservation on transient failures.
 */
export async function autoFillMissingAnswersWithGemini(
  deck: StudyDeck,
  apiKey: string,
  model: string,
  onProgress?: (message: string) => void,
  solveAll = false
): Promise<{ deck: StudyDeck; solvedCount: number; partialError?: string }> {
  const missing = solveAll
    ? {
        mcqMissing: deck.mcq,
        tfMissing: deck.trueFalse,
        saMissing: deck.shortAnswer,
        essayMissing: deck.essay,
        totalMissing:
          deck.mcq.length +
          deck.trueFalse.length +
          deck.shortAnswer.length +
          deck.essay.length,
      }
    : detectMissingAnswers(deck);

  if (missing.totalMissing === 0) {
    return { deck, solvedCount: 0 };
  }

  let solvedCount = 0;
  let partialError: string | undefined;
  const mcqMap = new Map(deck.mcq.map((q) => [q.id, { ...q }]));
  const tfMap = new Map(deck.trueFalse.map((q) => [q.id, { ...q, statements: q.statements.map((s) => ({ ...s })) }]));
  const saMap = new Map(deck.shortAnswer.map((q) => [q.id, { ...q }]));
  const essayMap = new Map(deck.essay.map((q) => [q.id, { ...q }]));

  try {
  // 1. Solve missing MCQ in batches of 18 (fewer calls -> fewer 503 spikes)
  if (missing.mcqMissing.length > 0) {
    const batches = chunkArray(missing.mcqMissing, 18);
    for (let i = 0; i < batches.length; i++) {
      if (i > 0) await pause(600);
      onProgress?.(
        `Đang tự động tìm đáp án Trắc nghiệm (nhóm ${i + 1}/${batches.length})...`
      );
      const batch = batches[i];
      const prompt = `Bạn là giáo viên THPT giàu kinh nghiệm tại Việt Nam (môn: ${deck.subject || 'Tổng hợp'}).
CHỈ chọn đáp án đúng (A/B/C/D) và giải thích ngắn gọn 1 câu cho mỗi câu hỏi dưới đây. KHÔNG sửa nội dung câu hỏi hay phương án.

DANH SÁCH CÂU HỎI:
${JSON.stringify(
  batch.map((q) => ({
    id: q.id,
    prompt: q.prompt,
    options: q.options,
  })),
  null,
  2
)}

Trả về CHỈ 1 JSON array hợp lệ theo định dạng:
[
  { "id": "...", "correctKey": "A", "explanation": "Giải thích ngắn gọn chính xác..." }
]`;

      const answers = await callGeminiJson<
        Array<{ id: string; correctKey: string; explanation?: string }>
      >(apiKey, model, prompt, 0.15, onProgress);

      if (Array.isArray(answers)) {
        for (const ans of answers) {
          const item = mcqMap.get(ans.id);
          const key = (ans.correctKey || '').toUpperCase().trim() as OptionKey;
          if (item && ['A', 'B', 'C', 'D'].includes(key)) {
            item.correctKey = key;
            if (ans.explanation) item.explanation = ans.explanation.trim();
            item.needsAnswer = false;
            solvedCount++;
          }
        }
      }
    }
  }

  // 2. Solve missing True / False in batches of 4
  if (missing.tfMissing.length > 0) {
    const batches = chunkArray(missing.tfMissing, 4);
    for (let i = 0; i < batches.length; i++) {
      if (solvedCount > 0 || i > 0) await pause(600);
      onProgress?.(
        `Đang tự động tìm đáp án Đúng / Sai (nhóm ${i + 1}/${batches.length})...`
      );
      const batch = batches[i];
      const prompt = `Bạn là giáo viên THPT tại Việt Nam (môn: ${deck.subject || 'Tổng hợp'}).
CHỈ đọc kỹ đoạn tư liệu gốc và xác định chính xác mỗi ý a, b, c, d là Đúng (true) hay Sai (false), kèm giải thích ngắn gọn. KHÔNG thay đổi nội dung câu hay đoạn tư liệu.

DANH SÁCH CÂU ĐÚNG / SAI:
${JSON.stringify(
  batch.map((q) => ({
    id: q.id,
    prompt: q.prompt,
    passage: q.passage,
    statements: q.statements.map((s) => ({ key: s.key, text: s.text })),
  })),
  null,
  2
)}

Trả về CHỈ 1 JSON array hợp lệ:
[
  {
    "id": "...",
    "statements": [
      { "key": "a", "isTrue": true, "explanation": "Giải thích ngắn..." },
      { "key": "b", "isTrue": false, "explanation": "Giải thích ngắn..." }
    ]
  }
]`;

      const answers = await callGeminiJson<
        Array<{
          id: string;
          statements: Array<{ key: StatementKey; isTrue: boolean; explanation?: string }>;
        }>
      >(apiKey, model, prompt, 0.15, onProgress);

      if (Array.isArray(answers)) {
        for (const ans of answers) {
          const item = tfMap.get(ans.id);
          if (item && Array.isArray(ans.statements)) {
            const byKey = new Map(ans.statements.map((s) => [s.key.toLowerCase(), s]));
            item.statements = item.statements.map((orig) => {
              const found = byKey.get(orig.key.toLowerCase());
              if (!found) return orig;
              return {
                ...orig,
                isTrue: Boolean(found.isTrue),
                explanation: found.explanation?.trim() || orig.explanation,
              };
            });
            item.needsAnswer = false;
            solvedCount++;
          }
        }
      }
    }
  }

  // 3. Solve missing Short Answer in batches of 12
  if (missing.saMissing.length > 0) {
    const batches = chunkArray(missing.saMissing, 12);
    for (let i = 0; i < batches.length; i++) {
      if (solvedCount > 0 || i > 0) await pause(600);
      onProgress?.(
        `Đang tự động tìm đáp án Trả lời ngắn (nhóm ${i + 1}/${batches.length})...`
      );
      const batch = batches[i];
      const prompt = `Bạn là giáo viên THPT tại Việt Nam (môn: ${deck.subject || 'Tổng hợp'}).
Hãy tìm đáp án chính xác cho các câu hỏi trả lời ngắn sau (liệt kê 1-3 cách viết tương đương được chấp nhận), kèm gợi ý ngắn và giải thích.

DANH SÁCH CÂU TRẢ LỜI NGẮN:
${JSON.stringify(
  batch.map((q) => ({ id: q.id, prompt: q.prompt })),
  null,
  2
)}

Trả về CHỈ 1 JSON array hợp lệ:
[
  {
    "id": "...",
    "acceptedAnswers": ["đáp án chuẩn", "biến thể tương đương"],
    "hint": "Gợi ý ngắn không lộ đáp án",
    "explanation": "Giải thích ngắn"
  }
]`;

      const answers = await callGeminiJson<
        Array<{
          id: string;
          acceptedAnswers: string[];
          hint?: string;
          explanation?: string;
        }>
      >(apiKey, model, prompt, 0.15, onProgress);

      if (Array.isArray(answers)) {
        for (const ans of answers) {
          const item = saMap.get(ans.id);
          if (item && Array.isArray(ans.acceptedAnswers) && ans.acceptedAnswers.length > 0) {
            item.acceptedAnswers = ans.acceptedAnswers.map((s) => String(s).trim()).filter(Boolean);
            if (ans.hint) item.hint = ans.hint.trim();
            if (ans.explanation) item.explanation = ans.explanation.trim();
            item.needsAnswer = false;
            solvedCount++;
          }
        }
      }
    }
  }

  // 4. Solve missing Essays (2 per batch so modelAnswer + ideaPoints are thorough)
  if (missing.essayMissing.length > 0) {
    const batches = chunkArray(missing.essayMissing, 2);
    for (let i = 0; i < batches.length; i++) {
      if (solvedCount > 0 || i > 0) await pause(600);
      onProgress?.(
        `Đang tự động biên soạn đáp án & ý chính Tự luận (nhóm ${i + 1}/${batches.length})...`
      );
      const batch = batches[i];
      const prompt = `Bạn là giáo viên THPT tại Việt Nam (môn: ${deck.subject || 'Tổng hợp'}).
Hãy biên soạn hướng dẫn trả lời chuẩn và chia rõ thành từng ý chính (kèm 3-5 từ khóa cốt lõi cho mỗi ý) để chấm độ đầy đủ và chính xác bài tự luận.

DANH SÁCH CÂU TỰ LUẬN:
${JSON.stringify(
  batch.map((q) => ({ id: q.id, prompt: q.prompt, maxPoints: q.maxPoints })),
  null,
  2
)}

Trả về CHỈ 1 JSON array hợp lệ:
[
  {
    "id": "...",
    "modelAnswer": "Bài hướng dẫn trả lời đầy đủ trình bày rõ ràng theo ý...",
    "ideaPoints": [
      {
        "section": "a) Tên phần (nếu có)",
        "text": "Nội dung ý chính 1...",
        "keywords": ["từ khóa 1", "từ khóa 2", "từ khóa 3"],
        "weight": 1
      }
    ]
  }
]`;

      const answers = await callGeminiJson<
        Array<{
          id: string;
          modelAnswer: string;
          ideaPoints: Array<Partial<EssayIdeaPoint>>;
        }>
      >(apiKey, model, prompt, 0.2, onProgress);

      if (Array.isArray(answers)) {
        for (const ans of answers) {
          const item = essayMap.get(ans.id);
          if (item && ans.modelAnswer) {
            item.modelAnswer = ans.modelAnswer.trim();
            item.ideaPoints = (ans.ideaPoints || [])
              .filter((p) => p.text && p.text.trim())
              .map((p, idx) => ({
                id: `${item.id}-ai-${idx + 1}`,
                section: p.section?.trim() || undefined,
                text: p.text!.trim(),
                keywords:
                  Array.isArray(p.keywords) && p.keywords.length > 0
                    ? p.keywords.map((k) => String(k).trim()).filter(Boolean)
                    : extractAutoKeywords(p.text!),
                weight: Number(p.weight) || 1,
              }));
            item.needsAnswer = false;
            solvedCount++;
          }
        }
      }
    }
  }
  } catch (err) {
    if (solvedCount === 0) throw err;
    partialError = err instanceof Error ? err.message : 'Quá trình giải bị gián đoạn giữa chừng.';
  }

  const nextMcq = deck.mcq.map((q) => mcqMap.get(q.id) || q);
  const nextTf = deck.trueFalse.map((q) => tfMap.get(q.id) || q);
  const nextSa = deck.shortAnswer.map((q) => saMap.get(q.id) || q);
  const nextEssay = deck.essay.map((q) => essayMap.get(q.id) || q);

  const updatedDeck: StudyDeck = {
    ...deck,
    mcq: nextMcq,
    trueFalse: nextTf,
    shortAnswer: nextSa,
    essay: nextEssay,
    flashcards: generateFlashcardsFromDeck({
      mcq: nextMcq,
      shortAnswer: nextSa,
      essay: nextEssay,
    }),
    updatedAt: new Date().toISOString(),
  };

  return { deck: updatedDeck, solvedCount, partialError };
}
