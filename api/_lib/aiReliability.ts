import crypto from "node:crypto";

export type ChatMode = "chat" | "coding" | "study" | "writing" | "ideas";
export type UiLang = "si" | "en";
export type SecondaryProviderKind = "openai" | "groq" | "openrouter" | "custom";

export type ErrorCode =
  | "missing_key"
  | "invalid_key"
  | "quota_hard"
  | "rate_limit"
  | "overloaded"
  | "timeout"
  | "network"
  | "search_unavailable"
  | "empty_response"
  | "invalid_input"
  | "upstream_error";

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface GeminiPart {
  text?: string;
  inlineData?: { data?: string; mimeType?: string };
  inline_data?: { data?: string; mime_type?: string };
}

export interface GroundingChunk {
  web?: { uri?: string; title?: string };
}

export interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: GeminiPart[] };
    groundingMetadata?: { groundingChunks?: GroundingChunk[] };
  }>;
  error?: { code?: number; message?: string; status?: string };
}

export interface AiContentPartText {
  text: string;
}

export interface AiContentPartInline {
  inline_data: { mime_type: string; data: string };
}

export type AiContentPart = AiContentPartText | AiContentPartInline;

export interface AiContentMessage {
  role: "user" | "model";
  parts: AiContentPart[];
}

export interface AiConfig {
  geminiApiKey: string;
  primaryModel: string;
  fallbackModels: string[];
  searchModel: string;
  searchFallbackModels: string[];
  imageModel: string;
  imageFallbackModels: string[];
  secondary: {
    enabled: boolean;
    provider: SecondaryProviderKind;
    apiKey: string;
    baseUrl: string;
    model: string;
  };
  chatTimeoutMs: number;
  imageTimeoutMs: number;
  maxRetries: number;
  rateLimits: {
    chatPerMin: number;
    chatPerDay: number;
    imagePerDay: number;
  };
  metricsToken: string;
}

export const DEFAULT_PRIMARY_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_FALLBACK_MODELS = ["gemini-3.1-flash-lite", "gemini-helium"];
export const DEFAULT_SEARCH_MODEL = "gemini-helium";
export const DEFAULT_SEARCH_FALLBACK_MODELS = ["gemini-3.5-flash"];
export const DEFAULT_IMAGE_MODEL = "gemini-3.1-flash-image";

export const VALID_MODES = new Set<ChatMode>([
  "chat",
  "coding",
  "study",
  "writing",
  "ideas",
]);

export const VALID_ASPECT_RATIOS = new Set(["1:1", "3:4", "4:5", "16:9", "4:3", "9:16"]);

export const MODE_PROMPTS: Record<ChatMode, string> = {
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

const PROVIDER_DEFAULTS: Record<
  Exclude<SecondaryProviderKind, "custom">,
  { baseUrl: string; model: string }
> = {
  openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    model: "meta-llama/llama-3.3-70b-instruct:free",
  },
};

function clampInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  const parsed = Number.parseInt(raw || "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function parseModelList(raw: string | undefined, defaults: string[]): string[] {
  if (raw === undefined) return [...defaults];
  const items = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[a-zA-Z0-9._-]+$/.test(s));
  return items.slice(0, 5);
}

function isSafeHttpsBaseUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "::1" ||
      host === "[::1]"
    ) {
      return false;
    }
    // Block literal private / loopback / link-local IPv4 ranges
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const a = Number(ipv4[1]);
      const b = Number(ipv4[2]);
      if (
        a === 10 ||
        a === 127 ||
        a === 0 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        a >= 224
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

const KNOWN_DEPRECATED_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
]);

function dedupeModels(models: string[], exclude?: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of models) {
    const m = raw.trim();
    if (!m || m === exclude || KNOWN_DEPRECATED_MODELS.has(m) || seen.has(m)) {
      continue;
    }
    seen.add(m);
    out.push(m);
  }
  return out;
}

export function loadAiConfig(): AiConfig {
  const geminiApiKey = (process.env.GEMINI_API_KEY || "").trim();
  const primaryCandidate = (process.env.GEMINI_MODEL || "").trim();
  const primaryModel =
    /^[a-zA-Z0-9._-]+$/.test(primaryCandidate) &&
    !KNOWN_DEPRECATED_MODELS.has(primaryCandidate)
      ? primaryCandidate
      : DEFAULT_PRIMARY_MODEL;

  const fallbackModels = dedupeModels(
    [
      ...parseModelList(process.env.GEMINI_FALLBACK_MODELS, DEFAULT_FALLBACK_MODELS),
      DEFAULT_PRIMARY_MODEL,
      ...DEFAULT_FALLBACK_MODELS,
    ],
    primaryModel
  );

  const searchCandidate = (process.env.GEMINI_SEARCH_MODEL || "").trim();
  const searchModel =
    /^[a-zA-Z0-9._-]+$/.test(searchCandidate) &&
    !KNOWN_DEPRECATED_MODELS.has(searchCandidate)
      ? searchCandidate
      : DEFAULT_SEARCH_MODEL;

  const searchFallbackModels = dedupeModels(
    [
      ...parseModelList(
        process.env.GEMINI_SEARCH_FALLBACK_MODELS,
        DEFAULT_SEARCH_FALLBACK_MODELS
      ),
      DEFAULT_SEARCH_MODEL,
      ...DEFAULT_SEARCH_FALLBACK_MODELS,
    ],
    searchModel
  );

  const imageCandidate = (process.env.GEMINI_IMAGE_MODEL || "").trim();
  const imageModel = /^[a-zA-Z0-9._-]+$/.test(imageCandidate)
    ? imageCandidate
    : DEFAULT_IMAGE_MODEL;

  const imageFallbackModels = parseModelList(
    process.env.GEMINI_IMAGE_FALLBACK_MODELS,
    []
  ).filter((m) => m !== imageModel);

  const rawProvider = (process.env.SECONDARY_AI_PROVIDER || "")
    .trim()
    .toLowerCase();
  const secondaryDisabled =
    rawProvider === "none" || rawProvider === "off" || rawProvider === "disabled";
  const provider: SecondaryProviderKind =
    rawProvider === "groq" ||
    rawProvider === "openrouter" ||
    rawProvider === "custom" ||
    rawProvider === "openai"
      ? rawProvider
      : process.env.GROQ_API_KEY
        ? "groq"
        : process.env.OPENROUTER_API_KEY
          ? "openrouter"
          : "openai";

  const secondaryApiKey = (
    process.env.SECONDARY_AI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GROQ_API_KEY ||
    process.env.OPENROUTER_API_KEY ||
    ""
  ).trim();
  const defaults =
    provider === "custom" ? { baseUrl: "", model: "" } : PROVIDER_DEFAULTS[provider];
  const rawBaseUrl = (process.env.SECONDARY_AI_BASE_URL || defaults.baseUrl)
    .trim()
    .replace(/\/+$/, "");
  const secondaryModel = (
    process.env.SECONDARY_AI_MODEL || defaults.model
  ).trim();
  const secondaryEnabled = Boolean(
    !secondaryDisabled &&
      secondaryApiKey &&
      rawBaseUrl &&
      secondaryModel &&
      isSafeHttpsBaseUrl(rawBaseUrl)
  );

  return {
    geminiApiKey,
    primaryModel,
    fallbackModels,
    searchModel,
    searchFallbackModels,
    imageModel,
    imageFallbackModels,
    secondary: {
      enabled: secondaryEnabled,
      provider,
      apiKey: secondaryApiKey,
      baseUrl: rawBaseUrl,
      model: secondaryModel,
    },
    chatTimeoutMs: clampInt(process.env.AI_REQUEST_TIMEOUT_MS, 25_000, 3_000, 120_000),
    imageTimeoutMs: clampInt(process.env.AI_IMAGE_TIMEOUT_MS, 60_000, 5_000, 180_000),
    maxRetries: clampInt(process.env.AI_MAX_RETRIES, 3, 1, 5),
    rateLimits: {
      chatPerMin: clampInt(process.env.RATE_LIMIT_CHAT_PER_MIN, 12, 1, 120),
      chatPerDay: clampInt(process.env.RATE_LIMIT_CHAT_PER_DAY, 150, 5, 10_000),
      imagePerDay: clampInt(process.env.RATE_LIMIT_IMAGE_PER_DAY, 5, 1, 500),
    },
    metricsToken: (process.env.METRICS_TOKEN || "").trim(),
  };
}

