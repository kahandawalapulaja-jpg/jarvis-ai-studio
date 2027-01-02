import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Command,
  Download,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  Layers,
  Mic,
  Monitor,
  Share,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { PWAInstallButton } from "../components/PWAInstallButton.tsx";
import type { AppRoute, UiLang } from "../types.ts";

interface PageProps {
  uiLang: UiLang;
  onNavigate?: (route: AppRoute) => void;
}

export function FeaturesPage({ uiLang, onNavigate }: PageProps) {
  const isSi = uiLang === "si";
  const items = [
    {
      icon: Globe,
      title: isSi ? "01. සිංහල සහ English" : "01. Sinhala & English",
      body: isSi
        ? "සිංහල සහ English භාෂා වලින් ස්වාභාවිකව කතා කරන්න. English අකුරෙන් සිංහල ටයිප් කළත් (උදා: 'oyata kohomada?') JARVIS ස්වයංක්‍රීයව තේරුම් අරන් පිළිතුරු දෙයි."
        : "Clean Sinhala and English interface with automatic understanding of Romanized Sinhala typed using English letters (for example: 'oyata kohomada?').",
    },
    {
      icon: Layers,
      title: isSi ? "02. Retry & Automatic Fallback" : "02. Retry & Automatic Fallback",
      body: isSi
        ? "Gemini API හි 429, 503 හෝ timeout දෝෂ ඇති වූ විට exponential backoff සමඟ නැවත උත්සාහ කර, ස්වයංක්‍රීයව සහාය දක්වන fallback models වලට මාරු වේ. Optional backup provider සඳහාත් සූදානම්."
        : "Exponential backoff retries transient 429/503/timeout failures and seamlessly falls back across verified Gemini models plus an optional server-side backup provider.",
    },
    {
      icon: Code2,
      title: isSi ? "03. Coding, ගණිතය & Markdown" : "03. Coding, Math & Rich Markdown",
      body: isSi
        ? "Syntax highlighting සහිත code blocks, Copy බොත්තම්, GFM tables, blockquotes සහ පියවරෙන් පියවර පැහැදිලි කිරීම්."
        : "Clean syntax-highlighted code blocks, copy buttons, responsive tables, structured study guides, and homework photo analysis.",
    },
    {
      icon: Globe,
      title: isSi ? "04. Google Search Grounding" : "04. Google Search Grounding",
      body: isSi
        ? "Web Search සක්‍රීය කළ විට අලුත් තොරතුරු සහ ක්ලික් කළ හැකි මූලාශ්‍ර සබැඳි AI පැහැදිලි කිරීමෙන් වෙන්ව පෙන්වයි."
        : "Live search citations are clearly separated beneath AI explanations so you can verify facts directly from source links.",
    },
    {
      icon: ImageIcon,
      title: isSi ? "05. Art & Image Studio" : "05. Art & Image Studio",
      body: isSi
        ? "නොමිලේම High-Quality AI Photos, රන්වන් සිංහල greeting posters සහ layered Vector Art (SVG/PNG) සාදාගන්න — 1:1, 3:4, 4:5, 16:9, 4:3 සහ 9:16 ප්‍රමාණ 6කින් 2× HD PNG හෝ SVG ලෙස බාගත කරන්න."
        : "Generate free photorealistic AI photos, golden Sinhala/English greeting posters, and layered Vector Art across 6 aspect ratios (1:1, 3:4, 4:5, 16:9, 4:3, 9:16) with crisp HD PNG and SVG downloads.",
    },
    {
      icon: Mic,
      title: isSi ? "06. Voice, Vision & Security" : "06. Voice, Vision & Security",
      body: isSi
        ? "සිංහල/English කටහඬින් type කිරීම, Read Aloud, photo paste/upload, සේවාදායක මට්ටමේ API key ආරක්ෂාව සහ rate limiting."
        : "Browser voice input, read-aloud TTS, clipboard image paste, strict server-side key isolation, secret-redacted logging, and per-IP rate limiting.",
    },
    {
      icon: Gamepad2,
      title: isSi ? "07. JARVIS Games & Storm Blade 3D" : "07. JARVIS Games & Storm Blade 3D",
      body: isSi
        ? "Original ක්‍රීඩා 6ක්! Storm Blade: 3D Arena එකේ original 3D fighters 9 දෙනෙක්, Best-of-3 සටන්, Substitution teleport සහ Local Rank/XP. තව Robot Battle, Space Battle, Racing, Puzzle සහ Memory."
        : "Six playable browser games led by Storm Blade: 3D Arena with 9 original cel-shaded 3D fighters, Best-of-3 rounds, Substitution teleports, and Local Rank/XP — plus Robot Battle, Space Battle, Racing, Puzzle, and Memory.",
    },
    {
      icon: Command,
      title: isSi ? "08. PWA Install & Quick Commands" : "08. PWA Install & Quick Commands",
      body: isSi
        ? "Android, Windows සහ iPhone වලට standalone App එකක් ලෙස Install කරගන්න. Chat එකේ '/' slash commands, Ctrl+K Command Palette, Canvas reader සහ Local JSON backup."
        : "Install as a standalone app on Android, Windows, and iPhone. Navigate instantly with Ctrl+K Command Palette, '/' slash commands, distraction-free Canvas reader, and local JSON backups.",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {isSi ? "JARVIS AI විශේෂාංග" : "Platform Capabilities"}
        </h1>
        <p className="mt-3 sinhala-text text-base text-slate-600 dark:text-slate-400">
          {isSi
            ? "වේගය, නිරවද්‍යතාව සහ ආරක්ෂාව මුල් කරගෙන ගොඩනැගුණු සම්පූර්ණ AI සහායක හැකියාවන්."
            : "Every capability is engineered for speed, multilingual clarity, and reliable production operation."}
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]"
            >
              <Icon className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
                {item.title}
              </h2>
              <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
                {item.body}
              </p>
            </div>
          );
        })}
      </div>

      {onNavigate && (
        <div className="mt-12 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("app")}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
          >
            <span>{isSi ? "දැන් Chat අරඹන්න" : "Try JARVIS AI Chat"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("games")}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-white px-5 py-3 text-sm font-semibold text-cyan-800 hover:bg-cyan-50 dark:border-cyan-400/35 dark:bg-[#0d1322] dark:text-cyan-300 dark:hover:bg-cyan-500/10"
          >
            <Gamepad2 className="h-4 w-4" />
            <span>{isSi ? "JARVIS Games (6)" : "Play JARVIS Games"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function AboutPage({ uiLang }: PageProps) {
  const isSi = uiLang === "si";
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
        {isSi ? "JARVIS AI ගැන" : "About JARVIS AI"}
      </h1>
      <p className="mt-4 sinhala-text text-base text-slate-700 dark:text-slate-300">
        {isSi
          ? "JARVIS AI යනු ශ්‍රී ලංකාවේ Pulaja Kahandawala විසින් නිර්මාණය කරන ලද ස්වාධීන AI සහායක ව්‍යාපෘතියකි. අපේ අරමුණ වන්නේ සිසුන්ට, නිර්මාපකයන්ට සහ සාමාන්‍ය පරිශීලකයන්ට සිංහල සහ English භාෂාවලින් පහසුවෙන් AI සහාය ලබා ගත හැකි වේගවත්, පිරිසිදු වේදිකාවක් සැපයීමයි."
          : "JARVIS AI is an independent AI assistant platform created by Pulaja Kahandawala in Sri Lanka. Its mission is to make modern AI practical, approachable, and fast in Sinhala and English for students, developers, and everyday users."}
      </p>

      <div className="mt-10 grid gap-6 border-y border-slate-200 py-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isSi ? "ව්‍යාපෘතිය" : "Product"}
          </div>
          <div className="mt-1 text-base font-semibold text-slate-950 dark:text-white">
            JARVIS AI
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isSi ? "නිර්මාතෘ" : "Creator"}
          </div>
          <div className="mt-1 text-base font-semibold text-slate-950 dark:text-white">
            Pulaja Kahandawala
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isSi ? "රට" : "Country"}
          </div>
          <div className="mt-1 text-base font-semibold text-slate-950 dark:text-white">
            Sri Lanka
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isSi ? "භාෂා" : "Languages"}
          </div>
          <div className="mt-1 text-base font-semibold text-slate-950 dark:text-white">
            SI · EN
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
        <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
          {isSi ? "විනිවිදභාවය" : "Model Attribution & Transparency"}
        </h2>
        <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
          {isSi
            ? "JARVIS AI තෙවන පාර්ශ්වීය AI models (Google Gemini API සහ optional OpenAI-compatible backup providers) ආරක්ෂිතව සේවාදායකය හරහා භාවිත කරයි. අපි එම තෙවන පාර්ශ්වීය models වල හිමිකාරිත්වය ප්‍රකාශ නොකරමු. සියලු API keys සේවාදායකයේ පමණක් ආරක්ෂිතව තැබේ."
            : "JARVIS AI is powered server-side by Google Gemini models (with optional OpenAI-compatible backup provider support). It does not claim ownership of third-party AI models, nor is it integrated directly inside Google Search or the Gemini app."}
        </p>
      </div>
    </div>
  );
}

