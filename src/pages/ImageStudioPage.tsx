import { useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  Image as ImageIcon,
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

const STYLES: Array<{ id: ImageStyle; labelSi: string; labelEn: string; suffix: string }> = [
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
    suffix: "editorial magazine photography, atmospheric natural shadows, balanced composition",
  },
  {
    id: "illustration",
    labelSi: "චිත්‍ර",
    labelEn: "Illustration",
    suffix: "clean modern digital illustration, rich cohesive color palette, sharp outlines",
  },
  {
    id: "minimalist",
    labelSi: "සරල",
    labelEn: "Minimalist",
    suffix: "minimalist geometric composition, generous negative space, refined neutral tones",
  },
  {
    id: "isometric",
    labelSi: "Isometric",
    labelEn: "Isometric",
    suffix: "clean isometric architectural rendering, soft studio rim lighting, precise geometry",
  },
  {
    id: "watercolor",
    labelSi: "දියසායම්",
    labelEn: "Watercolor",
    suffix: "soft hand-painted watercolor artwork on textured paper, natural light washes",
  },
];

export function ImageStudioPage({ uiLang }: ImageStudioPageProps) {
  const isSi = uiLang === "si";
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>("16:9");
  const [style, setStyle] = useState<ImageStyle>("photorealistic");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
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
    targetStyle = style
  ) => {
    const clean = rawPrompt.trim();
    if (clean.length < 3 || isLoading) return;

    setIsLoading(true);
    setErrorMsg("");

    const styleObj = STYLES.find((s) => s.id === targetStyle) || STYLES[0];
    const fullPrompt = `${clean}. Style: ${styleObj.suffix}.`;

    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: fullPrompt,
          aspect_ratio: targetRatio,
          lang: uiLang,
        }),
      });
      const data = (await res.json()) as {
        image?: string;
        text?: string;
        detail?: string;
      };
      if (!res.ok || !data.image) {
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

  const downloadItem = (item: ImageHistoryItem) => {
    const a = document.createElement("a");
    a.href = item.image;
    const slug = item.prompt
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    a.download = `${slug || "jarvis-image"}.png`;
    a.click();
  };

  const removeItem = (id: string) => {
    setGallery((prev) => prev.filter((i) => i.id !== id));
    if (activeImage?.id === id) setActiveImage(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {isSi ? "AI Image Generator" : "AI Image Generator"}
        </h1>
        <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
          {isSi
            ? "විස්තරයක් ලියලා, aspect ratio සහ style එක තෝරලා රූප නිර්මාණය කරන්න. සටහන: Gemini Image generation සඳහා billing සක්‍රීය API Key එකක් අවශ්‍ය වේ."
            : "Describe an image, choose an aspect ratio and style, and download your artwork. Note: Gemini image generation requires a billing-enabled API key on the server."}
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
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
                  ? "උදා: Golden hour sunrise over Nine Arch Bridge in Ella, misty mountains..."
                  : "e.g., Golden hour sunrise over Nine Arch Bridge in Ella, misty hills..."
              }
              className="mt-2 w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white dark:placeholder-slate-500"
            />

            <div className="mt-5">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isSi ? "Aspect Ratio" : "Aspect ratio"}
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
              <ImageIcon className="h-4 w-4" />
              <span>
                {isLoading
                  ? isSi
                    ? "නිර්මාණය කරමින්..."
                    : "Generating..."
                  : isSi
                    ? "රූපය සාදන්න"
                    : "Generate Image"}
              </span>
            </button>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="sinhala-text">{errorMsg}</span>
              </div>
            )}
          </div>
        </div>

        {/* Output Preview */}
        <div className="lg:col-span-7">
          <div className="flex min-h-[380px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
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
                    : "Creating your image..."}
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
                      {activeImage.aspectRatio} · {activeImage.style}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void generate(
                          activeImage.prompt,
                          activeImage.aspectRatio,
                          activeImage.style
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isSi ? "නැවත" : "Regenerate"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadItem(activeImage)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isSi ? "බාගත කරන්න" : "Download"}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-500 dark:text-slate-400">
                <ImageIcon className="mx-auto h-10 w-10 opacity-40" />
                <p className="mt-3 text-sm font-medium">
                  {isSi
                    ? "නිර්මාණය කරන රූප මෙතැන දිස්වෙයි"
                    : "Your generated images will appear here"}
                </p>
                <p className="mt-1 text-xs">
                  {isSi
                    ? "වම් පසින් විස්තරයක් ලියලා ආරම්භ කරන්න."
                    : "Enter a prompt on the left and click Generate Image."}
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
