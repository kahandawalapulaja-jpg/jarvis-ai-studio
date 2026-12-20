import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Download,
  Globe,
  Image as ImageIcon,
  Layers,
  Mic,
  Monitor,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type { AppRoute, UiLang } from "../types.ts";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PageProps {
  uiLang: UiLang;
  onNavigate?: (route: AppRoute) => void;
}

export function FeaturesPage({ uiLang, onNavigate }: PageProps) {
  const isSi = uiLang === "si";
  const items = [
    {
      icon: Globe,
      title: isSi ? "01. සිංහල, Singlish & English" : "01. Sinhala, Singlish & English",
      body: isSi
        ? "සිංහල අකුරෙන්, ලතින් අකුරු වලින් (Singlish) හෝ English වලින් ලියන්න. පද්ධතිය භාෂාව ස්වයංක්‍රීයව හඳුනාගෙන ස්වාභාවිකව පිළිතුරු සපයයි."
        : "Automatic script detection understands native Sinhala, Latin-letter Singlish, and clear English without switching modes manually.",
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
      title: isSi ? "05. AI Image Generator Studio" : "05. AI Image Generator Studio",
      body: isSi
        ? "Aspect ratios 4ක් සහ art styles 6ක් සමඟ රූප නිර්මාණය, බාගත කිරීම සහ මෑත ගැලරිය. සටහන: Gemini image models සඳහා billing සක්‍රීය API key එකක් අවශ්‍යයි."
        : "Generate images across 4 aspect ratios and 6 styles with local gallery and download support. Note: Gemini image generation requires a billing-enabled API key.",
    },
    {
      icon: Mic,
      title: isSi ? "06. Voice, Vision & Security" : "06. Voice, Vision & Security",
      body: isSi
        ? "සිංහල/English කටහඬින් type කිරීම, Read Aloud, photo paste/upload, සේවාදායක මට්ටමේ API key ආරක්ෂාව සහ rate limiting."
        : "Browser voice input, read-aloud TTS, clipboard image paste, strict server-side key isolation, secret-redacted logging, and per-IP rate limiting.",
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
        <div className="mt-12">
          <button
            type="button"
            onClick={() => onNavigate("app")}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
          >
            <span>{isSi ? "දැන් Chat අරඹන්න" : "Try JARVIS AI Chat"}</span>
            <ArrowRight className="h-4 w-4" />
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
          ? "JARVIS AI යනු ශ්‍රී ලංකාවේ Pulaja Kahandawala විසින් නිර්මාණය කරන ලද ස්වාධීන AI සහායක ව්‍යාපෘතියකි. අපේ අරමුණ වන්නේ සිසුන්ට, නිර්මාපකයන්ට සහ සාමාන්‍ය පරිශීලකයන්ට සිංහල, Singlish සහ English භාෂාවලින් පහසුවෙන් AI සහාය ලබා ගත හැකි වේගවත්, පිරිසිදු වේදිකාවක් සැපයීමයි."
          : "JARVIS AI is an independent AI assistant platform created by Pulaja Kahandawala in Sri Lanka. Its mission is to make modern AI practical, approachable, and fast in Sinhala, Singlish, and English for students, developers, and everyday users."}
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
            SI · Singlish · EN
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
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedMsg, setInstalledMsg] = useState("");

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === "accepted") {
      setInstalledMsg(
        isSi
          ? "JARVIS AI ඔබේ උපාංගයට ස්ථාපනය කළා!"
          : "JARVIS AI has been installed as a desktop app."
      );
      setInstallPrompt(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {isSi ? "Windows සඳහා JARVIS AI" : "Download JARVIS AI for Windows"}
        </h1>
        <p className="mt-3 sinhala-text text-base text-slate-600 dark:text-slate-400">
          {isSi
            ? "පහළ Download button එක click කළ ගමන්ම Windows desktop package එක හෝ instant launcher එක කෙලින්ම download වෙනවා."
            : "Click Download below to save the complete Windows desktop package or instant standalone launcher immediately."}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/downloads/JARVIS-AI-Windows-Desktop.zip"
            download="JARVIS-AI-Windows-Desktop.zip"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
          >
            <Download className="h-4 w-4" />
            <span>
              {isSi
                ? "Download Windows Package (.zip)"
                : "Download Windows Package (.zip)"}
            </span>
          </a>

          <a
            href="/downloads/JARVIS-AI-Launcher.bat"
            download="JARVIS-AI-Launcher.bat"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0d1322] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Monitor className="h-4 w-4" />
            <span>
              {isSi ? "Instant Launcher (.bat)" : "Instant Launcher (.bat)"}
            </span>
          </a>
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {/* Card 1: Instant ZIP Package */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
          <div>
            <Download className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
              {isSi
                ? "1. සම්පූර්ණ Windows Package"
                : "1. Complete Windows Package"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Unzip කරලා Start-JARVIS-AI.bat double-click කළාම app එක open වෙනවා. Build-Windows-Installer.bat click කළාම native .exe installer එක build වෙනවා (Node.js අවශ්‍යයි)."
                : "Unzip and run Start-JARVIS-AI.bat immediately, or double-click Build-Windows-Installer.bat to compile the native Electron .exe installer with shortcuts and uninstaller."}
            </p>
          </div>
          <a
            href="/downloads/JARVIS-AI-Windows-Desktop.zip"
            download="JARVIS-AI-Windows-Desktop.zip"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <span>JARVIS-AI-Windows-Desktop.zip (19 KB)</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* Card 2: Instant Standalone Launcher */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
          <div>
            <Monitor className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
              {isSi
                ? "2. Instant Launcher (No Install)"
                : "2. Instant Launcher (No Node.js)"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Node.js ඕනේ නෑ! Edge හෝ Chrome හරහා browser tabs නැතුව වෙනම desktop app window එකකින් JARVIS AI open වෙනවා."
                : "Zero dependencies. Double-click to open JARVIS AI in its own dedicated frameless window via Microsoft Edge or Google Chrome."}
            </p>
          </div>
          <a
            href="/downloads/JARVIS-AI-Launcher.bat"
            download="JARVIS-AI-Launcher.bat"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <span>JARVIS-AI-Launcher.bat (&lt;1 KB)</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* Card 3: PWA Install */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
          <div>
            <Terminal className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
              {isSi ? "3. Browser Desktop App" : "3. Install via Browser (PWA)"}
            </h2>
            <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
              {isSi
                ? "Windows 10/11, macOS, Android හෝ Linux වල Start Menu / Taskbar shortcut එකක් සමඟ install කරගන්න."
                : "Install directly onto your Start Menu, Taskbar, or home screen from Chrome or Edge."}
            </p>
            {installedMsg && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>{installedMsg}</span>
              </p>
            )}
          </div>
          <div className="mt-5">
            {installPrompt ? (
              <button
                type="button"
                onClick={() => void handleInstallPwa()}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isSi ? "දැන් Install කරන්න" : "Install App Now"}</span>
              </button>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isSi
                  ? "Address bar එකේ Install අයිකනය ඔබන්න."
                  : "Use the Install icon in Chrome or Edge."}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0b101b] dark:text-slate-400">
        {isSi
          ? "විනිවිදභාවය සහ ආරක්ෂාව: මෙම cloud Linux server එකෙන් signed .exe binary එකක් compile කළ නොහැකි නිසා, ඒ වෙනුවට real downloadable desktop ZIP package + one-click Build-Windows-Installer.bat + GitHub Actions workflow (.github/workflows/build-windows-desktop.yml) සූදානම් කර ඇත. කිසිම API key එකක් package එකේ නැත (contextIsolation: true, nodeIntegration: false, sandbox: true)."
          : "Honesty & security note: No fake prebuilt .exe is hosted here because this cloud environment runs Linux without Windows packaging tools. The ZIP contains the verified Electron app, instant launcher, and one-click Windows .exe builder (plus GitHub Actions CI). Zero API keys are bundled, and Electron sandboxing is enabled."}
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
            ? "JARVIS AI ඔබේ පෞද්ගලිකත්වයට ප්‍රමුඛත්වය දෙයි. ඔබේ නම, memory සටහන්, theme/language තේරීම් සහ සියලුම කතාබහ සුරැකෙන්නේ ඔබේ browser එකේ local storage එකේ පමණයි."
            : "JARVIS AI is designed to minimize stored personal data. Your display name, memory notes, theme/language preferences, and chat history stay inside your own browser's local storage."}
        </p>
        <p>
          {isSi
            ? "ඔබ පණිවිඩයක් යවන විට, පිළිතුර ලබා ගැනීම සඳහා පමණක් එය ආරක්ෂිතව අපගේ server එක හරහා Google Gemini API (හෝ configured backup provider) වෙත යැවේ. API keys සේවාදායකයේ පමණක් පවතී."
            : "When you send a prompt or photo, it is forwarded securely through our server to Google Gemini (or an optional backup provider configured by the host) solely to generate your reply. Prompts, images, and API keys are never written to server logs."}
        </p>
        <p>
          {isSi
            ? "Passwords, බැංකු තොරතුරු, ජාතික හැඳුනුම්පත් අංක හෝ API keys කිසිවිටෙක chat එකේ හෝ memory කොටසේ ඇතුළත් නොකරන්න. Settings පිටුවෙන් ඕනෑම වේලාවක ඔබේ සියලු දත්ත මකා දැමිය හැක."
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