export function DownloadPage({ uiLang }: PageProps) {
  const isSi = uiLang === "si";

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
          {isSi ? "Progressive Web App · Android, Windows & iPhone" : "Progressive Web App · Android, Windows & iPhone"}
        </p>
        <h1 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {isSi
            ? "JARVIS AI ඔබේ උපාංගයට Install කරගන්න"
            : "Install JARVIS AI on Any Device"}
        </h1>
        <p className="mt-3 sinhala-text text-base text-slate-600 dark:text-slate-300">
          {isSi
            ? "APK හෝ ZIP අවශ්‍ය නැතුව Chrome, Edge හෝ Safari හරහා කෙලින්ම වෙනම App එකක් විදිහට Install කරගන්න. එකම backend එක සහ සියලුම AI විශේෂාංග ආරක්ෂිතව වැඩ කරයි."
            : "No manual APK or ZIP required for everyday installation. Install directly from your browser so JARVIS AI opens in its own standalone window with offline shell caching."}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <PWAInstallButton uiLang={uiLang} variant="hero" showInstalledBadge />
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {/* Card 1: Android */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0c1426]">
          <div>
            <Smartphone className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
              {isSi ? "1. Android දුරකථන" : "1. Android Phones"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Google Chrome හෝ Edge වලින් Install JARVIS AI ඔබලා තහවුරු කරන්න. Home Screen එකට අයිකනය ඇවිත් standalone mode එකෙන් open වේ."
                : "Tap Install JARVIS AI in Chrome or Edge and confirm. The JARVIS AI icon is added to your Home Screen and launches in full standalone mode."}
            </p>
          </div>
          <div className="mt-5">
            <PWAInstallButton
              uiLang={uiLang}
              variant="card"
              labelOverride={isSi ? "Install JARVIS AI" : "Install JARVIS AI"}
              showInstalledBadge
            />
          </div>
        </div>

        {/* Card 2: Windows Computers */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0c1426]">
          <div>
            <Monitor className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
              {isSi ? "2. Windows පරිගණක" : "2. Windows Computers"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Google Chrome හෝ Microsoft Edge වලින් Install කරගත්තම Start Menu එකට සහ Taskbar එකට ඇවිත් වෙනම window එකක open වෙනවා."
                : "Install directly via Chrome or Microsoft Edge. JARVIS AI appears in your Start Menu and opens in its own dedicated application window."}
            </p>
          </div>
          <div className="mt-5">
            <PWAInstallButton
              uiLang={uiLang}
              variant="card"
              labelOverride={
                isSi ? "පරිගණකයට Install කරන්න" : "Install on Computer"
              }
              showInstalledBadge
            />
          </div>
        </div>

        {/* Card 3: iPhone & iPad */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0c1426]">
          <div>
            <Share className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
              {isSi ? "3. iPhone & iPad (Safari)" : "3. iPhone & iPad (Safari)"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Safari toolbar එකේ Share බොත්තම ඔබලා Add to Home Screen තෝරන්න. එතකොට app icon එක Home Screen එකේ පෙන්වනවා."
                : "Open JARVIS AI in Safari, tap the Share button, then choose Add to Home Screen to launch in standalone mode."}
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{isSi ? "180×180 Apple Touch Icon සූදානම්" : "Apple Touch Icon ready"}</span>
          </div>
        </div>
      </div>

      {/* Optional Advanced Desktop Package */}
      <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0a1020]">
        <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
          {isSi
            ? "අමතර (Optional): Windows Launcher & Source Package"
            : "Optional Advanced Option: Windows Launcher & Desktop Package"}
        </h3>
        <p className="mt-1.5 sinhala-text text-xs text-slate-600 dark:text-slate-400">
          {isSi
            ? "සාමාන්‍ය භාවිතයට ඉහත PWA Install එක ප්‍රමාණවත්. Developers ලාට හෝ offline script launcher අවශ්‍ය අයට පමණක් පහළ verified files ලබාගත හැක (API keys කිසිවක් මෙහි නැත)."
            : "Most users should use the browser PWA install above. These optional verified files are provided only for users who want a standalone launcher script or the Electron source project (zero API keys bundled)."}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href="/downloads/JARVIS-AI-Windows-Desktop.zip"
            download="JARVIS-AI-Windows-Desktop.zip"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0d1528] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JARVIS-AI-Windows-Desktop.zip (19 KB)</span>
          </a>
          <a
            href="/downloads/JARVIS-AI-Launcher.bat"
            download="JARVIS-AI-Launcher.bat"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0d1528] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>JARVIS-AI-Launcher.bat (&lt;1 KB)</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage({ uiLang }: PageProps) {
  const isSi = uiLang === "si";
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {isSi ? "පෞද්ගලිකත්ව ප්‍රතිපත්තිය" : "Privacy Policy"}
      </h1>
      <div className="mt-6 space-y-5 sinhala-text text-sm text-slate-700 dark:text-slate-300">
        <p>
          {isSi
            ? "JARVIS AI ඔබේ පෞද්ගලිකත්වයට ප්‍රමුඛත්වය දෙයි. Google හෝ Email ගිණුමෙන් පිවිසෙන විට ඔබේ නම, පෞද්ගලික මතකය (memory), language/theme තේරීම් සහ ක්‍රීඩා ජයග්‍රහණ Firebase Firestore තුළ ඔබේ ගිණුමට පමණක් පෞද්ගලිකව සුරැකේ. ඔබේ කතාබහ ඉතිහාසය ඔබේ browser එකේ local storage එකේම පවතී."
            : "JARVIS AI prioritizes your privacy. When you sign in with Google or Email, your profile name, memory notes, language/theme preferences, and game progress sync privately to your own account via Firebase Firestore. Conversation transcripts remain in your browser's local storage."}
        </p>
        <p>
          {isSi
            ? "ඔබ පණිවිඩයක් යවන විට, පිළිතුර ලබා ගැනීම සඳහා පමණක් එය ආරක්ෂිතව අපගේ server එක හරහා Google Gemini API වෙත යැවේ. නොමිලේ AI Photo රූප සෑදීමේදී වැඩිදියුණු කළ prompt එක ඔබේ browser එකෙන්ම FLUX රූප සේවාව වෙත යැවේ. API keys සේවාදායකයේ පමණක් පවතී."
            : "When you send a prompt or photo, it is forwarded securely through our server to Google Gemini solely to generate your reply. Free AI Photo generation fetches your enhanced prompt directly from your browser via FLUX image services. Prompts and API keys are never written to server logs."}
        </p>
        <p>
          {isSi
            ? "Passwords, බැංකු තොරතුරු, ජාතික හැඳුනුම්පත් අංක හෝ API keys කිසිවිටෙක chat එකේ හෝ memory කොටසේ ඇතුළත් නොකරන්න. Settings පිටුවෙන් ඕනෑම වේලාවක ඔබේ සියලු දත්ත export හෝ මකා දැමිය හැක."
            : "Please never enter passwords, banking details, or API keys into prompts or memory notes. You can export or permanently delete all local data anytime from Settings."}
        </p>
      </div>
    </div>
  );
}

