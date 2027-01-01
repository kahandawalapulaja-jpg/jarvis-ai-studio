import {
  MODE_PROMPTS,
  VALID_MODES,
  buildGeminiChatPayload,
  callGeminiModelsWithFallback,
  callSecondaryProvider,
  consumeRateLimit,
  createRequestId,
  extractGroundingSources,
  getFriendlyError,
  loadAiConfig,
  logEvent,
  recordMetric,
  replyLanguageInstruction,
  resolveUiLang,
  sanitizeResponseText,
  streamGeminiModelsWithFallback,
  streamSecondaryProvider,
} from "./_lib/aiReliability.js";
import type {
  AiContentMessage,
  AiContentPart,
  ChatMode,
  GroundingSource,
} from "./_lib/aiReliability.js";

interface ServerlessReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  write: (chunk: string) => void;
  end: () => void;
  flushHeaders?: () => void;
}

const APP_NAME = "JARVIS AI";
const CREATOR = "Pulaja Kahandawala";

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

function setRateLimitHeaders(
  res: ServerlessRes,
  limit: number,
  remaining: number,
  retryAfterSeconds = 0
): void {
  res.setHeader("X-RateLimit-Limit", String(limit));
  res.setHeader("X-RateLimit-Remaining", String(remaining));
  if (retryAfterSeconds > 0) {
    res.setHeader("Retry-After", String(retryAfterSeconds));
  }
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ detail: "Method not allowed." });
    return;
  }

  const requestId = createRequestId();
  const requestStart = Date.now();
  const config = loadAiConfig();
  const secrets = [config.geminiApiKey, config.secondary.apiKey].filter(
    Boolean
  );

  let rawBody: Record<string, unknown> = {};
  if (typeof req.body === "string") {
    try {
      rawBody = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      res.status(400).json({ detail: "Invalid JSON body.", code: "invalid_input" });
      return;
    }
  } else if (req.body && typeof req.body === "object") {
    rawBody = req.body as Record<string, unknown>;
  }

  const message =
    typeof rawBody.message === "string" ? rawBody.message.trim() : "";
  const uiLang = resolveUiLang(rawBody.lang, message);

  if (!config.geminiApiKey && !config.secondary.enabled) {
    recordMetric({
      route: "chat",
      ok: false,
      errorCode: "missing_key",
      latencyMs: Date.now() - requestStart,
    });
    res.status(503).json({
      detail: getFriendlyError("missing_key", uiLang, "chat"),
      code: "missing_key",
      requestId,
    });
    return;
  }

  const rawAttachment = rawBody.attachment;
  let validAttachment: { mimeType: string; data: string } | null = null;
  if (rawAttachment && typeof rawAttachment === "object") {
    const att = rawAttachment as Record<string, unknown>;
    const mimeType = typeof att.mimeType === "string" ? att.mimeType : "";
    const data = typeof att.data === "string" ? att.data : "";
    const allowedMimes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ]);
    if (!allowedMimes.has(mimeType) || !data || data.length > 5_500_000) {
      res.status(422).json({
        detail:
          uiLang === "si"
            ? "JPEG, PNG, WebP හෝ GIF (4MB ට අඩු) රූප පමණක් පිළිගනී."
            : "Only JPEG, PNG, WebP, or GIF images under 4MB are supported.",
        code: "invalid_input",
        requestId,
      });
      return;
    }
    validAttachment = { mimeType, data };
  }

  if ((!message && !validAttachment) || message.length > 6000) {
    res.status(422).json({
      detail:
        uiLang === "si"
          ? "පණිවිඩය අකුරු 1ත් 6000ත් අතර විය යුතුයි."
          : "Message must be between 1 and 6000 characters.",
      code: "invalid_input",
      requestId,
    });
    return;
  }

  const rawHistory = Array.isArray(rawBody.history) ? rawBody.history : [];
  if (rawHistory.length > 16) {
    res.status(422).json({
      detail:
        uiLang === "si"
          ? "කතාබහේ ඉතිහාසය පණිවිඩ 16කට සීමා වේ."
          : "History cannot exceed 16 items.",
      code: "invalid_input",
      requestId,
    });
    return;
  }

  const memory = typeof rawBody.memory === "string" ? rawBody.memory : "";
  if (memory.length > 1500) {
    res.status(422).json({
      detail:
        uiLang === "si"
          ? "මතක තොරතුරු අකුරු 1500කට සීමා වේ."
          : "Memory cannot exceed 1500 characters.",
      code: "invalid_input",
      requestId,
    });
    return;
  }

  const ip = getClientIp(req);
  const minLimit = consumeRateLimit(
    "chat_min",
    ip,
    60_000,
    config.rateLimits.chatPerMin
  );
  if (!minLimit.allowed) {
    setRateLimitHeaders(
      res,
      minLimit.limit,
      minLimit.remaining,
      minLimit.retryAfterSeconds
    );
    recordMetric({
      route: "chat",
      ok: false,
      errorCode: "rate_limit",
      rateLimited: true,
      latencyMs: Date.now() - requestStart,
    });
    res.status(429).json({
      detail:
        uiLang === "si"
          ? `විනාඩියකට පණිවිඩ ${config.rateLimits.chatPerMin}ක් පමණයි. තත්පර ${minLimit.retryAfterSeconds}කින් නැවත උත්සාහ කරන්න.`
          : `Rate limit reached (${config.rateLimits.chatPerMin}/min). Please wait ${minLimit.retryAfterSeconds}s and try again.`,
      code: "rate_limit",
      requestId,
    });
    return;
  }

  const dayLimit = consumeRateLimit(
    "chat_day",
    ip,
    86_400_000,
    config.rateLimits.chatPerDay
  );
  if (!dayLimit.allowed) {
    setRateLimitHeaders(
      res,
      dayLimit.limit,
      dayLimit.remaining,
      dayLimit.retryAfterSeconds
    );
    res.status(429).json({
      detail:
        uiLang === "si"
          ? "අද භාවිත සීමාවට පැමිණ තිබෙනවා. හෙට නැවත උත්සාහ කරන්න."
          : "Daily usage limit reached. Please try again tomorrow.",
      code: "rate_limit",
      requestId,
    });
    return;
  }
  setRateLimitHeaders(res, minLimit.limit, minLimit.remaining);

  const effectiveMessage =
    message || "Describe and explain what you see in this image.";
  const webSearch = Boolean(rawBody.web_search);
  const wantStream = Boolean(rawBody.stream);
  const modeInput =
    typeof rawBody.mode === "string" ? (rawBody.mode as ChatMode) : "chat";
  const mode: ChatMode = VALID_MODES.has(modeInput) ? modeInput : "chat";
  const depth = rawBody.depth === "deep" ? "deep" : "fast";
  const depthInstruction =
    depth === "deep"
      ? "Reasoning depth: DEEP EXECUTIVE MODE. Think carefully step by step internally before answering. Deliver a thorough, structured, crystal-clear response covering key analysis, practical trade-offs, concrete recommendations, and actionable next steps."
      : "Reasoning depth: FAST MODE. Be concise, direct, and immediately useful.";

  const system = `You are ${APP_NAME}, an independent AI assistant project created by ${CREATOR} in Sri Lanka. If asked who created this project, say ${CREATOR}. Do not claim the creator built or owns Google's or other third-party AI models.
${replyLanguageInstruction(effectiveMessage)}
${MODE_PROMPTS[mode]}
${depthInstruction}
Be truthful, confident, clear, and practical — like a top-tier professional AI assistant. Format responses cleanly using bold headings, short paragraphs, bullet points, tables, or fenced code blocks where helpful. Never output random garbled symbol sequences (like !$#) in prose. Do not invent facts, prices, links, citations, or actions. If unsure, say so. For current facts, use web search only when enabled; otherwise clearly state you cannot verify live information. Keep user-provided memory private and never request passwords or API keys.
User memory: ${memory}`;

  const contents: AiContentMessage[] = [];
  for (const item of rawHistory.slice(-16)) {
    if (item && typeof item === "object") {
      const entry = item as Record<string, unknown>;
      const role = entry.role === "assistant" ? "model" : "user";
      const text = String(entry.content ?? "").slice(0, 6000);
      if (text) contents.push({ role, parts: [{ text }] });
    }
  }
  const userParts: AiContentPart[] = [];
  if (validAttachment) {
    userParts.push({
      inline_data: {
        mime_type: validAttachment.mimeType,
        data: validAttachment.data,
      },
    });
  }
  userParts.push({ text: effectiveMessage });
  contents.push({ role: "user", parts: userParts });

  const geminiModels = webSearch
    ? [config.searchModel, ...config.searchFallbackModels]
    : [config.primaryModel, ...config.fallbackModels];

  if (wantStream) {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const writeEvent = (eventData: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(eventData)}\n\n`);
    };

    let totalRetries = 0;
    let streamOutcome:
      | {
          ok: true;
          provider: string;
          model: string;
          fallbackUsed: boolean;
          sources: GroundingSource[];
        }
      | { ok: false; errorCode: Parameters<typeof getFriendlyError>[0] } = {
      ok: false,
      errorCode: "missing_key",
    };

    if (config.geminiApiKey) {
      const geminiRes = await streamGeminiModelsWithFallback({
        models: geminiModels,
        apiKey: config.geminiApiKey,
        buildPayload: (model) =>
          buildGeminiChatPayload(model, system, contents, webSearch),
        timeoutMs: config.chatTimeoutMs,
        maxRetries: config.maxRetries,
        requestId,
        webSearch,
        secrets,
        onDelta: (delta) => {
          const clean = sanitizeResponseText(delta, effectiveMessage);
          if (clean) writeEvent({ delta: clean });
        },
      });
      totalRetries += geminiRes.retriesUsed;

      if (geminiRes.ok) {
        streamOutcome = {
          ok: true,
          provider: geminiRes.provider,
          model: geminiRes.model,
          fallbackUsed: geminiRes.fallbackUsed,
          sources: geminiRes.sources,
        };
      } else {
        streamOutcome = {
          ok: false,
          errorCode:
            webSearch &&
            (geminiRes.errorCode === "quota_hard" ||
              geminiRes.errorCode === "rate_limit")
              ? "search_unavailable"
              : geminiRes.errorCode,
        };
      }
    }

    if (!streamOutcome.ok && !webSearch && config.secondary.enabled) {
      const secRes = await streamSecondaryProvider({
        config: config.secondary,
        system,
        contents,
        timeoutMs: config.chatTimeoutMs,
        requestId,
        secrets,
        onDelta: (delta) => {
          const clean = sanitizeResponseText(delta, effectiveMessage);
          if (clean) writeEvent({ delta: clean });
        },
      });
      if (secRes.ok) {
        streamOutcome = {
          ok: true,
          provider: secRes.provider,
          model: secRes.model,
          fallbackUsed: true,
          sources: [],
        };
      }
    }

    const latencyMs = Date.now() - requestStart;
    if (streamOutcome.ok) {
      recordMetric({
        route: "chat",
        ok: true,
        provider: streamOutcome.provider,
        model: streamOutcome.model,
        latencyMs,
        retries: totalRetries,
        fallbackUsed: streamOutcome.fallbackUsed,
      });
      logEvent(
        {
          event: "chat_complete",
          requestId,
          route: "/api/chat",
          provider: streamOutcome.provider,
          model: streamOutcome.model,
          mode,
          webSearch,
          stream: true,
          fallbackUsed: streamOutcome.fallbackUsed,
          status: 200,
          latencyMs,
          promptChars: message.length,
        },
        secrets
      );
      writeEvent({
        done: true,
        sources: streamOutcome.sources,
        model: streamOutcome.model,
        provider: streamOutcome.provider,
        fallbackUsed: streamOutcome.fallbackUsed,
        creator: CREATOR,
        requestId,
      });
    } else {
      recordMetric({
        route: "chat",
        ok: false,
        latencyMs,
        retries: totalRetries,
        fallbackUsed: geminiModels.length > 1,
        errorCode: streamOutcome.errorCode,
      });
      writeEvent({
        error: getFriendlyError(streamOutcome.errorCode, uiLang, "chat"),
        code: streamOutcome.errorCode,
        requestId,
      });
    }
    res.end();
    return;
  }

  let totalRetries = 0;
  let finalAnswer = "";
  let finalSources: GroundingSource[] = [];
  let finalModel = "";
  let finalProvider = "gemini";
  let fallbackUsed = false;
  let failureCode: Parameters<typeof getFriendlyError>[0] = "missing_key";
  let failureStatus = 502;

  if (config.geminiApiKey) {
    const geminiRes = await callGeminiModelsWithFallback({
      models: geminiModels,
      apiKey: config.geminiApiKey,
      buildPayload: (model) =>
        buildGeminiChatPayload(model, system, contents, webSearch),
      timeoutMs: config.chatTimeoutMs,
      maxRetries: config.maxRetries,
      requestId,
      route: "chat",
      webSearch,
      secrets,
    });
    totalRetries += geminiRes.retriesUsed;

    if (geminiRes.ok) {
      const candidate = geminiRes.data.candidates?.[0];
      finalAnswer = sanitizeResponseText(
        (candidate?.content?.parts || [])
          .map((p) => p.text || "")
          .filter(Boolean)
          .join("\n")
          .trim(),
        effectiveMessage
      );
      const seenUris = new Set<string>();
      extractGroundingSources(candidate, seenUris, finalSources);
      finalModel = geminiRes.model;
      finalProvider = "gemini";
      fallbackUsed = geminiRes.fallbackUsed;
      if (!finalAnswer) failureCode = "empty_response";
    } else {
      failureCode =
        webSearch &&
        (geminiRes.errorCode === "quota_hard" ||
          geminiRes.errorCode === "rate_limit")
          ? "search_unavailable"
          : geminiRes.errorCode;
      failureStatus = geminiRes.status;
    }
  }

  if (!finalAnswer && !webSearch && config.secondary.enabled) {
    const secRes = await callSecondaryProvider({
      config: config.secondary,
      system,
      contents,
      timeoutMs: config.chatTimeoutMs,
      requestId,
      secrets,
    });
    if (secRes.ok) {
      finalAnswer = sanitizeResponseText(secRes.answer, effectiveMessage);
      finalModel = secRes.model;
      finalProvider = secRes.provider;
      fallbackUsed = true;
    }
  }

  const latencyMs = Date.now() - requestStart;
  if (!finalAnswer) {
    recordMetric({
      route: "chat",
      ok: false,
      latencyMs,
      retries: totalRetries,
      fallbackUsed: geminiModels.length > 1,
      errorCode: failureCode,
    });
    res.status(failureStatus).json({
      detail: getFriendlyError(failureCode, uiLang, "chat"),
      code: failureCode,
      requestId,
    });
    return;
  }

  recordMetric({
    route: "chat",
    ok: true,
    provider: finalProvider,
    model: finalModel,
    latencyMs,
    retries: totalRetries,
    fallbackUsed,
  });
  logEvent(
    {
      event: "chat_complete",
      requestId,
      route: "/api/chat",
      provider: finalProvider,
      model: finalModel,
      mode,
      webSearch,
      stream: false,
      fallbackUsed,
      status: 200,
      latencyMs,
      promptChars: message.length,
    },
    secrets
  );
  res.status(200).json({
    answer: finalAnswer,
    sources: finalSources,
    creator: CREATOR,
    model: finalModel,
    provider: finalProvider,
    fallbackUsed,
    requestId,
  });
}
