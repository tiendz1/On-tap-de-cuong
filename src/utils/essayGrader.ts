import type { EssayIdeaPoint, EssayQuestion } from '../types';

export interface IdeaPointEvaluation {
  point: EssayIdeaPoint;
  status: 'covered' | 'partial' | 'missing';
  score: number; // 0..1
  matchedKeywords: string[];
  missingKeywords: string[];
}

export interface EssayEvaluationResult {
  completenessPct: number; // 0..100 (Độ đầy đủ về ý)
  accuracyPct: number; // 0..100 (Độ chính xác nội dung)
  overallScorePct: number; // 0..100
  estimatedPoints: number;
  maxPoints: number;
  coveredCount: number;
  partialCount: number;
  missingCount: number;
  wordCount: number;
  pointResults: IdeaPointEvaluation[];
  dateWarnings: string[];
  summaryFeedback: string;
}

const STOP_WORDS = new Set([
  'la', 'cua', 'va', 'cac', 'nhung', 'trong', 'duoc', 'voi', 'cho', 'da',
  'nay', 'mot', 'nhu', 've', 'tai', 'theo', 'tu', 'de', 'khi', 'tren',
  'den', 'thi', 'ma', 'co', 'ra', 'vao', 'o', 'se', 'dang', 'cung', 'rat',
  'nhieu', 'it', 'hon', 'nhat', 'bang', 'do', 'vi', 'nen', 'hay', 'hoac',
  'lai', 'len', 'xuong', 'qua', 'giua', 'sau', 'truoc', 'nay', 'do', 'ay',
  'viec', 'su', 'tinh', 'cac', 'cac', 'nham', 'boi', 'thong', 'qua', 'het',
  'cac', 'moi', 'tung', 'nhung', 'toan', 'bo', 'cang', 'ngay', 'van',
]);

// Synonym/abbreviation normalization table for Vietnamese study subjects
const SYNONYM_MAP: Array<[RegExp, string]> = [
  [/\bxhcn\b/g, 'xa hoi chu nghia'],
  [/\bcnxh\b/g, 'chu nghia xa hoi'],
  [/\btbcn\b/g, 'tu ban chu nghia'],
  [/\bcntb\b/g, 'chu nghia tu ban'],
  [/\bcttg\s*(ii|2|thu\s*2|thu\s*hai)\b/g, 'chien tranh the gioi thu hai'],
  [/\bthe\s*chien\s*(ii|2|thu\s*2|thu\s*hai)\b/g, 'chien tranh the gioi thu hai'],
  [/\bkhkt\b/g, 'khoa hoc ki thuat'],
  [/\bkh\s*-\s*kt\b/g, 'khoa hoc ki thuat'],
  [/\bkhcn\b/g, 'khoa hoc cong nghe'],
  [/\bdt\b/g, 'dan toc'],
  [/\bgiai\s*phong\s*dan\s*toc\b/g, 'giai phong dan toc'],
  [/\blien\s*bang\s*xo\s*viet\b/g, 'lien xo'],
  [/\bmy\b/g, 'mi'],
  [/\bhoa\s*ki\b/g, 'mi'],
  [/\bhoa\s*ky\b/g, 'mi'],
  [/\btrung\s*quoc\b/g, 'trung quoc'],
  [/\btq\b/g, 'trung quoc'],
  [/\bvn\b/g, 'viet nam'],
  [/\bdna\b/g, 'dong nam a'],
  [/\bky\b/g, 'ki'],
  [/\bly\b/g, 'li'],
  [/\by\s*nghia\b/g, 'i nghia'],
  [/\bmy\s*la\s*tinh\b/g, 'mi latinh'],
  [/\bmi\s*la\s*tinh\b/g, 'mi latinh'],
  [/\bmy\s*latinh\b/g, 'mi latinh'],
  [/\bcuba\b/g, 'cu ba'],
  [/\byalta\b/g, 'i an ta'],
  [/\bianta\b/g, 'i an ta'],
  [/\bquoc\s*phong\s*an\s*ninh\b/g, 'quoc phong an ninh'],
  [/\bqpan\b/g, 'quoc phong an ninh'],
  [/\bphap\s*luat\b/g, 'phap luat'],
  [/\bbao\s*ve\s*moi\s*truong\b/g, 'bao ve moi truong'],
];

