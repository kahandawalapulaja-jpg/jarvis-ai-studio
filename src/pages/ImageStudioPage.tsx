import { useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  Image as ImageIcon,
  Layers,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type {
  ImageAspectRatio,
  ImageHistoryItem,
  ImageStyle,
  UiLang,
} from "../types.ts";
import {
  createId,
  loadImageHistory,
  saveImageHistory,
} from "../utils/storage.ts";

interface ImageStudioPageProps {
  uiLang: UiLang;
}

const ASPECT_RATIOS: ImageAspectRatio[] = ["1:1", "16:9", "4:3", "9:16"];

const DIMENSIONS: Record<ImageAspectRatio, { w: number; h: number }> = {
  "1:1": { w: 1024, h: 1024 },
  "16:9": { w: 1280, h: 720 },
  "4:3": { w: 1024, h: 768 },
  "9:16": { w: 720, h: 1280 },
};

const STYLES: Array<{
  id: ImageStyle;
  labelSi: string;
  labelEn: string;
  suffix: string;
}> = [
  {
    id: "illustration",
    labelSi: "චිත්‍ර",
    labelEn: "Illustration",
    suffix: "clean modern vector illustration, rich cohesive color palette, layered depth",
  },
  {
    id: "minimalist",
    labelSi: "සරල",
    labelEn: "Minimalist",
    suffix: "minimalist geometric poster composition, generous negative space, crisp shapes",
  },
  {
    id: "isometric",
    labelSi: "Isometric",
    labelEn: "Isometric",
    suffix: "clean isometric architectural vector scene, soft highlights, balanced geometry",
  },
  {
    id: "photorealistic",
    labelSi: "ඡායාරූප",
    labelEn: "Photorealistic",
    suffix: "photorealistic lighting, crisp natural detail, DSLR camera aesthetic",
  },
  {
    id: "editorial",
    labelSi: "Editorial",
    labelEn: "Editorial",
    suffix: "editorial magazine composition, atmospheric shadows, refined palette",
  },
  {
    id: "watercolor",
    labelSi: "දියසායම්",
    labelEn: "Watercolor",
    suffix: "soft watercolor-inspired tones and organic layered shapes",
  },
];

function slugifyPrompt(prompt: string): string {
  return (
    prompt
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "jarvis-artwork"
  );
}

export function ImageStudioPage({ uiLang }: ImageStudioPageProps) {
  const isSi = uiLang === "si";
  const [format, setFormat] = useState<"svg" | "raster">("svg");
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>("16:9");
  const [style, setStyle] = useState<ImageStyle>("illustration");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [activeImage, setActiveImage] = useState<ImageHistoryItem | null>(null);
  const [gallery, setGallery] = useState<ImageHistoryItem[]>(() =>
    loadImageHistory()
  );

  useEffect(() => {
    saveImageHistory(gallery);
  }, [gallery]);

  const generate = async (
    rawPrompt = prompt,
    targetRatio = aspectRatio,
    targetStyle = style,
    targetFormat: "svg" | "raster" = format
  ) => {
    const clean = rawPrompt.trim();
    if (clean.length < 3 || isLoading) return;

    setIsLoading(true);
    setErrorMsg("");
    setErrorCode("");

    const styleObj = STYLES.find((s) => s.id === targetStyle) || STYLES[0];
    const fullPrompt = `${clean}. Style: ${styleObj.suffix}.`;

    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: fullPrompt,
          aspect_ratio: targetRatio,
          format: targetFormat,
          lang: uiLang,
        }),
      });
      const data = (await res.json()) as {
        image?: string;
        format?: "svg" | "raster";
        text?: string;
        detail?: string;
        code?: string;
      };
      if (!res.ok || !data.image) {
        setErrorCode(data.code || "");
        throw new Error(
          data.detail ||
            (isSi
              ? "රූපය සෑදිය නොහැක."
              : "Could not generate image right now.")
        );
      }

      const item: ImageHistoryItem = {
        id: createId(),
        prompt: clean,
        style: targetStyle,
        aspectRatio: targetRatio,
        image: data.image,
        format: data.format || targetFormat,
        createdAt: Date.now(),
      };
      setActiveImage(item);
      setGallery((prev) => [item, ...prev].slice(0, 12));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isSi
            ? "රූප සෑදීමේ දෝෂයක්."
            : "Image generation failed."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const downloadAsSvg = (item: ImageHistoryItem) => {
    const a = document.createElement("a");
    a.href = item.image;
    a.download = `${slugifyPrompt(item.prompt)}.svg`;
    a.click();
  };

  const downloadAsPng = (item: ImageHistoryItem) => {
    if (item.format !== "svg" && !item.image.startsWith("data:image/svg+xml")) {
      const a = document.createElement("a");
      a.href = item.image;
      a.download = `${slugifyPrompt(item.prompt)}.png`;
      a.click();
      return;
    }

    const { w, h } = DIMENSIONS[item.aspectRatio] || DIMENSIONS["1:1"];
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#070b14";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `${slugifyPrompt(item.prompt)}.png`;
      a.click();
    };
    img.src = item.image;
  };

  const removeItem = (id: string) => {
    setGallery((prev) => prev.filter((i) => i.id !== id));
    if (activeImage?.id === id) setActiveImage(null);
  };

  const isSvgItem = (item: ImageHistoryItem) =>
    item.format === "svg" || item.image.startsWith("data:image/svg+xml");

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          AI Image Studio
        </h1>
        <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
          {isSi
            ? "නොමිලේම Vector SVG චිත්‍ර (PNG හෝ SVG ලෙස බාගත කළ හැක) සාදන්න. Billing සක්‍රීය Gemini API Key එකක් තියෙනවා නම් AI Photo mode එකත් භාවිත කළ හැක."
            : "Create crisp vector illustrations free right now (downloadable as PNG or SVG). Switch to AI Photo mode when a billing-enabled Gemini image key is configured."}
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
            {/* Mode Switch */}
            <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#070b14]">
              <button
                type="button"
                onClick={() => {
                  setFormat("svg");
                  setErrorMsg("");
                  setErrorCode("");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  format === "svg"
                    ? "bg-white text-sky-700 shadow-sm dark:bg-slate-800 dark:text-sky-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{isSi ? "Free Vector Art" : "Free Vector Art"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormat("raster");
                  setErrorMsg("");
                  setErrorCode("");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  format === "raster"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{isSi ? "AI Photo (Paid)" : "AI Photo (Paid)"}</span>
              </button>
            </div>

            <label
              htmlFor="image-prompt"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {isSi ? "රූප විස්තරය" : "Image prompt"}
            </label>
            <textarea
              id="image-prompt"
              rows={4}
              maxLength={1000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                isSi
                  ? "උදා: Sunrise over Sigiriya rock fortress with golden clouds and palm trees..."
                  : "e.g., Sunrise over Sigiriya rock fortress with golden clouds and palm trees..."
              }
              className="mt-2 w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white dark:placeholder-slate-500"
            />

            <div className="mt-5">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Aspect ratio
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {ASPECT_RATIOS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspectRatio(r)}
                    className={`rounded-lg border px-2 py-2 font-mono text-xs tabular-nums transition-colors ${
                      aspectRatio === r
                        ? "border-sky-600 bg-sky-50 font-semibold text-sky-700 dark:border-sky-400 dark:bg-sky-400/15 dark:text-sky-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#070b14] dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isSi ? "ශෛලිය (Style)" : "Style"}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {STYLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStyle(s.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      style === s.id
                        ? "border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-400/15 dark:text-sky-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#070b14] dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    {isSi ? s.labelSi : s.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={prompt.trim().length < 3 || isLoading}
              onClick={() => void generate()}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
            >
              {format === "svg" ? (
                <Layers className="h-4 w-4" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
              <span>
                {isLoading
                  ? isSi
                    ? "නිර්මාණය කරමින්..."
                    : "Generating..."
                  : format === "svg"
                    ? isSi
                      ? "Free Vector රූපය සාදන්න"
                      : "Generate Free Vector Art"
                    : isSi
                      ? "AI Photo සාදන්න"
                      : "Generate AI Photo"}
              </span>
            </button>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="sinhala-text">{errorMsg}</span>
                </div>
                {format === "raster" && errorCode === "quota_hard" && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormat("svg");
                      void generate(prompt, aspectRatio, style, "svg");
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>
                      {isSi
                        ? "නොමිලේ Vector Art ලෙස සාදන්න"
                        : "Generate Free Vector Art Instead"}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Output Preview */}
        <div className="lg:col-span-7">
          <div className="flex min-h-[400px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
            {isLoading ? (
              <div className="text-center">
                <div className="inline-flex gap-1.5">
                  <span className="typing-dot h-2.5 w-2.5 rounded-full bg-sky-500" />
                  <span className="typing-dot h-2.5 w-2.5 rounded-full bg-sky-500" />
                  <span className="typing-dot h-2.5 w-2.5 rounded-full bg-sky-500" />
                </div>
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                  {isSi
                    ? "ඔයාගේ රූපය නිර්මාණය වෙමින් පවතී..."
                    : "Creating your artwork..."}
                </p>
              </div>
            ) : activeImage ? (
              <div className="w-full">
                <img
                  src={activeImage.image}
                  alt={activeImage.prompt}
                  className="max-h-[480px] w-full rounded-xl bg-slate-950 object-contain"
                />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {activeImage.prompt}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {isSvgItem(activeImage) ? "Vector SVG (Free)" : "AI Photo"} ·{" "}
                      {activeImage.aspectRatio} · {activeImage.style}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void generate(
                          activeImage.prompt,
                          activeImage.aspectRatio,
                          activeImage.style,
                          isSvgItem(activeImage) ? "svg" : "raster"
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isSi ? "නැවත" : "Regenerate"}</span>
                    </button>
                    {isSvgItem(activeImage) && (
                      <button
                        type="button"
                        onClick={() => downloadAsSvg(activeImage)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>SVG</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadAsPng(activeImage)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isSi ? "PNG බාගත" : "Download PNG"}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-500 dark:text-slate-400">
                <Layers className="mx-auto h-10 w-10 opacity-40" />
                <p className="mt-3 text-sm font-medium">
                  {isSi
                    ? "නිර්මාණය කරන රූප මෙතැන දිස්වෙයි"
                    : "Your generated artwork will appear here"}
                </p>
                <p className="mt-1 text-xs">
                  {isSi
                    ? "Free Vector Art තෝරා දැන්ම නොමිලේ රූප සාදා PNG/SVG ලෙස බාගත කරගන්න."
                    : "Free Vector Art works immediately with zero billing — export as PNG or SVG."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Local Gallery */}
      {gallery.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
            {isSi ? "මෑතකදී සෑදූ රූප" : "Recent creations"}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {gallery.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1322]"
              >
                <button
                  type="button"
                  onClick={() => setActiveImage(item)}
                  className="block aspect-square w-full overflow-hidden bg-slate-950"
                >
                  <img
                    src={item.image}
                    alt={item.prompt}
                    className="h-full w-full object-cover transition-transform hover:scale-105"
                  />
                </button>
                <div className="flex items-center justify-between gap-2 p-3">
                  <span className="truncate text-xs text-slate-700 dark:text-slate-300">
                    {item.prompt}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Delete image"
                    className="rounded p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
