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
import {
  boldMarkersToMarkdown,
  generateFlashcardsFromDeck,
} from './fileParser';
import { callGeminiJson, callGeminiText } from './geminiClient';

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

function splitDocumentIntoSafeChunks(text: string, maxChars = 7500): string[] {
  const lines = text.split(/\r?\n/);
  const chunks: string[] = [];
  let buf: string[] = [];
  let bufLen = 0;

  for (const line of lines) {
    const clean = line.replace(/\*\*/g, '').trim();
    const isBoundary =
      /^(?:phần|phan)\s*[ivx\d]+/i.test(clean) ||
      /^(?:câu|cau)\s*\d+\b/i.test(clean);

    if (bufLen > 1200 && bufLen + line.length > maxChars && isBoundary) {
      chunks.push(buf.join('\n'));
      buf = [line];
      bufLen = line.length;
    } else {
      buf.push(line);
      bufLen += line.length + 1;
    }
  }
  if (buf.length > 0) chunks.push(buf.join('\n'));
  return chunks;
}

/**
 * Uses Gemini AI to cleanly reformat messy PDF/DOCX/text exam files into the exact canonical
 * structure our parser reads with 100% accuracy — while keeping all original wording 100% verbatim,
 * preserving bolded answer keys, and solving any missing answers.
 */
export async function reformatTextForFilterWithGemini(
  annotatedRawText: string,
  apiKey: string,
  model: string,
  onProgress?: (message: string) => void
): Promise<string> {
  const mdText = boldMarkersToMarkdown(annotatedRawText);
  const chunks = splitDocumentIntoSafeChunks(mdText, 7500);
  const outputs: string[] = [];

  for (let i = 0; i < chunks.length; i++) {
    if (i > 0) await pause(600);
    onProgress?.(
      `AI đang chuẩn hóa định dạng & đánh đáp án (phần ${i + 1}/${chunks.length})...`
    );

    const prompt = `Bạn là trợ lí chuẩn hóa định dạng đề cương ôn tập THPT tại Việt Nam để phần mềm lọc câu hỏi đọc chính xác 100%.

QUY TẮC TUYỆT ĐỐI (BẮT BUỘC TUÂN THỦ):
1. GIỮ NGUYÊN 100% NGUYÊN VĂN mọi câu hỏi, phương án A/B/C/D, đoạn tư liệu, nguồn trích dẫn, mệnh đề a/b/c/d và các ý gợi ý tự luận có trong tài liệu gốc. KHÔNG sửa ý, KHÔNG viết lại câu, KHÔNG tự ý thêm bớt câu hỏi hay ý mới.
2. KHÔNG bịa thêm phần nào không có trong văn bản gốc (nếu đoạn văn không có Trả lời ngắn thì không tạo mục Trả lời ngắn).
3. Xuất ra CHỈ văn bản thuần đã chuẩn hóa (KHÔNG bọc trong \`\`\`markdown, KHÔNG thêm lời mở đầu hay kết thúc) theo ĐÚNG FORM SAU:

- Nếu có tiêu đề đề cương / môn học / phạm vi ở đầu, giữ nguyên vài dòng đầu.
- Phần trắc nghiệm nhiều lựa chọn mở bằng dòng:
PHẦN I. TRẮC NGHIỆM
Câu 1. <nguyên văn câu hỏi trên 1 dòng>
*A. <nguyên văn phương án đúng gắn dấu * phía trước>
B. <nguyên văn phương án B trên dòng riêng>
C. <nguyên văn phương án C trên dòng riêng>
D. <nguyên văn phương án D trên dòng riêng>
Giải thích: <1 câu ngắn giải thích vì sao chọn đáp án đó>
(Lưu ý: Mỗi phương án A, B, C, D BẮT BUỘC nằm trên 1 dòng riêng, tách triệt để các dòng bị dính 2 phương án như "A. ... B. ...". Nếu bản gốc có đánh dấu in đậm **A.** / **B.** / **C.** / **D.** thì tôn trọng đáp án in đậm đó; nếu câu nào không in đậm đáp án thì tự giải chính xác rồi gắn dấu * trước đáp án đúng.)

- Phần Đúng / Sai mở bằng dòng:
PHẦN II. ĐÚNG SAI
Câu 1. Đọc đoạn tư liệu sau đây:
"<nguyên văn đoạn tư liệu>"
(<nguyên văn nguồn trích dẫn nếu có>)
a) <nguyên văn ý a> (Đ)
b) <nguyên văn ý b> (S)
c) <nguyên văn ý c> (Đ)
d) <nguyên văn ý d> (S)
(Lưu ý: Gắn (Đ) hoặc (S) ở cuối mỗi ý a, b, c, d. Nếu bản gốc có in đậm **a)** / **b)** / **c)** / **d)** thì các ý in đậm là (Đ), không in đậm là (S); nếu cả 4 ý đều không in đậm thì tự giải chính xác theo đoạn tư liệu và kiến thức lịch sử/môn học.)

- Phần Trả lời ngắn (chỉ ghi nếu bản gốc có) mở bằng dòng:
PHẦN III. TRẢ LỜI NGẮN
Câu 1. <nguyên văn câu hỏi>
Đáp án: <đáp án chuẩn; biến thể nếu có>

- Phần Tự luận mở bằng dòng:
PHẦN IV. TỰ LUẬN
Câu 1. <nguyên văn đề tự luận kèm thang điểm nếu có>
a) <nguyên văn tiêu đề ý a nếu có>
- <nguyên văn gạch đầu dòng ý 1>
- <nguyên văn gạch đầu dòng ý 2>
(Lưu ý: Nếu bản gốc đã có gợi ý trả lời thì giữ nguyên 100% các ý đó; CHỈ bổ sung gạch đầu dòng ý chính nếu câu tự luận hoàn toàn chưa có đáp án.)

VĂN BẢN GỐC CẦN CHUẨN HÓA (chú ý dấu **...** là chữ in đậm trong file gốc):
${chunks[i]}`;

    const reformatted = await callGeminiText(apiKey, model, prompt, 0.1, onProgress);
    const cleaned = reformatted.replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/i, '').trim();
    outputs.push(cleaned);
  }

  return outputs.join('\n\n');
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
