import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Code2,
  Download,
  Globe,
  Image as ImageIcon,
  Layers,
  Mic,
  ShieldCheck,
} from "lucide-react";
import heroColombo from "../assets/images/hero_jarvis_workspace_1797657269896.jpg";
import imageSigiriya from "../assets/images/jarvis_image_showcase_1797657272571.jpg";
import { FAQ_ITEMS, LANGUAGE_SAMPLES } from "../i18n.ts";
import type { AppRoute, UiLang } from "../types.ts";

interface LandingPageProps {
  uiLang: UiLang;
  onNavigate: (route: AppRoute) => void;
}

export function LandingPage({ uiLang, onNavigate }: LandingPageProps) {
  const [sampleId, setSampleId] = useState<"si" | "singlish" | "en">("si");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const isSi = uiLang === "si";

  const activeSample =
    LANGUAGE_SAMPLES.find((s) => s.id === sampleId) || LANGUAGE_SAMPLES[0];
  const faqs = FAQ_ITEMS[uiLang];

  return (
    <div className="hero-glow-light dark:hero-glow-dark">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-sky-700 dark:text-sky-400">
              {isSi
                ? "Pulaja Kahandawala · ශ්‍රී ලංකාව"
                : "Created by Pulaja Kahandawala · Sri Lanka"}
            </p>
            <h1 className="mt-4 max-w-xl text-balance text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.1] font-bold tracking-tight text-slate-950 dark:text-white">
              {isSi
                ? "සිංහල, Singlish සහ English වලින් වැඩ කරන AI සහායකයා."
                : "The Sinhala-first AI assistant built for everyday work."}
            </h1>
            <p className="mt-5 max-w-lg sinhala-text text-base text-slate-600 dark:text-slate-300">
              {isSi
                ? "වේගවත් සජීවී පිළිතුරු, කේත ලිවීම, පාඩම් පැහැදිලි කිරීම්, කටහඬින් කතා කිරීම, photo පරීක්ෂාව, Google Search මූලාශ්‍ර සහ රූප සෑදීම — එකම සරල වේදිකාවක."
                : "Stream fast answers in Sinhala, Singlish, or English. Debug code, study step by step, speak naturally, inspect photos, search the live web, and design images."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate("app")}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                <span>{isSi ? "JARVIS AI අරඹන්න" : "Start Chatting Free"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="/downloads/JARVIS-AI-Windows-Desktop.zip"
                download="JARVIS-AI-Windows-Desktop.zip"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0d1322] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                <span>{isSi ? "Windows App Download" : "Download for Windows"}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
              <img
                src={heroColombo}
                alt="Modern workspace overlooking Colombo skyline at blue hour"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
              <div className="absolute right-0 bottom-0 left-0 p-5 text-white">
                <div className="text-xs font-medium text-sky-300">
                  {isSi ? "ක්ෂණික පිළිතුරු · ස්වාභාවික සිංහල" : "Streaming answers · Sinhala, Singlish & English"}
                </div>
                <p className="mt-1 text-sm text-slate-200">
                  {isSi
                    ? "සේවාදායක මට්ටමේ automatic retry සහ model fallback සමඟ අඛණ්ඩ සේවාව."
                    : "Server-side retries and automatic fallback across supported Gemini models."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Specification Strip */}
        <div className="mt-14 grid gap-6 border-y border-slate-200 py-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800/80">
          <div>
            <div className="text-sm font-semibold text-slate-950 dark:text-white">
              {isSi ? "භාෂා 3ක්" : "3 Languages"}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Sinhala · Singlish · English
            </p>
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-950 dark:text-white">
              {isSi ? "විශ්වාසනීය AI" : "Automatic Fallback"}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {isSi
                ? "Exponential backoff & model backup"
                : "Retry backoff + multi-model failover"}
            </p>
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-950 dark:text-white">
              {isSi ? "සාධාරණ සීමාවන්" : "Fair-Use Protection"}
            </div>
            <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              12/min · 150/day chat · 5/day images
            </p>
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-950 dark:text-white">
              {isSi ? "පෞද්ගලික ගබඩාව" : "Private Local History"}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {isSi
                ? "Export / Import / Clear ඕනෑම වේලාවක"
                : "Full user control in your browser"}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Multilingual Preview */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {isSi
              ? "ඔයාට පුරුදු භාෂාවෙන් කතා කරන්න"
              : "Write the way you actually speak"}
          </h2>
          <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
            {isSi
              ? "සිංහල අකුරෙන්, Singlish වලින් හෝ English වලින් අසන්න — JARVIS ස්වයංක්‍රීයව හඳුනාගෙන පිළිතුරු දෙයි."
              : "Switch between tabs below to see how JARVIS adapts naturally across scripts."}
          </p>
        </div>

        <div className="mt-6 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0d1322]">
          {LANGUAGE_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => setSampleId(sample.id)}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                sampleId === sample.id
                  ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0d1322]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {activeSample.modeNote}
          </div>
          <div className="mt-5 flex justify-end">
            <div className="max-w-xl rounded-2xl bg-slate-900 px-5 py-3.5 text-sm text-white dark:bg-slate-800">
              <p className="sinhala-text">{activeSample.userPrompt}</p>
            </div>
          </div>
          <div className="mt-5 flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-xs font-bold text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-400">
              J
            </div>
            <div className="max-w-2xl rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-800 dark:border-slate-800 dark:bg-[#070b14] dark:text-slate-200">
              <p className="whitespace-pre-line sinhala-text">
                {activeSample.assistantReply}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Capabilities Bento */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
              {isSi
                ? "එදිනෙදා ඉගෙනුමට සහ වැඩවලට සම්පූර්ණ වේදිකාව"
                : "Everything built into one focused workspace"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("features")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <span>{isSi ? "සියලු විශේෂාංග" : "Explore all features"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 lg:col-span-7 dark:border-slate-800 dark:bg-[#0d1322]">
            <div>
              <Code2 className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <h3 className="mt-4 text-xl font-semibold text-slate-950 dark:text-white">
                {isSi
                  ? "Coding, ගණිතය සහ විද්‍යාව පියවරෙන් පියවර"
                  : "Coding, math, and science tutoring"}
              </h3>
              <p className="mt-2 max-w-lg sinhala-text text-sm text-slate-600 dark:text-slate-400">
                {isSi
                  ? "Syntax highlighting සහිත code blocks, Markdown tables, සහ පාඩම් photo upload කරලා විස්තර අසන්න."
                  : "Formatted tables, syntax-highlighted code blocks with one-click copy, and photo analysis for homework or error screenshots."}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>General Chat</span>
              <span>Coding</span>
              <span>Study</span>
              <span>Writing</span>
              <span>Ideas</span>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-5 dark:border-slate-800 dark:bg-[#0d1322]">
            <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
              <img
                src={imageSigiriya}
                alt="Sunrise over Sigiriya rock fortress in Sri Lanka"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                {isSi ? "Image Generator Studio" : "Image Generator Studio"}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                {isSi
                  ? "විවිධ aspect ratios සහ styles තෝරලා රූප නිර්මාණය කර බාගත කරගන්න."
                  : "Choose aspect ratios and art styles to generate and download artwork."}
              </p>
              <button
                type="button"
                onClick={() => onNavigate("images")}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
              >
                <ImageIcon className="h-4 w-4" />
                <span>{isSi ? "Studio එක විවෘත කරන්න" : "Open Image Studio"}</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-[#0d1322]">
            <Globe className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-950 dark:text-white">
              {isSi ? "Google Search මූලාශ්‍ර" : "Google Search Grounding"}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "සජීවී වෙබ් තොරතුරු සහ ක්ලික් කළ හැකි මූලාශ්‍ර සබැඳි AI පැහැදිලි කිරීම් වලින් වෙන් කර පෙන්වයි."
                : "Ground responses with live source citations clearly separated from AI explanations."}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-[#0d1322]">
            <Mic className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-950 dark:text-white">
              {isSi ? "කටහඬින් කතා කිරීම & අහන්න" : "Voice Input & Read Aloud"}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "සිංහල (si-LK) සහ English (en-US) වලින් කතා කරලා type කරන්න සහ පිළිතුරු අහන්න."
                : "Dictate prompts and listen to answers right inside your browser."}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-[#0d1322]">
            <Layers className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-950 dark:text-white">
              {isSi ? "Multi-Model Fallback" : "Multi-Model Reliability"}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Server retry, backoff, Gemini fallback සහ optional backup provider සූදානම්."
                : "Automatic retries with exponential backoff and backup provider support."}
            </p>
          </div>
        </div>
      </section>

      {/* Desktop App Callout */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-[#0d1322]">
          <div className="max-w-xl">
            <h2 className="text-xl font-bold text-slate-950 sm:text-2xl dark:text-white">
              {isSi
                ? "Windows පරිගණකයට JARVIS AI"
                : "Bring JARVIS AI to your Windows desktop"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Browser එක අරින්නේ නැතුව කෙලින්ම open කරන්න Electron desktop app එක සහ PWA install පහසුකම සූදානම් කරලා තියෙනවා."
                : "Install directly as a desktop web app today or build the full Windows Electron (.exe) installer from the included desktop project."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/downloads/JARVIS-AI-Windows-Desktop.zip"
              download="JARVIS-AI-Windows-Desktop.zip"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
            >
              <Download className="h-4 w-4" />
              <span>{isSi ? "Download ZIP" : "Download for Windows"}</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate("download")}
              className="text-sm font-medium text-sky-700 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
            >
              {isSi ? "සියලු options →" : "All options →"}
            </button>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400">
          <ShieldCheck className="h-4 w-4" />
          <span className="text-xs font-semibold">
            {isSi ? "නිතර අසන ප්‍රශ්න" : "Frequently Asked Questions"}
          </span>
        </div>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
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
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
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
