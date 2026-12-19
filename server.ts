import express from "express";
import type { Request, Response, NextFunction } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_NAME = "JARVIS AI";
const CREATOR = "Pulaja Kahandawala";
const MODEL = process.env.GEMINI_MODEL || "gemini-helium";
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";
const PUBLIC_URL = (process.env.PUBLIC_SITE_URL || "").replace(/\/+$/, "");
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

type ChatMode = "chat" | "coding" | "study" | "writing" | "ideas";

const VALID_MODES = new Set<ChatMode>([
  "chat",
  "coding",
  "study",
  "writing",
  "ideas",
]);

const VALID_ASPECT_RATIOS = new Set(["1:1", "16:9", "4:3", "9:16"]);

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
const imageBuckets = new Map<string, number[]>();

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

function getApiKey(): string {
  return (process.env.GEMINI_API_KEY || "").trim();
}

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
  inlineData?: { data?: string; mimeType?: string };
  inline_data?: { data?: string; mime_type?: string };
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

interface GroundingSource {
  title: string;
  uri: string;
}

async function callGeminiWithRetry(
  url: string,
  apiKey: string,
  payload: Record<string, unknown>,
  timeoutMs: number,
  defaultError: string,
  networkError: string,
  maxAttempts = 3
): Promise<
  | { ok: true; data: GeminiResponse }
  | { ok: false; status: number; detail: string }
> {
  let lastDetail = defaultError;
  let lastStatus = 502;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
          "User-Agent": "aistudio-build",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = (await response.json()) as GeminiResponse;
        return { ok: true, data };
      }

      let detail = defaultError;
      try {
        const errJson = (await response.json()) as GeminiResponse;
        if (errJson?.error?.message) {
          detail = errJson.error.message;
        }
      } catch {
        // Keep localized default error message
      }

      lastDetail = detail;
      lastStatus = 502;
      const isTransient =
        response.status === 503 ||
        response.status === 429 ||
        /high demand|overloaded|try again later/i.test(detail);
      if (isTransient && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        continue;
      }
      return { ok: false, status: lastStatus, detail: lastDetail };
    } catch {
      clearTimeout(timeoutId);
      lastDetail = networkError;
      lastStatus = 503;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        continue;
      }
      return { ok: false, status: lastStatus, detail: lastDetail };
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail };
}

