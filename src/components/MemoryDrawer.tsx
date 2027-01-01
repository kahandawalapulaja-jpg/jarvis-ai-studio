import { useState } from "react";
import { Brain, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import type { UiLang } from "../types.ts";
import {
  MAX_MEMORY_LENGTH,
  addMemoryItem,
  parseMemoryItems,
  removeMemoryItem,
} from "../utils/memoryHelpers.ts";

interface MemoryDrawerProps {
  open: boolean;
  uiLang: UiLang;
  memory: string;
  isCreator: boolean;
  isSignedIn: boolean;
  onClose: () => void;
  onChangeMemory: (nextMemory: string) => void;
}

export function MemoryDrawer({
  open,
  uiLang,
  memory,
  isCreator,
  isSignedIn,
  onClose,
  onChangeMemory,
}: MemoryDrawerProps) {
  const [draft, setDraft] = useState("");
  const isSi = uiLang === "si";
  const items = parseMemoryItems(memory);

  if (!open) return null;

  const handleAdd = () => {
    const result = addMemoryItem(memory, draft);
    if (result.added) {
      onChangeMemory(result.nextMemory);
      setDraft("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={isSi ? "JARVIS මතකය" : "JARVIS Memory"}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200/80 bg-white/94 shadow-2xl backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0a101f]/94"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <Brain className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                {isSi ? "JARVIS මතකය" : "JARVIS Memory"}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isSi
                  ? "ඔබ ගැන JARVIS මතක තබාගන්නා කරුණු"
                  : "Things JARVIS remembers across chats"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory panel"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {isCreator && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-sky-300/60 bg-sky-50/80 p-3.5 text-xs text-sky-950 dark:border-sky-400/25 dark:bg-sky-950/25 dark:text-sky-100">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <div>
                <div className="font-semibold">
                  {isSi ? "Pulaja Kahandawala · නිර්මාතෘ" : "Pulaja Kahandawala · Owner"}
                </div>
                <p className="mt-0.5 text-sky-900/80 dark:text-sky-200/80">
                  {isSi
                    ? "JARVIS AI ඔබව නිර්මාතෘ ලෙස හඳුනාගෙන සෑම උපාංගයකම ඔබේ මතකය සුරැක තබයි."
                    : "Verified owner account. JARVIS recognizes you and syncs your memory across devices."}
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={draft}
              maxLength={220}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder={
                isSi
                  ? "උදා: මට සරල සිංහලෙන් පිළිතුරු දෙන්න"
                  : "e.g., I prefer concise Sinhala explanations"
              }
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070b14] dark:text-white"
            />
            <button
              type="button"
              disabled={draft.trim().length < 3}
              onClick={handleAdd}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-sky-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
            >
              <Plus className="h-4 w-4" />
              <span>{isSi ? "එක් කරන්න" : "Add"}</span>
            </button>
          </div>

          <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
            {isSi
              ? 'Chat එකේ "mathaka thiyaganna..." හෝ "remember..." කියලා ලිව්වත් ස්වයංක්‍රීයව මෙහි සුරැකේ.'
              : 'Tip: Say "remember ..." or "mathaka thiyaganna ..." in chat to save automatically.'}
          </p>

          <div className="mt-5">
            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                {isSi
                  ? "තවම මතක තොරතුරු එක් කර නැත. ඉහළින් ඔබේ නම හෝ කැමති විස්තරයක් එක් කරන්න."
                  : "No saved memories yet. Add your name, goals, or preferences above so JARVIS remembers you."}
              </div>
            ) : (
              <ul className="divide-y divide-slate-200/80 rounded-xl border border-slate-200/80 bg-white/75 dark:divide-slate-800/80 dark:border-slate-800/80 dark:bg-[#070b14]/70">
                {items.map((item, idx) => (
                  <li
                    key={`${idx}-${item.slice(0, 16)}`}
                    className="flex items-start justify-between gap-3 px-3.5 py-3 text-sm text-slate-800 dark:text-slate-200"
                  >
                    <span className="sinhala-text leading-relaxed">{item}</span>
                    <button
                      type="button"
                      onClick={() => onChangeMemory(removeMemoryItem(memory, idx))}
                      aria-label="Remove memory"
                      className="mt-0.5 shrink-0 rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200/80 px-5 py-3.5 text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          <span className="tabular-nums">
            {memory.length} / {MAX_MEMORY_LENGTH} chars
          </span>
          <span>
            {isSignedIn
              ? isSi
                ? "Cloud Sync සක්‍රීයයි"
                : "Synced to cloud"
              : isSi
                ? "මෙම උපාංගයේ සුරැකේ"
                : "Saved on this device"}
          </span>
        </div>
      </aside>
    </div>
  );
}
