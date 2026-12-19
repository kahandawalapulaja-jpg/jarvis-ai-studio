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

const VALID_ASPECT_RATIOS = new Set(["1:1", "16:9", "4:3", "9:16"]);
const imageBuckets = new Map<string, number[]>();

function checkRateLimit(
  ip: string,
  windowMs: number,
  limit: number,
  now: number
): boolean {
  const existing = imageBuckets.get(ip) || [];
  const fresh = existing.filter((ts) => now - ts <= windowMs);
  if (fresh.length >= limit) {
    imageBuckets.set(ip, fresh);
    return false;
  }
  fresh.push(now);
  imageBuckets.set(ip, fresh);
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

interface GeminiPart {
  text?: string;
  inlineData?: { data?: string; mimeType?: string };
  inline_data?: { data?: string; mime_type?: string };
}

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: GeminiPart[] } }>;
  error?: { message?: string };
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ detail: "Method not allowed." });
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const imageModel =
    process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";
  if (!apiKey) {
    res.status(503).json({
      detail:
        "JARVIS AI තවම සකස් කර නැහැ. Vercel Environment Variables වෙත GEMINI_API_KEY එක් කළ යුතුයි.",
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

  const prompt =
    typeof rawBody.prompt === "string" ? rawBody.prompt.trim() : "";
  if (prompt.length < 3 || prompt.length > 1200) {
    res.status(422).json({
      detail: "Prompt must be between 3 and 1200 characters.",
    });
    return;
  }

  const rawAspect =
    typeof rawBody.aspect_ratio === "string" ? rawBody.aspect_ratio : "1:1";
  const aspectRatio = VALID_ASPECT_RATIOS.has(rawAspect) ? rawAspect : "1:1";

  const ip = getClientIp(req);
  if (!checkRateLimit(ip, 86_400_000, 5, Date.now())) {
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

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(imageModel)}:generateContent`;
  const maxAttempts = 2;
  let data: GeminiResponse | undefined;
  let lastDetail =
    "රූපය සෑදීමේ සේවාවේ දෝෂයක්. API billing සහ image model access පරීක්ෂා කරන්න.";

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
      lastDetail = "රූප සේවාවට සම්බන්ධ විය නොහැක. නැවත උත්සාහ කරන්න.";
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

  const parts = data.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    const inline = part.inlineData || part.inline_data;
    if (inline?.data) {
      const mime =
        (part.inlineData?.mimeType || part.inline_data?.mime_type) ??
        "image/png";
      const note = parts.find((p) => p.text)?.text || "ඔයාගේ රූපය සූදානම්!";
      res.status(200).json({
        image: `data:${mime};base64,${inline.data}`,
        text: note,
      });
      return;
    }
  }

  res.status(502).json({
    detail: "AI වෙතින් රූපයක් ලැබුණේ නැහැ. වෙනත් විස්තරයක් සමඟ නැවත උත්සාහ කරන්න.",
  });
}