export function createRequestId(): string {
  return crypto.randomBytes(6).toString("hex");
}

export function redactSecrets(input: string, extraSecrets: string[] = []): string {
  let out = input;
  for (const secret of extraSecrets) {
    if (secret && secret.length >= 6) {
      out = out.split(secret).join("[REDACTED]");
    }
  }
  out = out
    .replace(/AIza[0-9A-Za-z\-_]{16,}/g, "[REDACTED_KEY]")
    .replace(/sk-(?:or-v1-|proj-)?[0-9A-Za-z\-_]{16,}/g, "[REDACTED_KEY]")
    .replace(/gsk_[0-9A-Za-z\-_]{16,}/g, "[REDACTED_KEY]")
    .replace(/Bearer\s+[0-9A-Za-z\-_.]{12,}/gi, "Bearer [REDACTED]");
  return out.slice(0, 300);
}

export function detectSinhalaOrSinglish(text: string): boolean {
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (code !== undefined && code >= 0x0d80 && code <= 0x0dff) {
      return true;
    }
  }
  const words = new Set(text.toLowerCase().match(/[a-z]+/g) || []);
  let matches = 0;
  for (const w of words) {
    if (SINGLISH_MARKERS.has(w)) {
      matches += 1;
      if (matches >= 2) return true;
    }
  }
  return false;
}

const FOREIGN_INDIC_RE =
  /[\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/g;

const OTHER_LANG_REQUEST_RE =
  /\b(tamil|demala|thamil|hindi|malayalam|telugu|kannada|bengali|gujarati|punjabi|marathi|urdu|arabic|sanskrit|japanese|korean|chinese|mandarin|french|spanish|german|russian|portuguese|italian)\b|දෙමළ|හින්දි|සංස්කෘත|මලයාලම්|තෙළිඟු|කන්නඩ|බෙංගාලි|අරාබි|ජපන්|කොරියන්|චීන/i;

export function userRequestedOtherScript(userMessage: string): boolean {
  if (OTHER_LANG_REQUEST_RE.test(userMessage)) return true;
  FOREIGN_INDIC_RE.lastIndex = 0;
  return FOREIGN_INDIC_RE.test(userMessage);
}

export function sanitizeResponseText(
  text: string,
  userMessage: string
): string {
  if (!text) return text;
  if (userRequestedOtherScript(userMessage)) return text;
  FOREIGN_INDIC_RE.lastIndex = 0;
  if (!FOREIGN_INDIC_RE.test(text)) return text;
  FOREIGN_INDIC_RE.lastIndex = 0;
  return text.replace(FOREIGN_INDIC_RE, "");
}

export function replyLanguageInstruction(text: string): string {
  const allowOtherScripts = userRequestedOtherScript(text);
  const noDriftRule = allowOtherScripts
    ? ""
    : " STRICT SCRIPT RULE: NEVER switch to or mix Tamil (தமிழ்), Hindi/Devanagari (हिन्दी), Malayalam, Telugu, Kannada, Bengali, Gujarati, or Punjabi characters anywhere in your reply. NEVER output garbled symbol sequences such as !$# in prose. Use clean Sinhala Unicode (සිංහල) only, plus English only for proper nouns, technical terms, URLs, and code blocks.";

  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (code !== undefined && code >= 0x0d80 && code <= 0x0dff) {
      return `පරිශීලකයා සිංහල අකුරින් ලියා ඇත. සම්පූර්ණ පිළිතුර ස්වාභාවික, පැහැදිලි, නිවැරදි ශ්‍රී ලාංකික සිංහලෙන් පමණක් ලියන්න. පිළිතුර මැද දෙමළ, හින්දි හෝ වෙනත් ඉන්දියානු අකුරු කිසිසේත්ම මිශ්‍ර නොකරන්න. English පරිවර්තන එකතු නොකරන්න; නිසි නාම, තාක්ෂණික නාම, URL සහ කේත පමණක් English විය හැක.${noDriftRule}`;
    }
  }
  const words = new Set(text.toLowerCase().match(/[a-z]+/g) || []);
  let matches = 0;
  for (const w of words) {
    if (SINGLISH_MARKERS.has(w)) {
      matches += 1;
      if (matches >= 2) {
        return `The user writes Sinhala in Latin letters (Singlish). Reply ONLY in natural, accurate Sri Lankan Sinhala Unicode script. Do NOT add English translation.${noDriftRule}`;
      }
    }
  }
  return `Reply in clear, confident, well-structured English unless the user explicitly requests another language.${
    allowOtherScripts
      ? ""
      : " NEVER mix unrelated scripts such as Tamil or Hindi/Devanagari into your reply, and avoid garbled punctuation sequences."
  }`;
}

export function resolveUiLang(explicit: unknown, text: string): UiLang {
  if (explicit === "si") return "si";
  if (explicit === "en") return "en";
  return detectSinhalaOrSinglish(text) ? "si" : "en";
}

