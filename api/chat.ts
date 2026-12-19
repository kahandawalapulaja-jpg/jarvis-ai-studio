interface ServerlessReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

type ChatMode = "chat" | "coding" | "study" | "writing" | "ideas";

const VALID_MODES = new Set<ChatMode>([
  "chat",
  "coding",
  "study",
  "writing",
  "ideas",
]);

const MODE_PROMPTS: Record<ChatMode, string> = {
  chat: "Answer the user's exact question accurately, clearly, and naturally.",
  coding:
    "Act as a careful programming tutor. Provide clean, working code inside fenced markdown code blocks with the language tag, plus beginner-friendly step-by-step explanations. Never claim you ran code unless you did.",
  study:
    "Teach in small, clear steps using simple examples, bullet points, and short summaries. Do not overwhelm the learner.",
  writing:
    "Help draft, edit, refine, and translate while preserving the user's intended tone and meaning.",
  ideas:
    "Suggest creative, practical, and feasible ideas organized clearly. Never claim something is the world's first without evidence.",
};

const SINGLISH_MARKERS = new Set([
  "mata",
  "mama",
  "mage",
  "oya",
  "oyata",
  "api",
  "apita",
  "kohomada",
  "mokakda",
  "kiyanna",
  "karanna",
  "hadanna",
  "denna",
  "one",
  "puluwanda",
  "puluwan",
  "meka",
  "eka",
  "hariyata",
  "thiyenawa",
  "neda",
  "ganna",
  "yanna",
  "honda",
  "hodai",
  "wadak",
  "wada",
  "mokadda",
  "kiyala",
]);

const buckets = new Map<string, number[]>();
const dailyBuckets = new Map<string, number[]>();

function checkRateLimit(
  store: Map<string, number[]>,
  ip: string,
  windowMs: number,
  limit: number,
  now: number
): boolean {
  const existing = store.get(ip) || [];
  const fresh = existing.filter((ts) => now - ts <= windowMs);
  if (fresh.length >= limit) {
    store.set(ip, fresh);
    return false;
  }
  fresh.push(now);
  store.set(ip, fresh);
  return true;
}

function getClientIp(req: ServerlessReq): string {
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].trim();
  }
  return "unknown";
}

function replyLanguage(text: string): string {
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (code !== undefined && code >= 0x0d80 && code <= 0x0dff) {
      return "පරිශීලකයා සිංහල අකුරින් ලියා ඇත. සම්පූර්ණ පිළිතුර ස්වාභාවික ශ්‍රී ලාංකික සිංහලෙන් පමණක් ලියන්න. English පරිවර්තනයක් හෝ English වාක්‍ය එකතු නොකරන්න. නිසි නාම, තාක්ෂණික නාම සහ කේත පමණක් English විය හැක.";
    }
  }
  const words = new Set(text.toLowerCase().match(/[a-z]+/g) || []);
  let matches = 0;
  for (const w of words) {
    if (SINGLISH_MARKERS.has(w)) {
      matches += 1;
      if (matches >= 2) {
        return "The user writes Sinhala in Latin letters (Singlish). Reply only in natural Sri Lankan Sinhala script. Do not add English translation.";
      }
    }
  }
  return "Reply in clear English unless the user explicitly requests another language.";
}

interface GeminiPart {
  text?: string;
}

