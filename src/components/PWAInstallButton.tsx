import { useState } from "react";
import {
  CheckCircle2,
  Download,
  Monitor,
  Share,
  Smartphone,
  X,
} from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall.ts";
import type { UiLang } from "../types.ts";

interface PWAInstallButtonProps {
  uiLang: UiLang;
  variant?: "header" | "sidebar" | "hero" | "card" | "compact";
  labelOverride?: string;
  showInstalledBadge?: boolean;
  className?: string;
}

export function PWAInstallButton({
  uiLang,
  variant = "header",
  labelOverride,
  showInstalledBadge = false,
  className = "",
}: PWAInstallButtonProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isWindows,
    browser,
    install,
  } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const isSi = uiLang === "si";

  // Already running in standalone app mode — suppress install CTA unless requested on Download page
  if (isInstalled) {
    if (!showInstalledBadge) return null;
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 ${className}`}
      >
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>
          {isSi
            ? "JARVIS AI දැනටමත් මෙම උපාංගයේ ස්ථාපනය කර ඇත."
            : "JARVIS AI is already installed on this device."}
        </span>
      </span>
    );
  }

  const defaultLabel = isIOS
    ? isSi
      ? "iPhone / iPad එකට දාගන්න"
      : "Add to Home Screen"
    : isAndroid
      ? isSi
        ? "JARVIS AI Install කරන්න"
        : "Install JARVIS AI"
      : isWindows
        ? isSi
          ? "පරිගණකයට Install කරන්න"
          : "Install JARVIS AI on Computer"
        : isSi
          ? "JARVIS AI Install කරන්න"
          : "Install JARVIS AI";

  const label = labelOverride || defaultLabel;

  const Icon = isIOS || isAndroid ? Smartphone : isWindows ? Monitor : Download;

  const handleClick = async () => {
    setStatusMsg("");
    if (isInstallable) {
      const result = await install();
      if (result === "accepted") {
        setStatusMsg(
          isSi
            ? "ස්ථාපනය තහවුරු වුණා! ඔබේ උපාංගයෙන් JARVIS AI විවෘත කරන්න."
            : "Installation confirmed by your browser."
        );
      } else if (result === "dismissed") {
        setStatusMsg(
          isSi
            ? "ස්ථාපනය අවලංගු කළා. ඔබට අවශ්‍ය වෙලාවක නැවත උත්සාහ කළ හැක."
            : "Install canceled. You can install anytime from here."
        );
      } else {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  const buttonClass =
    variant === "hero"
      ? "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(37,99,235,0.28)] transition-all hover:-translate-y-0.5 hover:from-sky-500 hover:via-blue-500 hover:to-indigo-500 dark:from-sky-400 dark:via-blue-400 dark:to-indigo-400 dark:text-slate-950 dark:shadow-[0_12px_32px_rgba(56,189,248,0.24)]"
      : variant === "sidebar"
        ? "flex w-full items-center justify-center gap-2 rounded-xl border border-sky-300/80 bg-gradient-to-r from-sky-50 via-blue-50 to-indigo-50 px-3 py-2.5 text-xs font-semibold text-sky-800 transition-all hover:border-sky-400 hover:shadow-sm dark:border-sky-400/35 dark:from-sky-500/15 dark:via-blue-500/15 dark:to-indigo-500/15 dark:text-sky-200 dark:hover:border-sky-300/60"
        : variant === "card"
          ? "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:from-sky-500 hover:to-indigo-500 dark:from-sky-400 dark:to-indigo-400 dark:text-slate-950"
          : variant === "compact"
            ? "inline-flex items-center gap-1.5 rounded-lg border border-sky-300/80 bg-sky-50 px-2.5 py-2 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-200 dark:hover:bg-sky-500/25"
            : "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-[#0d1322] dark:text-slate-200 dark:hover:border-sky-400/60 dark:hover:bg-sky-500/15 dark:hover:text-sky-200";

  return (
    <>
      <div className={variant === "sidebar" ? "w-full" : "inline-flex flex-col items-start gap-1"}>
        <button
          type="button"
          onClick={() => void handleClick()}
          className={`${buttonClass} ${className}`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="truncate">{label}</span>
        </button>
        {statusMsg && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {statusMsg}
          </p>
        )}
      </div>

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isSi ? "JARVIS AI ස්ථාපන උපදෙස්" : "Install JARVIS AI instructions"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-[#0b1224]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 text-white">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  {isIOS
                    ? isSi
                      ? "iPhone / iPad එකේ Install කරගන්න"
                      : "Install on iPhone & iPad"
                    : isAndroid
                      ? isSi
                        ? "Android දුරකථනයේ Install කරගන්න"
                        : "Install on Android Phone"
                      : isSi
                        ? "පරිගණකයේ Install කරගන්න"
                        : "Install JARVIS AI on Computer"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close install instructions"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-5 sinhala-text text-sm text-slate-700 dark:text-slate-300">
              {isIOS ? (
                <>
                  <p>
                    {isSi
                      ? "Safari වලින් JARVIS AI වෙනම App එකක් විදිහට Home Screen එකට දාගන්න පියවර:"
                      : "Follow these steps in Safari to add JARVIS AI to your Home Screen:"}
                  </p>
                  <ol className="list-decimal space-y-2 pl-5 text-[13px]">
                    <li>
                      {isSi ? (
                        <>
                          Safari යට (හෝ උඩ) තියෙන{" "}
                          <strong className="inline-flex items-center gap-1 text-slate-950 dark:text-white">
                            <Share className="inline h-3.5 w-3.5" /> Share
                          </strong>{" "}
                          බොත්තම ඔබන්න.
                        </>
                      ) : (
                        <>
                          Tap the{" "}
                          <strong className="inline-flex items-center gap-1 text-slate-950 dark:text-white">
                            <Share className="inline h-3.5 w-3.5" /> Share
                          </strong>{" "}
                          button in Safari.
                        </>
                      )}
                    </li>
                    <li>
                      {isSi ? (
                        <>
                          පහළට scroll කරලා{" "}
                          <strong className="text-slate-950 dark:text-white">
                            Add to Home Screen
                          </strong>{" "}
                          තෝරන්න.
                        </>
                      ) : (
                        <>
                          Scroll down and select{" "}
                          <strong className="text-slate-950 dark:text-white">
                            Add to Home Screen
                          </strong>
                          .
                        </>
                      )}
                    </li>
                    <li>
                      {isSi ? (
                        <>
                          <strong className="text-slate-950 dark:text-white">
                            Add
                          </strong>{" "}
                          ඔබන්න — එතකොට JARVIS AI අයිකනය Home Screen එකට එනවා.
                        </>
                      ) : (
                        <>
                          Tap{" "}
                          <strong className="text-slate-950 dark:text-white">
                            Add
                          </strong>{" "}
                          to launch JARVIS AI in standalone full-screen mode.
                        </>
                      )}
                    </li>
                  </ol>
                </>
              ) : isAndroid ? (
                <>
                  <p>
                    {isSi
                      ? "Direct install prompt එක මෙහි නොපෙනුනොත් Chrome / Edge මගින් පහසුවෙන් install කරන්න:"
                      : "If the native prompt isn't shown automatically in this browser view:"}
                  </p>
                  <ol className="list-decimal space-y-2 pl-5 text-[13px]">
                    <li>
                      {isSi ? (
                        <>
                          Browser එකේ උඩ දකුණු කෙළවරේ{" "}
                          <strong className="text-slate-950 dark:text-white">
                            ⋮ Menu
                          </strong>{" "}
                          බොත්තම ඔබන්න.
                        </>
                      ) : (
                        <>
                          Tap the{" "}
                          <strong className="text-slate-950 dark:text-white">
                            ⋮ Menu
                          </strong>{" "}
                          button in Chrome or Edge.
                        </>
                      )}
                    </li>
                    <li>
                      {isSi ? (
                        <>
                          <strong className="text-slate-950 dark:text-white">
                            Install app
                          </strong>{" "}
                          හෝ{" "}
                          <strong className="text-slate-950 dark:text-white">
                            Add to Home screen
                          </strong>{" "}
                          තෝරන්න.
                        </>
                      ) : (
                        <>
                          Tap{" "}
                          <strong className="text-slate-950 dark:text-white">
                            Install app
                          </strong>{" "}
                          or{" "}
                          <strong className="text-slate-950 dark:text-white">
                            Add to Home screen
                          </strong>
                          .
                        </>
                      )}
                    </li>
                    <li>
                      {isSi
                        ? "Install තහවුරු කළාම Home Screen එකෙන් වෙනම App එකක් ලෙස open වේ."
                        : "Confirm to place the JARVIS AI icon on your Home Screen."}
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p>
                    {isSi
                      ? "Google Chrome හෝ Microsoft Edge වලින් Windows / Mac Start Menu එකට වෙනම App එකක් ලෙස install කරගන්න:"
                      : "Install JARVIS AI as a standalone desktop window in Chrome or Edge:"}
                  </p>
                  <ol className="list-decimal space-y-2 pl-5 text-[13px]">
                    <li>
                      {browser === "edge"
                        ? isSi
                          ? "Microsoft Edge address bar එකේ දකුණු පැත්තේ තියෙන Apps / Install අයිකනය (හෝ ⋯ Menu → Apps → Install this site as an app) click කරන්න."
                          : "Click the Install icon on the right side of the Edge address bar (or ⋯ Menu → Apps → Install this site as an app)."
                        : isSi
                          ? "Address bar එකේ දකුණු පැත්තේ තියෙන Install JARVIS AI අයිකනය (හෝ ⋮ Menu → Cast, save, and share → Install page as app) click කරන්න."
                          : "Click the Install icon in the Chrome address bar (or ⋮ Menu → Save and share → Install page as app)."}
                    </li>
                    <li>
                      {isSi
                        ? "Install තහවුරු කළාම Start Menu / Taskbar එකෙන් වෙනම window එකකින් open වෙනවා."
                        : "Confirm to add JARVIS AI to your Start Menu and launch it in its own window."}
                    </li>
                  </ol>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isSi
                      ? "සටහන: Preview frame එකක් ඇතුළේ browser install prompt එක පෙන්වන්නේ නැහැ. වෙනම Chrome/Edge tab එකක URL එක open කරලා බලන්න."
                      : "Note: Browsers disable the automatic install prompt inside embedded preview frames. Open the URL directly in a normal Chrome or Edge tab to see the one-click prompt."}
                  </p>
                </>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                {isSi ? "තේරුණා" : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
