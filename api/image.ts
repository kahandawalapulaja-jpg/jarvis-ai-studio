import {
  VALID_ASPECT_RATIOS,
  callGeminiModelsWithFallback,
  consumeRateLimit,
  createRequestId,
  getFriendlyError,
  loadAiConfig,
  logEvent,
  recordMetric,
  resolveUiLang,
} from "./_lib/aiReliability.ts";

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

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ detail: "Method not allowed." });
    return;
  }

  const requestId = createRequestId();
  const requestStart = Date.now();
  const config = loadAiConfig();
  const secrets = [config.geminiApiKey].filter(Boolean);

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

  const prompt =
    typeof rawBody.prompt === "string" ? rawBody.prompt.trim() : "";
  const uiLang = resolveUiLang(rawBody.lang, prompt);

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
    typeof rawBody.aspect_ratio === "string" ? rawBody.aspect_ratio : "1:1";
  const aspectRatio = VALID_ASPECT_RATIOS.has(rawAspect) ? rawAspect : "1:1";

  const ip = getClientIp(req);
  const imgLimit = consumeRateLimit(
    "image_day",
    ip,
    86_400_000,
    config.rateLimits.imagePerDay
  );
  res.setHeader("X-RateLimit-Limit", String(imgLimit.limit));
  res.setHeader("X-RateLimit-Remaining", String(imgLimit.remaining));
  if (!imgLimit.allowed) {
    res.setHeader("Retry-After", String(imgLimit.retryAfterSeconds));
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
          ? `දිනකට එක් ජාලයකින් රූප ${config.rateLimits.imagePerDay}ක් පමණයි. හෙට නැවත උත්සාහ කරන්න.`
          : `Daily image limit reached (${config.rateLimits.imagePerDay}/day). Please try again tomorrow.`,
      code: "rate_limit",
      requestId,
    });
    return;
  }

  const result = await callGeminiModelsWithFallback({
    models: [config.imageModel, ...config.imageFallbackModels],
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
      res.status(200).json({
        image: `data:${mime};base64,${inline.data}`,
        text: note,
        model: result.model,
        requestId,
      });
      return;
    }
  }

  res.status(502).json({
    detail: getFriendlyError("empty_response", uiLang, "image"),
    code: "empty_response",
    requestId,
  });
}