export function getFriendlyError(
  code: ErrorCode,
  lang: UiLang,
  kind: "chat" | "image" = "chat"
): string {
  if (lang === "si") {
    switch (code) {
      case "missing_key":
        return "JARVIS AI තවම සකස් කර නැහැ. සේවාදායකයේ (server) API Key එක එක් කළ යුතුයි.";
      case "invalid_key":
        return "AI සේවාවේ API Key එක වලංගු නැහැ. Settings > Secrets හෝ environment variables පරීක්ෂා කරන්න.";
      case "quota_hard":
        return kind === "image"
          ? "රූප සෑදීම (Image Studio) සඳහා Gemini Free Tier සීමාව 0යි — එයට billing සක්‍රීය කළ API Key එකක් අවශ්‍යයි. සාමාන්‍ය Chat, Sinhala & English, Coding, Voice සහ Photo පරීක්ෂා කිරීම නොමිලේම වැඩ කරයි."
          : "AI සේවාවේ නොමිලේ භාවිත සීමාව අවසන් වී ඇත. මඳක් පසුව නැවත උත්සාහ කරන්න හෝ billing සක්‍රීය API Key එකක් භාවිත කරන්න.";
      case "rate_limit":
        return "ඉල්ලීම් ගණන වැඩි නිසා තාවකාලිකව නවතා තිබෙනවා. තත්පර කිහිපයකින් නැවත උත්සාහ කරන්න.";
      case "overloaded":
        return "AI සේවාව දැන් කාර්යබහුලයි. ස්වයංක්‍රීයව නැවත උත්සාහ කළත් පිළිතුරක් ලැබුණේ නැහැ — මොහොතකින් නැවත උත්සාහ කරන්න.";
      case "timeout":
        return "AI පිළිතුර ලැබීමට වැඩි වේලාවක් ගත වුණා. කෙටි ප්‍රශ්නයකින් හෝ මඳක් පසුව නැවත උත්සාහ කරන්න.";
      case "network":
        return "AI සේවාවට සම්බන්ධ වීමට නොහැකි වුණා. අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කර නැවත උත්සාහ කරන්න.";
      case "search_unavailable":
        return "සජීවී Web Search සේවාවේ දැනට quota සීමාවට පැමිණ තිබෙනවා. Web Search ක්‍රියාවිරහිත (off) කර සාමාන්‍ය Chat එකෙන් අහන්න.";
      case "empty_response":
        return "JARVIS වෙතින් පිළිතුරක් ලැබුණේ නැහැ. කරුණාකර වෙනත් විදිහකට ප්‍රශ්නය අසන්න.";
      case "invalid_input":
        return "ඇතුළත් කළ පණිවිඩය හෝ ගොනුව වලංගු නැහැ. කරුණාකර නැවත පරීක්ෂා කරන්න.";
      default:
        return kind === "image"
          ? "රූපය සෑදීමේදී තාවකාලික දෝෂයක් ඇති වුණා. මඳක් පසුව නැවත උත්සාහ කරන්න."
          : "AI සේවාවේ තාවකාලික දෝෂයක් ඇති වුණා. මඳක් පසුව නැවත උත්සාහ කරන්න.";
    }
  }

  switch (code) {
    case "missing_key":
      return "JARVIS AI is not configured yet. Please add a valid server-side API key in your environment settings.";
    case "invalid_key":
      return "The AI service API key is invalid or unauthorized. Please check Settings > Secrets or server environment variables.";
    case "quota_hard":
      return kind === "image"
        ? "Image Studio requires a billing-enabled Gemini API key (free-tier quota is 0). Normal Chat, Sinhala & English, Coding, Voice, and Photo reading continue to work free."
        : "The AI service quota has been reached for this plan. Please try again later or configure a billing-enabled API key.";
    case "rate_limit":
      return "Too many requests right now. Please wait a few seconds and try again.";
    case "overloaded":
      return "The AI models are temporarily busy even after automatic retries and fallbacks. Please try again shortly.";
    case "timeout":
      return "The AI request timed out before finishing. Please try a shorter prompt or retry in a moment.";
    case "network":
      return "Could not reach the AI service right now. Please check your connection and try again.";
    case "search_unavailable":
      return "Live Web Search is temporarily unavailable due to quota limits. Turn off Web Search to continue with regular chat.";
    case "empty_response":
      return "JARVIS did not return a response. Please try rephrasing your prompt.";
    case "invalid_input":
      return "The submitted message or attachment is invalid. Please check and try again.";
    default:
      return kind === "image"
        ? "Something went wrong while generating the image. Please try again shortly."
        : "A temporary AI service error occurred. Please try again in a moment.";
  }
}

export function classifyApiError(
  httpStatus: number,
  rawMessage: string
): { code: ErrorCode; retryable: boolean; shouldFallback: boolean } {
  const msg = rawMessage.toLowerCase();
  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    /api[_\s-]?key[_\s-]?invalid|permission[_\s-]?denied|unauthorized/.test(msg)
  ) {
    return { code: "invalid_key", retryable: false, shouldFallback: false };
  }
  if (httpStatus === 404 || /no longer available|not found|not supported/.test(msg)) {
    return { code: "upstream_error", retryable: false, shouldFallback: true };
  }
  if (httpStatus === 429 && /limit:\s*0/.test(msg)) {
    return { code: "quota_hard", retryable: false, shouldFallback: true };
  }
  if (httpStatus === 429 || /rate limit|too many requests|quota/.test(msg)) {
    const isDailyQuota = /per day|exceeded your current quota/.test(msg);
    return {
      code: isDailyQuota ? "quota_hard" : "rate_limit",
      retryable: !isDailyQuota,
      shouldFallback: true,
    };
  }
  if (
    httpStatus === 503 ||
    /high demand|overloaded|try again later|unavailable/.test(msg)
  ) {
    return { code: "overloaded", retryable: true, shouldFallback: true };
  }
  if (httpStatus === 504 || httpStatus === 408 || /timeout|aborted/.test(msg)) {
    return { code: "timeout", retryable: true, shouldFallback: true };
  }
  if (httpStatus === 500 || httpStatus === 502) {
    return { code: "upstream_error", retryable: true, shouldFallback: true };
  }
  return { code: "upstream_error", retryable: false, shouldFallback: true };
}

export function computeBackoffMs(
  attempt: number,
  retryAfterHeader?: string | null
): number {
  if (retryAfterHeader) {
    const parsed = Number.parseFloat(retryAfterHeader);
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 8) {
      return Math.round(parsed * 1000);
    }
  }
  const base = Math.min(4000, 450 * Math.pow(2, attempt - 1));
  const jitter = Math.floor(Math.random() * 250);
  return base + jitter;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

// --- Structured Logger (Zero Secrets / Zero Prompts) ---
export interface LogPayload {
  event: string;
  level?: "info" | "warn" | "error";
  requestId?: string;
  route?: string;
  provider?: string;
  model?: string;
  mode?: string;
  webSearch?: boolean;
  stream?: boolean;
  hasAttachment?: boolean;
  attempt?: number;
  fallbackUsed?: boolean;
  status?: number;
  latencyMs?: number;
  promptChars?: number;
  errorCode?: string;
  detail?: string;
}

