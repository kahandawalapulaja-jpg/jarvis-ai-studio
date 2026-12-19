import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Image as ImageIcon,
  ShieldCheck,
  X,
} from "lucide-react";
import heroWorkspaceImg from "../assets/images/hero_jarvis_workspace_1797657269896.jpg";
import sigiriyaShowcaseImg from "../assets/images/jarvis_image_showcase_1797657272571.jpg";
import { FAQ_ITEMS, LANGUAGE_SAMPLES } from "../i18n.ts";
import type { UiLang } from "../types.ts";

interface LandingPageProps {
  uiLang: UiLang;
  onChangeLang: (lang: UiLang) => void;
  onOpenApp: () => void;
}

export function LandingPage({
  uiLang,
  onChangeLang,
  onOpenApp,
}: LandingPageProps) {
  const [activeSampleId, setActiveSampleId] =
    useState<(typeof LANGUAGE_SAMPLES)[number]["id"]>("singlish");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [legalOpen, setLegalOpen] = useState<"privacy" | "terms" | null>(null);
  const [heroBroken, setHeroBroken] = useState(false);
  const [showcaseBroken, setShowcaseBroken] = useState(false);

  const isSi = uiLang === "si";
  const activeSample =
    LANGUAGE_SAMPLES.find((s) => s.id === activeSampleId) ||
    LANGUAGE_SAMPLES[0];
  const faqs = FAQ_ITEMS[uiLang];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#090d16]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <a
            href="/"
            className="whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-white"
          >
            JARVIS AI
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-400 md:flex">
            <a
              href="#capabilities"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              {isSi ? "හැකියාවන්" : "Capabilities"}
            </a>
            <a
              href="#languages"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              {isSi ? "භාෂාවන්" : "Languages"}
            </a>
            <a
              href="#privacy"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              {isSi ? "පෞද්ගලිකත්වය" : "Privacy"}
            </a>
            <a
              href="#faq"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
            >
              {isSi ? "ප්‍රශ්න" : "FAQ"}
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenApp}
              className="whitespace-nowrap shrink-0 rounded-lg bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
            >
              {isSi ? "විවෘත කරන්න" : "Open JARVIS"}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-6 pt-14 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <div className="mb-6 flex items-center gap-4 text-xs text-slate-400">
                <span>
                  {isSi ? "ශ්‍රී ලංකාවේ ස්වාධීන AI ව්‍යාපෘතිය" : "Independent AI project · Sri Lanka"}
                </span>
                <span aria-hidden="true">·</span>
                <div
                  role="group"
                  aria-label="Language switch"
                  className="inline-flex items-center rounded-md border border-slate-800 bg-slate-900/70 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onChangeLang("si")}
                    className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                      isSi
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    සිංහල
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeLang("en")}
                    className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                      !isSi
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <h1
                className="text-balance font-bold tracking-tight text-white"
                style={{ fontSize: "clamp(2.25rem, 4.2vw, 3.6rem)", lineHeight: 1.12 }}
              >
                {isSi
                  ? "සිංහල, Singlish සහ English සඳහා නිර්මාණය කළ ඔබේ AI සහායකයා."
                  : "Think, learn, code, and create in Sinhala, Singlish, or English."}
              </h1>

              <p className="mt-6 max-w-xl sinhala-text text-base text-slate-300 lg:text-lg">
                {isSi
                  ? "JARVIS AI සමඟ පාඩම් සරලව තේරුම් ගන්න, කේත ලියන්න, අලුත් වෙබ් තොරතුරු සොයන්න සහ AI රූප නිර්මාණය කරන්න — කිසිම ගිණුමක් හෝ password එකක් අවශ්‍ය නැහැ."
                  : "Ask everyday questions, study step by step, write and debug code, check current facts with live web search, and create original images — with zero signup required."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={onOpenApp}
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-sky-400 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
                >
                  <span>{isSi ? "නොමිලේ ආරම්භ කරන්න" : "Start Chatting Free"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#languages"
                  className="whitespace-nowrap text-sm font-medium text-slate-300 underline decoration-slate-600 underline-offset-4 transition-colors hover:text-white hover:decoration-slate-400"
                >
                  {isSi ? "භාෂා සහය බලන්න" : "See language examples"}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900">
                {!heroBroken ? (
                  <>
                    <img
                      src={heroWorkspaceImg}
                      alt="Minimalist modern workspace overlooking Colombo city lights at twilight"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroBroken(true)}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d16]/80 via-[#090d16]/15 to-transparent" />
                  </>
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-slate-900 p-8 text-center">
                    <span className="text-xl font-semibold text-slate-200">
                      JARVIS AI
                    </span>
                    <span className="mt-1 text-sm text-slate-400">
                      Colombo · Sri Lanka
                    </span>
                  </div>
                )}
                <div className="absolute right-5 bottom-5 left-5 flex items-center justify-between text-xs text-slate-200">
                  <span>{isSi ? "නිර්මාණය: Pulaja Kahandawala" : "Created by Pulaja Kahandawala"}</span>
                  <span className="tabular-nums text-slate-300">Colombo, LK</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Factual Specs Strip */}
          <div className="mt-14 grid grid-cols-2 gap-6 border-t border-slate-800/80 pt-8 md:grid-cols-4">
            <div>
              <div className="tabular-nums text-xl font-semibold text-white">03</div>
              <div className="mt-1 text-sm text-slate-400">
                {isSi ? "භාෂා — සිංහල, Singlish, English" : "Languages: Sinhala, Singlish, English"}
              </div>
            </div>
            <div>
              <div className="tabular-nums text-xl font-semibold text-white">05</div>
              <div className="mt-1 text-sm text-slate-400">
                {isSi ? "විශේෂිත ක්‍රියාකාරී modes" : "Focused chat & learning modes"}
              </div>
            </div>
            <div>
              <div className="text-xl font-semibold text-white">Web Search</div>
              <div className="mt-1 text-sm text-slate-400">
                {isSi ? "Google Search මූලාශ්‍ර සබැඳි සමඟ" : "Grounded live citations on demand"}
              </div>
            </div>
            <div>
              <div className="text-xl font-semibold text-white">Image Studio</div>
              <div className="mt-1 text-sm text-slate-400">
                {isSi ? "විස්තරයකින් AI රූප නිර්මාණය" : "Generate & download original art"}
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section
          id="capabilities"
          className="border-t border-slate-800/70 bg-[#0b101b]"
        >
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="max-w-2xl">
              <h2 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {isSi
                  ? "ඉගෙනීමට, නිර්මාණයට සහ වැඩ කටයුතු වේගවත් කිරීමට"
                  : "Built for real daily work, study, and creation"}
              </h2>
              <p className="mt-3 sinhala-text text-slate-400">
                {isSi
                  ? "අනවශ්‍ය සංකීර්ණතා නැතිව, ඔබට අවශ්‍ය දේ ඉක්මනින් ලබා ගැනීමට නිර්මාණය කළ ප්‍රධාන පහසුකම්."
                  : "Focused capabilities without clutter — switch modes whenever your task changes."}
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {/* Wide feature 01 */}
              <article className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#101725] p-7 md:col-span-2">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {isSi
                      ? "01. ස්වාභාවික සිංහල සහ Singlish සංවාද"
                      : "01. Native Sinhala & Singlish Conversations"}
                  </h3>
                  <p className="mt-2.5 max-w-xl sinhala-text text-sm text-slate-300">
                    {isSi
                      ? "සිංහල අකුරෙන් හෝ English අකුරෙන් (Singlish) ලිව්වත්, JARVIS AI එය නිවැරදිව හඳුනාගෙන ස්වාභාවික ශ්‍රී ලාංකික සිංහලෙන් පිළිතුරු දෙයි. කතාබහ කිහිපයක්ම එකවර සුරැකීමට සහ සෙවීමට හැකියි."
                      : "Write in Sinhala Unicode, everyday Singlish, or English. JARVIS detects your language automatically, keeps multi-conversation history in your browser, and lets you export chats anytime."}
                  </p>
                </div>
                <div className="mt-6 rounded-xl border border-slate-800 bg-[#090d16] p-4 text-sm">
                  <div className="text-slate-400">
                    &ldquo;mata O/L science padamak saralawa kiyala denna.&rdquo;
                  </div>
                  <div className="mt-2.5 sinhala-text text-sky-200">
                    අනිවාර්යයෙන්ම! කුමන පාඩමද ඔයාට ඉගෙනගන්න ඕනේ? සරල උදාහරණ සමඟ පියවරෙන් පියවර පැහැදිලි කරන්නම්.
                  </div>
                </div>
              </article>

              {/* Feature 02 */}
              <article className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#101725] p-7">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {isSi ? "02. Coding Tutor" : "02. Coding Tutor"}
                  </h3>
                  <p className="mt-2.5 sinhala-text text-sm text-slate-300">
                    {isSi
                      ? "Python, JavaScript, HTML/CSS සහ තවත් භාෂාවල කේත copy කළ හැකි code blocks සහ පියවරෙන් පියවර පැහැදිලි කිරීම් සමඟ ලබා ගන්න."
                      : "Beginner-friendly walkthroughs and clean syntax-styled code blocks with one-click copy."}
                  </p>
                </div>
                <pre className="mt-6 overflow-x-auto rounded-lg border border-slate-800 bg-[#090d16] p-3 font-mono text-xs text-sky-300">
                  <code>{`def greet(name):\n    return f"Ayubowan, {name}!"`}</code>
                </pre>
              </article>

              {/* Feature 03 — Image showcase */}
              <article className="overflow-hidden rounded-2xl border border-slate-800/80 bg-[#101725] md:col-span-2">
                <div className="grid h-full items-stretch sm:grid-cols-2">
                  <div className="flex flex-col justify-between p-7">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <ImageIcon className="h-4 w-4 text-sky-400" />
                        <span>{isSi ? "Image Studio" : "Image Studio"}</span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold text-white">
                        {isSi ? "03. AI රූප නිර්මාණය" : "03. On-Demand Image Creation"}
                      </h3>
                      <p className="mt-2.5 sinhala-text text-sm text-slate-300">
                        {isSi
                          ? "ඔබේ අදහස වචනවලින් විස්තර කර 1:1, 16:9, 4:3 හෝ 9:16 ප්‍රමාණවලින් මුල් AI රූප නිර්මාණය කර කෙලින්ම download කරගන්න."
                          : "Describe any visual idea, choose an aspect ratio (1:1, 16:9, 4:3, or 9:16), generate original artwork, and download it in one click."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenApp}
                      className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-sky-400 transition-colors hover:text-sky-300"
                    >
                      <span>{isSi ? "Image Studio උත්සාහ කරන්න" : "Try Image Studio"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="relative min-h-[220px] bg-slate-900">
                    {!showcaseBroken ? (
                      <img
                        src={sigiriyaShowcaseImg}
                        alt="Sigiriya rock fortress in Sri Lanka at golden sunrise mist"
                        referrerPolicy="no-referrer"
                        onError={() => setShowcaseBroken(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-6 text-sm text-slate-400">
                        Sigiriya · Sri Lanka
                      </div>
                    )}
                  </div>
                </div>
              </article>

              {/* Feature 04 */}
              <article className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#101725] p-7">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Globe className="h-4 w-4 text-sky-400" />
                    <span>{isSi ? "Live Grounding" : "Live Grounding"}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-white">
                    {isSi ? "04. වෙබ් සෙවීම සහ ලිවීම" : "04. Web Search & Writing"}
                  </h3>
                  <p className="mt-2.5 sinhala-text text-sm text-slate-300">
                    {isSi
                      ? "අලුත් තොරතුරු දැනගන්න Google Search grounding on කර මූලාශ්‍ර සබැඳි සමඟ පිළිතුරු ලබා ගන්න. ලිපි, emails සහ පරිවර්තනත් පහසුවෙන් සකස් කරන්න."
                      : "Enable Google Search grounding when you need up-to-date answers with clickable source links. Also includes dedicated Study, Writing, and Ideas modes."}
                  </p>
                </div>
                <div className="mt-6 text-xs text-slate-400">
                  Study · Writing · Ideas · Citations
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Interactive Language Showcase */}
        <section id="languages" className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <h2 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {isSi
                  ? "ඔබ කතා කරන භාෂාවෙන්ම අහන්න"
                  : "Type the way you naturally speak"}
              </h2>
              <p className="mt-3 sinhala-text text-slate-400">
                {isSi
                  ? "සිංහල, Singlish සහ English අතර මාරු වෙලා පිළිතුරු ලැබෙන විදිහ බලන්න."
                  : "Switch between Sinhala, Singlish, and English to preview how JARVIS responds."}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Language examples"
              className="inline-flex rounded-lg border border-slate-800 bg-[#101725] p-1"
            >
              {LANGUAGE_SAMPLES.map((sample) => {
                const active = sample.id === activeSampleId;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveSampleId(sample.id)}
                    className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-sky-400 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {sample.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-slate-800/80 bg-[#101725] p-6 sm:p-8">
            <div className="text-xs text-slate-400">
              {activeSample.label} · {activeSample.modeNote}
            </div>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-[#090d16] p-5">
                <div className="text-xs font-medium text-slate-400">
                  {isSi ? "පරිශීලක ප්‍රශ්නය" : "You ask"}
                </div>
                <p className="mt-2.5 sinhala-text text-[15px] text-white">
                  {activeSample.userPrompt}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0d1422] p-5">
                <div className="text-xs font-medium text-sky-400">
                  JARVIS AI
                </div>
                <p className="mt-2.5 whitespace-pre-line sinhala-text text-[15px] text-slate-200">
                  {activeSample.assistantReply}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Fair Use Section */}
        <section
          id="privacy"
          className="border-t border-slate-800/70 bg-[#0b101b]"
        >
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-2 text-sm text-sky-400">
                  <ShieldCheck className="h-4 w-4" />
                  <span>{isSi ? "විශ්වාසය සහ පෞද්ගලිකත්වය" : "Privacy & Transparency"}</span>
                </div>
                <h2 className="mt-3 text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {isSi
                    ? "ඔබේ දත්ත ඔබේ browser එකේම රැඳී තිබේ"
                    : "Private by default, clear about fair use"}
                </h2>
                <p className="mt-3 sinhala-text text-slate-400">
                  {isSi
                    ? "ගිණුම් හෝ password අවශ්‍ය නැහැ. JARVIS AI ඔබේ කතාබහ තෙවන පාර්ශ්වීය database එකක සුරකින්නේ නැහැ."
                    : "No tracking accounts, no passwords, and honest limits so the service stays accessible to everyone."}
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
                <div className="border-t border-slate-800 pt-5">
                  <h3 className="font-semibold text-white">
                    {isSi ? "Browser-local ඉතිහාසය" : "Local browser storage"}
                  </h3>
                  <p className="mt-2 sinhala-text text-sm text-slate-400">
                    {isSi
                      ? "ඔබේ නම, memory සහ සංවාද ඔබේ උපාංගයේ පමණක් සුරැකේ. ඕනෑම වේලාවක export හෝ delete කළ හැක."
                      : "Your name, optional memory notes, and conversations remain on your device and can be exported or cleared anytime."}
                  </p>
                </div>
                <div className="border-t border-slate-800 pt-5">
                  <h3 className="font-semibold text-white">
                    {isSi ? "සාධාරණ භාවිත සීමා" : "Transparent fair-use limits"}
                  </h3>
                  <p className="mt-2 sinhala-text text-sm text-slate-400 tabular-nums">
                    {isSi
                      ? "එක් IP ලිපිනයකට chat විනාඩියකට 8 (දිනකට 100) සහ රූප සෑදීම දිනකට 5ක්."
                      : "8 chat requests per minute (100/day) and 5 generated images per day per IP to keep the public app reliable."}
                  </p>
                </div>
                <div className="border-t border-slate-800 pt-5">
                  <h3 className="font-semibold text-white">
                    {isSi ? "රහස්‍ය තොරතුරු ඇතුළත් නොකරන්න" : "Safety reminder"}
                  </h3>
                  <p className="mt-2 sinhala-text text-sm text-slate-400">
                    {isSi
                      ? "Passwords, API keys හෝ සංවේදී පෞද්ගලික තොරතුරු chat එකට ඇතුළත් කරන්න එපා."
                      : "Do not share passwords, private keys, or sensitive personal records inside prompts. Always verify important answers."}
                  </p>
                </div>
                <div className="border-t border-slate-800 pt-5">
                  <h3 className="font-semibold text-white">
                    {isSi ? "ස්වාධීන ව්‍යාපෘතියක්" : "Independent ownership"}
                  </h3>
                  <p className="mt-2 sinhala-text text-sm text-slate-400">
                    {isSi
                      ? "Pulaja Kahandawala විසින් ශ්‍රී ලංකාවේ නිර්මාණය කරන ලදී. තෙවන පාර්ශ්වීය AI models වල හිමිකාරිත්වය ප්‍රකාශ නොකරයි."
                      : "Built independently by Pulaja Kahandawala in Sri Lanka. Does not claim ownership of third-party AI models."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="mx-auto max-w-4xl px-6 py-20">
          <h2 className="text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {isSi ? "නිතර අසන ප්‍රශ්න" : "Frequently Asked Questions"}
          </h2>

          <div className="mt-10 divide-y divide-slate-800 border-y border-slate-800">
            {faqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-sky-300"
                    aria-expanded={isOpen}
                  >
                    <span className="sinhala-text font-medium text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-sky-400" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 sinhala-text text-sm text-slate-400">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Final Conversion CTA */}
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-800/80 bg-[#101725] p-8 sm:p-12 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {isSi
                  ? "අදම JARVIS AI සමඟ කතා කරන්න"
                  : "Ready to try JARVIS AI?"}
              </h2>
              <p className="mt-2 sinhala-text text-slate-400">
                {isSi
                  ? "සිංහලෙන්, Singlish වලින් හෝ English වලින් ඔබේ පළමු ප්‍රශ්නය දැන්ම අසන්න."
                  : "Open the workspace and start chatting, learning, or generating images right away."}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenApp}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-sky-400 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
            >
              <span>{isSi ? "JARVIS AI විවෘත කරන්න" : "Launch Workspace"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-slate-400 sm:flex-row">
          <div>
            <span className="font-semibold text-white">JARVIS AI</span>
            <span className="mx-2 text-slate-600">·</span>
            <span>Created by Pulaja Kahandawala · Sri Lanka</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setLegalOpen("privacy")}
              className="transition-colors hover:text-white"
            >
              {isSi ? "පෞද්ගලිකත්වය" : "Privacy"}
            </button>
            <button
              type="button"
              onClick={() => setLegalOpen("terms")}
              className="transition-colors hover:text-white"
            >
              {isSi ? "කොන්දේසි" : "Terms"}
            </button>
            <button
              type="button"
              onClick={onOpenApp}
              className="transition-colors hover:text-white"
            >
              {isSi ? "App එක" : "Workspace"}
            </button>
          </div>
        </div>
      </footer>

      {/* Privacy / Terms Modal */}
      {legalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setLegalOpen(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#101725] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-semibold text-white">
                {legalOpen === "privacy"
                  ? isSi
                    ? "පෞද්ගලිකත්ව ප්‍රතිපත්තිය"
                    : "Privacy Policy"
                  : isSi
                    ? "භාවිත කොන්දේසි"
                    : "Terms of Use"}
              </h3>
              <button
                type="button"
                onClick={() => setLegalOpen(null)}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 sinhala-text text-sm text-slate-300">
              {legalOpen === "privacy" ? (
                <>
                  <p>
                    {isSi
                      ? "JARVIS AI ඔබේ නම, මතකය සහ කතාබහ සුරකින්නේ ඔබේ browser එකේ local storage එකේ පමණයි. Server database එකක ගිණුම් හෝ පණිවිඩ ස්ථිරව ගබඩා නොකරයි."
                      : "JARVIS AI stores your chosen name, optional memory notes, and conversation history locally in your own browser. No user accounts or chat databases are stored on our server."}
                  </p>
                  <p>
                    {isSi
                      ? "පිළිතුරු ලබා දීම සඳහා ඔබ යවන පණිවිඩ ආරක්ෂිතව අපේ server එක හරහා AI සේවාවට යොමු කෙරේ. කරුණාකර passwords හෝ රහස්‍ය API keys ඇතුළත් නොකරන්න."
                      : "Prompts you submit are processed via our server to generate AI replies or images. Never enter passwords, API keys, or sensitive private data."}
                  </p>
                </>
              ) : (
                <>
                  <p>
                    {isSi
                      ? "JARVIS AI සපයන්නේ තොරතුරු, අධ්‍යාපනය සහ නිර්මාණශීලී සහාය සඳහාය. AI පිළිතුරු සහ රූප සමහර විට වැරදි විය හැකි බැවින් වැදගත් තොරතුරු වෙනත් මූලාශ්‍රවලින් තහවුරු කරන්න."
                      : "JARVIS AI is provided for learning, productivity, and creative assistance. AI responses and generated images may be inaccurate—always verify critical information independently."}
                  </p>
                  <p>
                    {isSi
                      ? "සාධාරණ භාවිත සීමාවන් (chat: විනාඩියකට 8 / දිනකට 100; රූප: දිනකට 5) සියලුම පරිශීලකයන්ට අදාළ වේ. නිර්මාණය: Pulaja Kahandawala · Sri Lanka."
                      : "Fair-use limits apply (8 chat messages/min, 100/day, and 5 images/day per IP). Independent project by Pulaja Kahandawala · Sri Lanka."}
                  </p>
                </>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalOpen(null)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
              >
                {isSi ? "වසන්න" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