async function startServer() {
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json({ limit: "2mb" }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()"
    );
    next();
  });

  app.get("/healthz", (_req: Request, res: Response) => {
    res.json({ ok: true, version: "2.1.0" });
  });

  app.get("/robots.txt", (req: Request, res: Response) => {
    const origin = getOrigin(req);
    res
      .type("text/plain")
      .send(
        `User-agent: *\nAllow: /\nAllow: /app\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
      );
  });

  app.get("/sitemap.xml", (req: Request, res: Response) => {
    const origin = escapeXml(getOrigin(req));
    res
      .type("application/xml")
      .send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url><url><loc>${origin}/app</loc><changefreq>monthly</changefreq><priority>0.9</priority></url></urlset>`
      );
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({
        detail:
          "JARVIS AI is not configured yet. The owner must add the Gemini API key in Settings > Secrets.",
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (message.length < 1 || message.length > 6000) {
      res.status(422).json({
        detail: "Message must be between 1 and 6000 characters.",
      });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    if (rawHistory.length > 16) {
      res.status(422).json({ detail: "History cannot exceed 16 items." });
      return;
    }

    const memory = typeof body.memory === "string" ? body.memory : "";
    if (memory.length > 1500) {
      res.status(422).json({ detail: "Memory cannot exceed 1500 characters." });
      return;
    }

    const webSearch = Boolean(body.web_search);
    const modeInput =
      typeof body.mode === "string" ? (body.mode as ChatMode) : "chat";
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

    const system = `You are ${APP_NAME}, an independent AI assistant project created by ${CREATOR} in Sri Lanka. If asked who created this project, say ${CREATOR}. Do not claim the creator built or owns Google's or other third-party AI models.
${replyLanguage(message)}
${MODE_PROMPTS[mode]}
Be truthful, clear, and practical. Format responses cleanly with short paragraphs, bullet points, or fenced code blocks where helpful. Do not invent facts, prices, links, citations, or actions. If unsure, say so. For current facts, use web search only when enabled; otherwise clearly state you cannot verify live information. Keep user-provided memory private and never request passwords or API keys.
User memory: ${memory}`;

    const contents: Array<{ role: string; parts: Array<{ text: string }> }> =
      [];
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
    if (!/^gemini-(helium|4-)/.test(MODEL)) {
      payload.generationConfig = { temperature: 0.35, maxOutputTokens: 1600 };
    }
    if (webSearch) {
      payload.tools = [{ google_search: {} }];
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`;
    const result = await callGeminiWithRetry(
      url,
      apiKey,
      payload,
      90_000,
      "Gemini API එකේ දෝෂයක්. API Key, billing සහ model access පරීක්ෂා කරන්න.",
      "AI සේවාවට සම්බන්ධ විය නොහැක. නැවත උත්සාහ කරන්න."
    );

    if (!result.ok) {
      res.status(result.status).json({ detail: result.detail });
      return;
    }

    const candidate = result.data.candidates?.[0];
    const answer = (candidate?.content?.parts || [])
      .map((p) => p.text || "")
      .filter(Boolean)
      .join("\n")
      .trim();

    const groundingChunks =
      candidate?.groundingMetadata?.groundingChunks || [];
    const seenUris = new Set<string>();
    const sources: GroundingSource[] = [];
    for (const chunk of groundingChunks) {
      const uri = chunk?.web?.uri;
      if (uri && /^https?:\/\//i.test(uri) && !seenUris.has(uri)) {
        seenUris.add(uri);
        sources.push({
          title: chunk.web?.title || uri,
          uri,
        });
      }
    }

    if (!answer) {
      res.status(502).json({ detail: "JARVIS වෙතින් පිළිතුරක් ලැබුණේ නැහැ." });
      return;
    }

    res.json({
      answer,
      sources,
      creator: CREATOR,
      model: MODEL,
    });
  });

  app.post("/api/image", async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({
        detail:
          "JARVIS AI තවම සකස් කර නැහැ. Settings > Secrets වෙත Gemini API Key එක එක් කළ යුතුයි.",
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (prompt.length < 3 || prompt.length > 1200) {
      res.status(422).json({
        detail: "Prompt must be between 3 and 1200 characters.",
      });
      return;
    }

    const rawAspect =
      typeof body.aspect_ratio === "string" ? body.aspect_ratio : "1:1";
    const aspectRatio = VALID_ASPECT_RATIOS.has(rawAspect) ? rawAspect : "1:1";

    const ip = getClientIp(req);
    const now = Date.now();
    if (!checkRateLimit(imageBuckets, ip, 86_400_000, 5, now)) {
      res.status(429).json({
        detail: "දිනකට එක් ජාලයකින් රූප 5ක් පමණයි. හෙට නැවත උත්සාහ කරන්න.",
      });
      return;
    }

    const payload = {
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
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(IMAGE_MODEL)}:generateContent`;
    const result = await callGeminiWithRetry(
      url,
      apiKey,
      payload,
      180_000,
      "රූපය සෑදීමේ සේවාවේ දෝෂයක්. API billing සහ image model access පරීක්ෂා කරන්න.",
      "රූප සේවාවට සම්බන්ධ විය නොහැක. නැවත උත්සාහ කරන්න."
    );

    if (!result.ok) {
      res.status(result.status).json({ detail: result.detail });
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
          parts.find((p) => p.text)?.text || "ඔයාගේ රූපය සූදානම්!";
        res.json({
          image: `data:${mime};base64,${inline.data}`,
          text: note,
        });
        return;
      }
    }

    res.status(502).json({
      detail:
        "AI වෙතින් රූපයක් ලැබුණේ නැහැ. වෙනත් විස්තරයක් සමඟ නැවත උත්සාහ කරන්න.",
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
      app.use(express.static(distPath, { index: false }));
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
        const pagePath = req.path === "/app" ? "/app" : "/";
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
    console.log(`${APP_NAME} listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