export function logEvent(payload: LogPayload, secrets: string[] = []): void {
  const level = payload.level || "info";
  const record = {
    ts: new Date().toISOString(),
    level,
    event: payload.event,
    ...(payload.requestId ? { requestId: payload.requestId } : {}),
    ...(payload.route ? { route: payload.route } : {}),
    ...(payload.provider ? { provider: payload.provider } : {}),
    ...(payload.model ? { model: payload.model } : {}),
    ...(payload.mode ? { mode: payload.mode } : {}),
    ...(payload.webSearch !== undefined ? { webSearch: payload.webSearch } : {}),
    ...(payload.stream !== undefined ? { stream: payload.stream } : {}),
    ...(payload.hasAttachment !== undefined
      ? { hasAttachment: payload.hasAttachment }
      : {}),
    ...(payload.attempt !== undefined ? { attempt: payload.attempt } : {}),
    ...(payload.fallbackUsed !== undefined
      ? { fallbackUsed: payload.fallbackUsed }
      : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.latencyMs !== undefined ? { latencyMs: payload.latencyMs } : {}),
    ...(payload.promptChars !== undefined
      ? { promptChars: payload.promptChars }
      : {}),
    ...(payload.errorCode ? { errorCode: payload.errorCode } : {}),
    ...(payload.detail ? { detail: redactSecrets(payload.detail, secrets) } : {}),
  };
  const line = JSON.stringify(record);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

// --- In-Memory Usage Monitoring ---
interface MetricsState {
  startedAt: number;
  totalRequests: number;
  chatRequests: number;
  imageRequests: number;
  successes: number;
  errors: number;
  retries: number;
  fallbacks: number;
  secondaryProviderUses: number;
  rateLimited: number;
  totalLatencyMs: number;
  latencySamples: number;
  byModel: Record<string, number>;
  byErrorCode: Record<string, number>;
}

const metrics: MetricsState = {
  startedAt: Date.now(),
  totalRequests: 0,
  chatRequests: 0,
  imageRequests: 0,
  successes: 0,
  errors: 0,
  retries: 0,
  fallbacks: 0,
  secondaryProviderUses: 0,
  rateLimited: 0,
  totalLatencyMs: 0,
  latencySamples: 0,
  byModel: {},
  byErrorCode: {},
};

export function recordMetric(event: {
  route: "chat" | "image";
  ok: boolean;
  model?: string;
  provider?: string;
  latencyMs?: number;
  retries?: number;
  fallbackUsed?: boolean;
  errorCode?: string;
  rateLimited?: boolean;
}): void {
  metrics.totalRequests += 1;
  if (event.route === "chat") metrics.chatRequests += 1;
  else metrics.imageRequests += 1;

  if (event.ok) metrics.successes += 1;
  else metrics.errors += 1;

  if (event.rateLimited) metrics.rateLimited += 1;
  if (event.retries && event.retries > 0) metrics.retries += event.retries;
  if (event.fallbackUsed) metrics.fallbacks += 1;
  if (event.provider && event.provider !== "gemini") {
    metrics.secondaryProviderUses += 1;
  }
  if (event.model) {
    metrics.byModel[event.model] = (metrics.byModel[event.model] || 0) + 1;
  }
  if (event.errorCode) {
    metrics.byErrorCode[event.errorCode] =
      (metrics.byErrorCode[event.errorCode] || 0) + 1;
  }
  if (event.latencyMs !== undefined && Number.isFinite(event.latencyMs)) {
    metrics.totalLatencyMs += event.latencyMs;
    metrics.latencySamples += 1;
  }
}

export function getMetricsSnapshot(config: AiConfig) {
  return {
    ok: true,
    uptimeSeconds: Math.floor((Date.now() - metrics.startedAt) / 1000),
    models: {
      primary: config.primaryModel,
      fallbacks: config.fallbackModels,
      search: config.searchModel,
      searchFallbacks: config.searchFallbackModels,
      image: config.imageModel,
      secondaryConfigured: config.secondary.enabled,
      secondaryProvider: config.secondary.enabled
        ? config.secondary.provider
        : null,
    },
    counts: {
      totalRequests: metrics.totalRequests,
      chatRequests: metrics.chatRequests,
      imageRequests: metrics.imageRequests,
      successes: metrics.successes,
      errors: metrics.errors,
      retries: metrics.retries,
      fallbacks: metrics.fallbacks,
      secondaryProviderUses: metrics.secondaryProviderUses,
      rateLimited: metrics.rateLimited,
    },
    avgLatencyMs:
      metrics.latencySamples > 0
        ? Math.round(metrics.totalLatencyMs / metrics.latencySamples)
        : 0,
    byModel: { ...metrics.byModel },
    byErrorCode: { ...metrics.byErrorCode },
  };
}

export function getUptimeSeconds(): number {
  return Math.floor((Date.now() - metrics.startedAt) / 1000);
}

export function verifyBearerToken(
  authHeader: string | string[] | undefined,
  expectedToken: string
): boolean {
  if (!expectedToken) return false;
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || !raw.startsWith("Bearer ")) return false;
  const provided = raw.slice(7).trim();
  const a = Buffer.from(provided);
  const b = Buffer.from(expectedToken);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// --- Memory-Bounded Sliding-Window Rate Limiter ---
const MAX_BUCKETS = 5000;
const rateStores = new Map<string, Map<string, number[]>>();

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

export function consumeRateLimit(
  bucketName: string,
  key: string,
  windowMs: number,
  limit: number,
  now = Date.now()
): RateLimitResult {
  let store = rateStores.get(bucketName);
  if (!store) {
    store = new Map<string, number[]>();
    rateStores.set(bucketName, store);
  }

  // Periodic pruning so memory stays bounded under load
  if (store.size > MAX_BUCKETS) {
    for (const [entryKey, timestamps] of store.entries()) {
      const fresh = timestamps.filter((ts) => now - ts <= windowMs);
      if (fresh.length === 0) store.delete(entryKey);
      else store.set(entryKey, fresh);
    }
    if (store.size > MAX_BUCKETS) {
      const firstKey = store.keys().next().value;
      if (firstKey !== undefined) store.delete(firstKey);
    }
  }

  const existing = store.get(key) || [];
  const fresh = existing.filter((ts) => now - ts <= windowMs);

  if (fresh.length >= limit) {
    store.set(key, fresh);
    const oldest = fresh[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    return { allowed: false, limit, remaining: 0, retryAfterSeconds };
  }

  fresh.push(now);
  store.set(key, fresh);
  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - fresh.length),
    retryAfterSeconds: 0,
  };
}

// --- Build Gemini Payload Per Model Family ---
export function buildGeminiChatPayload(
  model: string,
  system: string,
  contents: AiContentMessage[],
  webSearch: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    system_instruction: { parts: [{ text: system }] },
    contents,
  };
  if (/^gemini-helium|^gemini-4-helium/.test(model)) {
    payload.generationConfig = {
      thinkingConfig: { thinkingLevel: "MINIMAL" },
    };
  } else if (!/^gemini-4-/.test(model)) {
    payload.generationConfig = {
      temperature: 0.22,
      topP: 0.88,
      maxOutputTokens: 4096,
    };
  }
  if (webSearch) {
    payload.tools = [{ google_search: {} }];
  }
  return payload;
}

