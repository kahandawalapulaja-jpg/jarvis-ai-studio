export interface FreePhotoResult {
  imageDataUrl: string;
  enhancedPrompt: string;
  overlayTitle: string;
  overlaySubtitle: string;
  provider?: string;
}

interface GradioEngineConfig {
  id: string;
  label: string;
  origin: string;
  callPath: string;
  buildArgs: (prompt: string, width: number, height: number, seed: number) => unknown[];
}

/**
 * Watermark-free, high-resolution, CORS-enabled ZeroGPU engines.
 * Called directly from the user's browser so every visitor gets their own
 * independent free GPU quota instead of colliding on a shared server IP.
 */
const FREE_WATERMARK_FREE_ENGINES: GradioEngineConfig[] = [
  {
    id: "z-image-turbo",
    label: "Z-Image Turbo",
    origin: "https://mrfakename-z-image-turbo.hf.space",
    callPath: "/gradio_api/call/generate_image",
    buildArgs: (prompt, width, height, seed) => [prompt, height, width, 9, seed, true],
  },
  {
    id: "flux-1-schnell",
    label: "FLUX.1 Schnell",
    origin: "https://black-forest-labs-flux-1-schnell.hf.space",
    callPath: "/gradio_api/call/infer",
    buildArgs: (prompt, width, height, seed) => [prompt, seed, true, width, height, 4],
  },
  {
    id: "z-image-realism",
    label: "Z-Image Realism",
    origin: "https://linoyts-z-image-turbo-realism.hf.space",
    callPath: "/gradio_api/call/generate_image",
    buildArgs: (prompt, width, height, seed) => [prompt, height, width, 10, seed, true],
  },
];

function isAllowedImageUrl(url: string, allowedOrigin: string): boolean {
  if (url.startsWith("data:image/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.origin === allowedOrigin;
  } catch {
    return false;
  }
}

function clampDim(value: number | undefined, fallback: number): number {
  if (!value || !Number.isFinite(value)) return fallback;
  const rounded = Math.round(value / 16) * 16;
  return Math.max(512, Math.min(1024, rounded));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read image data."));
    };
    reader.onerror = () => reject(new Error("Could not read image blob."));
    reader.readAsDataURL(blob);
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 4);
}

export async function composePosterTextOverlay(
  baseImageUrl: string,
  overlayTitle: string,
  overlaySubtitle = ""
): Promise<string> {
  const cleanTitle = overlayTitle.trim();
  const cleanSub = overlaySubtitle.trim();
  if (!cleanTitle && !cleanSub) return baseImageUrl;

  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready.catch(() => {});
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = img.naturalWidth || 1024;
      const h = img.naturalHeight || 1024;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(baseImageUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, w, h);

      // Soft cinematic bottom gradient scrim so typography pops crisply
      const scrimTop = Math.round(h * 0.56);
      const grad = ctx.createLinearGradient(0, scrimTop, 0, h);
      grad.addColorStop(0, "rgba(7, 11, 20, 0)");
      grad.addColorStop(0.55, "rgba(7, 11, 20, 0.58)");
      grad.addColorStop(1, "rgba(7, 11, 20, 0.86)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, scrimTop, w, h - scrimTop);

      // Subtle ornamental golden hairline frame
      const padX = Math.round(w * 0.08);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = Math.max(2, Math.round(w * 0.003));
      const framePad = Math.round(Math.min(w, h) * 0.032);
      ctx.strokeRect(framePad, framePad, w - framePad * 2, h - framePad * 2);

      const centerX = w / 2;
      const maxTextW = w - padX * 2;
      const titleFontSize = Math.round(Math.max(30, Math.min(w * 0.082, 72)));
      const subFontSize = Math.round(Math.max(18, Math.min(w * 0.04, 34)));

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      let titleLines: string[] = [];
      if (cleanTitle) {
        ctx.font = `700 ${titleFontSize}px "Noto Sans Sinhala", "Outfit", "Plus Jakarta Sans", sans-serif`;
        titleLines = wrapTextLines(ctx, cleanTitle, maxTextW);
      }

      let subLines: string[] = [];
      if (cleanSub) {
        ctx.font = `500 ${subFontSize}px "Noto Sans Sinhala", "Plus Jakarta Sans", sans-serif`;
        subLines = wrapTextLines(ctx, cleanSub, maxTextW);
      }

      const titleLineH = Math.round(titleFontSize * 1.28);
      const subLineH = Math.round(subFontSize * 1.38);
      const gap = titleLines.length && subLines.length ? Math.round(subFontSize * 0.55) : 0;
      const blockH = titleLines.length * titleLineH + gap + subLines.length * subLineH;
      let cursorY = h - Math.round(h * 0.085) - blockH + titleLineH / 2;

      if (titleLines.length > 0) {
        ctx.font = `700 ${titleFontSize}px "Noto Sans Sinhala", "Outfit", "Plus Jakarta Sans", sans-serif`;
        const goldGrad = ctx.createLinearGradient(0, cursorY - titleFontSize, 0, cursorY + blockH);
        goldGrad.addColorStop(0, "#fef3c7");
        goldGrad.addColorStop(0.5, "#fbbf24");
        goldGrad.addColorStop(1, "#f59e0b");

        ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
        ctx.shadowBlur = Math.round(titleFontSize * 0.35);
        ctx.shadowOffsetY = Math.max(2, Math.round(titleFontSize * 0.06));
        ctx.fillStyle = goldGrad;
        for (const line of titleLines) {
          ctx.fillText(line, centerX, cursorY);
          cursorY += titleLineH;
        }
        cursorY += gap;
      }

      if (subLines.length > 0) {
        ctx.font = `500 ${subFontSize}px "Noto Sans Sinhala", "Plus Jakarta Sans", sans-serif`;
        ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
        ctx.shadowBlur = Math.round(subFontSize * 0.3);
        ctx.fillStyle = "#f8fafc";
        for (const line of subLines) {
          ctx.fillText(line, centerX, cursorY);
          cursorY += subLineH;
        }
      }

      try {
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(baseImageUrl);
      }
    };
    img.onerror = () => resolve(baseImageUrl);
    img.src = baseImageUrl;
  });
}