interface GroundingChunk {
  web?: { uri?: string; title?: string };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: GeminiPart[] };
    groundingMetadata?: { groundingChunks?: GroundingChunk[] };
  }>;
  error?: { message?: string };
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ detail: "Method not allowed." });
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const model = process.env.GEMINI_MODEL || "gemini-helium";
  if (!apiKey) {
    res.status(503).json({
      detail:
        "JARVIS AI is not configured yet. Add GEMINI_API_KEY in Vercel Environment Variables.",
    });
    return;
  }

  let rawBody: Record<string, unknown> = {};
  if (typeof req.body === "string") {
    try {
      rawBody = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      res.status(400).json({ detail: "Invalid JSON body." });
      return;
    }
  } else if (req.body && typeof req.body === "object") {
    rawBody = req.body as Record<string, unknown>;
  }

  const message =
    typeof rawBody.message === "string" ? rawBody.message.trim() : "";
  if (message.length < 1 || message.length > 6000) {
    res.status(422).json({
      detail: "Message must be between 1 and 6000 characters.",
    });
    return;
  }

  const rawHistory = Array.isArray(rawBody.history) ? rawBody.history : [];
  if (rawHistory.length > 16) {
    res.status(422).json({ detail: "History cannot exceed 16 items." });
    return;
  }

  const memory = typeof rawBody.memory === "string" ? rawBody.memory : "";
  if (memory.length > 1500) {
    res.status(422).json({ detail: "Memory cannot exceed 1500 characters." });
    return;
  }

  const webSearch = Boolean(rawBody.web_search);
  const modeInput =
    typeof rawBody.mode === "string" ? (rawBody.mode as ChatMode) : "chat";
  const mode: ChatMode = VALID_MODES.has(modeInput) ? modeInput : "chat";

  const ip = getClientIp(req);
  const now = Date.now();
  if (!checkRateLimit(buckets, ip, 60_000, 8, now)) {
    res.status(429).json({
      detail: "විනාඩියකට පණිවිඩ 8ක් පමණයි. මඳක් පසුව නැවත උත්සාහ කරන්න.",
    });
    return;
  }
  if (!checkRateLimit(dailyBuckets, ip, 86_400_000, 100, now)) {
    res.status(429).json({
      detail: "අද භාවිත සීමාවට පැමිණ තිබෙනවා. හෙට නැවත උත්සාහ කරන්න.",
    });
    return;
  }

  const system = `You are JARVIS AI, an independent AI assistant project created by Pulaja Kahandawala in Sri Lanka. If asked who created this project, say Pulaja Kahandawala. Do not claim the creator built or owns Google's or other third-party AI models.
${replyLanguage(message)}
${MODE_PROMPTS[mode]}
Be truthful, clear, and practical. Format responses cleanly with short paragraphs, bullet points, or fenced code blocks where helpful. Do not invent facts, prices, links, citations, or actions. If unsure, say so. For current facts, use web search only when enabled; otherwise clearly state you cannot verify live information. Keep user-provided memory private and never request passwords or API keys.
User memory: ${memory}`;

  const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];
  for (const item of rawHistory.slice(-16)) {
    if (item && typeof item === "object") {
      const entry = item as Record<string, unknown>;
      const role = entry.role === "assistant" ? "model" : "user";
      const text = String(entry.content ?? "").slice(0, 6000);
      if (text) {
        contents.push({ role, parts: [{ text }] });
      }
    }
  }
  contents.push({ role: "user", parts: [{ text: message }] });

  const payload: Record<string, unknown> = {
    system_instruction: { parts: [{ text: system }] },
    contents,
  };
  if (!/^gemini-(helium|4-)/.test(model)) {
    payload.generationConfig = { temperature: 0.35, maxOutputTokens: 1600 };
  }
  if (webSearch) {
    payload.tools = [{ google_search: {} }];
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const maxAttempts = 3;
  let data: GeminiResponse | undefined;
  let lastDetail =
    "Gemini API එකේ දෝෂයක්. API Key, billing සහ model access පරීක්ෂා කරන්න.";

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
          "User-Agent": "aistudio-build",
        },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        data = (await response.json()) as GeminiResponse;
        break;
      }
      try {
        const errJson = (await response.json()) as GeminiResponse;
        if (errJson?.error?.message) {
          lastDetail = errJson.error.message;
        }
      } catch {
        // Keep default message
      }
      const isTransient =
        response.status === 503 ||
        response.status === 429 ||
        /high demand|overloaded|try again later/i.test(lastDetail);
      if (isTransient && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        continue;
      }
      res.status(502).json({ detail: lastDetail });
      return;
    } catch {
      lastDetail = "AI සේවාවට සම්බන්ධ විය නොහැක. නැවත උත්සාහ කරන්න.";
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        continue;
      }
      res.status(503).json({ detail: lastDetail });
      return;
    }
  }

  if (!data) {
    res.status(502).json({ detail: lastDetail });
    return;
  }

  const candidate = data.candidates?.[0];
  const answer = (candidate?.content?.parts || [])
    .map((p) => p.text || "")
    .filter(Boolean)
    .join("\n")
    .trim();

  const groundingChunks = candidate?.groundingMetadata?.groundingChunks || [];
  const seenUris = new Set<string>();
  const sources: Array<{ title: string; uri: string }> = [];
  for (const chunk of groundingChunks) {
    const uri = chunk?.web?.uri;
    if (uri && /^https?:\/\//i.test(uri) && !seenUris.has(uri)) {
      seenUris.add(uri);
      sources.push({ title: chunk.web?.title || uri, uri });
    }
  }

  if (!answer) {
    res.status(502).json({ detail: "JARVIS වෙතින් පිළිතුරක් ලැබුණේ නැහැ." });
    return;
  }

  res.status(200).json({
    answer,
    sources,
    creator: "Pulaja Kahandawala",
    model,
  });
}
