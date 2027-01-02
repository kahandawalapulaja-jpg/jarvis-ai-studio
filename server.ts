import express from "express";
import type { Request, Response, NextFunction } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MODE_PROMPTS,
  VALID_ASPECT_RATIOS,
  VALID_MODES,
  buildFreePhotoPromptPayload,
  buildGeminiChatPayload,
  buildPollinationsImageUrl,
  buildSvgArtworkPayload,
  callGeminiModelsWithFallback,
  callSecondaryProvider,
  consumeRateLimit,
  createRequestId,
  extractGroundingSources,
  getFreePhotoDimensions,
  getFriendlyError,
  getMetricsSnapshot,
  getUptimeSeconds,
  loadAiConfig,
  logEvent,
  parseEnhancedPhotoJson,
  recordMetric,
  replyLanguageInstruction,
  resolveUiLang,
  sanitizeResponseText,
  sanitizeSvgArtwork,
  streamGeminiModelsWithFallback,
  streamSecondaryProvider,
  tryCloudflareFreeFluxImage,
  verifyBearerToken,
} from "./api/_lib/aiReliability.ts";
import type {
  AiContentMessage,
  AiContentPart,
  ChatMode,
  GroundingSource,
} from "./api/_lib/aiReliability.ts";
import {
  ensureDailyEvolutionFresh,
  getNextColomboScheduleIso,
  readEvolutionHistory,
  readLatestEvolution,
  runDailyEvolution,
} from "./api/_lib/dailyEvolution.ts";
import { buildPublicSystemStatus } from "./api/system/status.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_NAME = "JARVIS AI";
const APP_VERSION = "2.2.0";
const CREATOR = "Pulaja Kahandawala";
const PUBLIC_URL = (process.env.PUBLIC_SITE_URL || "").replace(/\/+$/, "");
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function getOrigin(req: Request): string {
  if (PUBLIC_URL) return PUBLIC_URL;
  const proto = req.protocol || "http";
  const host = req.get("host") || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, "");
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function setRateLimitHeaders(
  res: Response,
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

async function startServer() {
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json({ limit: "8mb" }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(self), geolocation=()"
    );
    next();
  });

  app.get("/healthz", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      version: APP_VERSION,
      uptimeSeconds: getUptimeSeconds(),
    });
  });

  app.get("/api/healthz", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      version: APP_VERSION,
      uptimeSeconds: getUptimeSeconds(),
    });
  });

  app.use("/downloads", (req: Request, res: Response, next: NextFunction) => {
    const baseName = path.basename(req.path);
    if (
      baseName === "JARVIS-AI-Windows-Desktop.zip" ||
      baseName === "JARVIS-AI-Launcher.bat"
    ) {
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${baseName}"`
      );
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=300");
    }
    next();
  });

  app.get("/api/metrics", (req: Request, res: Response) => {
    const config = loadAiConfig();
    if (!config.metricsToken) {
      res.status(404).json({ detail: "Not found." });
      return;
    }
    if (!verifyBearerToken(req.headers.authorization, config.metricsToken)) {
      res.status(401).json({ detail: "Unauthorized." });
      return;
    }
    res.json(getMetricsSnapshot(config));
  });

  app.get("/api/system/status", (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(buildPublicSystemStatus(req.headers.authorization));
  });

  app.get("/api/evolution/latest", (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
    res.json({
      ok: true,
      latest: readLatestEvolution(),
      nextScheduledRunUtc: getNextColomboScheduleIso(),
      scheduleLabel: "12:05 AM Asia/Colombo (daily)",
      cronUtc: "35 18 * * *",
    });
  });

  app.get("/api/evolution/history", (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
    const parsedLimit = Number.parseInt(String(req.query.limit || "30"), 10);
    const limit = Number.isFinite(parsedLimit)
      ? Math.max(1, Math.min(60, parsedLimit))
      : 30;
    const history = readEvolutionHistory(limit);
    res.json({
      ok: true,
      ...history,
      nextScheduledRunUtc: getNextColomboScheduleIso(),
    });
  });

  app.all("/api/cron/daily-evolution", async (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "GET" && req.method !== "POST") {
      res.status(405).json({ detail: "Method not allowed." });
      return;
    }
    const cronSecret = (process.env.CRON_SECRET || "").trim();
    if (!cronSecret) {
      res.status(503).json({
        detail: "Daily evolution scheduler is not configured yet (missing CRON_SECRET).",
      });
      return;
    }
    if (!verifyBearerToken(req.headers.authorization, cronSecret)) {
      res.status(401).json({ detail: "Unauthorized." });
      return;
    }
    const force = req.query.force === "1" || req.query.force === "true";
    try {
      const result = await runDailyEvolution({ force, persist: true });
      res.json({
        ok: true,
        skipped: result.skipped,
        dateKey: result.record.dateKey,
        sourceMode: result.record.sourceMode,
        modelUsed: result.record.modelUsed,
        knowledgeCount: result.record.knowledge.length,
        sourceCount: result.record.sources.length,
        featuredGame: result.record.gameDrop.featuredGame,
        historyCount: result.historyCount,
        nextScheduledRunUtc: getNextColomboScheduleIso(),
        record: result.record,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        detail: err instanceof Error ? err.message : "Daily evolution execution failed.",
      });
    }
  });

  const publicRoutes: Array<{ path: string; changefreq: string; priority: string }> = [
    { path: "/", changefreq: "weekly", priority: "1.0" },
    { path: "/home", changefreq: "weekly", priority: "0.95" },
    { path: "/app", changefreq: "weekly", priority: "0.95" },
    { path: "/games", changefreq: "daily", priority: "0.9" },
    { path: "/updates", changefreq: "daily", priority: "0.9" },
    { path: "/images", changefreq: "weekly", priority: "0.85" },
    { path: "/features", changefreq: "monthly", priority: "0.8" },
    { path: "/download", changefreq: "monthly", priority: "0.85" },
    { path: "/about", changefreq: "monthly", priority: "0.7" },
    { path: "/contact", changefreq: "yearly", priority: "0.6" },
    { path: "/privacy", changefreq: "yearly", priority: "0.4" },
    { path: "/terms", changefreq: "yearly", priority: "0.4" },
  ];
  const canonicalRouteSet = new Set([
    ...publicRoutes.map((r) => r.path),
    "/settings",
  ]);

  app.get("/robots.txt", (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const allowLines = publicRoutes.map((r) => `Allow: ${r.path}`).join("\n");
    res
      .type("text/plain")
      .send(
        `User-agent: *\n${allowLines}\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
      );
  });

  app.get("/sitemap.xml", (req: Request, res: Response) => {
    const origin = escapeXml(getOrigin(req));
    const urls = publicRoutes
      .map(
        (r) =>
          `<url><loc>${origin}${r.path}</loc><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`
      )
      .join("");
    res
      .type("application/xml")
      .send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`
      );
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    const requestId = createRequestId();
    const requestStart = Date.now();
    const config = loadAiConfig();
    const secrets = [config.geminiApiKey, config.secondary.apiKey].filter(
      Boolean
    );

    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const uiLang = resolveUiLang(body.lang, message);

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

    const rawAttachment = body.attachment;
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

    const rawHistory = Array.isArray(body.history) ? body.history : [];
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

    const memory = typeof body.memory === "string" ? body.memory : "";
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
      logEvent(
        {
          level: "warn",
          event: "rate_limited",
          requestId,
          route: "/api/chat",
          status: 429,
          errorCode: "rate_limit",
        },
        secrets
      );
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
    const webSearch = Boolean(body.web_search);
    const wantStream = Boolean(body.stream);
    const modeInput =
      typeof body.mode === "string" ? (body.mode as ChatMode) : "chat";
    const mode: ChatMode = VALID_MODES.has(modeInput) ? modeInput : "chat";
    const depth = body.depth === "deep" ? "deep" : "fast";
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
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify(eventData)}\n\n`);
        }
      };

      const clientAbort = new AbortController();
      res.on("close", () => {
        if (!res.writableEnded) {
          clientAbort.abort();
        }
      });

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
          signal: clientAbort.signal,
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

      // Optional secondary backup provider (only for non-search chat when Gemini failed before emitting text)
      if (
        !streamOutcome.ok &&
        !webSearch &&
        config.secondary.enabled &&
        !clientAbort.signal.aborted
      ) {
        const secRes = await streamSecondaryProvider({
          config: config.secondary,
          system,
          contents,
          timeoutMs: config.chatTimeoutMs,
          requestId,
          signal: clientAbort.signal,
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
            hasAttachment: Boolean(validAttachment),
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
      } else if (!clientAbort.signal.aborted) {
        recordMetric({
          route: "chat",
          ok: false,
          latencyMs,
          retries: totalRetries,
          fallbackUsed: geminiModels.length > 1,
          errorCode: streamOutcome.errorCode,
        });
        logEvent(
          {
            level: "error",
            event: "chat_failed",
            requestId,
            route: "/api/chat",
            mode,
            webSearch,
            stream: true,
            hasAttachment: Boolean(validAttachment),
            status: 502,
            latencyMs,
            promptChars: message.length,
            errorCode: streamOutcome.errorCode,
          },
          secrets
        );
        writeEvent({
          error: getFriendlyError(streamOutcome.errorCode, uiLang, "chat"),
          code: streamOutcome.errorCode,
          requestId,
        });
      }
      if (!res.writableEnded) res.end();
      return;
    }

    // Non-streaming JSON path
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
      logEvent(
        {
          level: "error",
          event: "chat_failed",
          requestId,
          route: "/api/chat",
          mode,
          webSearch,
          stream: false,
          status: failureStatus,
          latencyMs,
          promptChars: message.length,
          errorCode: failureCode,
        },
        secrets
      );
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
        hasAttachment: Boolean(validAttachment),
        fallbackUsed,
        status: 200,
        latencyMs,
        promptChars: message.length,
      },
      secrets
    );
    res.json({
      answer: finalAnswer,
      sources: finalSources,
      creator: CREATOR,
      model: finalModel,
      provider: finalProvider,
      fallbackUsed,
      requestId,
    });
  });

  app.post("/api/image", async (req: Request, res: Response) => {
    const requestId = createRequestId();
    const requestStart = Date.now();
    const config = loadAiConfig();
    const secrets = [config.geminiApiKey].filter(Boolean);

    const body = (req.body ?? {}) as Record<string, unknown>;
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const uiLang = resolveUiLang(body.lang, prompt);

    if (!config.geminiApiKey) {
      recordMetric({
        route: "image",
        ok: false,
        errorCode: "missing_key",
        latencyMs: Date.now() - requestStart,
      });
      res.status(503).json({
        detail: getFriendlyError("missing_key", uiLang, "image"),
        code: "missing_key",
        requestId,
      });
      return;
    }

    if (prompt.length < 3 || prompt.length > 1200) {
      res.status(422).json({
        detail:
          uiLang === "si"
            ? "රූප විස්තරය අකුරු 3ත් 1200ත් අතර විය යුතුයි."
            : "Prompt must be between 3 and 1200 characters.",
        code: "invalid_input",
        requestId,
      });
      return;
    }

    const rawAspect =
      typeof body.aspect_ratio === "string" ? body.aspect_ratio : "1:1";
    const aspectRatio = VALID_ASPECT_RATIOS.has(rawAspect) ? rawAspect : "1:1";

    const wantFreePhoto = body.format === "free_photo";
    const wantSvg = body.format === "svg";
    const ip = getClientIp(req);
    const dailyCap =
      wantSvg || wantFreePhoto
        ? Math.max(config.rateLimits.imagePerDay, 30)
        : config.rateLimits.imagePerDay;
    const imgLimit = consumeRateLimit(
      wantFreePhoto ? "image_free_photo_day" : wantSvg ? "image_svg_day" : "image_day",
      ip,
      86_400_000,
      dailyCap
    );
    if (!imgLimit.allowed) {
      setRateLimitHeaders(
        res,
        imgLimit.limit,
        imgLimit.remaining,
        imgLimit.retryAfterSeconds
      );
      recordMetric({
        route: "image",
        ok: false,
        errorCode: "rate_limit",
        rateLimited: true,
        latencyMs: Date.now() - requestStart,
      });
      res.status(429).json({
        detail:
          uiLang === "si"
            ? `දිනකට එක් ජාලයකින් ${wantSvg ? "Vector Art" : "රූප"} ${dailyCap}ක් පමණයි. හෙට නැවත උත්සාහ කරන්න.`
            : `Daily ${wantSvg ? "vector art" : "image"} limit reached (${dailyCap}/day). Please try again tomorrow.`,
        code: "rate_limit",
        requestId,
      });
      return;
    }
    setRateLimitHeaders(res, imgLimit.limit, imgLimit.remaining);

    if (wantFreePhoto) {
      const rawMood =
        typeof body.mood === "string" ? body.mood.trim().toLowerCase() : undefined;
      const dims = getFreePhotoDimensions(aspectRatio);
      let enhanced = parseEnhancedPhotoJson("", prompt);
      const enhanceRes = await callGeminiModelsWithFallback({
        models: [config.primaryModel, ...config.fallbackModels],
        apiKey: config.geminiApiKey,
        buildPayload: () => buildFreePhotoPromptPayload(prompt, aspectRatio, rawMood),
        timeoutMs: Math.min(config.chatTimeoutMs, 18_000),
        maxRetries: 2,
        requestId,
        route: "chat",
        webSearch: false,
        secrets,
      });
      if (enhanceRes.ok) {
        const rawJsonText = (enhanceRes.data.candidates?.[0]?.content?.parts || [])
          .map((p) => p.text || "")
          .join("\n");
        enhanced = parseEnhancedPhotoJson(rawJsonText, prompt);
      }

      const cfImage = await tryCloudflareFreeFluxImage({
        prompt: enhanced.enhancedPrompt,
        width: dims.width,
        height: dims.height,
      });
      if (cfImage) {
        recordMetric({
          route: "image",
          ok: true,
          provider: "cloudflare-flux",
          model: "flux-1-schnell",
          latencyMs: Date.now() - requestStart,
        });
        res.json({
          image: cfImage,
          format: "raster",
          enhancedPrompt: enhanced.enhancedPrompt,
          overlayTitle: enhanced.overlayTitle,
          overlaySubtitle: enhanced.overlaySubtitle,
          text:
            uiLang === "si"
              ? "ඔබේ High-Quality AI රූපය සූදානම්!"
              : "Your high-quality AI photo is ready.",
          model: "flux-1-schnell",
          requestId,
        });
        return;
      }

      const seed = Math.floor(Math.random() * 1_000_000_000);
      const photoUrl = buildPollinationsImageUrl(
        enhanced.enhancedPrompt,
        dims.width,
        dims.height,
        seed
      );
      recordMetric({
        route: "image",
        ok: true,
        provider: "pollinations-flux",
        model: "flux",
        latencyMs: Date.now() - requestStart,
      });
      res.json({
        mode: "free_photo",
        photoUrl,
        width: dims.width,
        height: dims.height,
        seed,
        enhancedPrompt: enhanced.enhancedPrompt,
        overlayTitle: enhanced.overlayTitle,
        overlaySubtitle: enhanced.overlaySubtitle,
        text:
          uiLang === "si"
            ? "ඔබේ High-Quality AI රූපය සූදානම්!"
            : "Your high-quality AI photo is ready.",
        model: "flux-free",
        requestId,
      });
      return;
    }

    if (wantSvg) {
      const rawMood = typeof body.mood === "string" ? body.mood.trim().toLowerCase() : undefined;
      const svgResult = await callGeminiModelsWithFallback({
        models: [config.primaryModel, ...config.fallbackModels],
        apiKey: config.geminiApiKey,
        buildPayload: () => buildSvgArtworkPayload(prompt, aspectRatio, rawMood),
        timeoutMs: config.chatTimeoutMs,
        maxRetries: config.maxRetries,
        requestId,
        route: "chat",
        webSearch: false,
        secrets,
      });
      const svgLatencyMs = Date.now() - requestStart;
      if (!svgResult.ok) {
        recordMetric({
          route: "image",
          ok: false,
          latencyMs: svgLatencyMs,
          retries: svgResult.retriesUsed,
          fallbackUsed: svgResult.fallbackUsed,
          errorCode: svgResult.errorCode,
        });
        res.status(svgResult.status).json({
          detail: getFriendlyError(svgResult.errorCode, uiLang, "chat"),
          code: svgResult.errorCode,
          requestId,
        });
        return;
      }
      const rawSvgText = (svgResult.data.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || "")
        .join("\n");
      const safeSvg = sanitizeSvgArtwork(rawSvgText, aspectRatio);
      if (!safeSvg) {
        res.status(502).json({
          detail:
            uiLang === "si"
              ? "Vector SVG රූපය සෑදිය නොහැකි වුණා. වෙනත් විස්තරයක් උත්සාහ කරන්න."
              : "Could not build a valid SVG illustration. Try a slightly simpler prompt.",
          code: "empty_response",
          requestId,
        });
        return;
      }
      const dataUrl = `data:image/svg+xml;base64,${Buffer.from(safeSvg, "utf8").toString("base64")}`;
      recordMetric({
        route: "image",
        ok: true,
        provider: "gemini",
        model: svgResult.model,
        latencyMs: svgLatencyMs,
        retries: svgResult.retriesUsed,
        fallbackUsed: svgResult.fallbackUsed,
      });
      logEvent(
        {
          event: "image_svg_complete",
          requestId,
          route: "/api/image",
          provider: "gemini",
          model: svgResult.model,
          fallbackUsed: svgResult.fallbackUsed,
          status: 200,
          latencyMs: svgLatencyMs,
          promptChars: prompt.length,
        },
        secrets
      );
      res.json({
        image: dataUrl,
        format: "svg",
        text:
          uiLang === "si"
            ? "නොමිලේ Vector SVG රූපය සූදානම්! PNG හෝ SVG ලෙස බාගත කරගන්න."
            : "Your free Vector SVG artwork is ready. Download as PNG or SVG.",
        model: svgResult.model,
        requestId,
      });
      return;
    }

    const models = [config.imageModel, ...config.imageFallbackModels];
    const result = await callGeminiModelsWithFallback({
      models,
      apiKey: config.geminiApiKey,
      buildPayload: () => ({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Generate one high-quality original image (aspect ratio ${aspectRatio}), not only a description. User request: ${prompt}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          candidateCount: 1,
        },
      }),
      timeoutMs: config.imageTimeoutMs,
      maxRetries: config.maxRetries,
      requestId,
      route: "image",
      secrets,
    });

    const latencyMs = Date.now() - requestStart;
    if (!result.ok) {
      recordMetric({
        route: "image",
        ok: false,
        latencyMs,
        retries: result.retriesUsed,
        fallbackUsed: result.fallbackUsed,
        errorCode: result.errorCode,
      });
      logEvent(
        {
          level: "warn",
          event: "image_failed",
          requestId,
          route: "/api/image",
          model: config.imageModel,
          status: result.status,
          latencyMs,
          promptChars: prompt.length,
          errorCode: result.errorCode,
        },
        secrets
      );
      res.status(result.status).json({
        detail: getFriendlyError(result.errorCode, uiLang, "image"),
        code: result.errorCode,
        requestId,
      });
      return;
    }

    const parts = result.data.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      const inline = part.inlineData || part.inline_data;
      if (inline?.data) {
        const mime =
          (part.inlineData?.mimeType || part.inline_data?.mime_type) ??
          "image/png";
        const note =
          parts.find((p) => p.text)?.text ||
          (uiLang === "si" ? "ඔයාගේ රූපය සූදානම්!" : "Your image is ready.");
        recordMetric({
          route: "image",
          ok: true,
          provider: "gemini",
          model: result.model,
          latencyMs,
          retries: result.retriesUsed,
          fallbackUsed: result.fallbackUsed,
        });
        logEvent(
          {
            event: "image_complete",
            requestId,
            route: "/api/image",
            provider: "gemini",
            model: result.model,
            fallbackUsed: result.fallbackUsed,
            status: 200,
            latencyMs,
            promptChars: prompt.length,
          },
          secrets
        );
        res.json({
          image: `data:${mime};base64,${inline.data}`,
          text: note,
          model: result.model,
          requestId,
        });
        return;
      }
    }

    recordMetric({
      route: "image",
      ok: false,
      latencyMs,
      errorCode: "empty_response",
    });
    res.status(502).json({
      detail: getFriendlyError("empty_response", uiLang, "image"),
      code: "empty_response",
      requestId,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    const indexPath = path.join(distPath, "index.html");
    if (fs.existsSync(distPath) && fs.existsSync(indexPath)) {
      const indexTemplate = fs.readFileSync(indexPath, "utf-8");
      app.use(
        "/assets",
        express.static(path.join(distPath, "assets"), {
          immutable: true,
          maxAge: "365d",
        })
      );
      app.use(
        express.static(distPath, {
          index: false,
          maxAge: "1h",
        })
      );
      app.use((req: Request, res: Response, next: NextFunction) => {
        if (
          req.method !== "GET" ||
          req.path.startsWith("/api/") ||
          req.path.includes(".")
        ) {
          next();
          return;
        }
        const origin = getOrigin(req);
        const normalizedPath = req.path.replace(/\/+$/, "") || "/";
        const pagePath = canonicalRouteSet.has(normalizedPath)
          ? normalizedPath
          : "/";
        const canonical = escapeXml(`${origin}${pagePath}`);
        const verification = (
          process.env.GOOGLE_SITE_VERIFICATION || ""
        ).trim();

        const extraTags = [
          `<link rel="canonical" href="${canonical}" />`,
          `<meta property="og:url" content="${canonical}" />`,
          verification
            ? `<meta name="google-site-verification" content="${escapeXml(verification)}" />`
            : "",
        ]
          .filter(Boolean)
          .join("\n    ");

        const html = indexTemplate.replace(
          "</head>",
          `    ${extraTags}\n  </head>`
        );
        res.type("html").send(html);
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    const cfg = loadAiConfig();
    logEvent({
      event: "server_started",
      status: 200,
      detail: `${APP_NAME} v${APP_VERSION} port=${PORT} primary=${cfg.primaryModel} fallbacks=${cfg.fallbackModels.join(",")} secondary=${cfg.secondary.enabled ? cfg.secondary.provider : "off"}`,
    });
    // Server-side daily auto-update check (complements external cron/GitHub Actions).
    const initialTimer = setTimeout(() => {
      void ensureDailyEvolutionFresh();
    }, 4000);
    initialTimer.unref?.();
    const hourlyTimer = setInterval(() => {
      void ensureDailyEvolutionFresh();
    }, 60 * 60 * 1000);
    hourlyTimer.unref?.();
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
