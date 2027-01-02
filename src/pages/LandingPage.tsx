import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ChevronDown,
  Code2,
  Download,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  Loader2,
  Mic,
  Moon,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Sunrise,
  Sunset,
  Wand2,
} from "lucide-react";
import workspaceShowcase from "../assets/images/hero_jarvis_workspace_1797657269896.jpg";
import jarvisAiHero from "../assets/images/jarvis_hero_v3_1798294135034.jpg";
import imageSigiriya from "../assets/images/jarvis_studio_v3_1798294134650.jpg";
import neonRacingArt from "../assets/images/jarvis_neon_racing_1797957080131.jpg";
import neuralMemoryArt from "../assets/images/jarvis_neural_memory_1797957082960.jpg";
import quantumPuzzleArt from "../assets/images/jarvis_quantum_puzzle_1797957080820.jpg";
import robotArenaArt from "../assets/images/jarvis_robot_arena_1797957079748.jpg";
import spaceBattleArt from "../assets/images/jarvis_space_battle_1797957079285.jpg";
import stormBladeArt from "../assets/images/jarvis_games_banner_v2_1798290943494.jpg";
import { PWAInstallButton } from "../components/PWAInstallButton.tsx";
import { FAQ_ITEMS, LANGUAGE_SAMPLES } from "../i18n.ts";
import type { AppRoute, UiLang } from "../types.ts";
import {
  clearCustomBackdrop,
  loadCustomBackdrop,
  saveCustomBackdrop,
  subscribeBackdropChange,
  type CustomBackdropRecord,
} from "../utils/backdropPreference.ts";
import {
  fetchLatestEvolution,
  type EvolutionRecord,
} from "../utils/dailyEvolutionClient.ts";
import { fetchAndComposeFreePhoto } from "../utils/freePhoto.ts";
import { getTimeGreetingParts, useCurrentTime } from "../utils/greeting.ts";

interface LandingPageProps {
  uiLang: UiLang;
  onNavigate: (route: AppRoute) => void;
}

type ShowcaseTab = "chat" | "art" | "daily" | "backdrop";

const ORIGINAL_ROSTER =
  "KAZE · GIN · KOHAKU · AETHER · HAYATE · HANA · KURO · ENMA · MIZU";

const BACKDROP_PRESETS: Array<{ id: string; label: string; prompt: string }> = [
  {
    id: "ocean",
    label: "Colombo Twilight",
    prompt:
      "Minimalist abstract twilight ocean horizon over Colombo with deep cobalt glass curves and calm negative space, serene architectural atmosphere, no text",
  },
  {
    id: "mist",
    label: "Sigiriya Mist",
    prompt:
      "Serene atmospheric mountain mist layered silhouettes in cool slate indigo and pale gold sunrise light, clean calm center, minimalist digital art, no text",
  },
  {
    id: "prism",
    label: "Crystal Aurora",
    prompt:
      "Subtle obsidian and sapphire geometric glass prism refractions sweeping cleanly along the frame corners, calm dark negative space in the center, no text",
  },
];

