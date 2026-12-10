let cachedResolvedModel: string | null = null;
let cachedModelList: GeminiModelInfo[] | null = null;
let cachedKeyPrefix = '';

export interface GeminiModelInfo {
  id: string;
  displayName: string;
}

function normalizeModelId(name: string): string {
  return name.replace(/^models\//i, '').trim();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function scoreModelPriority(id: string): number {
  const lower = id.toLowerCase();
  if (/embed|imagen|veo|tts|audio|live|robotics|computer-use|aqa|bisheng|learnlm/.test(lower)) {
    return -1000;
  }
  let score = 0;
  const verMatch = lower.match(/gemini-(\d+)(?:\.(\d+))?/);
  if (verMatch) {
    score += Number(verMatch[1]) * 100 + Number(verMatch[2] || 0) * 10;
  }
  // Prefer fast Flash & Flash-Lite models (higher quota & lower 503 rate)
  if (lower.includes('flash') && !lower.includes('lite')) score += 25;
  else if (lower.includes('flash-lite')) score += 20;
  else if (lower.includes('pro')) score += 10;

  // Prefer stable over preview/exp
  if (lower.includes('preview') || lower.includes('exp')) score -= 6;
  return score;
}

export async function listAvailableGeminiModels(
  apiKey: string,
  forceRefresh = false
): Promise<GeminiModelInfo[]> {
  const cleanKey = apiKey.trim();
  const keyPrefix = cleanKey.slice(0, 12);
  if (!forceRefresh && cachedModelList && cachedKeyPrefix === keyPrefix) {
    return cachedModelList;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    cleanKey
  )}`;
  const res = await fetch(endpoint);
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Không thể tải danh sách model (${res.status}): ${errText.slice(0, 180)}`);
  }
  const data = (await res.json()) as {
    models?: Array<{
      name?: string;
      displayName?: string;
      supportedGenerationMethods?: string[];
    }>;
  };

  const candidates = (data.models || [])
    .filter(
      (m) =>
        m.name &&
        m.name.toLowerCase().includes('gemini') &&
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent')
    )
    .map((m) => ({
      id: normalizeModelId(m.name!),
      displayName: m.displayName || normalizeModelId(m.name!),
    }))
    .filter((m) => scoreModelPriority(m.id) > 0);

  candidates.sort((a, b) => scoreModelPriority(b.id) - scoreModelPriority(a.id));

  cachedKeyPrefix = keyPrefix;
  cachedModelList = candidates;
  return candidates;
}

async function rawGenerateJson(
  apiKey: string,
  modelId: string,
  prompt: string,
  temperature: number
): Promise<Response> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    normalizeModelId(modelId)
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  return fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
      },
    }),
  });
}

function parseJsonFromGeminiResponse(data: unknown): unknown {
  const raw =
    (
      data as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      }
    )?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  return JSON.parse(cleaned);
}

/**
 * Calls Gemini generateContent with JSON output, automatic retry with exponential backoff
 * on 503/429/5xx spikes, AND automatic cross-model failover (e.g. flash -> flash-lite -> other flash)
 * when a specific model is deprecated (404) or overloaded (503/429).
 */
