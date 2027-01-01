import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowRight,
  Brain,
  CalendarClock,
  Eye,
  EyeOff,
  Gamepad2,
  Globe,
  Home,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  User as UserIcon,
} from "lucide-react";
import jarvisHeroColombo from "../assets/images/jarvis_hero_v3_1798294135034.jpg";
import siteBackdropDark from "../assets/images/site_backdrop_dark_v3_1798294134897.jpg";
import siteBackdropLight from "../assets/images/site_backdrop_light_1798290941927.jpg";
import { useAuth } from "../context/AuthContext.tsx";
import {
  getFriendlyAuthError,
  loadCloudUserProfile,
  resetPasswordByEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  syncCloudUserProfile,
} from "../lib/firebase.ts";
import type { AppRoute, UiLang, UserProfile } from "../types.ts";
import {
  loadCustomBackdrop,
  subscribeBackdropChange,
  type CustomBackdropRecord,
} from "../utils/backdropPreference.ts";
import { loadStormRank, saveStormRank } from "../utils/gameRank.ts";
import { getTimeGreetingParts, useCurrentTime } from "../utils/greeting.ts";
import { BrandLogo } from "./BrandLogo.tsx";

interface AuthGateProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  onChangeLang: (lang: UiLang) => void;
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute) => void;
  children: ReactNode;
}

type AuthMode = "signin" | "signup" | "reset";

function getPasswordStrength(pw: string): { score: number; labelSi: string; labelEn: string } {
  if (!pw) return { score: 0, labelSi: "", labelEn: "" };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw) || /[^a-zA-Z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, labelSi: "දුර්වලයි", labelEn: "Weak" };
  if (score === 2) return { score: 2, labelSi: "සාමාන්‍යයි", labelEn: "Fair" };
  if (score === 3) return { score: 3, labelSi: "හොඳයි", labelEn: "Good" };
  return { score: 4, labelSi: "ශක්තිමත්", labelEn: "Strong" };
}

