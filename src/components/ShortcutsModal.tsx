import { X } from "lucide-react";

interface ShortcutsModalProps {
  isSi: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ isSi, onClose }: ShortcutsModalProps) {
  const rows = isSi
    ? [
        { keys: "Ctrl + K / ⌘K", label: "Command Palette (ඉක්මන් මෙනුව)" },
        { keys: "Alt + N", label: "අලුත් කතාබහක් අරඹන්න" },
        { keys: "Enter", label: "පණිවිඩය යවන්න" },
        { keys: "Shift + Enter", label: "අලුත් පේළියකට යන්න" },
        { keys: "Esc", label: "Panel වහන්න / Generation නවත්වන්න" },
        { keys: "/coding  /study", label: "Coding හෝ Study mode එකට මාරු වෙන්න" },
        { keys: "/image  /search", label: "Image හෝ Web Search අරඹන්න" },
        { keys: "Ctrl + V (Image)", label: "Screenshot එකක් කෙලින්ම paste කරන්න" },
      ]
    : [
        { keys: "Ctrl + K / ⌘K", label: "Open Command Palette" },
        { keys: "Alt + N", label: "Start a new chat" },
        { keys: "Enter", label: "Send message" },
        { keys: "Shift + Enter", label: "Insert new line" },
        { keys: "Esc", label: "Close modal / Stop generation" },
        { keys: "/coding  /study", label: "Switch to Coding or Study mode" },
        { keys: "/image  /search", label: "Toggle Image or Web Search mode" },
        { keys: "Ctrl + V (Image)", label: "Paste a screenshot directly into chat" },
      ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0d1322]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
            {isSi ? "Keyboard Shortcuts" : "Keyboard Shortcuts"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="divide-y divide-slate-100 px-5 py-2 dark:divide-slate-800/80">
          {rows.map((r) => (
            <div
              key={r.keys}
              className="flex items-center justify-between gap-4 py-2.5 text-xs"
            >
              <span className="text-slate-700 dark:text-slate-300">
                {r.label}
              </span>
              <kbd className="shrink-0 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 font-mono text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {r.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
