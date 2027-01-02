import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  Maximize2,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  ImageAspectRatio,
  ImageHistoryItem,
  ImageStyle,
  UiLang,
} from "../types.ts";
import {
  SvgArtworkPreview,
  decodeSvgDataUrl,
} from "../components/SvgArtworkPreview.tsx";
import {
  composePosterTextOverlay,
  fetchAndComposeFreePhoto,
} from "../utils/freePhoto.ts";
import {
  createId,
  loadImageHistory,
  saveImageHistory,
} from "../utils/storage.ts";

interface ImageStudioPageProps {
  uiLang: UiLang;
}

type ColorMood = "sunset" | "neon" | "ocean" | "emerald" | "royal" | "pastel";

const ASPECT_RATIOS: ImageAspectRatio[] = ["1:1", "3:4", "4:5", "16:9", "4:3", "9:16"];

const DIMENSIONS: Record<ImageAspectRatio, { w: number; h: number }> = {
  "1:1": { w: 2048, h: 2048 },
  "3:4": { w: 1800, h: 2400 },
  "4:5": { w: 1920, h: 2400 },
  "16:9": { w: 2560, h: 1440 },
  "4:3": { w: 2048, h: 1536 },
  "9:16": { w: 1440, h: 2560 },
};

const MOODS: Array<{
  id: ColorMood;
  labelSi: string;
  labelEn: string;
  swatch: string;
}> = [
  { id: "sunset", labelSi: "හිරු බැසීම", labelEn: "Sunset", swatch: "from-amber-400 via-orange-500 to-purple-800" },
  { id: "neon", labelSi: "Neon", labelEn: "Neon", swatch: "from-cyan-400 via-fuchsia-500 to-indigo-900" },
  { id: "ocean", labelSi: "මුහුද", labelEn: "Ocean", swatch: "from-sky-300 via-cyan-500 to-blue-900" },
  { id: "emerald", labelSi: "හරිත", labelEn: "Emerald", swatch: "from-lime-300 via-emerald-500 to-teal-900" },
  { id: "royal", labelSi: "රන්වන්", labelEn: "Royal", swatch: "from-amber-300 via-indigo-700 to-slate-950" },
  { id: "pastel", labelSi: "මෘදු", labelEn: "Pastel", swatch: "from-pink-200 via-purple-200 to-sky-200" },
];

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
    suffix: "editorial flat-shaded vector poster, rich layered atmosphere, dramatic lighting and rim highlights",
  },
  {
    id: "minimalist",
    labelSi: "සරල Logo",
    labelEn: "Minimalist",
    suffix: "iconic minimalist geometric vector design, balanced symmetry, crisp negative space, modern brand craft",
  },
  {
    id: "isometric",
    labelSi: "Isometric",
    labelEn: "Isometric",
    suffix: "detailed isometric architectural vector scene, clean angled surfaces, soft contact shadows, subtle highlights",
  },
  {
    id: "photorealistic",
    labelSi: "Cinematic",
    labelEn: "Cinematic",
    suffix: "cinematic layered landscape artwork, volumetric light rays, soft atmospheric mist, detailed foreground silhouettes",
  },
  {
    id: "editorial",
    labelSi: "Poster Art",
    labelEn: "Poster Art",
    suffix: "award-winning travel poster composition, bold color blocking, curved horizons, dramatic focal silhouette",
  },
  {
    id: "watercolor",
    labelSi: "දියසායම්",
    labelEn: "Dreamy",
    suffix: "soft translucent layered shapes, gentle pastel glows, organic flowing forms, dreamy atmosphere",
  },
];