export function AuthGate({
  profile,
  onUpdateProfile,
  onChangeLang,
  onToggleTheme,
  onNavigate,
  children,
}: AuthGateProps) {
  const { user, authReady } = useAuth();
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [customBackdrop, setCustomBackdrop] = useState<CustomBackdropRecord | null>(() =>
    loadCustomBackdrop()
  );

  const isSi = profile.uiLang === "si";
  const isDark = profile.theme === "dark";
  const strength = getPasswordStrength(password);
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
    return subscribeBackdropChange((rec) => setCustomBackdrop(rec));
  }, []);

  const syncAfterSignIn = async (uid: string, fallbackDisplayName: string) => {
    const localRank = loadStormRank();
    try {
      const cloud = await loadCloudUserProfile(uid);
      if (cloud) {
        const mergedRank = {
          xp: Math.max(localRank.xp, cloud.xp),
          wins: Math.max(localRank.wins, cloud.wins),
          matches: Math.max(localRank.matches, cloud.matches),
          streak: Math.max(localRank.streak, cloud.streak),
          bestStreak: Math.max(localRank.bestStreak, cloud.bestStreak),
          bestCombo: Math.max(localRank.bestCombo, cloud.bestCombo),
          perfectWins: Math.max(localRank.perfectWins, cloud.perfectWins),
          ultimatesLanded: Math.max(localRank.ultimatesLanded, cloud.ultimatesLanded),
        };
        saveStormRank(mergedRank);
        onUpdateProfile({
          ...profile,
          name: cloud.displayName || fallbackDisplayName || profile.name,
          memory: cloud.memory || "",
        });
      } else {
        const chosenName = profile.name || fallbackDisplayName;
        if (chosenName && !profile.name) {
          onUpdateProfile({ ...profile, name: chosenName });
        }
        await syncCloudUserProfile(uid, {
          displayName: chosenName,
          memory: profile.memory,
          uiLang: profile.uiLang,
          theme: profile.theme,
          rank: localRank,
        });
      }
    } catch {
      // Keep user signed in even if cloud profile sync retries later.
    }
  };

  if (authReady && user) {
    return <>{children}</>;
  }

  const backdropSrc =
    customBackdrop?.dataUrl || (isDark ? siteBackdropDark : siteBackdropLight);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg(
        isSi ? "ඔබේ ඊමේල් ලිපිනය ඇතුළත් කරන්න." : "Please enter your email address."
      );
      return;
    }

    if (authMode === "reset") {
      setBusy(true);
      try {
        await resetPasswordByEmail(cleanEmail);
        setInfoMsg(
          isSi
            ? "මුරපදය නැවත සැකසීමේ සබැඳිය ඔබේ ඊමේල් ලිපිනයට යවා ඇත."
            : "Password reset link sent to your email address."
        );
      } catch (err) {
        setErrorMsg(getFriendlyAuthError(err, isSi));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!password || (authMode === "signup" && password.length < 6)) {
      setErrorMsg(
        authMode === "signup"
          ? isSi
            ? "මුරපදය අවම වශයෙන් අකුරු 6ක්වත් විය යුතුය."
            : "Password must be at least 6 characters."
          : isSi
            ? "ඔබේ මුරපදය ඇතුළත් කරන්න."
            : "Please enter your password."
      );
      return;
    }

    setBusy(true);
    try {
      if (authMode === "signin") {
        const signedIn = await signInWithEmail(cleanEmail, password);
        await syncAfterSignIn(
          signedIn.uid,
          signedIn.displayName?.split(" ")[0] || ""
        );
      } else {
        const created = await signUpWithEmail(cleanEmail, password, name);
        await syncAfterSignIn(
          created.uid,
          name.trim() || created.displayName?.split(" ")[0] || ""
        );
      }
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err, isSi));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg("");
    setInfoMsg("");
    setBusy(true);
    try {
      const signedIn = await signInWithGoogle();
      await syncAfterSignIn(
        signedIn.uid,
        signedIn.displayName?.split(" ")[0] || ""
      );
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err, isSi));
    } finally {
      setBusy(false);
    }
  };

  const capabilities = [
    {
      icon: Globe,
      title: isSi ? "සිංහල සහ English ද්විභාෂා බුද්ධිය" : "Bilingual Sinhala & English AI",
      desc: isSi
        ? "Google Gemini බලයෙන් සිංහල, Singlish සහ English වලින් ක්ෂණික පිළිතුරු."
        : "Powered live by Google Gemini across Sinhala, Singlish, and English.",
    },
    {
      icon: Brain,
      title: isSi ? "පුද්ගලික මතකය (Cloud Sync)" : "Persistent Personal Memory",
      desc: isSi
        ? "ඔබේ නම, රුචි අරුචිකම් සහ ඉලක්ක සෑම උපාංගයකම සුරැක තබයි."
        : "Remembers your name, preferences, and goals securely across sessions.",
    },
    {
      icon: CalendarClock,
      title: isSi ? "දෛනික දැනුම යාවත්කාලීන" : "Daily Knowledge Updates",
      desc: isSi
        ? "සෑම දිනකම අලුත්ම තොරතුරු සහ මෙහෙයුම් ස්වයංක්‍රීයව එක් වේ."
        : "Fresh verified briefings and interactive missions delivered automatically.",
    },
    {
      icon: Sparkles,
      title: isSi ? "Vector Art Studio සහ ක්‍රීඩා 6" : "Vector Studio & 6 Original Games",
      desc: isSi
        ? "ක්ෂණික SVG/PNG නිර්මාණ සහ Storm Blade 3D ඇතුළු ක්‍රීඩා 6ක්."
        : "Instant vector illustrations alongside 6 playable games including Storm Blade 3D.",
    },
  ];

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#060911] dark:text-slate-100">
      {/* Full-bleed theme-aware architectural glass backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <img
          src={backdropSrc}
          alt=""
          className="h-full w-full object-cover object-center opacity-85 dark:opacity-75"
        />
        <div className="absolute inset-0 bg-white/55 backdrop-blur-[2px] dark:bg-[#060911]/64" />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-4 py-4 sm:px-8">
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-white/75 px-3 py-1.5 backdrop-blur-md transition-colors hover:bg-white dark:border-slate-800/70 dark:bg-[#0c1425]/75 dark:hover:bg-[#0c1425]"
        >
          <BrandLogo size={26} />
          <span className="font-display text-sm font-bold tracking-tight text-slate-950 dark:text-white">
            JARVIS AI
          </span>
        </button>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200/80 bg-white/75 p-0.5 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1425]/75">
            <button
              type="button"
              onClick={() => onChangeLang("si")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                isSi
                  ? "bg-slate-950 text-white dark:bg-sky-400 dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              සිංහල
            </button>
            <button
              type="button"
              onClick={() => onChangeLang("en")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                !isSi
                  ? "bg-slate-950 text-white dark:bg-sky-400 dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              English
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="rounded-lg border border-slate-200/80 bg-white/75 p-2 text-slate-700 backdrop-blur-md hover:bg-white dark:border-slate-800/80 dark:bg-[#0c1425]/75 dark:text-slate-200"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Executive Split-Screen Container */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        {!authReady ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-slate-200/80 bg-white/82 px-10 py-10 shadow-xl backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0a1120]/84">
            <BrandLogo size={42} />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {isSi ? "ඔබේ ගිණුම පරීක්ෂා කරමින්…" : "Checking your account…"}
            </p>
          </div>
        ) : (
          <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/76 shadow-[0_28px_80px_rgba(15,23,42,0.14)] backdrop-blur-2xl lg:grid-cols-[1.08fr_0.92fr] dark:border-slate-800/80 dark:bg-[#080e1c]/82 dark:shadow-[0_28px_90px_rgba(0,0,0,0.58)]">
            {/* Left Showcase Panel */}
            <section className="relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
              <img
                src={jarvisHeroColombo}
                alt="Modern glass architecture overlooking Colombo twilight skyline"
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050811]/94 via-[#071022]/74 to-[#071022]/52" />

              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-sky-300 uppercase">
                  <BrandLogo size={22} />
                  <span>JARVIS AI · Sri Lanka</span>
                </div>

                <h1 className="font-display mt-6 text-balance text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
                  {isSi
                    ? "ශ්‍රී ලංකාවේ නිර්මාණය කළ නවීන ද්විභාෂා AI සහායකයා."
                    : "Built in Sri Lanka for the next era of intelligence."}
                </h1>
                <p className="mt-3 max-w-md sinhala-text text-sm leading-relaxed text-slate-200/90">
                  {isSi
                    ? "ආයතනික වැඩකටයුතු, පර්යේෂණ, කේතකරණය, අධ්‍යාපනය සහ නිර්මාණශීලී ව්‍යාපෘති සඳහා එක් ස්ථානයකින් සියල්ල."
                    : "One unified workspace for executive research, bilingual writing, software engineering, learning, and creative production."}
                </p>
              </div>

              <div className="relative z-10 mt-10 space-y-4">
                {capabilities.map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 backdrop-blur-sm">
                      <Icon className="h-4 w-4 text-sky-300" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">{title}</div>
                      <p className="sinhala-text text-xs leading-relaxed text-slate-300/90">
                        {desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="relative z-10 mt-10 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-slate-300">
                <span>Pulaja Kahandawala · Sri Lanka</span>
                <button
                  type="button"
                  onClick={() => onNavigate("home")}
                  className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200"
                >
                  <span>{isSi ? "විස්තර බලන්න" : "Explore Platform"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>

            {/* Right Auth Column */}
            <section className="flex flex-col justify-center bg-white/84 p-6 sm:p-10 dark:bg-[#0a1120]/86">
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-2.5 lg:hidden">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-sky-400/25 dark:bg-[#0c1529]">
                    <BrandLogo size={28} />
                  </div>
                  <span className="font-display text-sm font-bold text-slate-950 dark:text-white">
                    JARVIS AI · Sri Lanka
                  </span>
                </div>

                <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 lg:mt-0 dark:text-slate-300">
                  <GreetingIcon className={`h-3.5 w-3.5 ${greetingIconColor}`} />
                  <span>{timeGreeting.salutation}</span>
                </p>

                <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                  {authMode === "signin"
                    ? isSi
                      ? "ගිණුමෙන් පිවිසෙන්න"
                      : "Sign in to JARVIS AI"
                    : authMode === "signup"
                      ? isSi
                        ? "නව ගිණුමක් සාදන්න"
                        : "Create your account"
                      : isSi
                        ? "මුරපදය නැවත සකසන්න"
                        : "Reset your password"}
                </h2>
                <p className="mt-1.5 sinhala-text text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {authMode === "reset"
                    ? isSi
                      ? "ඔබේ ඊමේල් ලිපිනයට මුරපදය නැවත සැකසීමේ සබැඳියක් ලැබෙනු ඇත."
                      : "We will send a password reset link to your email address."
                    : isSi
                      ? "ඔබේ පෞද්ගලික කතාබහ සහ මතකය ආරක්ෂිතව තබාගැනීමට පිවිසෙන්න."
                      : "Access your clean workspace, personal memory, and daily updates."}
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/35 dark:bg-rose-950/35 dark:text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-200"
                >
                  {infoMsg}
                </div>
              )}

              {authMode !== "reset" && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogle()}
                    className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>
                      {isSi ? "Google සමඟ ඉක්මනින් පිවිසෙන්න" : "Continue with Google"}
                    </span>
                  </button>

                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {isSi ? "හෝ ඊමේල් සහ මුරපදයෙන්" : "or with email & password"}
                    </span>
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>

                  <div className="grid grid-cols-2 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-[#070b14]/80">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("signin");
                        setErrorMsg("");
                        setInfoMsg("");
                      }}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                        authMode === "signin"
                          ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                          : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                      }`}
                    >
                      {isSi ? "පිවිසෙන්න" : "Sign In"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("signup");
                        setErrorMsg("");
                        setInfoMsg("");
                      }}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                        authMode === "signup"
                          ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                          : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                      }`}
                    >
                      {isSi ? "ලියාපදිංචි වන්න" : "Create Account"}
                    </button>
                  </div>
                </>
              )}

              <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                {authMode === "signup" && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {isSi ? "ඔබේ නම (විකල්ප)" : "Full name (optional)"}
                    </label>
                    <div className="relative">
                      <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-name"
                        type="text"
                        maxLength={50}
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={isSi ? "උදා: කසුන්" : "e.g., Kasun Perera"}
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {isSi ? "ඊමේල් ලිපිනය" : "Email address"}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
                    />
                  </div>
                </div>

                {authMode !== "reset" && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="auth-password"
                        className="text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        {isSi ? "මුරපදය (Password)" : "Password"}
                      </label>
                      {authMode === "signin" && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode("reset");
                            setErrorMsg("");
                            setInfoMsg("");
                          }}
                          className="text-[11px] font-medium text-sky-700 hover:underline dark:text-sky-400"
                        >
                          {isSi ? "මුරපදය අමතකද?" : "Forgot password?"}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={authMode === "signup" ? 6 : 1}
                        autoComplete={
                          authMode === "signin" ? "current-password" : "new-password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          authMode === "signup"
                            ? isSi
                              ? "අවම අකුරු 6ක්"
                              : "At least 6 characters"
                            : "••••••••"
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {authMode === "signup" && password.length > 0 && (
                      <div className="mt-2">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4].map((step) => (
                            <div
                              key={step}
                              className={`h-1 flex-1 rounded-full transition-colors ${
                                step <= strength.score
                                  ? strength.score <= 1
                                    ? "bg-rose-500"
                                    : strength.score === 2
                                      ? "bg-amber-500"
                                      : strength.score === 3
                                        ? "bg-sky-500"
                                        : "bg-emerald-500"
                                  : "bg-slate-200 dark:bg-slate-800"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {isSi ? strength.labelSi : strength.labelEn}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-60 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                >
                  <span>
                    {busy
                      ? isSi
                        ? "කරුණාකර රැඳී සිටින්න…"
                        : "Please wait…"
                      : authMode === "signin"
                        ? isSi
                          ? "ඊමේල් මඟින් පිවිසෙන්න"
                          : "Sign In with Email"
                        : authMode === "signup"
                          ? isSi
                            ? "ගිණුම සාදන්න"
                            : "Create Account"
                          : isSi
                            ? "Reset සබැඳිය යවන්න"
                            : "Send Reset Link"}
                  </span>
                  {!busy && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              {authMode === "reset" && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setErrorMsg("");
                    setInfoMsg("");
                  }}
                  className="mt-4 w-full text-center text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
                >
                  {isSi ? "නැවත Sign In වෙත" : "Back to Sign In"}
                </button>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 text-xs text-slate-600 dark:border-slate-800/80 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => onNavigate("home")}
                    className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white"
                  >
                    <Home className="h-3.5 w-3.5" />
                    <span>{isSi ? "මුල් පිටුව" : "Overview"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("games")}
                    className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>{isSi ? "ක්‍රීඩා" : "Games"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("updates")}
                    className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    <span>{isSi ? "යාවත්කාලීන" : "Updates"}</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => onNavigate("privacy")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "පෞද්ගලිකත්වය" : "Privacy"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("terms")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "නියමයන්" : "Terms"}
                  </button>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    © JARVIS AI
                  </span>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
