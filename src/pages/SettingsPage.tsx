import { useEffect, useRef, useState } from "react";
import { CalendarClock, Cloud, Download, LogOut, Moon, RotateCcw, ShieldCheck, Sun, Trash2, Trophy, Upload, Volume2, VolumeX, Wind } from "lucide-react";
import { useAuth } from "../context/AuthContext.tsx";
import {
  loadCloudUserProfile,
  sendVerificationEmailToCurrentUser,
  signInWithGoogle,
  signOutUser,
  syncCloudUserProfile,
} from "../lib/firebase.ts";
import type { AppRoute, UserProfile } from "../types.ts";
import {
  clearCustomBackdrop,
  loadCustomBackdrop,
  subscribeBackdropChange,
  type CustomBackdropRecord,
} from "../utils/backdropPreference.ts";
import { getGameSoundEnabled, setGameSoundEnabled } from "../utils/gameAudio.ts";
import { getRankInfo, loadStormRank, saveStormRank } from "../utils/gameRank.ts";
import {
  clearAllLocalData,
  exportAllDataJson,
  importConversationsJson,
} from "../utils/storage.ts";

interface SettingsPageProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onNavigate?: (route: AppRoute) => void;
}

export function SettingsPage({
  profile,
  onUpdateProfile,
  onNavigate,
}: SettingsPageProps) {
  const [name, setName] = useState(profile.name);
  const [memory, setMemory] = useState(profile.memory);
  const [notice, setNotice] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmResetRank, setConfirmResetRank] = useState(false);
  const [gameSound, setGameSound] = useState(() => getGameSoundEnabled());
  const [rankState, setRankState] = useState(() => loadStormRank());
  const [cloudBusy, setCloudBusy] = useState(false);
  const [customBackdrop, setCustomBackdrop] = useState<CustomBackdropRecord | null>(() =>
    loadCustomBackdrop()
  );
  const { user, authReady, isAdmin } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const isSi = profile.uiLang === "si";
  const rankInfo = getRankInfo(rankState.xp);

  useEffect(() => {
    return subscribeBackdropChange((rec) => setCustomBackdrop(rec));
  }, []);

  const handleGoogleSignIn = async () => {
    setCloudBusy(true);
    try {
      const signedIn = await signInWithGoogle();
      const cloud = await loadCloudUserProfile(signedIn.uid);
      if (cloud) {
        const mergedRank = {
          xp: Math.max(rankState.xp, cloud.xp),
          wins: Math.max(rankState.wins, cloud.wins),
          matches: Math.max(rankState.matches, cloud.matches),
          streak: Math.max(rankState.streak, cloud.streak),
          bestStreak: Math.max(rankState.bestStreak, cloud.bestStreak),
          bestCombo: Math.max(rankState.bestCombo, cloud.bestCombo),
          perfectWins: Math.max(rankState.perfectWins, cloud.perfectWins),
          ultimatesLanded: Math.max(rankState.ultimatesLanded, cloud.ultimatesLanded),
        };
        saveStormRank(mergedRank);
        setRankState(mergedRank);
        if (cloud.displayName || cloud.memory) {
          onUpdateProfile({
            ...profile,
            name: cloud.displayName || profile.name,
            memory: cloud.memory || profile.memory,
          });
        }
      } else {
        await syncCloudUserProfile(signedIn.uid, {
          displayName: profile.name,
          memory: profile.memory,
          uiLang: profile.uiLang,
          theme: profile.theme,
          rank: rankState,
        });
      }
      flash(
        isSi
          ? "Google ගිණුම සාර්ථකව සම්බන්ධ කළා!"
          : "Signed in with Google and synced."
      );
    } catch {
      flash(
        isSi
          ? "Google Sign-In අවලංගු කළා හෝ අසාර්ථක වුණා."
          : "Google Sign-In was cancelled or failed."
      );
    } finally {
      setCloudBusy(false);
    }
  };

  const handleCloudSync = async () => {
    if (!user) return;
    setCloudBusy(true);
    try {
      const currentRank = loadStormRank();
      await syncCloudUserProfile(user.uid, {
        displayName: name.trim().slice(0, 50),
        memory: memory.trim().slice(0, 1500),
        uiLang: profile.uiLang,
        theme: profile.theme,
        rank: currentRank,
      });
      setRankState(currentRank);
      flash(
        isSi
          ? "Firestore Cloud Sync සම්පූර්ණයි!"
          : "Synced profile & rank to Cloud Firestore."
      );
    } catch {
      flash(
        isSi
          ? "Cloud Sync අසාර්ථක වුණා."
          : "Could not sync to Cloud Firestore."
      );
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSignOut = async () => {
    setCloudBusy(true);
    try {
      await signOutUser();
      flash(isSi ? "ගිණුමෙන් ඉවත් වුණා." : "Signed out.");
    } finally {
      setCloudBusy(false);
    }
  };

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  const handleSave = () => {
    onUpdateProfile({
      ...profile,
      name: name.trim().slice(0, 50),
      memory: memory.trim().slice(0, 1500),
    });
    flash(isSi ? "සැකසුම් සුරැකුවා." : "Settings saved.");
  };

  const handleExportBackup = () => {
    const json = exportAllDataJson();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jarvis-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash(isSi ? "Backup ගොනුව බාගත කළා." : "Backup exported.");
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const added = importConversationsJson(text);
      flash(
        isSi
          ? `කතාබහ ${added}ක් ආයාත කළා.`
          : `Imported ${added} conversation(s).`
      );
    } catch {
      flash(
        isSi
          ? "වලංගු JSON backup ගොනුවක් තෝරන්න."
          : "Please select a valid JSON backup file."
      );
    }
  };

  const handleClear = () => {
    clearAllLocalData();
    setConfirmClear(false);
    flash(isSi ? "සියලු දේශීය කතාබහ මකා දැමුවා." : "All local chats cleared.");
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {isSi ? "සැකසුම් සහ පෞද්ගලිකත්වය" : "Settings & Privacy"}
      </h1>
      <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
        {isSi
          ? "තේමාව, භාෂාව, පුද්ගලික මතකය සහ ඔබේ කතාබහ backup මෙතැනින් පාලනය කරන්න."
          : "Manage appearance, language, optional memory instructions, and private conversation backups."}
      </p>

      {notice && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-200"
        >
          {notice}
        </div>
      )}

      <div className="mt-8 space-y-6">
        {/* Appearance & Language */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
          <h2 className="text-base font-semibold text-slate-950 dark:text-white">
            {isSi ? "පෙනුම සහ භාෂාව" : "Appearance & Language"}
          </h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            <div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {isSi ? "තේමාව (Theme)" : "Theme"}
              </div>
              <div className="mt-2 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#070b14]">
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, theme: "dark" })}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium ${
                    profile.theme === "dark"
                      ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, theme: "light" })}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium ${
                    profile.theme === "light"
                      ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light</span>
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {isSi ? "Interface භාෂාව" : "Interface language"}
              </div>
              <div className="mt-2 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#070b14]">
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, uiLang: "si" })}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
                    profile.uiLang === "si"
                      ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  සිංහල
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, uiLang: "en" })}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
                    profile.uiLang === "en"
                      ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          {customBackdrop && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#070b14]">
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  {isSi ? "Custom AI Background" : "Custom AI Backdrop Active"}
                </div>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {customBackdrop.format.toUpperCase()} · {customBackdrop.prompt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearCustomBackdrop();
                  setCustomBackdrop(null);
                  flash(
                    isSi
                      ? "මුල් architectural background එක නැවත සකස් කළා."
                      : "Restored default architectural site backdrop."
                  );
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isSi ? "Reset Default" : "Reset Default"}</span>
              </button>
            </div>
          )}
        </section>

        {/* Games & Accessibility */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
          <h2 className="text-base font-semibold text-slate-950 dark:text-white">
            {isSi ? "Games සහ පහසුකම්" : "Games & Motion"}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#070b14]">
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  {isSi ? "Game Sound" : "Game Sound Effects"}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isSi ? "Arcade ශබ්ද ON/OFF" : "Synthesized arcade SFX"}
                </p>
              </div>
              <button
                type="button"
                aria-pressed={gameSound}
                onClick={() => {
                  const next = !gameSound;
                  setGameSound(next);
                  setGameSoundEnabled(next);
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  gameSound
                    ? "bg-sky-600 text-white dark:bg-cyan-400 dark:text-slate-950"
                    : "border border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                }`}
              >
                {gameSound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>{gameSound ? "On" : "Off"}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#070b14]">
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  {isSi ? "Reduced Motion" : "Reduced Motion"}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isSi ? "Particles & animations අඩු කරන්න" : "Minimize particles & motion"}
                </p>
              </div>
              <button
                type="button"
                aria-pressed={Boolean(profile.reducedMotion)}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    reducedMotion: !profile.reducedMotion,
                  })
                }
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  profile.reducedMotion
                    ? "bg-violet-600 text-white dark:bg-violet-400 dark:text-slate-950"
                    : "border border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                }`}
              >
                <Wind className="h-3.5 w-3.5" />
                <span>{profile.reducedMotion ? "On" : "Off"}</span>
              </button>
            </div>
          </div>

          {/* Local Storm Blade Rank summary */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#070b14]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Trophy className="h-5 w-5 text-amber-500 dark:text-amber-300" />
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {isSi ? "Local Storm Blade Rank" : "Local Storm Blade Rank (On-Device)"}
                  </div>
                  <div className="text-sm font-bold text-slate-950 tabular-nums dark:text-white">
                    {rankInfo.tier.label} · {rankState.xp} XP · {rankState.wins}/{rankState.matches} Wins · Combo {rankState.bestCombo}
                  </div>
                </div>
              </div>

              {!confirmResetRank ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetRank(true)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-400 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-rose-300"
                >
                  {isSi ? "Rank Reset" : "Reset Rank"}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const empty = {
                        xp: 0,
                        wins: 0,
                        matches: 0,
                        streak: 0,
                        bestStreak: 0,
                        bestCombo: 0,
                        perfectWins: 0,
                        ultimatesLanded: 0,
                      };
                      saveStormRank(empty);
                      setRankState(empty);
                      setConfirmResetRank(false);
                      flash(isSi ? "Local Rank reset කළා." : "Local Rank reset.");
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    {isSi ? "ස්ථිරව Reset" : "Confirm"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetRank(false)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    {isSi ? "අවලංගු" : "Cancel"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Profile & Memory */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
          <h2 className="text-base font-semibold text-slate-950 dark:text-white">
            {isSi ? "පැතිකඩ සහ මතකය" : "Profile & Memory"}
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                {isSi ? "ඔයාගේ නම" : "Display name"}
              </label>
              <input
                id="settings-name"
                type="text"
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isSi ? "උදා: කසුන්" : "e.g., Kasun"}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="settings-memory"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                {isSi
                  ? "JARVIS මතක තබාගත යුතු විස්තර"
                  : "Optional memory instructions"}
              </label>
              <textarea
                id="settings-memory"
                rows={4}
                maxLength={1500}
                value={memory}
                onChange={(e) => setMemory(e.target.value)}
                placeholder={
                  isSi
                    ? "උදා: මම O/L ශිෂ්‍යයෙක්, සරල උදාහරණ සමඟ කියලා දෙන්න."
                    : "e.g., I prefer concise answers with Python examples."
                }
                className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
            >
              {isSi ? "විස්තර සුරකින්න" : "Save Profile"}
            </button>
          </div>
        </section>

        {/* Privacy, Account & Backup */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1322]">
          <h2 className="text-base font-semibold text-slate-950 dark:text-white">
            {isSi ? "ගිණුම සහ කතාබහ දත්ත" : "Account & Conversation Data"}
          </h2>
          <p className="mt-2 sinhala-text text-sm text-slate-600 dark:text-slate-400">
            {isSi
              ? "Email/Password හෝ Google ගිණුමකින් Firebase Authentication හරහා ආරක්ෂිතව පිවිසෙන්න. පාලක/යාවත්කාලීන බලතල සත්‍යාපිත නිර්මාතෘ ගිණුමට පමණක් සීමා වේ."
              : "Sign in securely with Email & Password or Google via Firebase Authentication to sync your memory and rank. Owner controls are restricted to the verified creator account."}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#070b14]">
            {!authReady ? (
              <span className="text-xs text-slate-500">Checking account...</span>
            ) : user ? (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                    {isAdmin ? "Pulaja Kahandawala · Owner" : user.displayName || user.email}
                  </div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {user.email}
                    {isAdmin
                      ? isSi
                        ? " · නිර්මාතෘ ගිණුම සත්‍යාපනය වී ඇත"
                        : " · Verified owner account"
                      : !user.emailVerified
                        ? isSi
                          ? " · ඊමේල් සත්‍යාපනය කර නැත"
                          : " · Email not verified"
                        : ""}
                  </div>
                </div>
                {!user.emailVerified && (
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={async () => {
                      setCloudBusy(true);
                      try {
                        await sendVerificationEmailToCurrentUser();
                        flash(
                          isSi
                            ? "සත්‍යාපන ඊමේල් පණිවිඩය යවා ඇත."
                            : "Verification email sent."
                        );
                      } catch {
                        flash(
                          isSi
                            ? "සත්‍යාපන ඊමේල් යැවීම අසාර්ථක වුණා."
                            : "Could not send verification email right now."
                        );
                      } finally {
                        setCloudBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-60 dark:border-sky-500/40 dark:bg-sky-950/40 dark:text-sky-200"
                  >
                    <span>{isSi ? "ඊමේල් සත්‍යාපනය" : "Verify Email"}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={() => void handleCloudSync()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-60 dark:bg-sky-400 dark:text-slate-950"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span>{cloudBusy ? "Syncing..." : "Sync Now"}</span>
                </button>
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{isSi ? "ඉවත් වන්න" : "Sign Out"}</span>
                </button>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 w-full">
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  {isSi
                    ? "Chat භාවිතා කිරීමට පෙර ගිණුමකින් පිවිසීම අවශ්‍යයි."
                    : "Sign in is required before entering the chat workspace."}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate("app")}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <span>{isSi ? "Email Sign In" : "Email Sign In"}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => void handleGoogleSignIn()}
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-60 dark:bg-sky-400 dark:text-slate-950"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    <span>
                      {cloudBusy
                        ? "..."
                        : isSi
                          ? "Google සමඟ Sign In"
                          : "Sign in with Google"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportFile(f);
              e.target.value = "";
            }}
          />

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#070b14] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              <span>{isSi ? "Backup Export" : "Export JSON Backup"}</span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#070b14] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Upload className="h-4 w-4" />
              <span>{isSi ? "Backup Import" : "Import JSON Backup"}</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-4 w-4" />
                <span>{isSi ? "සියලු කතාබහ මකන්න" : "Delete All Chats"}</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
                >
                  {isSi ? "ස්ථිරව මකන්න" : "Confirm Delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  {isSi ? "අවලංගු" : "Cancel"}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Verified Owner-Only Official Controls */}
        {isAdmin && (
          <section className="rounded-2xl border border-sky-300/70 bg-sky-50/75 p-6 dark:border-sky-500/35 dark:bg-sky-950/20">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                  {isSi ? "Official Owner Console" : "Official Owner Console"}
                </h2>
                <p className="mt-1 sinhala-text text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {isSi
                    ? "මෙම පාලක පුවරුව ඔබේ සත්‍යාපිත නිර්මාතෘ ගිණුමට (kahandawalapulaja@gmail.com) පමණක් දිස් වේ. සාමාන්‍ය පරිශීලකයින්ට මෙයට ප්‍රවේශ විය නොහැක."
                    : "Visible exclusively to your verified creator account (kahandawalapulaja@gmail.com). Ordinary users cannot view or access owner actions."}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate("updates")}
                      className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950"
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>
                        {isSi ? "Daily Updates පාලනය" : "Manage Daily Updates"}
                      </span>
                    </button>
                  )}
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    {isSi
                      ? "අමතර AI provider backup (උදා: OpenAI) server environment හරහා පමණක් ආරක්ෂිතව සම්බන්ධ කළ හැක."
                      : "Optional secondary AI backup providers are configured strictly server-side."}
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
