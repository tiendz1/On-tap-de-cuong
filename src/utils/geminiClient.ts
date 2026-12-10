let cachedResolvedModel: string | null = null;
let cachedKeyPrefix = '';

export interface GeminiModelInfo {
  id: string;
  displayName: string;
}

function normalizeModelId(name: string): string {
  return name.replace(/^models\//i, '').trim();
}

function scoreModelPriority(id: string): number {
  const lower = id.toLowerCase();
  if (/embed|imagen|veo|tts|audio|live|robotics|computer-use|aqa|bisheng|learnlm/.test(lower)) {
    return -1000;
  }
  let score = 0;
  // Extract major.minor version like 3.8, 3.0, 2.5
  const verMatch = lower.match(/gemini-(\d+)(?:\.(\d+))?/);
  if (verMatch) {
    score += Number(verMatch[1]) * 100 + Number(verMatch[2] || 0) * 10;
  }
  // Prefer fast & reliable Flash models for batch quiz solving
  if (lower.includes('flash') && !lower.includes('lite')) score += 25;
  else if (lower.includes('flash-lite')) score += 15;
  else if (lower.includes('pro')) score += 10;

  // Prefer stable over preview/exp
  if (lower.includes('preview') || lower.includes('exp')) score -= 5;
  return score;
}

export async function listAvailableGeminiModels(apiKey: string): Promise<GeminiModelInfo[]> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    apiKey.trim()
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
 * Calls Gemini generateContent with JSON output and automatic 404/deprecated-model self-healing.
 * If the configured model is deprecated or unavailable, discovers the newest supported model
 * for the user's API key and retries seamlessly.
 */
export async function callGeminiJson<T>(
  apiKey: string,
  preferredModel: string,
  prompt: string,
  temperature = 0.2
): Promise<T> {
  const cleanKey = apiKey.trim();
  const keyPrefix = cleanKey.slice(0, 12);
  if (keyPrefix !== cachedKeyPrefix) {
    cachedResolvedModel = null;
    cachedKeyPrefix = keyPrefix;
  }

  const normalizedPref = normalizeModelId(preferredModel || 'auto');
  const candidatesToTry: string[] = [];

  if (normalizedPref && normalizedPref.toLowerCase() !== 'auto') {
    candidatesToTry.push(normalizedPref);
  } else if (cachedResolvedModel) {
    candidatesToTry.push(cachedResolvedModel);
  }

  let lastErrorText = '';
  let lastStatus = 0;

  // Attempt 1: Preferred or cached working model
  for (const modelId of candidatesToTry) {
    const res = await rawGenerateJson(cleanKey, modelId, prompt, temperature);
    if (res.ok) {
      cachedResolvedModel = modelId;
      const data = await res.json();
      return parseJsonFromGeminiResponse(data) as T;
    }
    lastStatus = res.status;
    lastErrorText = await res.text();
    // Only auto-fallback on 404 (model unavailable/deprecated) or 400 unsupported model
    if (res.status !== 404 && res.status !== 400) {
      throw new Error(`Gemini API lỗi (${res.status}): ${lastErrorText.slice(0, 220)}`);
    }
  }

  // Attempt 2: Extract suggested replacement from 404 message (e.g. "use models/gemini-3.8-flash")
  const fallbackPool: string[] = [];
  const suggestedMatch = lastErrorText.match(/models\/(gemini-[a-z0-9.\-]+)/i);
  if (suggestedMatch && !candidatesToTry.includes(suggestedMatch[1])) {
    fallbackPool.push(suggestedMatch[1]);
  }

  // Attempt 3: Live discovery of available models for this API key
  try {
    const liveModels = await listAvailableGeminiModels(cleanKey);
    for (const m of liveModels) {
      if (!candidatesToTry.includes(m.id) && !fallbackPool.includes(m.id)) {
        fallbackPool.push(m.id);
      }
    }
  } catch {
    // Fallback list if models.list fails
    ['gemini-3.8-flash', 'gemini-3.0-flash', 'gemini-2.5-flash'].forEach((m) => {
      if (!candidatesToTry.includes(m) && !fallbackPool.includes(m)) {
        fallbackPool.push(m);
      }
    });
  }

  for (const modelId of fallbackPool.slice(0, 4)) {
    const res = await rawGenerateJson(cleanKey, modelId, prompt, temperature);
    if (res.ok) {
      cachedResolvedModel = modelId;
      const data = await res.json();
      return parseJsonFromGeminiResponse(data) as T;
    }
    lastStatus = res.status;
    lastErrorText = await res.text();
    if (res.status !== 404 && res.status !== 400) {
      throw new Error(`Gemini API lỗi (${res.status}): ${lastErrorText.slice(0, 220)}`);
    }
  }

  throw new Error(
    `Gemini API lỗi (${lastStatus || 404}): ${lastErrorText.slice(0, 220) || 'Không tìm thấy model khả dụng cho API Key này.'}`
  );
}