export function TermsPage({ uiLang }: PageProps) {
  const isSi = uiLang === "si";
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {isSi ? "භාවිත නියමයන්" : "Terms of Service"}
      </h1>
      <div className="mt-6 space-y-5 sinhala-text text-sm text-slate-700 dark:text-slate-300">
        <p>
          {isSi
            ? "JARVIS AI යනු ශ්‍රී ලංකාවේ Pulaja Kahandawala විසින් නිර්මාණය කරන ලද ස්වාධීන AI සහායක ව්‍යාපෘතියකි. මෙය නොමිලේ භාවිත කළ හැකි අතර සාධාරණ භාවිත සීමාවන් (rate limits) අදාළ වේ."
            : "JARVIS AI is an independent assistant project created by Pulaja Kahandawala in Sri Lanka. Fair-use rate limits apply per network to keep the service available and reliable for everyone."}
        </p>
        <p>
          {isSi
            ? "AI පිළිතුරු සැමවිටම 100% නිවැරදි නොවිය හැක. වෛද්‍ය, නීතිමය, මූල්‍ය හෝ විභාග තීරණ ගැනීමේදී වැදගත් තොරතුරු සැමවිටම විශ්වාසදායක මූලාශ්‍ර වලින් තහවුරු කරගන්න."
            : "AI outputs may occasionally be inaccurate or incomplete. Always verify critical medical, legal, financial, or academic facts against authoritative sources."}
        </p>
        <p>
          {isSi
            ? "නීතිවිරෝධී, හානිකර හෝ සේවාවට බාධා කරන (abuse/spam) ආකාරයෙන් මෙම වේදිකාව භාවිත කිරීම තහනම් වේ."
            : "Abusive, unlawful, or automated spam traffic is prohibited and may be blocked by server-side rate limiting."}
        </p>
      </div>
    </div>
  );
}

