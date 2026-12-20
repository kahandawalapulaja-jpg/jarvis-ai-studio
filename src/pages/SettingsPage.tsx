import { useRef, useState } from "react";
import { Download, Moon, Sun, Trash2, Upload } from "lucide-react";
import type { UserProfile } from "../types.ts";
import {
  clearAllLocalData,
  exportAllDataJson,
  importConversationsJson,
} from "../utils/storage.ts";

interface SettingsPageProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
}

export function SettingsPage({ profile, onUpdateProfile }: SettingsPageProps) {
  const [name, setName] = useState(profile.name);
  const [memory, setMemory] = useState(profile.memory);
  const [notice, setNotice] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const isSi = profile.uiLang === "si";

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
              ? "දැනට ඔබේ සියලුම කතාබහ සහ සැකසුම් පෞද්ගලිකව ඔබේ browser එකේම සුරැකේ. Google Sign-In සහ Cloud Sync සක්‍රීය කිරීමට project owner විසින් Firebase Auth සකස් කළ යුතුය."
              : "Currently, all conversations and settings remain privately inside your browser storage. Optional Google Sign-In and cross-device cloud sync activate once Firebase Authentication is configured."}
          </p>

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
      </div>
    </div>
  );
}