export async function callGeminiJson<T>(
  apiKey: string,
  preferredModel: string,
  prompt: string,
  temperature = 0.2,
  onStatus?: (msg: string) => void
): Promise<T> {
  const cleanKey = apiKey.trim();
  const keyPrefix = cleanKey.slice(0, 12);
  if (keyPrefix !== cachedKeyPrefix) {
    cachedResolvedModel = null;
    cachedModelList = null;
    cachedKeyPrefix = keyPrefix;
  }

  const normalizedPref = normalizeModelId(preferredModel || 'auto');

  // Build ordered pool of candidate models to try
  const pool: string[] = [];
  const pushUnique = (id: string) => {
    const norm = normalizeModelId(id);
    if (norm && norm.toLowerCase() !== 'auto' && !pool.includes(norm)) {
      pool.push(norm);
    }
  };

  if (normalizedPref.toLowerCase() !== 'auto') {
    pushUnique(normalizedPref);
  }
  if (cachedResolvedModel) {
    pushUnique(cachedResolvedModel);
  }

  // Discover live models available for this key so we can failover cleanly on 404 or 503
  try {
    const liveModels = await listAvailableGeminiModels(cleanKey);
    for (const m of liveModels) {
      pushUnique(m.id);
    }
  } catch {
    ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.0-flash'].forEach(
      pushUnique
    );
  }

  if (pool.length === 0) {
    pool.push('gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.8-flash');
  }

  let lastStatus = 0;
  let lastErrorText = '';
  const triedModels = new Set<string>();

  // Try up to 5 distinct models; for transient 503/429, retry once briefly then failover to next less-busy model
  for (let idx = 0; idx < pool.length && triedModels.size < 5; idx++) {
    const modelId = pool[idx];
    if (triedModels.has(modelId)) continue;
    triedModels.add(modelId);

    const maxAttemptsForThisModel = 2;
    for (let attempt = 1; attempt <= maxAttemptsForThisModel; attempt++) {
      try {
        const res = await rawGenerateJson(cleanKey, modelId, prompt, temperature);
        if (res.ok) {
          cachedResolvedModel = modelId;
          const data = await res.json();
          return parseJsonFromGeminiResponse(data) as T;
        }

        lastStatus = res.status;
        lastErrorText = await res.text();

        // Auth / permission errors should fail immediately (retrying won't help)
        if (res.status === 401 || res.status === 403) {
          throw new Error(
            `API Key không hợp lệ hoặc không có quyền truy cập (${res.status}). Hãy kiểm tra lại Gemini API Key.`
          );
        }

        // Model deprecated / not found -> extract any suggested model and switch immediately
        if (res.status === 404 || res.status === 400) {
          const suggested = lastErrorText.match(/models\/(gemini-[a-z0-9.\-]+)/i);
          if (suggested) pushUnique(suggested[1]);
          break;
        }

        // High demand / Rate limit / Server hiccup -> wait briefly, retry once, then failover to another model
        if (isTransientStatus(res.status)) {
          if (attempt < maxAttemptsForThisModel) {
            const delayMs = 1500 * attempt + Math.floor(Math.random() * 600);
            onStatus?.(
              `Model ${modelId} đang quá tải (${res.status}), tự động thử lại sau ${(
                delayMs / 1000
              ).toFixed(1)}s...`
            );
            await sleep(delayMs);
            continue;
          } else {
            const nextModel = pool.find((m) => !triedModels.has(m));
            if (nextModel) {
              onStatus?.(
                `Model ${modelId} đang bận (${res.status}), tự động chuyển sang ${nextModel}...`
              );
              await sleep(600);
            }
            break;
          }
        }

        throw new Error(`Gemini API lỗi (${res.status}): ${lastErrorText.slice(0, 220)}`);
      } catch (err) {
        // Network error (e.g. offline/DNS hiccup)
        if (err instanceof TypeError && attempt < maxAttemptsForThisModel) {
          await sleep(1500);
          continue;
        }
        throw err;
      }
    }
  }

  if (lastStatus === 503 || lastStatus === 429) {
    throw new Error(
      `Các model Gemini hiện đều đang quá tải tạm thời (${lastStatus}). Hệ thống đã tự thử lại và chuyển model dự phòng nhưng máy chủ Google vẫn bận — bạn hãy đợi khoảng 15-30 giây rồi bấm thử lại (các câu đã giải ở lượt trước sẽ được giữ nguyên).`
    );
  }

  throw new Error(
    `Gemini API lỗi (${lastStatus || 404}): ${
      lastErrorText.slice(0, 220) || 'Không tìm thấy model khả dụng cho API Key này.'
    }`
  );
}