export function extractGroundingSources(
  candidate: NonNullable<GeminiResponse["candidates"]>[number] | undefined,
  seenUris: Set<string>,
  sources: GroundingSource[]
): void {
  const chunks = candidate?.groundingMetadata?.groundingChunks || [];
  for (const gc of chunks) {
    const uri = gc?.web?.uri;
    if (uri && /^https?:\/\//i.test(uri) && !seenUris.has(uri)) {
      seenUris.add(uri);
      sources.push({ title: gc.web?.title || uri, uri });
    }
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onExternalAbort, { once: true });

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (timedOut) {
      const timeoutErr = new Error("REQUEST_TIMEOUT");
      timeoutErr.name = "TimeoutError";
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}

export interface GeminiCallSuccess {
  ok: true;
  data: GeminiResponse;
  model: string;
  provider: "gemini";
  fallbackUsed: boolean;
  retriesUsed: number;
}

export interface AiCallFailure {
  ok: false;
  errorCode: ErrorCode;
  status: number;
  retriesUsed: number;
  fallbackUsed: boolean;
  lastDetail: string;
}

export async function callGeminiModelsWithFallback(options: {
  models: string[];
  apiKey: string;
  buildPayload: (model: string) => Record<string, unknown>;
  timeoutMs: number;
  maxRetries: number;
  requestId: string;
  route: "chat" | "image";
  webSearch?: boolean;
  signal?: AbortSignal;
  secrets: string[];
}): Promise<GeminiCallSuccess | AiCallFailure> {
  const uniqueModels = Array.from(new Set(options.models.filter(Boolean)));
  let totalRetries = 0;
  let lastErrorCode: ErrorCode = "upstream_error";
  let lastStatus = 502;
  let lastDetail = "";

  for (let mIdx = 0; mIdx < uniqueModels.length; mIdx += 1) {
    const model = uniqueModels[mIdx];
    const fallbackUsed = mIdx > 0;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const payload = options.buildPayload(model);

    for (let attempt = 1; attempt <= options.maxRetries; attempt += 1) {
      if (options.signal?.aborted) {
        return {
          ok: false,
          errorCode: "timeout",
          status: 499,
          retriesUsed: totalRetries,
          fallbackUsed,
          lastDetail: "Client aborted",
        };
      }

      const attemptStart = Date.now();
      try {
        const response = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": options.apiKey,
              "User-Agent": "aistudio-build",
            },
            body: JSON.stringify(payload),
          },
          options.timeoutMs,
          options.signal
        );

        if (response.ok) {
          const data = (await response.json()) as GeminiResponse;
          return {
            ok: true,
            data,
            model,
            provider: "gemini",
            fallbackUsed,
            retriesUsed: totalRetries,
          };
        }

        let rawMessage = `HTTP ${response.status}`;
        try {
          const errJson = (await response.json()) as GeminiResponse;
          if (errJson?.error?.message) rawMessage = errJson.error.message;
        } catch {
          // Keep HTTP status message
        }

        const classified = classifyApiError(response.status, rawMessage);
        lastErrorCode = classified.code;
        lastDetail = rawMessage;
        lastStatus =
          classified.code === "quota_hard" || classified.code === "rate_limit"
            ? 429
            : classified.code === "invalid_key"
              ? 401
              : 502;

        logEvent(
          {
            level: "warn",
            event: "gemini_attempt_failed",
            requestId: options.requestId,
            route: `/api/${options.route}`,
            provider: "gemini",
            model,
            webSearch: options.webSearch,
            attempt,
            fallbackUsed,
            status: response.status,
            latencyMs: Date.now() - attemptStart,
            errorCode: classified.code,
            detail: rawMessage,
          },
          options.secrets
        );

        if (!classified.retryable) {
          if (!classified.shouldFallback) {
            return {
              ok: false,
              errorCode: classified.code,
              status: lastStatus,
              retriesUsed: totalRetries,
              fallbackUsed,
              lastDetail,
            };
          }
          break; // Move directly to next fallback model
        }

        if (attempt < options.maxRetries) {
          totalRetries += 1;
          const waitMs = computeBackoffMs(
            attempt,
            response.headers.get("retry-after")
          );
          await sleep(waitMs, options.signal);
          continue;
        }
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === "TimeoutError";
        lastErrorCode = isTimeout ? "timeout" : "network";
        lastStatus = isTimeout ? 504 : 503;
        lastDetail = err instanceof Error ? err.message : "Network error";

        logEvent(
          {
            level: "warn",
            event: "gemini_attempt_exception",
            requestId: options.requestId,
            route: `/api/${options.route}`,
            provider: "gemini",
            model,
            attempt,
            fallbackUsed,
            latencyMs: Date.now() - attemptStart,
            errorCode: lastErrorCode,
            detail: lastDetail,
          },
          options.secrets
        );

        if (attempt < options.maxRetries && !options.signal?.aborted) {
          totalRetries += 1;
          await sleep(computeBackoffMs(attempt), options.signal);
          continue;
        }
      }
    }
  }

  return {
    ok: false,
    errorCode: lastErrorCode,
    status: lastStatus,
    retriesUsed: totalRetries,
    fallbackUsed: uniqueModels.length > 1,
    lastDetail,
  };
}

// --- Streaming Gemini With Retry & Model Fallback (before first chunk) ---
export interface StreamResult {
  ok: true;
  provider: "gemini" | SecondaryProviderKind;
  model: string;
  fallbackUsed: boolean;
  retriesUsed: number;
  emittedAny: boolean;
  sources: GroundingSource[];
}

export async function streamGeminiModelsWithFallback(options: {
  models: string[];
  apiKey: string;
  buildPayload: (model: string) => Record<string, unknown>;
  timeoutMs: number;
  maxRetries: number;
  requestId: string;
  webSearch: boolean;
  signal?: AbortSignal;
  secrets: string[];
  onDelta: (text: string) => void;
}): Promise<StreamResult | AiCallFailure> {
  const uniqueModels = Array.from(new Set(options.models.filter(Boolean)));
  let totalRetries = 0;
  let lastErrorCode: ErrorCode = "upstream_error";
  let lastStatus = 502;
  let lastDetail = "";

  for (let mIdx = 0; mIdx < uniqueModels.length; mIdx += 1) {
    const model = uniqueModels[mIdx];
    const fallbackUsed = mIdx > 0;
    const sseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
    const payload = options.buildPayload(model);

    for (let attempt = 1; attempt <= options.maxRetries; attempt += 1) {
      if (options.signal?.aborted) {
        return {
          ok: false,
          errorCode: "timeout",
          status: 499,
          retriesUsed: totalRetries,
          fallbackUsed,
          lastDetail: "Client aborted",
        };
      }

      const attemptStart = Date.now();
      let emittedAny = false;
      const seenUris = new Set<string>();
      const sources: GroundingSource[] = [];

      try {
        const upstream = await fetchWithTimeout(
          sseUrl,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": options.apiKey,
              "User-Agent": "aistudio-build",
            },
            body: JSON.stringify(payload),
          },
          options.timeoutMs,
          options.signal
        );

        if (!upstream.ok || !upstream.body) {
          let rawMessage = `HTTP ${upstream.status}`;
          try {
            const errJson = (await upstream.json()) as GeminiResponse;
            if (errJson?.error?.message) rawMessage = errJson.error.message;
          } catch {
            // Keep HTTP status message
          }
          const classified = classifyApiError(upstream.status, rawMessage);
          lastErrorCode = classified.code;
          lastDetail = rawMessage;
          lastStatus =
            classified.code === "quota_hard" || classified.code === "rate_limit"
              ? 429
              : classified.code === "invalid_key"
                ? 401
                : 502;

          logEvent(
            {
              level: "warn",
              event: "gemini_stream_open_failed",
              requestId: options.requestId,
              route: "/api/chat",
              provider: "gemini",
              model,
              webSearch: options.webSearch,
              stream: true,
              attempt,
              fallbackUsed,
              status: upstream.status,
              latencyMs: Date.now() - attemptStart,
              errorCode: classified.code,
              detail: rawMessage,
            },
            options.secrets
          );

          if (!classified.retryable) {
            if (!classified.shouldFallback) {
              return {
                ok: false,
                errorCode: classified.code,
                status: lastStatus,
                retriesUsed: totalRetries,
                fallbackUsed,
                lastDetail,
              };
            }
            break;
          }
          if (attempt < options.maxRetries) {
            totalRetries += 1;
            await sleep(
              computeBackoffMs(attempt, upstream.headers.get("retry-after")),
              options.signal
            );
            continue;
          }
          break;
        }

        const reader = upstream.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        const processLine = (rawLine: string) => {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) return;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr || jsonStr === "[DONE]") return;
          try {
            const chunk = JSON.parse(jsonStr) as GeminiResponse;
            const candidate = chunk.candidates?.[0];
            for (const part of candidate?.content?.parts || []) {
              if (part.text) {
                emittedAny = true;
                options.onDelta(part.text);
              }
            }
            extractGroundingSources(candidate, seenUris, sources);
          } catch {
            // Ignore malformed SSE fragment
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) processLine(line);
        }
        buffer += decoder.decode();
        if (buffer.trim()) processLine(buffer);

        if (emittedAny) {
          return {
            ok: true,
            provider: "gemini",
            model,
            fallbackUsed,
            retriesUsed: totalRetries,
            emittedAny: true,
            sources,
          };
        }

        lastErrorCode = "empty_response";
        lastDetail = "Empty stream response";
        if (attempt < options.maxRetries) {
          totalRetries += 1;
          await sleep(computeBackoffMs(attempt), options.signal);
          continue;
        }
      } catch (err) {
        if (emittedAny) {
          // Stream already started; do not replay/duplicate text
          return {
            ok: true,
            provider: "gemini",
            model,
            fallbackUsed,
            retriesUsed: totalRetries,
            emittedAny: true,
            sources,
          };
        }
        const isTimeout = err instanceof Error && err.name === "TimeoutError";
        lastErrorCode = isTimeout ? "timeout" : "network";
        lastStatus = isTimeout ? 504 : 503;
        lastDetail = err instanceof Error ? err.message : "Stream network error";

        logEvent(
          {
            level: "warn",
            event: "gemini_stream_exception",
            requestId: options.requestId,
            route: "/api/chat",
            provider: "gemini",
            model,
            stream: true,
            attempt,
            fallbackUsed,
            latencyMs: Date.now() - attemptStart,
            errorCode: lastErrorCode,
            detail: lastDetail,
          },
          options.secrets
        );

        if (attempt < options.maxRetries && !options.signal?.aborted) {
          totalRetries += 1;
          await sleep(computeBackoffMs(attempt), options.signal);
          continue;
        }
      }
    }
  }

  return {
    ok: false,
    errorCode: lastErrorCode,
    status: lastStatus,
    retriesUsed: totalRetries,
    fallbackUsed: uniqueModels.length > 1,
    lastDetail,
  };
}