export function ContactPage({ uiLang }: PageProps) {
  const isSi = uiLang === "si";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || message.trim().length < 10) {
      setStatus(
        isSi
          ? "කරුණාකර නම, වලංගු email ලිපිනයක් සහ අකුරු 10කට වැඩි පණිවිඩයක් ඇතුළත් කරන්න."
          : "Please provide your name, a valid email address, and a message of at least 10 characters."
      );
      return;
    }
    const mailto = `mailto:kahandawalapulaja@gmail.com?subject=${encodeURIComponent(
      `JARVIS AI Contact from ${name.trim()}`
    )}&body=${encodeURIComponent(`${message.trim()}\n\nFrom: ${name.trim()} (${email.trim()})`)}`;
    window.location.href = mailto;
    setStatus(
      isSi
        ? "ඔබේ email app එක විවෘත කර පණිවිඩය යැවීමට සූදානම් කළා."
        : "Your email app has been prepared with your message to Pulaja Kahandawala."
    );
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400">
        <ShieldCheck className="h-4 w-4" />
        <span className="text-xs font-semibold">Sri Lanka</span>
      </div>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {isSi ? "සම්බන්ධ වන්න" : "Contact JARVIS AI"}
      </h1>
      <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
        {isSi
          ? "අදහස්, ගැටලු හෝ යෝජනා Pulaja Kahandawala වෙත යොමු කරන්න."
          : "Reach out to creator Pulaja Kahandawala for feedback, bug reports, or collaboration."}
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]"
      >
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            {isSi ? "ඔයාගේ නම" : "Your name"}
          </label>
          <input
            id="contact-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            {isSi ? "Email ලිපිනය" : "Email address"}
          </label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
          />
        </div>
        <div>
          <label
            htmlFor="contact-message"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            {isSi ? "පණිවිඩය" : "Message"}
          </label>
          <textarea
            id="contact-message"
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
        >
          {isSi ? "පණිවිඩය යවන්න" : "Send Message"}
        </button>
        {status && (
          <p className="pt-2 text-xs text-slate-600 dark:text-slate-400">
            {status}
          </p>
        )}
      </form>
    </div>
  );
}
