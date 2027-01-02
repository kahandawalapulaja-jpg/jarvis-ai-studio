export interface FreePhotoResult {
  imageDataUrl: string;
  enhancedPrompt: string;
  overlayTitle: string;
  overlaySubtitle: string;
}

const ALLOWED_POLLINATIONS_PREFIX = "https://image.pollinations.ai/prompt/";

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

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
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

      // Subtle ornamental golden top & bottom hairline accents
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

async function fetchPollinationsBlob(
  photoUrl: string,
  isSi: boolean,
  signal?: AbortSignal
): Promise<Blob> {
  if (!photoUrl.startsWith(ALLOWED_POLLINATIONS_PREFIX)) {
    throw new Error(
      isSi ? "වලංගු නොවන රූප සබැඳියක්." : "Invalid image service URL."
    );
  }

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const res = await fetch(photoUrl, {
      method: "GET",
      mode: "cors",
      signal,
    });
    const contentType = (res.headers.get("content-type") || "").toLowerCase();

    if (res.ok && contentType.startsWith("image/")) {
      return await res.blob();
    }

    if (res.status === 402 || res.status === 429) {
      let msg = "";
      try {
        const json = (await res.json()) as { error?: { message?: string } };
        msg = json?.error?.message || "";
      } catch {
        msg = "";
      }
      const match = msg.match(/Retry after\s+(\d+)\s*s/i);
      const waitSec = match ? Number.parseInt(match[1], 10) : 20;
      if (attempt === 1 && waitSec > 0 && waitSec <= 12) {
        await sleep((waitSec + 1) * 1000, signal);
        continue;
      }
      throw new Error(
        isSi
          ? `නොමිලේ AI Photo සීමාව නිසා තත්පර ${waitSec}ක් පමණ රැඳී නැවත උත්සාහ කරන්න.`
          : `Free AI Photo cooldown active — please wait about ${waitSec}s and try again.`
      );
    }

    throw new Error(
      isSi
        ? "නොමිලේ AI Photo සේවාව දැන් කාර්යබහුලයි. මොහොතකින් නැවත උත්සාහ කරන්න හෝ Vector Art භාවිත කරන්න."
        : "Free AI Photo service is temporarily busy. Please retry shortly or use Free Vector Art."
    );
  }

  throw new Error(
    isSi ? "රූපය ලබාගැනීමට නොහැකි වුණා." : "Could not retrieve the generated image."
  );
}

export async function fetchAndComposeFreePhoto(options: {
  photoUrl: string;
  enhancedPrompt: string;
  overlayTitle?: string;
  overlaySubtitle?: string;
  isSi: boolean;
  signal?: AbortSignal;
}): Promise<FreePhotoResult> {
  const blob = await fetchPollinationsBlob(
    options.photoUrl,
    options.isSi,
    options.signal
  );
  const rawDataUrl = await blobToDataUrl(blob);
  const finalTitle = (options.overlayTitle || "").trim();
  const finalSub = (options.overlaySubtitle || "").trim();
  const imageDataUrl =
    finalTitle || finalSub
      ? await composePosterTextOverlay(rawDataUrl, finalTitle, finalSub)
      : rawDataUrl;

  return {
    imageDataUrl,
    enhancedPrompt: options.enhancedPrompt,
    overlayTitle: finalTitle,
    overlaySubtitle: finalSub,
  };
}
