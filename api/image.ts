import {
  VALID_ASPECT_RATIOS,
  buildFreePhotoPromptPayload,
  buildPollinationsImageUrl,
  buildSvgArtworkPayload,
  callGeminiModelsWithFallback,
  consumeRateLimit,
  createRequestId,
  getFreePhotoDimensions,
  getFriendlyError,
  loadAiConfig,
  logEvent,
  parseEnhancedPhotoJson,
  recordMetric,
  resolveUiLang,
  sanitizeSvgArtwork,
  tryCloudflareFreeFluxImage,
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

  const wantFreePhoto = rawBody.format === "free_photo";
  const wantSvg = rawBody.format === "svg";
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
          ? `දිනකට එක් ජාලයකින් ${wantSvg ? "Vector Art" : "රූප"} ${dailyCap}ක් පමණයි. හෙට නැවත උත්සාහ කරන්න.`
          : `Daily ${wantSvg ? "vector art" : "image"} limit reached (${dailyCap}/day). Please try again tomorrow.`,
      code: "rate_limit",
      requestId,
    });
    return;
  }

  if (wantFreePhoto) {
    const rawMood =
      typeof rawBody.mood === "string" ? rawBody.mood.trim().toLowerCase() : undefined;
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
      res.status(200).json({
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
    res.status(200).json({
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
    const rawMood = typeof rawBody.mood === "string" ? rawBody.mood.trim().toLowerCase() : undefined;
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
    res.status(200).json({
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