// --- Optional Secondary AI Provider (OpenAI-compatible HTTPS endpoint) ---
function convertToOpenAiMessages(
  system: string,
  contents: AiContentMessage[]
): Array<{
  role: "system" | "user" | "assistant";
  content: string | Array<Record<string, unknown>>;
}> {
  const messages: Array<{
    role: "system" | "user" | "assistant";
    content: string | Array<Record<string, unknown>>;
  }> = [{ role: "system", content: system }];

  for (const item of contents) {
    const role = item.role === "model" ? "assistant" : "user";
    const hasInline = item.parts.some((p) => "inline_data" in p);
    if (!hasInline) {
      const text = item.parts
        .map((p) => ("text" in p ? p.text : ""))
        .filter(Boolean)
        .join("\n");
      if (text) messages.push({ role, content: text });
    } else {
      const parts: Array<Record<string, unknown>> = [];
      for (const p of item.parts) {
        if ("text" in p && p.text) {
          parts.push({ type: "text", text: p.text });
        } else if ("inline_data" in p) {
          parts.push({
            type: "image_url",
            image_url: {
              url: `data:${p.inline_data.mime_type};base64,${p.inline_data.data}`,
            },
          });
        }
      }
      if (parts.length > 0) messages.push({ role, content: parts });
    }
  }
  return messages;
}

export async function callSecondaryProvider(options: {
  config: AiConfig["secondary"];
  system: string;
  contents: AiContentMessage[];
  timeoutMs: number;
  requestId: string;
  signal?: AbortSignal;
  secrets: string[];
}): Promise<
  | { ok: true; answer: string; model: string; provider: SecondaryProviderKind }
  | AiCallFailure
> {
  if (!options.config.enabled) {
    return {
      ok: false,
      errorCode: "missing_key",
      status: 503,
      retriesUsed: 0,
      fallbackUsed: true,
      lastDetail: "Secondary provider disabled",
    };
  }

  const endpoint = `${options.config.baseUrl}/chat/completions`;
  const start = Date.now();
  try {
    const response = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${options.config.apiKey}`,
        },
        body: JSON.stringify({
          model: options.config.model,
          messages: convertToOpenAiMessages(options.system, options.contents),
          temperature: 0.4,
          max_tokens: 2048,
        }),
      },
      options.timeoutMs,
      options.signal
    );

    if (!response.ok) {
      const text = await response.text().catch(() => `HTTP ${response.status}`);
      const classified = classifyApiError(response.status, text);
      logEvent(
        {
          level: "warn",
          event: "secondary_provider_failed",
          requestId: options.requestId,
          route: "/api/chat",
          provider: options.config.provider,
          model: options.config.model,
          status: response.status,
          latencyMs: Date.now() - start,
          errorCode: classified.code,
          detail: text,
        },
        options.secrets
      );
      return {
        ok: false,
        errorCode: classified.code,
        status: response.status === 429 ? 429 : 502,
        retriesUsed: 0,
        fallbackUsed: true,
        lastDetail: text,
      };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const answer = data.choices?.[0]?.message?.content?.trim() || "";
    if (!answer) {
      return {
        ok: false,
        errorCode: "empty_response",
        status: 502,
        retriesUsed: 0,
        fallbackUsed: true,
        lastDetail: "Empty secondary provider response",
      };
    }

    return {
      ok: true,
      answer,
      model: options.config.model,
      provider: options.config.provider,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      ok: false,
      errorCode: isTimeout ? "timeout" : "network",
      status: isTimeout ? 504 : 503,
      retriesUsed: 0,
      fallbackUsed: true,
      lastDetail: err instanceof Error ? err.message : "Secondary error",
    };
  }
}

export async function streamSecondaryProvider(options: {
  config: AiConfig["secondary"];
  system: string;
  contents: AiContentMessage[];
  timeoutMs: number;
  requestId: string;
  signal?: AbortSignal;
  secrets: string[];
  onDelta: (text: string) => void;
}): Promise<StreamResult | AiCallFailure> {
  if (!options.config.enabled) {
    return {
      ok: false,
      errorCode: "missing_key",
      status: 503,
      retriesUsed: 0,
      fallbackUsed: true,
      lastDetail: "Secondary provider disabled",
    };
  }

  const endpoint = `${options.config.baseUrl}/chat/completions`;
  const start = Date.now();
  let emittedAny = false;

  try {
    const response = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${options.config.apiKey}`,
        },
        body: JSON.stringify({
          model: options.config.model,
          messages: convertToOpenAiMessages(options.system, options.contents),
          temperature: 0.4,
          max_tokens: 2048,
          stream: true,
        }),
      },
      options.timeoutMs,
      options.signal
    );

    if (!response.ok || !response.body) {
      const text = await response.text().catch(() => `HTTP ${response.status}`);
      const classified = classifyApiError(response.status, text);
      logEvent(
        {
          level: "warn",
          event: "secondary_stream_failed",
          requestId: options.requestId,
          route: "/api/chat",
          provider: options.config.provider,
          model: options.config.model,
          status: response.status,
          latencyMs: Date.now() - start,
          errorCode: classified.code,
          detail: text,
        },
        options.secrets
      );
      return {
        ok: false,
        errorCode: classified.code,
        status: response.status === 429 ? 429 : 502,
        retriesUsed: 0,
        fallbackUsed: true,
        lastDetail: text,
      };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    const processLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) return;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr || jsonStr === "[DONE]") return;
      try {
        const chunk = JSON.parse(jsonStr) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) {
          emittedAny = true;
          options.onDelta(delta);
        }
      } catch {
        // Ignore malformed SSE fragment
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) processLine(line);
    }
    buffer += decoder.decode();
    if (buffer.trim()) processLine(buffer);

    if (!emittedAny) {
      return {
        ok: false,
        errorCode: "empty_response",
        status: 502,
        retriesUsed: 0,
        fallbackUsed: true,
        lastDetail: "Empty secondary stream",
      };
    }

    return {
      ok: true,
      provider: options.config.provider,
      model: options.config.model,
      fallbackUsed: true,
      retriesUsed: 0,
      emittedAny: true,
      sources: [],
    };
  } catch (err) {
    if (emittedAny) {
      return {
        ok: true,
        provider: options.config.provider,
        model: options.config.model,
        fallbackUsed: true,
        retriesUsed: 0,
        emittedAny: true,
        sources: [],
      };
    }
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      ok: false,
      errorCode: isTimeout ? "timeout" : "network",
      status: isTimeout ? 504 : 503,
      retriesUsed: 0,
      fallbackUsed: true,
      lastDetail: err instanceof Error ? err.message : "Secondary stream error",
    };
  }
}