function createLinkedSignal(
  parentSignal: AbortSignal | undefined,
  timeoutMs: number
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onParentAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener("abort", onParentAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timer);
      parentSignal?.removeEventListener("abort", onParentAbort);
    },
  };
}

function extractImageUrlFromGradioData(rawJson: string): string | null {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const first = parsed[0];
    if (first && typeof first === "object") {
      const url = (first as { url?: unknown }).url;
      if (typeof url === "string" && url.trim()) return url.trim();
    }
  } catch {
    // Ignore malformed event fragment
  }
  return null;
}

async function runGradioZeroGpuEngine(
  engine: GradioEngineConfig,
  prompt: string,
  width: number,
  height: number,
  seed: number,
  parentSignal?: AbortSignal
): Promise<{ dataUrl?: string; quotaHit?: boolean; error?: string }> {
  const { signal, cleanup } = createLinkedSignal(parentSignal, 42_000);
  try {
    const submitRes = await fetch(`${engine.origin}${engine.callPath}`, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: engine.buildArgs(prompt, width, height, seed) }),
      signal,
    });
    if (!submitRes.ok) {
      return { error: `HTTP ${submitRes.status}` };
    }
    const submitJson = (await submitRes.json()) as { event_id?: string };
    const eventId = submitJson?.event_id;
    if (!eventId || !/^[a-zA-Z0-9_-]{8,128}$/.test(eventId)) {
      return { error: "Missing event id" };
    }

    const sseRes = await fetch(`${engine.origin}${engine.callPath}/${eventId}`, {
      method: "GET",
      mode: "cors",
      headers: { Accept: "text/event-stream" },
      signal,
    });
    if (!sseRes.ok || !sseRes.body) {
      return { error: `SSE HTTP ${sseRes.status}` };
    }

    const reader = sseRes.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    const sseState = {
      currentEvent: "",
      imageUrl: "" as string,
      quotaHit: false,
      streamError: "",
    };

    const handleLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line) {
        sseState.currentEvent = "";
        return;
      }
      if (line.startsWith("event:")) {
        sseState.currentEvent = line.slice(6).trim().toLowerCase();
        return;
      }
      if (line.startsWith("data:")) {
        const payload = line.slice(5).trim();
        if (sseState.currentEvent === "complete") {
          const found = extractImageUrlFromGradioData(payload);
          if (found) sseState.imageUrl = found;
        } else if (sseState.currentEvent === "error") {
          sseState.streamError = payload;
          if (/quota|exceeded|limit/i.test(payload)) {
            sseState.quotaHit = true;
          }
        }
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        handleLine(line);
        if (sseState.imageUrl || sseState.streamError) break;
      }
      if (sseState.imageUrl || sseState.streamError || sseState.quotaHit) break;
    }
    if (buffer.trim() && !sseState.imageUrl && !sseState.streamError) {
      handleLine(buffer);
    }

    const resolvedUrl = sseState.imageUrl;
    if (!resolvedUrl) {
      return { quotaHit: sseState.quotaHit, error: sseState.streamError || "No image returned" };
    }
    if (!isAllowedImageUrl(resolvedUrl, engine.origin)) {
      return { error: "Disallowed image origin" };
    }
    if (resolvedUrl.startsWith("data:image/")) {
      return { dataUrl: resolvedUrl };
    }

    const imgRes = await fetch(resolvedUrl, { method: "GET", mode: "cors", signal });
    const ct = (imgRes.headers.get("content-type") || "").toLowerCase();
    if (!imgRes.ok || !ct.startsWith("image/")) {
      return { error: `Image fetch HTTP ${imgRes.status}` };
    }
    const blob = await imgRes.blob();
    const dataUrl = await blobToDataUrl(blob);
    return { dataUrl };
  } catch (err) {
    if (parentSignal?.aborted) throw err;
    return { error: err instanceof Error ? err.message : "Network error" };
  } finally {
    cleanup();
  }
}