export function LandingPage({ uiLang, onNavigate }: LandingPageProps) {
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>("chat");
  const [sampleId, setSampleId] = useState<"si" | "en">("si");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [dailyDrop, setDailyDrop] = useState<EvolutionRecord | null>(null);
  const [backdropPrompt, setBackdropPrompt] = useState(BACKDROP_PRESETS[0].prompt);
  const [backdropFormat, setBackdropFormat] = useState<"svg" | "free_photo">("svg");
  const [backdropBusy, setBackdropBusy] = useState(false);
  const [backdropFeedback, setBackdropFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [activeCustomBackdrop, setActiveCustomBackdrop] =
    useState<CustomBackdropRecord | null>(() => loadCustomBackdrop());
  const isSi = uiLang === "si";
  const currentTime = useCurrentTime();
  const timeGreeting = getTimeGreetingParts(isSi, "", currentTime);
  const GreetingIcon =
    timeGreeting.period === "morning"
      ? Sunrise
      : timeGreeting.period === "afternoon"
        ? Sun
        : timeGreeting.period === "evening"
          ? Sunset
          : Moon;
  const greetingIconColor =
    timeGreeting.period === "morning"
      ? "text-amber-500 dark:text-amber-300"
      : timeGreeting.period === "afternoon"
        ? "text-sky-600 dark:text-sky-300"
        : timeGreeting.period === "evening"
          ? "text-orange-500 dark:text-orange-300"
          : "text-indigo-500 dark:text-indigo-300";

  useEffect(() => {
    return subscribeBackdropChange((rec) => {
      setActiveCustomBackdrop(rec);
    });
  }, []);

  const handleGenerateBackdrop = async () => {
    const cleanPrompt = backdropPrompt.trim();
    if (cleanPrompt.length < 6) {
      setBackdropFeedback({
        kind: "error",
        text: isSi
          ? "කරුණාකර background විස්තරයක් (අකුරු 6+) ලියන්න."
          : "Please enter a backdrop description of at least 6 characters.",
      });
      return;
    }
    setBackdropBusy(true);
    setBackdropFeedback(null);
    try {
      const response = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: cleanPrompt,
          aspect_ratio: "16:9",
          format: backdropFormat,
          mood: "calm",
          lang: uiLang,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        mode?: "free_photo";
        photoUrl?: string;
        width?: number;
        height?: number;
        seed?: number;
        enhancedPrompt?: string;
        image?: string;
        detail?: string;
        code?: string;
      };
      if (!response.ok) {
        setBackdropFeedback({
          kind: "error",
          text:
            payload.detail ||
            (isSi
              ? "දැනට අලුත් background එකක් සාදාගත නොහැකි වුණා. මොහොතකින් නැවත උත්සාහ කරන්න."
              : "Could not create a custom backdrop right now. Please try again in a moment."),
        });
        return;
      }
      let finalDataUrl = payload.image || "";
      if (payload.mode === "free_photo" && (payload.enhancedPrompt || payload.photoUrl)) {
        const result = await fetchAndComposeFreePhoto({
          photoUrl: payload.photoUrl,
          enhancedPrompt: payload.enhancedPrompt || cleanPrompt,
          width: payload.width,
          height: payload.height,
          seed: payload.seed,
          isSi,
        });
        finalDataUrl = result.imageDataUrl;
      }
      if (!finalDataUrl) {
        setBackdropFeedback({
          kind: "error",
          text:
            payload.detail ||
            (isSi
              ? "දැනට අලුත් background එකක් සාදාගත නොහැකි වුණා. මොහොතකින් නැවත උත්සාහ කරන්න."
              : "Could not create a custom backdrop right now. Please try again in a moment."),
        });
        return;
      }
      const record: CustomBackdropRecord = {
        dataUrl: finalDataUrl,
        prompt: cleanPrompt,
        format: backdropFormat === "svg" ? "svg" : "raster",
        createdAt: new Date().toISOString(),
      };
      const saved = saveCustomBackdrop(record);
      if (saved) {
        setActiveCustomBackdrop(record);
        setBackdropFeedback({
          kind: "ok",
          text: isSi
            ? "අලුත් AI background එක වෙබ් අඩවියට සාර්ථකව යෙදුවා!"
            : "Your custom theme backdrop is now live.",
        });
      } else {
        setBackdropFeedback({
          kind: "error",
          text: isSi
            ? "රූපය browser storage එකට සුරැකිය නොහැකි වුණා."
            : "Could not save this backdrop in browser storage.",
        });
      }
    } catch {
      setBackdropFeedback({
        kind: "error",
        text: isSi
          ? "Server සම්බන්ධතාවයේ ගැටළුවක්. නැවත උත්සාහ කරන්න."
          : "Network error while generating backdrop. Please try again.",
      });
    } finally {
      setBackdropBusy(false);
    }
  };

  const handleResetBackdrop = () => {
    clearCustomBackdrop();
    setActiveCustomBackdrop(null);
    setBackdropFeedback({
      kind: "ok",
      text: isSi
        ? "මුල් architectural background එක නැවත සකස් කළා."
        : "Restored the default architectural site backdrop.",
    });
  };

  useEffect(() => {
    let active = true;
    void fetchLatestEvolution().then((res) => {
      if (active && res?.latest) setDailyDrop(res.latest);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeSample =
    LANGUAGE_SAMPLES.find((s) => s.id === sampleId) || LANGUAGE_SAMPLES[0];
  const faqs = FAQ_ITEMS[uiLang];

  const secondaryGames = [
    {
      title: "Robot Battle Arena",
      genre: isSi ? "2D Energy Combat" : "2D Energy Combat",
      art: robotArenaArt,
      alt: "JARVIS Robot Battle Arena energy combat artwork",
    },
    {
      title: "Space Battle",
      genre: isSi ? "Arcade Shooter" : "Arcade Shooter",
      art: spaceBattleArt,
      alt: "JARVIS Space Battle drone waves artwork",
    },
    {
      title: "JARVIS Racing",
      genre: isSi ? "Cyber Highway" : "Cyber Highway",
      art: neonRacingArt,
      alt: "JARVIS Racing neon highway artwork",
    },
    {
      title: "Quantum Puzzle",
      genre: isSi ? "Logic Grid" : "Logic Grid",
      art: quantumPuzzleArt,
      alt: "JARVIS Puzzle Challenge grid artwork",
    },
    {
      title: "Neural Memory",
      genre: isSi ? "Pattern Match" : "Pattern Match",
      art: neuralMemoryArt,
      alt: "JARVIS Memory Challenge icon cards artwork",
    },
  ];

  return (
    <div className="relative overflow-x-clip">
      {/* Subtle architectural hairline grid fading behind hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-60 hero-grid-light dark:hero-grid-dark"
      />

      {/* 1. Flagship Hero Section */}
      <section className="relative mx-auto max-w-6xl px-4 pt-12 pb-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20 lg:pb-16">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="inline-flex flex-wrap items-center gap-2 text-sm font-medium text-sky-700 dark:text-sky-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <GreetingIcon className={`h-4 w-4 ${greetingIconColor}`} />
                <span>{timeGreeting.salutation}</span>
              </span>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span>
                {isSi
                  ? "Pulaja Kahandawala · ශ්‍රී ලංකාව"
                  : "Pulaja Kahandawala · Built in Sri Lanka"}
              </span>
            </p>
            <h1 className="font-display mt-4 max-w-xl text-balance text-[clamp(2.4rem,4.5vw,3.9rem)] leading-[1.06] font-bold tracking-tight text-slate-950 dark:text-white">
              {isSi
                ? "සිංහල සහ English AI සහායකයා, දැන් එකම වේදිකාවක."
                : "Think, build, and play in Sinhala & English."}
            </h1>
            <p className="mt-5 max-w-lg sinhala-text text-base text-slate-600 dark:text-slate-300">
              {isSi
                ? "වේගවත් AI පිළිතුරු, කේත ලිවීම, Free Vector Art නිර්මාණ, සජීවී Google Search මූලාශ්‍ර සහ original 3D/2D ක්‍රීඩා 6ක් — දුරකථනයේ සහ පරිගණකයේ එකම App එකක් විදිහට."
                : "Stream fast answers, debug code, inspect photos, generate Free Vector Art, and play 6 browser games including Storm Blade 3D Arena with 9 original fighters — installable on every device."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate("app")}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(2,132,199,0.28)] transition-[transform,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:shadow-[0_14px_32px_rgba(56,189,248,0.24)] dark:hover:bg-sky-300"
              >
                <span>{isSi ? "JARVIS AI අරඹන්න" : "Start Chatting Free"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("games")}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-xl border border-slate-300 bg-white/85 px-5 py-3 text-sm font-semibold text-slate-900 transition-[transform,border-color,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-sky-500 hover:bg-white dark:border-slate-700 dark:bg-[#0d1424]/85 dark:text-slate-100 dark:hover:border-sky-400/70 dark:hover:bg-[#111b31]"
              >
                <Gamepad2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                <span>{isSi ? "Games බලන්න" : "Play 6 Games"}</span>
              </button>
              <PWAInstallButton uiLang={uiLang} variant="header" />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{isSi ? "සිංහල · English" : "Sinhala & English"}</span>
              <span aria-hidden="true">·</span>
              <span>{isSi ? "Free Vector Art" : "Free Vector Art"}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{isSi ? "Original 3D Fighters 9" : "9 Original 3D Fighters"}</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="group relative h-full min-h-[300px] overflow-hidden rounded-3xl border border-slate-200 bg-[#050914] shadow-[0_28px_72px_rgba(15,23,42,0.18)] lg:min-h-[420px] dark:border-sky-400/20 dark:shadow-[0_32px_88px_rgba(2,132,199,0.22)]">
              <img
                src={jarvisAiHero}
                alt="Modern glass AI research pavilion overlooking the Colombo coastal twilight skyline"
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/90 via-[#050914]/22 to-transparent" />
              <div className="absolute right-0 bottom-0 left-0 flex flex-wrap items-end justify-between gap-4 p-6 text-white">
                <div className="max-w-sm">
                  <p className="text-xs font-medium text-sky-300">
                    {isSi
                      ? "JARVIS AI · Colombo, Sri Lanka"
                      : "JARVIS AI · Built in Sri Lanka"}
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-slate-100">
                    {isSi
                      ? "වේගවත් AI උදව්, 2× PNG / SVG කලා නිර්මාණ සහ Storm Blade 3D Arena."
                      : "Fast bilingual chat, 2× PNG & SVG vector art, and Storm Blade 3D Arena."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("app")}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                  aria-label="Open JARVIS AI workspace"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width Value Strip below hero split */}
        <div className="mt-14 grid gap-6 border-y border-slate-200 py-7 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800/80">
          <div>
            <div className="font-display text-sm font-semibold text-slate-950 dark:text-white">
              {isSi ? "සිංහල සහ English" : "Sinhala & English"}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {isSi
                ? "සිංහල Unicode සහ English අකුරෙන් ලියන සිංහල තේරුම් ගනී"
                : "Bilingual interface with natural Romanized Sinhala support"}
            </p>
          </div>
          <div>
            <div className="font-display text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
              {isSi ? "Playable Games 6ක්" : "6 Playable Games"}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {isSi
                ? "Storm Blade 3D fighters 9 · Local Rank & XP"
                : "Storm Blade 3D with 9 fighters · Local Rank & XP"}
            </p>
          </div>
          <div>
            <div className="font-display text-sm font-semibold text-slate-950 dark:text-white">
              {isSi ? "Free Vector Art Studio" : "Free Vector Art Studio"}
            </div>
            <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              {isSi
                ? "Logos, posters · 2× PNG සහ SVG download"
                : "Clean posters & logos · 2× PNG and SVG export"}
            </p>
          </div>
          <div>
            <div className="font-display text-sm font-semibold text-slate-950 dark:text-white">
              {isSi ? "දිනපතා ස්වයංක්‍රීය Updates" : "Daily Auto-Rotation"}
            </div>
            <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              {isSi
                ? "සෑම දිනකම 12:05 AM (Asia/Colombo) අලුත් Missions"
                : "Scheduled 12:05 AM Asia/Colombo mission drops"}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Live Daily Mission Banner (only shown when real API responds) */}
      {dailyDrop && (
        <section className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/85 px-6 py-4 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0c1324]/82">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <CalendarClock className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <span className="font-semibold text-slate-950 dark:text-white">
                {isSi ? "අද දවසේ Update" : "Today's Drop"}
              </span>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {dailyDrop.dateKey}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="truncate text-xs text-slate-600 dark:text-slate-300">
                Storm Blade 3D:{" "}
                <strong className="text-slate-950 dark:text-white">
                  {dailyDrop.gameDrop.stormBladeChallenge.playerFighter} vs{" "}
                  {dailyDrop.gameDrop.stormBladeChallenge.rivalFighter}
                </strong>
                {" "}· +{dailyDrop.gameDrop.xpBonus} XP
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("updates")}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 text-xs font-semibold text-sky-700 transition-colors hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
            >
              <span>{isSi ? "විස්තර බලන්න" : "View daily updates"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* 3. Interactive Experience Switcher */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              {isSi
                ? "එක තැනකින් JARVIS වැඩ කරන හැටි බලන්න"
                : "Experience the platform before you start"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "AI Chat, Free Vector Art සහ අද දවසේ Daily Game Mission පහළින් මාරු කරලා බලන්න."
                : "Switch tabs to preview bilingual AI responses, Free Vector Art exports, and today's automated game drop."}
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-xl border border-slate-200/80 bg-white/75 p-1 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0d1322]/80">
            {(
              [
                { id: "chat", label: "AI Chat" },
                { id: "art", label: "Vector Art" },
                { id: "daily", label: "Daily Drop" },
                { id: "backdrop", label: isSi ? "AI Background" : "AI Backdrop" },
              ] as Array<{ id: ShowcaseTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setShowcaseTab(tab.id)}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  showcaseTab === tab.id
                    ? "bg-slate-950 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950"
                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 overflow-hidden rounded-3xl border border-slate-200/80 bg-white/88 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1324]/84">
          {showcaseTab === "chat" && (
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {activeSample.modeNote}
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-[#070b14]">
                  {LANGUAGE_SAMPLES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => setSampleId(sample.id)}
                      className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                        sampleId === sample.id
                          ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                          : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                      }`}
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div className="flex justify-end">
                  <div className="max-w-xl rounded-2xl bg-slate-950 px-5 py-3.5 text-sm text-white dark:bg-slate-800">
                    <p className="sinhala-text">{activeSample.userPrompt}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-xs font-bold text-sky-700 dark:border-sky-500/30 dark:bg-sky-950/40 dark:text-sky-300">
                    J
                  </div>
                  <div className="max-w-2xl rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-800 dark:border-slate-800 dark:bg-[#070b14] dark:text-slate-200">
                    <p className="whitespace-pre-line sinhala-text">
                      {activeSample.assistantReply}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {showcaseTab === "art" && (
            <div className="grid items-stretch lg:grid-cols-12">
              <div className="relative min-h-[260px] bg-slate-950 lg:col-span-7">
                <img
                  src={imageSigiriya}
                  alt="Minimalist obsidian desk with layered glass crystal light sculptures"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-7 sm:p-9 lg:col-span-5">
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  Image Studio
                </p>
                <h3 className="font-display mt-2 text-2xl font-bold text-slate-950 dark:text-white">
                  {isSi
                    ? "Free Vector Art සහ 2× PNG නිර්මාණ"
                    : "Create crisp posters, icons, and scenes"}
                </h3>
                <p className="mt-3 sinhala-text text-sm text-slate-600 dark:text-slate-400">
                  {isSi
                    ? "Logo, poster, illustration හෝ diagram විස්තරය සිංහලෙන් හෝ English වලින් ලියන්න. ක්ෂණිකව SVG හෝ 2× PNG ලෙස බාගත කරගන්න."
                    : "Describe a logo, poster, or illustration in Sinhala or English. Choose an aspect ratio and export clean SVG or high-resolution 2× PNG directly in your browser."}
                </p>
                <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>SVG Export</span>
                  <span aria-hidden="true">·</span>
                  <span>2× PNG</span>
                  <span aria-hidden="true">·</span>
                  <span>1:1 · 16:9 · 9:16</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("images")}
                  className="mt-6 inline-flex w-fit shrink-0 whitespace-nowrap items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>{isSi ? "Image Studio අරඹන්න" : "Open Image Studio"}</span>
                </button>
              </div>
            </div>
          )}

          {showcaseTab === "daily" && (
            <div className="grid items-stretch lg:grid-cols-12">
              <div className="flex flex-col justify-center p-7 sm:p-9 lg:col-span-7">
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  {isSi ? "ස්වයංක්‍රීය කාලසටහන · 12:05 AM (Asia/Colombo)" : "Daily Schedule · 12:05 AM Asia/Colombo"}
                </p>
                <h3 className="font-display mt-2 text-2xl font-bold text-slate-950 dark:text-white">
                  {dailyDrop
                    ? isSi
                      ? dailyDrop.titleSi
                      : dailyDrop.titleEn
                    : isSi
                      ? "සෑම දිනකම අලුත් game missions සහ තොරතුරු"
                      : "Fresh playable missions every day"}
                </h3>
                <p className="mt-3 sinhala-text text-sm text-slate-600 dark:text-slate-400">
                  {dailyDrop
                    ? isSi
                      ? dailyDrop.gameDrop.missionSi
                      : dailyDrop.gameDrop.missionEn
                    : isSi
                      ? "සෑම දිනකම රාත්‍රී 12:05 (ශ්‍රී ලංකා වේලාවෙන්) අලුත් game challenges, bonus XP rewards සහ updates ස්වයංක්‍රීයව ලැබේ."
                      : "Fresh game missions, bonus XP rewards, and daily updates refresh automatically every day at 12:05 AM Sri Lanka time."}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate("games")}
                    className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isSi ? "Games Hub අරඹන්න" : "Open Games Hub"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("updates")}
                    className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
                  >
                    <span>{isSi ? "Update ඉතිහාසය" : "View full history"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="relative min-h-[240px] bg-slate-950 lg:col-span-5">
                <img
                  src={stormBladeArt}
                  alt="Storm Blade 3D Arena daily matchup showcase"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/90 via-[#050914]/25 to-transparent" />
                <div className="absolute right-5 bottom-5 left-5 text-white">
                  <div className="text-xs font-medium text-sky-300">
                    Storm Blade 3D Arena
                  </div>
                  <div className="mt-1 text-base font-bold">
                    {dailyDrop
                      ? `${dailyDrop.gameDrop.stormBladeChallenge.playerFighter} vs ${dailyDrop.gameDrop.stormBladeChallenge.rivalFighter}`
                      : ORIGINAL_ROSTER}
                  </div>
                </div>
              </div>
            </div>
          )}

          {showcaseTab === "backdrop" && (
            <div className="p-6 sm:p-9">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                    {isSi ? "Theme Studio" : "Theme Studio"}
                  </p>
                  <h3 className="font-display mt-2 text-2xl font-bold text-slate-950 dark:text-white">
                    {isSi
                      ? "ඔබේම AI Background එකක් හදාගන්න"
                      : "Personalize your site backdrop"}
                  </h3>
                  <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
                    {isSi
                      ? "කැමති දර්ශනයක් තෝරලා හෝ ලියලා ක්ෂණිකව ඔබේ වෙබ් අඩවියේ පසුබිම වෙනස් කරගන්න."
                      : "Pick a preset mood or describe a scene to craft a custom background saved directly on your device."}
                  </p>
                </div>
                {activeCustomBackdrop && (
                  <button
                    type="button"
                    onClick={handleResetBackdrop}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isSi ? "මුල් පසුබිමට" : "Reset default"}</span>
                  </button>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {BACKDROP_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setBackdropPrompt(preset.prompt)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      backdropPrompt === preset.prompt
                        ? "border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-200"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#070b14] dark:text-slate-300"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-12">
                <div className="md:col-span-8">
                  <label htmlFor="backdrop-prompt" className="sr-only">
                    Backdrop prompt
                  </label>
                  <input
                    id="backdrop-prompt"
                    type="text"
                    value={backdropPrompt}
                    maxLength={400}
                    onChange={(e) => setBackdropPrompt(e.target.value)}
                    placeholder={
                      isSi
                        ? "උදා: Calm sapphire twilight waves with soft mist"
                        : "e.g., Calm sapphire twilight horizon with soft glass light"
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
                  />
                </div>
                <div className="flex items-center gap-2 md:col-span-4">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#070b14]">
                    <button
                      type="button"
                      onClick={() => setBackdropFormat("svg")}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium ${
                        backdropFormat === "svg"
                          ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      Vector
                    </button>
                    <button
                      type="button"
                      onClick={() => setBackdropFormat("free_photo")}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium ${
                        backdropFormat === "free_photo"
                          ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      HD Photo
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={backdropBusy}
                    onClick={() => void handleGenerateBackdrop()}
                    className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-sky-600 px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-60 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                  >
                    {backdropBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Wand2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {backdropBusy
                        ? isSi
                          ? "සාදමින්..."
                          : "Creating..."
                        : isSi
                          ? "යොදන්න"
                          : "Generate"}
                    </span>
                  </button>
                </div>
              </div>

              {backdropFeedback && (
                <p
                  role="status"
                  className={`mt-4 text-xs font-medium ${
                    backdropFeedback.kind === "ok"
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-rose-700 dark:text-rose-300"
                  }`}
                >
                  {backdropFeedback.text}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                <span>
                  {activeCustomBackdrop
                    ? `${isSi ? "සක්‍රිය AI පසුබිම" : "Active custom backdrop"} · ${activeCustomBackdrop.format.toUpperCase()}`
                    : isSi
                      ? "සක්‍රිය පසුබිම: Default Architectural Studio (Light / Dark)"
                      : "Active backdrop: Default Architectural Studio (Light & Dark paired)"}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate("images")}
                  className="font-semibold text-sky-700 hover:underline dark:text-sky-400"
                >
                  {isSi ? "Image Studio බලන්න →" : "Open Image Studio →"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Asymmetric Editorial Capabilities */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              {isSi
                ? "ඉගෙනුමට, නිර්මාණයට සහ ක්‍රීඩාවට එකම තැනක්"
                : "Built for study, creation, and everyday work"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("features")}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <span>{isSi ? "සියලු විශේෂාංග" : "Explore all features"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/88 backdrop-blur-md lg:col-span-7 dark:border-slate-800/80 dark:bg-[#0c1324]/84">
            <div className="aspect-[16/9] w-full overflow-hidden bg-slate-950">
              <img
                src={workspaceShowcase}
                alt="JARVIS AI bilingual coding and study workspace"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-7">
              <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                01. Bilingual AI Tutor
              </div>
              <h3 className="font-display mt-2 text-xl font-bold text-slate-950 dark:text-white">
                {isSi
                  ? "Coding, ගණිතය සහ විද්‍යාව පියවරෙන් පියවර"
                  : "Code debugging, math, and clear explanations"}
              </h3>
              <p className="mt-2 max-w-lg sinhala-text text-sm text-slate-600 dark:text-slate-400">
                {isSi
                  ? "Syntax highlighting සහිත code blocks, Markdown tables, සහ homework photo upload කරලා සරලව විස්තර අසන්න."
                  : "Copy-ready code blocks, structured study guides, and photo inspection for error screenshots or textbook questions."}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            <div className="rounded-3xl border border-slate-200/80 bg-white/88 p-7 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1324]/84">
              <Code2 className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <div className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                02. Live Search Grounding
              </div>
              <h3 className="font-display mt-1 text-lg font-bold text-slate-950 dark:text-white">
                {isSi ? "සජීවී Web මූලාශ්‍ර සබැඳි" : "Verified web citations"}
              </h3>
              <p className="mt-1.5 sinhala-text text-sm text-slate-600 dark:text-slate-400">
                {isSi
                  ? "Google Search හරහා සොයාගත් සත්‍ය මූලාශ්‍ර සබැඳි පැහැදිලිව වෙන් කර පෙන්වයි."
                  : "Clickable source links separated clearly from AI commentary when live search is enabled."}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white/88 p-7 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1324]/84">
              <Mic className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <div className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                03. Voice Input & Read Aloud
              </div>
              <h3 className="font-display mt-1 text-lg font-bold text-slate-950 dark:text-white">
                {isSi ? "කටහඬින් කතා කරලා අහන්න" : "Speak naturally, listen back"}
              </h3>
              <p className="mt-1.5 sinhala-text text-sm text-slate-600 dark:text-slate-400">
                {isSi
                  ? "සිංහල (si-LK) සහ English (en-US) වලින් voice dictate කරලා පිළිතුරු ශ්‍රවණය කරන්න."
                  : "Dictate prompts and hear answers read aloud right inside Chrome, Edge, or mobile browsers."}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white/88 p-7 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1324]/84">
              <Globe className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <div className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                04. Cloud Sync & Privacy
              </div>
              <h3 className="font-display mt-1 text-lg font-bold text-slate-950 dark:text-white">
                {isSi ? "Google Sign-In & Local Backup" : "Optional Google cloud sync"}
              </h3>
              <p className="mt-1.5 sinhala-text text-sm text-slate-600 dark:text-slate-400">
                {isSi
                  ? "ඔබේ දත්ත පෞද්ගලිකව browser එකේම තබාගන්න, නැත්නම් Google Sign-In මඟින් Rank sync කරන්න."
                  : "Keep chats private locally with JSON backup, or sign in with Google to sync Storm Blade Rank across devices."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Flagship 6-Game Arcade Gallery */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
              JARVIS Games
            </p>
            <h2 className="font-display mt-1.5 text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              {isSi
                ? "Storm Blade 3D Arena සහ තවත් ක්‍රීඩා 5ක්"
                : "Six original browser games, zero downloads"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Original 3D fighters 9ක්, Best-of-3 සටන්, Substitution teleport, Signature Ultimates සහ Local Rank XP."
                : "Choose from 9 original cel-shaded 3D fighters with Best-of-3 rounds, Substitution teleports, and Local Rank progression."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("games")}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition-[transform,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
          >
            <Gamepad2 className="h-4 w-4" />
            <span>{isSi ? "සියලු ක්‍රීඩා 6" : "Open Games Hub"}</span>
          </button>
        </div>

        {/* Featured Storm Blade 3D Hero Card */}
        <button
          type="button"
          onClick={() => onNavigate("games")}
          className="group relative mt-8 block w-full overflow-hidden rounded-3xl border border-slate-200 bg-[#050914] text-left transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-sky-500/60 hover:shadow-[0_24px_60px_rgba(2,132,199,0.22)] dark:border-slate-800"
        >
          <div className="relative h-64 w-full sm:h-80">
            <img
              src={stormBladeArt}
              alt="Storm Blade 3D Arena warriors above floating shrine"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#050914]/92 via-[#050914]/60 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:justify-center sm:p-10">
              <p className="text-xs font-semibold text-sky-300">
                Featured 3D Arena Fighter · 9 Fighters
              </p>
              <h3 className="font-display mt-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Storm Blade: 3D Arena
              </h3>
              <p className="mt-2 max-w-md text-xs font-medium tracking-wide text-slate-300 sm:text-sm">
                {ORIGINAL_ROSTER}
              </p>
              <span className="mt-5 inline-flex w-fit items-center gap-2 text-sm font-semibold text-white">
                <Play className="h-4 w-4 fill-current text-sky-300" />
                <span>{isSi ? "දැන් ක්‍රීඩා කරන්න" : "Play Storm Blade 3D"}</span>
              </span>
            </div>
          </div>
        </button>

        {/* Remaining 5 Playable Games */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {secondaryGames.map((game) => (
            <button
              key={game.title}
              type="button"
              onClick={() => onNavigate("games")}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-left transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-sky-500/60 dark:border-slate-800"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <img
                  src={game.art}
                  alt={game.alt}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/25 to-transparent" />
                <div className="absolute right-3.5 bottom-3 left-3.5 text-white">
                  <div className="truncate text-sm font-semibold">{game.title}</div>
                  <div className="text-[11px] text-sky-300">{game.genre}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 6. Creator Spotlight + Cross-Device Install */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/88 p-8 backdrop-blur-md lg:col-span-7 dark:border-slate-800/80 dark:bg-[#0c1324]/84">
            <div>
              <Smartphone className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <h2 className="font-display mt-4 text-2xl font-bold text-slate-950 dark:text-white">
                {isSi
                  ? "Android, Windows සහ iPhone වලට Install කරන්න"
                  : "Install JARVIS AI like a native app"}
              </h2>
              <p className="mt-2 max-w-xl sinhala-text text-sm text-slate-600 dark:text-slate-400">
                {isSi
                  ? "වෙනම ZIP හෝ APK බාගත කිරීමක් අවශ්‍ය නැහැ. Chrome, Edge හෝ Safari හරහා Home Screen හෝ Start Menu එකට කෙලින්ම Install කරගන්න."
                  : "Skip manual APKs or ZIP downloads. Install directly from Chrome, Edge, or Safari with fast offline shell caching and standalone window support."}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PWAInstallButton uiLang={uiLang} variant="hero" />
              <button
                type="button"
                onClick={() => onNavigate("download")}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
              >
                <Download className="h-4 w-4" />
                <span>{isSi ? "සියලු options" : "All install options"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-slate-800/80 bg-slate-950/92 p-8 text-white backdrop-blur-md lg:col-span-5">
            <div>
              <p className="text-xs font-semibold text-sky-300">
                {isSi ? "ශ්‍රී ලංකාවේ නිර්මාණයකි" : "Independent · Sri Lanka"}
              </p>
              <h2 className="font-display mt-3 text-xl font-bold text-white sm:text-2xl">
                {isSi
                  ? "Pulaja Kahandawala විසින් සිසුන්ට, නිර්මාපකයන්ට සහ ක්‍රීඩකයන්ට"
                  : "Built by Pulaja Kahandawala for students, creators, and gamers"}
              </h2>
              <p className="mt-2.5 sinhala-text text-sm text-slate-300">
                {isSi
                  ? "වේගවත් සිංහල & English AI උදව්, Free Vector Art සහ නවීන browser games එකම ආරක්ෂිත තැනකින්."
                  : "Fast bilingual AI assistance, vector artwork creation, and browser games designed for speed and simplicity."}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate("about")}
                className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                {isSi ? "JARVIS AI ගැන" : "About JARVIS"}
              </button>
              <button
                type="button"
                onClick={() => onNavigate("contact")}
                className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-slate-200"
              >
                {isSi ? "සම්බන්ධ වන්න" : "Contact"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ Accordion */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400">
          <ShieldCheck className="h-4 w-4" />
          <span className="text-xs font-semibold">
            {isSi ? "නිතර අසන ප්‍රශ්න" : "Frequently Asked Questions"}
          </span>
        </div>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          {isSi ? "පැහැදිලි තොරතුරු" : "Clear answers before you start"}
        </h2>

        <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-slate-900 transition-colors hover:text-sky-700 sm:text-base dark:text-slate-100 dark:hover:text-sky-300"
                >
                  <span className="sinhala-text">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-4 sinhala-text text-sm text-slate-600 dark:text-slate-400">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