export function getSvgDimensions(aspectRatio: string): {
  width: number;
  height: number;
} {
  switch (aspectRatio) {
    case "16:9":
      return { width: 1280, height: 720 };
    case "4:3":
      return { width: 1024, height: 768 };
    case "3:4":
      return { width: 900, height: 1200 };
    case "4:5":
      return { width: 960, height: 1200 };
    case "9:16":
      return { width: 720, height: 1280 };
    default:
      return { width: 1024, height: 1024 };
  }
}

const SVG_MOOD_PALETTES: Record<string, string> = {
  sunset: "Golden amber (#f59e0b), burnt orange (#ea580c), coral pink (#fb7185), deep violet (#3b0764), warm cream highlights (#fef3c7).",
  neon: "Electric cyan (#22d3ee), vibrant magenta (#e879f9), deep indigo (#1e1b4b), obsidian night (#050816), crisp white rim lights (#f8fafc).",
  ocean: "Deep navy (#0c4a6e), cerulean (#0284c7), turquoise (#2dd4bf), seafoam mist (#ccfbf1), pale sky (#e0f2fe).",
  emerald: "Deep pine (#064e3b), rich emerald (#059669), warm sage (#6ee7b7), sunlit moss (#bef264), misty cream (#ecfdf5).",
  royal: "Midnight blue (#0f172a), royal indigo (#312e81), metallic gold (#fbbf24), warm amber (#f59e0b), ivory highlights (#fffbeb).",
  pastel: "Soft blush (#fbcfe8), lavender (#ddd6fe), butter yellow (#fef08a), sky mist (#bae6fd), clean warm white (#fffdf9).",
};

export function buildSvgArtworkPayload(
  prompt: string,
  aspectRatio: string,
  mood?: string
): Record<string, unknown> {
  const { width, height } = getSvgDimensions(aspectRatio);
  const paletteHint =
    mood && SVG_MOOD_PALETTES[mood]
      ? `\n- Color mood palette: ${SVG_MOOD_PALETTES[mood]}`
      : "";
  const hasSinhala = /[\u0D80-\u0DFF]/.test(prompt);
  const typographyHint = hasSinhala
    ? `\n- Sinhala text rule: Render requested Sinhala text cleanly with font-family="'Noto Sans Sinhala', 'Plus Jakarta Sans', sans-serif", bold weight, centered or balanced away from focal art, with a soft dark/gold halo or translucent backdrop ribbon so every letter is crystal clear and readable.`
    : `\n- If the user requests a greeting card, poster, banner, or title text, use crisp layered typography (font-family="'Outfit', 'Noto Sans Sinhala', 'Plus Jakarta Sans', sans-serif") with balanced hierarchy and subtle shadow/glow for high contrast.`;
  return {
    system_instruction: {
      parts: [
        {
          text: `You are a world-class editorial vector illustrator, festival poster artist, and graphic designer (Behance / Dribbble featured level).
Create a breathtaking, richly layered, print-ready original SVG artwork that faithfully depicts the user's prompt.
Strict rules:
- Output ONLY raw valid SVG markup starting with <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"> and ending with </svg>.
- Do NOT include markdown fences, comments, prose, <script>, <foreignObject>, <iframe>, <image>, event handlers, or external URLs.
- Use rich visual craft:
  1. Multi-stop <linearGradient> and <radialGradient> skies, warm sunlight halos, golden metallic sheen, and smooth surface shading inside <defs>.
  2. Soft atmospheric lighting via <filter id="softGlow"><feGaussianBlur stdDeviation="10" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter> and <filter id="softShadow"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000000" flood-opacity="0.32"/></filter> to elevate focal subjects, oil lamps, lotus flowers, sun/moon, or neon lights.
  3. Clear depth stacking: luminous sky & sunbeams -> distant mountains/stupas/clouds haze -> midground landmarks/architecture -> detailed focal subject with rim lighting & layered petals/folds -> ornamental frame or foreground florals/lamps/water reflections -> subtle vignette.
  4. When designing greeting cards or festival posters, frame edges tastefully with golden corner motifs, blooming lotus/frangipani petals, or sparkling bokeh particles without crowding the subject or text.
  5. Cohesive harmonious colors, graceful cubic/quadratic curves (C/Q/S paths), and refined proportions.${paletteHint}${typographyHint}
- Keep markup clean, richly detailed, and complete (roughly 6 KB to 22 KB, around 80-180 SVG elements total) and ALWAYS close cleanly with </svg>.`,
        },
      ],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Design a stunning, richly detailed, complete ${width}x${height} (${aspectRatio}) vector SVG artwork for: ${prompt}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.6,
      maxOutputTokens: 12288,
    },
  };
}