export async function fetchAndComposeFreePhoto(options: {
  photoUrl?: string;
  enhancedPrompt: string;
  width?: number;
  height?: number;
  seed?: number;
  overlayTitle?: string;
  overlaySubtitle?: string;
  isSi: boolean;
  signal?: AbortSignal;
}): Promise<FreePhotoResult> {
  const width = clampDim(options.width, 768);
  const height = clampDim(options.height, 1024);
  const seed =
    typeof options.seed === "number" && Number.isFinite(options.seed)
      ? Math.max(0, Math.floor(options.seed))
      : Math.floor(Math.random() * 1_000_000_000);
  const prompt = options.enhancedPrompt.trim().slice(0, 820);

  let rawDataUrl = "";
  let usedProvider = "";
  let sawQuota = false;

  for (const engine of FREE_WATERMARK_FREE_ENGINES) {
    if (options.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    const attempt = await runGradioZeroGpuEngine(
      engine,
      prompt,
      width,
      height,
      seed,
      options.signal
    );
    if (attempt.dataUrl) {
      rawDataUrl = attempt.dataUrl;
      usedProvider = engine.label;
      break;
    }
    if (attempt.quotaHit) {
      sawQuota = true;
    }
  }

  if (!rawDataUrl) {
    if (sawQuota) {
      throw new Error(
        options.isSi
          ? "ඔබේ ජාලයේ නොමිලේ HD AI Photo දෛනික සීමාව දැනට අවසන්. මඳක් පසුව නැවත උත්සාහ කරන්න — නැත්නම් Watermark රහිත 'Vector Art (Free)' දැන්ම භාවිත කරන්න!"
          : "Your network's free HD AI Photo quota is temporarily reached. Please try again later, or use watermark-free Free Vector Art right now."
      );
    }
    throw new Error(
      options.isSi
        ? "නොමිලේ HD AI Photo සේවාව දැනට කාර්යබහුලයි. තත්පර කිහිපයකින් නැවත උත්සාහ කරන්න හෝ Watermark රහිත 'Vector Art (Free)' භාවිත කරන්න."
        : "Free HD AI Photo engines are busy right now. Please retry shortly or use watermark-free Free Vector Art."
    );
  }

  const finalTitle = (options.overlayTitle || "").trim();
  const finalSub = (options.overlaySubtitle || "").trim();
  const imageDataUrl =
    finalTitle || finalSub
      ? await composePosterTextOverlay(rawDataUrl, finalTitle, finalSub)
      : rawDataUrl;

  return {
    imageDataUrl,
    enhancedPrompt: prompt,
    overlayTitle: finalTitle,
    overlaySubtitle: finalSub,
    provider: usedProvider,
  };
}