export function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function normalizeVietnamese(input: string): string {
  let text = stripDiacritics(input.toLowerCase());
  text = text.replace(/[-–—/\\.,;:!?()"'“”‘’[\]{}•+]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of SYNONYM_MAP) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, ' ').trim();
}

export function tokenizeContentWords(normalizedText: string): string[] {
  return normalizedText
    .split(' ')
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function getBigrams(tokens: string[]): Set<string> {
  const bigrams = new Set<string>();
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.add(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return bigrams;
}

export function extractAutoKeywords(ideaText: string): string[] {
  const cleaned = ideaText
    .replace(/^[-•+*]\s*/, '')
    .replace(/\(.*?\)/g, (m) => ` ${m.slice(1, -1)} `);
  const normalized = normalizeVietnamese(cleaned);
  const words = tokenizeContentWords(normalized);

  // Extract years / numbers first
  const years = Array.from(new Set(normalized.match(/\b(1\d{3}|20\d{2})\b/g) || []));

  // Extract meaningful phrases split by punctuation
  const chunks = ideaText
    .split(/[,;:.–—()-]/)
    .map((c) => c.trim())
    .filter((c) => c.length >= 4);

  const keywords: string[] = [...years];
  for (const chunk of chunks) {
    const chunkWords = chunk.split(/\s+/).filter(Boolean);
    if (chunkWords.length >= 2 && chunkWords.length <= 6) {
      keywords.push(chunk);
    } else if (chunkWords.length > 6) {
      // Take top 2-3 word meaningful spans
      const normWords = tokenizeContentWords(normalizeVietnamese(chunk));
      for (let i = 0; i < Math.min(normWords.length - 1, 4); i += 2) {
        keywords.push(`${normWords[i]} ${normWords[i + 1]}`);
      }
    }
  }

  if (keywords.length < 3 && words.length > 0) {
    for (let i = 0; i < Math.min(words.length, 6); i++) {
      keywords.push(words[i]);
    }
  }

  // Deduplicate by normalized form
  const seen = new Set<string>();
  return keywords
    .filter((kw) => {
      const n = normalizeVietnamese(kw);
      if (!n || n.length < 2 || seen.has(n)) return false;
      seen.add(n);
      return true;
    })
    .slice(0, 8);
}

function keywordMatchesText(keyword: string, normAnswer: string, answerTokens: Set<string>): boolean {
  const normKw = normalizeVietnamese(keyword);
  if (!normKw) return false;
  if (normAnswer.includes(normKw)) return true;

  // Support pipe-separated alternative synonyms inside a keyword like "đổi mới|cải cách"
  if (keyword.includes('|')) {
    return keyword.split('|').some((alt) => keywordMatchesText(alt.trim(), normAnswer, answerTokens));
  }

  const kwTokens = tokenizeContentWords(normKw);
  if (kwTokens.length === 0) return false;
  if (kwTokens.length === 1) {
    return answerTokens.has(kwTokens[0]);
  }
  const matchedTokens = kwTokens.filter((t) => answerTokens.has(t)).length;
  // Require at least 75% of content tokens in a multi-word concept
  return matchedTokens / kwTokens.length >= 0.75;
}

export function evaluateEssayAnswer(
  question: EssayQuestion,
  userAnswer: string
): EssayEvaluationResult {
  const trimmed = userAnswer.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  if (!trimmed || wordCount < 3) {
    return {
      completenessPct: 0,
      accuracyPct: 0,
      overallScorePct: 0,
      estimatedPoints: 0,
      maxPoints: question.maxPoints,
      coveredCount: 0,
      partialCount: 0,
      missingCount: question.ideaPoints.length,
      wordCount,
      pointResults: question.ideaPoints.map((point) => ({
        point,
        status: 'missing',
        score: 0,
        matchedKeywords: [],
        missingKeywords: point.keywords,
      })),
      dateWarnings: [],
      summaryFeedback: 'Bài làm còn quá ngắn. Hãy viết đầy đủ các ý chính rồi bấm chấm bài.',
    };
  }

  const normAnswer = normalizeVietnamese(trimmed);
  const answerTokensArr = tokenizeContentWords(normAnswer);
  const answerTokensSet = new Set(answerTokensArr);
  const answerBigrams = getBigrams(answerTokensArr);

  const allRubricTokens = new Set<string>();
  const rubricYears = new Set<string>();

  const pointResults: IdeaPointEvaluation[] = question.ideaPoints.map((point) => {
    const normPoint = normalizeVietnamese(point.text);
    const pointTokens = tokenizeContentWords(normPoint);
    pointTokens.forEach((t) => allRubricTokens.add(t));
    (normPoint.match(/\b(1\d{3}|20\d{2})\b/g) || []).forEach((y) => rubricYears.add(y));

    const keywords = point.keywords.length > 0 ? point.keywords : extractAutoKeywords(point.text);
    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];

    for (const kw of keywords) {
      if (keywordMatchesText(kw, normAnswer, answerTokensSet)) {
        matchedKeywords.push(kw.split('|')[0]);
      } else {
        missingKeywords.push(kw.split('|')[0]);
      }
    }

    const kwRatio = keywords.length > 0 ? matchedKeywords.length / keywords.length : 0;

    // Content word recall + bigram recall against the full point sentence
    const uniquePointTokens = Array.from(new Set(pointTokens));
    const tokenHits = uniquePointTokens.filter((t) => answerTokensSet.has(t)).length;
    const tokenRecall = uniquePointTokens.length > 0 ? tokenHits / uniquePointTokens.length : 0;

    const pointBigrams = getBigrams(pointTokens);
    let bigramHits = 0;
    pointBigrams.forEach((b) => {
      if (answerBigrams.has(b)) bigramHits++;
    });
    const bigramRecall = pointBigrams.size > 0 ? bigramHits / pointBigrams.size : tokenRecall;

    // Weighted idea score: keywords carry highest semantic weight
    const combined = kwRatio * 0.62 + tokenRecall * 0.23 + bigramRecall * 0.15;
    const clampedScore = Math.min(1, Math.max(0, combined));

    let status: 'covered' | 'partial' | 'missing' = 'missing';
    if (clampedScore >= 0.56 || (kwRatio >= 0.65 && tokenRecall >= 0.35)) {
      status = 'covered';
    } else if (clampedScore >= 0.28 || matchedKeywords.length >= 1) {
      status = 'partial';
    }

    return {
      point,
      status,
      score: clampedScore,
      matchedKeywords,
      missingKeywords,
    };
  });

  // Completeness score (Độ đầy đủ về ý)
  const totalWeight = question.ideaPoints.reduce((acc, p) => acc + (p.weight || 1), 0) || 1;
  const weightedCoverage = pointResults.reduce((acc, r) => {
    const w = r.point.weight || 1;
    if (r.status === 'covered') return acc + w * Math.max(0.85, r.score);
    if (r.status === 'partial') return acc + w * Math.min(0.65, Math.max(0.35, r.score));
    return acc + w * Math.min(0.15, r.score * 0.4);
  }, 0);
  const completenessPct = Math.round(Math.min(100, (weightedCoverage / totalWeight) * 100));

  // Accuracy check: Year mismatches + Relevance precision + Anti-spam length check
  const userYears = Array.from(new Set(normAnswer.match(/\b(1\d{3}|20\d{2})\b/g) || []));
  const dateWarnings: string[] = [];
  if (rubricYears.size > 0 && userYears.length > 0) {
    for (const uy of userYears) {
      if (!rubricYears.has(uy)) {
        dateWarnings.push(
          `Mốc năm "${uy}" không nằm trong đáp án chuẩn (${Array.from(rubricYears).sort().join(', ')}). Hãy kiểm tra lại độ chính xác.`
        );
      }
    }
  }

  // Precision: proportion of unique student content tokens relevant to the prompt/rubric
  const promptTokens = tokenizeContentWords(normalizeVietnamese(question.prompt));
  promptTokens.forEach((t) => allRubricTokens.add(t));

  const uniqueAnswerTokens = Array.from(answerTokensSet);
  const relevantTokens = uniqueAnswerTokens.filter((t) => allRubricTokens.has(t)).length;
  const relevanceRatio =
    uniqueAnswerTokens.length > 0 ? relevantTokens / uniqueAnswerTokens.length : 0;

  // Keyword accuracy across points that student actually attempted
  const attemptedPoints = pointResults.filter((p) => p.status !== 'missing');
  const avgAttemptedStrength =
    attemptedPoints.length > 0
      ? attemptedPoints.reduce((acc, p) => acc + p.score, 0) / attemptedPoints.length
      : 0;

  // Penalize date mistakes mildly
  const datePenalty = Math.min(25, dateWarnings.length * 10);
  const rawAccuracy =
    (Math.min(1, relevanceRatio * 1.45) * 0.45 + Math.min(1, avgAttemptedStrength * 1.25) * 0.55) *
      100 -
    datePenalty;
  const accuracyPct = Math.round(Math.max(0, Math.min(100, rawAccuracy)));

  const coveredCount = pointResults.filter((r) => r.status === 'covered').length;
  const partialCount = pointResults.filter((r) => r.status === 'partial').length;
  const missingCount = pointResults.filter((r) => r.status === 'missing').length;

  const overallScorePct = Math.round(completenessPct * 0.68 + accuracyPct * 0.32);
  const estimatedPoints =
    Math.round(((overallScorePct / 100) * question.maxPoints) * 4) / 4; // quarter-point step

  let summaryFeedback = '';
  if (completenessPct >= 85 && accuracyPct >= 80 && dateWarnings.length === 0) {
    summaryFeedback =
      'Bài làm rất tốt! Bạn đã nắm chắc hầu hết các ý trọng tâm và trình bày chính xác nội dung kiến thức.';
  } else if (completenessPct >= 65) {
    summaryFeedback = `Bài làm khá đầy đủ (${coveredCount}/${question.ideaPoints.length} ý đạt). Hãy bổ sung thêm các ý còn thiếu hoặc diễn đạt chi tiết hơn ở các mục màu vàng/đỏ bên dưới.`;
  } else if (completenessPct >= 40) {
    summaryFeedback = `Bạn đã nêu được một số ý cơ bản (${coveredCount} ý đủ, ${partialCount} ý một phần) nhưng còn thiếu ${missingCount} ý quan trọng. Hãy xem bảng phân tích từng ý để ôn kỹ lại.`;
  } else {
    summaryFeedback =
      'Bài làm còn thiếu nhiều ý trọng tâm so với hướng dẫn chấm. Hãy bật chế độ "Gợi ý dàn ý" để luyện viết lại theo từng gạch đầu dòng.';
  }

  return {
    completenessPct,
    accuracyPct,
    overallScorePct,
    estimatedPoints,
    maxPoints: question.maxPoints,
    coveredCount,
    partialCount,
    missingCount,
    wordCount,
    pointResults,
    dateWarnings,
    summaryFeedback,
  };
}

export function evaluateShortAnswer(
  acceptedAnswers: string[],
  userAnswer: string
): { isCorrect: boolean; matchedAnswer?: string } {
  const normUser = normalizeVietnamese(userAnswer);
  if (!normUser) return { isCorrect: false };

  for (const candidate of acceptedAnswers) {
    const normCand = normalizeVietnamese(candidate);
    if (!normCand) continue;
    if (normUser === normCand) {
      return { isCorrect: true, matchedAnswer: candidate };
    }
    // Numeric tolerance (e.g. "1922" matches "nam 1922")
    const candNums = normCand.match(/\d+([.,]\d+)?/g);
    const userNums = normUser.match(/\d+([.,]\d+)?/g);
    if (candNums && userNums && candNums.join('|') === userNums.join('|') && normCand.length <= 16) {
      return { isCorrect: true, matchedAnswer: candidate };
    }
    // High token overlap for short phrases
    const candTokens = tokenizeContentWords(normCand);
    const userTokens = new Set(tokenizeContentWords(normUser));
    if (
      candTokens.length >= 2 &&
      candTokens.every((t) => userTokens.has(t)) &&
      Math.abs(userTokens.size - candTokens.length) <= 2
    ) {
      return { isCorrect: true, matchedAnswer: candidate };
    }
  }
  return { isCorrect: false };
}

export async function gradeEssayWithGemini(
  apiKey: string,
  model: string,
  question: EssayQuestion,
  userAnswer: string
): Promise<{
  completenessPct: number;
  accuracyPct: number;
  estimatedPoints: number;
  feedback: string;
  strengths: string[];
  missingIdeas: string[];
  suggestion: string;
}> {
  const prompt = `Bạn là giáo viên chấm bài thi THPT tại Việt Nam. Hãy đánh giá bài làm tự luận của học sinh dựa trên đề bài và đáp án chuẩn.

ĐỀ BÀI (Thang điểm: ${question.maxPoints}):
${question.prompt}

ĐÁP ÁN CHUẨN / CÁC Ý CHÍNH:
${question.ideaPoints.map((p, idx) => `${idx + 1}. ${p.section ? `[${p.section}] ` : ''}${p.text}`).join('\n')}

BÀI LÀM CỦA HỌC SINH:
${userAnswer}

Hãy trả về CHỈ một đối tượng JSON hợp lệ (không thêm markdown) theo đúng cấu trúc:
{
  "completenessPct": <số nguyên 0-100 đánh giá độ đầy đủ về ý>,
  "accuracyPct": <số nguyên 0-100 đánh giá độ chính xác kiến thức và diễn đạt>,
  "estimatedPoints": <số thực từ 0 đến ${question.maxPoints}, làm tròn 0.25>,
  "feedback": "<nhận xét tổng quan ngắn gọn 2-3 câu>",
  "strengths": ["<điểm mạnh 1>", "<điểm mạnh 2>"],
  "missingIdeas": ["<ý còn thiếu hoặc sai lệch 1>", "<ý còn thiếu 2>"],
  "suggestion": "<gợi ý cách sửa hoặc bổ sung để đạt điểm tối đa>"
}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model || 'gemini-2.5-flash'
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API lỗi (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const rawText: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = rawText.replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    completenessPct: Math.min(100, Math.max(0, Number(parsed.completenessPct) || 0)),
    accuracyPct: Math.min(100, Math.max(0, Number(parsed.accuracyPct) || 0)),
    estimatedPoints: Math.min(
      question.maxPoints,
      Math.max(0, Number(parsed.estimatedPoints) || 0)
    ),
    feedback: String(parsed.feedback || ''),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
    missingIdeas: Array.isArray(parsed.missingIdeas) ? parsed.missingIdeas.map(String) : [],
    suggestion: String(parsed.suggestion || ''),
  };
}