export function sanitizeSvgArtwork(
  rawText: string,
  aspectRatio: string
): string | null {
  if (!rawText) return null;
  let cleaned = rawText
    .replace(/```(?:svg|xml|html)?\s*/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.search(/<svg\b/i);
  const end = cleaned.toLowerCase().lastIndexOf("</svg>");
  if (start === -1 || end === -1 || end <= start) return null;
  cleaned = cleaned.slice(start, end + 6);

  // Strip comments and potentially unsafe elements/attributes
  cleaned = cleaned
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<script\b[^>]*\/?>/gi, "")
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<foreignObject\b[^>]*\/?>/gi, "")
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, "")
    .replace(/<iframe\b[^>]*\/?>/gi, "")
    .replace(/<object\b[\s\S]*?<\/object>/gi, "")
    .replace(/<object\b[^>]*\/?>/gi, "")
    .replace(/<embed\b[^>]*\/?>/gi, "")
    .replace(/<image\b[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /\s+(?:xlink:)?href\s*=\s*(?:"(?!#)[^"]*"|'(?!#)[^']*'|[^\s>]+)/gi,
      ""
    )
    .replace(/url\(\s*['"]?(?!#)[^)'"]*['"]?\s*\)/gi, "none");

  // Escape stray bare ampersands that break XML parsing inside <img>
  cleaned = cleaned.replace(
    /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g,
    "&amp;"
  );

  const { width, height } = getSvgDimensions(aspectRatio);
  const openTagMatch = cleaned.match(/^<svg\b[^>]*>/i);
  if (openTagMatch) {
    let openTag = openTagMatch[0];
    if (!/\bxmlns\s*=/i.test(openTag)) {
      openTag = openTag.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    if (!/\bviewBox\s*=/i.test(openTag)) {
      openTag = openTag.replace(/^<svg\b/i, `<svg viewBox="0 0 ${width} ${height}"`);
    }
    if (!/\bwidth\s*=/i.test(openTag)) {
      openTag = openTag.replace(/^<svg\b/i, `<svg width="${width}"`);
    }
    if (!/\bheight\s*=/i.test(openTag)) {
      openTag = openTag.replace(/^<svg\b/i, `<svg height="${height}"`);
    }
    cleaned = openTag + cleaned.slice(openTagMatch[0].length);
  }

  if (cleaned.length > 90_000) return null;
  return cleaned;
}

export function getFreePhotoDimensions(aspectRatio: string): {
  width: number;
  height: number;
} {
  switch (aspectRatio) {
    case "16:9":
      return { width: 1024, height: 576 };
    case "4:3":
      return { width: 1024, height: 768 };
    case "3:4":
      return { width: 768, height: 1024 };
    case "4:5":
      return { width: 816, height: 1024 };
    case "9:16":
      return { width: 576, height: 1024 };
    default:
      return { width: 1024, height: 1024 };
  }
}

export function buildFreePhotoPromptPayload(
  prompt: string,
  aspectRatio: string,
  mood?: string
): Record<string, unknown> {
  const paletteHint =
    mood && SVG_MOOD_PALETTES[mood] ? ` Preferred lighting/palette: ${SVG_MOOD_PALETTES[mood]}` : "";
  return {
    system_instruction: {
      parts: [
        {
          text: `You are an award-winning AI art director writing prompts for flagship photorealistic image generators (Z-Image-Turbo and FLUX.1-schnell).
Convert the user's request (which may be in Sinhala, Singlish, or English) into strict JSON with exactly these 3 keys:
{
  "enhancedPrompt": "...",
  "overlayTitle": "...",
  "overlaySubtitle": "..."
}
Rules:
1. "enhancedPrompt": Write a vivid, razor-sharp, ultra-detailed English description (55-105 words) for a breathtaking photorealistic or cinematic 8K editorial image.
   - Ignore filler command phrases like "give me a photo", "make an image", "draw", "photo ekak hadanna", "mata photo ekak denna".
   - If the subject is "JARVIS" or "JARVIS AI", depict a breathtaking futuristic holographic glowing cyan-and-gold spherical AI neural core floating above a sleek obsidian glass command desk in a dark architectural studio with intricate holographic rings, volumetric light rays, realistic reflections, crisp depth of field — NOT a generic human face.
   - If the user's prompt is vague with no clear subject, invent an awe-inspiring cinematic subject (e.g., dramatic futuristic Sri Lankan skyline or serene golden sunrise over misty emerald mountains).
   - Include camera craft (sharp focus, crisp micro-detail, volumetric lighting, rich textures, natural shadows, depth of field) and Sri Lankan cultural authenticity where relevant.
   - IMPORTANT: Explicitly end with "ultra-sharp focus, crisp detail, no text, no letters, no words, no logos, no watermark" so typography can be overlaid separately in razor-sharp fonts.${paletteHint}
2. "overlayTitle": If the user asks for a greeting card, poster, banner, birthday/new year wish, or quotes specific text (in Sinhala or English), put the short crisp main headline here (e.g., "2027 සුබ නව වසරක් වේවා!"). Otherwise leave "".
3. "overlaySubtitle": If the user asks for a greeting card/poster wish, put a short warm blessing/subline (max 10 words, matching the user's language). Otherwise leave "".
Output ONLY raw valid JSON, no markdown fences.`,
        },
      ],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Aspect ratio: ${aspectRatio}. User request: ${prompt}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 512,
    },
  };
}

export function parseEnhancedPhotoJson(
  rawText: string,
  fallbackPrompt: string
): {
  enhancedPrompt: string;
  overlayTitle: string;
  overlaySubtitle: string;
} {
  const cleanFallback = fallbackPrompt
    .replace(/[\u0D80-\u0DFF]+/g, "")
    .replace(
      /\b(?:please|give me|create|generate|make|draw|show me|send me)\s+(?:a|an|me)?\s*(?:photo|picture|image|pic|art|wallpaper|poster)(?:\s+of)?\b/gi,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
  const isJarvisPrompt = /\bjarvis(?:\s*ai)?\b/i.test(cleanFallback);
  const baseFallback = isJarvisPrompt
    ? "A breathtaking futuristic holographic glowing cyan-and-gold spherical AI neural core floating above a sleek obsidian glass command desk in a dark luxury sci-fi studio, intricate concentric light rings and glass refractions, dramatic volumetric light rays, crisp metallic reflections, shot on full-frame cinema lens, ultra-sharp focus, crisp detail, no text, no letters, no logos, no watermark"
    : cleanFallback.length >= 6
      ? `${cleanFallback}, ultra-detailed photorealistic editorial photography, cinematic volumetric lighting, rich atmospheric depth, natural textures, vibrant harmonious colors, ultra-sharp focus, crisp detail, no text, no letters, no logos, no watermark`
      : "Serene Sri Lankan golden sunrise over misty emerald mountains, glowing blooming lotus flowers beside a tranquil reflective lake, warm volumetric sunlight rays, ultra-detailed photorealistic editorial photography, ultra-sharp focus, crisp detail, no text, no letters, no logos, no watermark";

  if (!rawText) {
    return {
      enhancedPrompt: baseFallback,
      overlayTitle: "",
      overlaySubtitle: "",
    };
  }
  const stripped = rawText
    .replace(/```(?:json)?\s*/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(stripped.slice(start, end + 1)) as Record<
        string,
        unknown
      >;
      const ep =
        typeof parsed.enhancedPrompt === "string"
          ? parsed.enhancedPrompt.trim().slice(0, 820)
          : "";
      const ot =
        typeof parsed.overlayTitle === "string"
          ? parsed.overlayTitle.trim().slice(0, 90)
          : "";
      const os =
        typeof parsed.overlaySubtitle === "string"
          ? parsed.overlaySubtitle.trim().slice(0, 140)
          : "";
      if (ep.length >= 10) {
        return {
          enhancedPrompt: ep.toLowerCase().includes("no text")
            ? ep
            : `${ep}, ultra-sharp focus, crisp detail, no text, no letters, no logos, no watermark`,
          overlayTitle: ot,
          overlaySubtitle: os,
        };
      }
    } catch {
      // Fall through to safe fallback
    }
  }
  return {
    enhancedPrompt: baseFallback,
    overlayTitle: "",
    overlaySubtitle: "",
  };
}

export function buildPollinationsImageUrl(
  enhancedPrompt: string,
  width: number,
  height: number,
  seed: number
): string {
  const safePrompt = encodeURIComponent(enhancedPrompt.slice(0, 700));
  const params = new URLSearchParams({
    model: "flux",
    nologo: "true",
    safe: "true",
    private: "true",
    width: String(width),
    height: String(height),
    seed: String(seed),
  });
  return `https://image.pollinations.ai/prompt/${safePrompt}?${params.toString()}`;
}

export async function tryCloudflareFreeFluxImage(options: {
  prompt: string;
  width: number;
  height: number;
  timeoutMs?: number;
}): Promise<string | null> {
  const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || "").trim();
  const apiToken = (process.env.CLOUDFLARE_API_TOKEN || "").trim();
  if (!accountId || !apiToken) return null;

  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: options.prompt.slice(0, 900),
          num_steps: 4,
          width: options.width,
          height: options.height,
        }),
      },
      options.timeoutMs ?? 45_000
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      success?: boolean;
      result?: { image?: string };
    };
    const b64 = data?.result?.image;
    if (typeof b64 === "string" && b64.length > 100) {
      return `data:image/jpeg;base64,${b64}`;
    }
    return null;
  } catch {
    return null;
  }
}