const INSPIRATIONS: Array<{
  titleSi: string;
  titleEn: string;
  prompt: string;
  style: ImageStyle;
  mood: ColorMood;
  ratio: ImageAspectRatio;
}> = [
  {
    titleSi: "2027 නව වසර සුබපැතුම්",
    titleEn: "2027 Greeting Poster",
    prompt: "Serene golden Buddha meditating under radiant sunrise light surrounded by blooming pink lotus flowers, glowing brass oil lamps, white peace dove, misty Sri Lankan mountains with white stupa, cinematic lighting, ultra-detailed digital painting",
    style: "photorealistic",
    mood: "royal",
    ratio: "3:4",
  },
  {
    titleSi: "සීගිරිය හිරු උදාව",
    titleEn: "Sigiriya Sunrise",
    prompt: "Golden sunrise rising behind Sigiriya rock fortress in Sri Lanka with mist, calm lotus lake reflections, and palm silhouettes",
    style: "editorial",
    mood: "sunset",
    ratio: "16:9",
  },
  {
    titleSi: "අනාගත කොළඹ",
    titleEn: "Futuristic Colombo",
    prompt: "Futuristic Colombo city skyline at night with Lotus Tower glowing, flying lights, harbor water reflections, and crescent moon",
    style: "illustration",
    mood: "neon",
    ratio: "16:9",
  },
  {
    titleSi: "ආරුක්කු නවය පාලම",
    titleEn: "Nine Arch Bridge",
    prompt: "Blue train crossing Ella Nine Arch Bridge surrounded by misty emerald tea plantations and pine hills in morning light",
    style: "photorealistic",
    mood: "emerald",
    ratio: "16:9",
  },
  {
    titleSi: "JARVIS AI Robot",
    titleEn: "Friendly AI Robot",
    prompt: "Sleek cute futuristic AI assistant robot portrait with glowing cyan visor eyes, floating holographic rings, dark studio backdrop",
    style: "illustration",
    mood: "royal",
    ratio: "1:1",
  },
  {
    titleSi: "Tech Brand Emblem",
    titleEn: "Minimal Logo",
    prompt: "Modern geometric shield emblem logo with glowing prism core representing intelligence and Sri Lankan pride on clean dark canvas",
    style: "minimalist",
    mood: "ocean",
    ratio: "1:1",
  },
  {
    titleSi: "අභ්‍යවකාශ ගවේෂකයා",
    titleEn: "Space Explorer",
    prompt: "Lone astronaut standing on a glowing crystal ridge overlooking a giant ringed planet, nebula clouds, and shimmering starfield",
    style: "editorial",
    mood: "neon",
    ratio: "9:16",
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
  const [format, setFormat] = useState<"free_photo" | "svg">("free_photo");
  const [prompt, setPrompt] = useState("");
  const [posterText, setPosterText] = useState("");
  const [posterSubText, setPosterSubText] = useState("");
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>("3:4");
  const [style, setStyle] = useState<ImageStyle>("photorealistic");
  const [mood, setMood] = useState<ColorMood>("royal");
  const [backdrop, setBackdrop] = useState<"dark" | "light">("dark");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingNote, setLoadingNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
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
    targetFormat: "free_photo" | "svg" = format,
    targetMood: ColorMood = mood,
    overrideTitle?: string,
    overrideSub?: string
  ) => {
    const clean = rawPrompt.trim();
    if (clean.length < 3 || isLoading) return;

    setIsLoading(true);
    setLoadingNote(
      targetFormat === "free_photo"
        ? isSi
          ? "High-quality රූපය සූදානම් කරමින් (තත්පර 10–25)..."
          : "Preparing your high-quality AI photo (10–25s)..."
        : isSi
          ? "Vector Art නිර්මාණය කරමින්..."
          : "Creating vector artwork..."
    );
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
          mood: targetMood,
          lang: uiLang,
        }),
      });
      const data = (await res.json()) as {
        mode?: "free_photo";
        photoUrl?: string;
        width?: number;
        height?: number;
        seed?: number;
        enhancedPrompt?: string;
        overlayTitle?: string;
        overlaySubtitle?: string;
        image?: string;
        format?: "svg" | "raster";
        text?: string;
        detail?: string;
        code?: string;
      };
      if (!res.ok) {
        setErrorCode(data.code || "");
        throw new Error(
          data.detail ||
            (isSi
              ? "රූපය සෑදිය නොහැක."
              : "Could not generate image right now.")
        );
      }

      let finalImageDataUrl = data.image || "";
      let finalFormat: "svg" | "raster" =
        data.format || (targetFormat === "svg" ? "svg" : "raster");

      if (data.mode === "free_photo" && (data.enhancedPrompt || data.photoUrl)) {
        const chosenTitle =
          (overrideTitle !== undefined ? overrideTitle : posterText).trim() ||
          data.overlayTitle ||
          "";
        const chosenSub =
          (overrideSub !== undefined ? overrideSub : posterSubText).trim() ||
          data.overlaySubtitle ||
          "";
        const freeResult = await fetchAndComposeFreePhoto({
          photoUrl: data.photoUrl,
          enhancedPrompt: data.enhancedPrompt || clean,
          width: data.width,
          height: data.height,
          seed: data.seed,
          overlayTitle: chosenTitle,
          overlaySubtitle: chosenSub,
          isSi,
        });
        finalImageDataUrl = freeResult.imageDataUrl;
        finalFormat = "raster";
      } else if (
        finalImageDataUrl &&
        finalFormat === "raster" &&
        (posterText.trim() || posterSubText.trim() || data.overlayTitle || data.overlaySubtitle)
      ) {
        const chosenTitle =
          (overrideTitle !== undefined ? overrideTitle : posterText).trim() ||
          data.overlayTitle ||
          "";
        const chosenSub =
          (overrideSub !== undefined ? overrideSub : posterSubText).trim() ||
          data.overlaySubtitle ||
          "";
        finalImageDataUrl = await composePosterTextOverlay(
          finalImageDataUrl,
          chosenTitle,
          chosenSub
        );
      }

      if (!finalImageDataUrl) {
        throw new Error(
          isSi ? "රූපය ලබාගැනීමට නොහැකි වුණා." : "Could not generate image right now."
        );
      }

      const item: ImageHistoryItem = {
        id: createId(),
        prompt: clean,
        style: targetStyle,
        aspectRatio: targetRatio,
        image: finalImageDataUrl,
        format: finalFormat,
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
      setLoadingNote("");
    }
  };

  const applyInspiration = (preset: (typeof INSPIRATIONS)[number]) => {
    const isNewYear = preset.titleEn === "2027 Greeting Poster";
    const defaultTitle = isNewYear ? "2027 සුබ නව වසරක් වේවා!" : "";
    const defaultSub = isNewYear
      ? "ඔබ සැමට සාමය, සතුට සහ නිරෝගී සුවය පිරි නව වසරක්!"
      : "";
    setPrompt(preset.prompt);
    setStyle(preset.style);
    setMood(preset.mood);
    setAspectRatio(preset.ratio);
    setPosterText(defaultTitle);
    setPosterSubText(defaultSub);
    setFormat("free_photo");
    void generate(
      preset.prompt,
      preset.ratio,
      preset.style,
      "free_photo",
      preset.mood,
      defaultTitle,
      defaultSub
    );
  };

  const downloadAsSvg = (item: ImageHistoryItem) => {
    const a = document.createElement("a");
    a.href = item.image;
    a.download = `${slugifyPrompt(item.prompt)}.svg`;
    a.click();
  };

  const copySvgCode = async (item: ImageHistoryItem) => {
    const rawSvg = decodeSvgDataUrl(item.image);
    if (!rawSvg) return;
    try {
      await navigator.clipboard.writeText(rawSvg);
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 1800);
    } catch {
      setCopiedSvg(false);
    }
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
      ctx.fillStyle = backdrop === "dark" ? "#070b14" : "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `${slugifyPrompt(item.prompt)}-2x.png`;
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {isSi ? "JARVIS Art & Image Studio" : "JARVIS Art & Image Studio"}
          </h1>
          <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
            {isSi
              ? "නොමිලේම ලස්සන, layered Vector Posters, Logos සහ Illustrations හදලා 2× High-Res PNG හෝ SVG ලෙස බාගත කරගන්න."
              : "Create layered vector posters, logos, and illustrations free right now — export as 2× high-res PNG or SVG."}
          </p>
        </div>
      </div>

      {/* One-Click Inspiration Presets */}
      <div className="mt-6">
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-sky-500" />
          <span>
            {isSi ? "එක Click එකකින් try කරන්න:" : "Try a featured prompt in one click:"}
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {INSPIRATIONS.map((preset) => {
            const moodInfo = MOODS.find((m) => m.id === preset.mood)!;
            return (
              <button
                key={preset.titleEn}
                type="button"
                disabled={isLoading}
                onClick={() => applyInspiration(preset)}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-all hover:border-sky-400 hover:shadow-md disabled:opacity-50 dark:border-slate-800 dark:bg-[#0d1322] dark:hover:border-sky-500/60"
              >
                <div className={`h-2 w-full bg-gradient-to-r ${moodInfo.swatch}`} />
                <div className="px-3 py-2.5">
                  <div className="truncate text-xs font-semibold text-slate-900 group-hover:text-sky-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                    {isSi ? preset.titleSi : preset.titleEn}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    {preset.ratio} · {preset.style}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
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
                  setFormat("free_photo");
                  setErrorMsg("");
                  setErrorCode("");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  format === "free_photo"
                    ? "bg-white text-sky-700 shadow-sm dark:bg-slate-800 dark:text-sky-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>AI Photo (Free)</span>
              </button>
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
                <span>Vector Art (Free)</span>
              </button>
            </div>

            <label
              htmlFor="image-prompt"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {isSi ? "රූප විස්තරය (සිංහල / English)" : "Describe your picture"}
            </label>
            <textarea
              id="image-prompt"
              rows={4}
              maxLength={1000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                isSi
                  ? "උදා: ලස්සන හිරු උදාවක් සමඟ නෙළුම් මල් සහ පහන් ඇති ශ්‍රී ලාංකික පෝස්ටරයක්..."
                  : "e.g., Golden sunrise over Sigiriya rock fortress with lotus lake reflections..."
              }
              className="mt-2 w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white dark:placeholder-slate-500"
            />

            {/* Optional Poster Greeting Text Overlay for AI Photo (Free) */}
            {format === "free_photo" && (
              <div className="mt-4 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-[#070b14]/70">
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {isSi
                    ? "පෝස්ටරයේ දැමිය යුතු සිංහල/English අකුරු (අවශ්‍ය නම් පමණක්)"
                    : "Optional poster headline (Sinhala / English)"}
                </div>
                <input
                  type="text"
                  maxLength={90}
                  value={posterText}
                  onChange={(e) => setPosterText(e.target.value)}
                  placeholder={isSi ? "උදා: 2027 සුබ නව වසරක් වේවා!" : "e.g., Happy New Year 2027!"}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#0d1322] dark:text-white dark:placeholder-slate-500"
                />
                <input
                  type="text"
                  maxLength={140}
                  value={posterSubText}
                  onChange={(e) => setPosterSubText(e.target.value)}
                  placeholder={
                    isSi ? "උප පේළිය (උදා: සාමය සතුට පිරි වසරක්!)" : "Optional subtitle blessing"
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#0d1322] dark:text-white dark:placeholder-slate-500"
                />
              </div>
            )}

            {/* Color Mood Swatches */}
            <div className="mt-5">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isSi ? "වර්ණ තේමාව (Color Mood)" : "Color mood"}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      mood === m.id
                        ? "border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-400/15 dark:text-sky-200"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#070b14] dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 shrink-0 rounded-full bg-gradient-to-br ${m.swatch}`}
                    />
                    <span className="truncate">
                      {isSi ? m.labelSi : m.labelEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>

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
                  ? loadingNote ||
                    (isSi ? "නිර්මාණය කරමින්..." : "Creating picture...")
                  : format === "svg"
                    ? isSi
                      ? "ලස්සන Vector Art සාදන්න"
                      : "Generate Free Vector Art"
                    : isSi
                      ? "High-Quality AI Photo සාදන්න (නොමිලේ)"
                      : "Generate Free AI Photo"}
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
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void generate(prompt, aspectRatio, style, format, mood)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-100"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{isSi ? "නැවත උත්සාහ කරන්න" : "Retry"}</span>
                  </button>
                  {format === "free_photo" && (
                    <button
                      type="button"
                      onClick={() => {
                        setFormat("svg");
                        void generate(prompt, aspectRatio, style, "svg", mood);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>
                        {isSi
                          ? "ක්ෂණික Vector Art සාදන්න"
                          : "Instant Vector Art"}
                      </span>
                    </button>
                  )}
                </div>
                {errorCode === "quota_hard" ? null : null}
              </div>
            )}
          </div>
        </div>

        {/* Output Preview */}
        <div className="lg:col-span-7">
          <div className="flex min-h-[460px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#0d1322]">
            {isLoading ? (
              <div className="text-center">
                <div className="inline-flex gap-1.5">
                  <span className="typing-dot h-2.5 w-2.5 rounded-full bg-sky-500" />
                  <span className="typing-dot h-2.5 w-2.5 rounded-full bg-sky-500" />
                  <span className="typing-dot h-2.5 w-2.5 rounded-full bg-sky-500" />
                </div>
                <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {isSi
                    ? "JARVIS ඔයාගේ රූපය නිර්මාණය කරමින්..."
                    : "Crafting your artwork..."}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {isSi ? "තත්පර 6-12ක් ගත විය හැක." : "Usually takes 6–12 seconds."}
                </p>
              </div>
            ) : activeImage ? (
              <div className="w-full">
                <div
                  className={`relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 ${
                    backdrop === "dark" ? "bg-slate-950" : "bg-white"
                  }`}
                >
                  <SvgArtworkPreview
                    src={activeImage.image}
                    alt={activeImage.prompt}
                    onClick={() => setFullscreen(true)}
                  />
                  <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setBackdrop((b) => (b === "dark" ? "light" : "dark"))
                      }
                      className="rounded-md bg-black/55 px-2 py-1 text-[10px] font-medium text-white backdrop-blur hover:bg-black/75"
                    >
                      {backdrop === "dark" ? "Light BG" : "Dark BG"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullscreen(true)}
                      aria-label="View fullscreen"
                      className="rounded-md bg-black/55 p-1.5 text-white backdrop-blur hover:bg-black/75"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {activeImage.prompt}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {isSvgItem(activeImage)
                        ? `Vector SVG · 2× PNG Ready`
                        : "AI Photo"}{" "}
                      · {activeImage.aspectRatio} · {activeImage.style}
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
                          isSvgItem(activeImage) ? "svg" : "free_photo",
                          mood
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isSi ? "නැවත" : "Regenerate"}</span>
                    </button>
                    {isSvgItem(activeImage) && (
                      <>
                        <button
                          type="button"
                          onClick={() => void copySvgCode(activeImage)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {copiedSvg ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedSvg ? "Copied" : "SVG Code"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadAsSvg(activeImage)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>SVG</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadAsPng(activeImage)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isSi ? "2× PNG බාගත" : "Download 2× PNG"}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-sm text-center text-slate-500 dark:text-slate-400">
                <Layers className="mx-auto h-10 w-10 text-sky-500/60" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {isSi
                    ? "උඩ preset එකක් click කරලා දැන්ම බලන්න!"
                    : "Click any preset above to see it in action"}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed">
                  {isSi
                    ? "Free Vector Art මඟින් posters, logos, සහ landscapes නොමිලේම හදලා crisp 2× PNG / SVG ලෙස download කරගන්න පුළුවන්."
                    : "Free Vector Art creates layered posters, logos, and landscapes immediately with crisp 2× PNG & SVG export."}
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
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1322]"
              >
                <button
                  type="button"
                  onClick={() => setActiveImage(item)}
                  className="relative block aspect-video w-full overflow-hidden bg-slate-950"
                >
                  <img
                    src={item.image}
                    alt={item.prompt}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                      {item.prompt}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      {item.aspectRatio} · {item.style}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => downloadAsPng(item)}
                      aria-label="Download PNG"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-sky-600 dark:hover:bg-slate-800 dark:hover:text-sky-400"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Delete image"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox */}
      {fullscreen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setFullscreen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Close preview"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={activeImage.image}
            alt={activeImage.prompt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
