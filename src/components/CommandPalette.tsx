import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarClock,
  Command,
  Download,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  Info,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { MODE_LABELS } from "../i18n.ts";
import type {
  AppRoute,
  ChatMode,
  Conversation,
  ThemeMode,
  UiLang,
} from "../types.ts";

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  icon: "new" | "mode" | "chat" | "theme" | "lang" | "nav" | "images" | "games" | "updates" | "download" | "about" | "settings";
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  uiLang: UiLang;
  theme: ThemeMode;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onSelectMode: (mode: ChatMode) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function CommandPalette({
  open,
  onClose,
  conversations,
  uiLang,
  theme,
  onNewChat,
  onSelectConversation,
  onSelectMode,
  onToggleTheme,
  onToggleLang,
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const isSi = uiLang === "si";

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const actions: PaletteItem[] = [
      {
        id: "new-chat",
        group: isSi ? "ක්‍රියා" : "Actions",
        label: isSi ? "අලුත් කතාබහක් අරඹන්න" : "New chat",
        subtitle: "Alt + N",
        icon: "new",
        action: onNewChat,
      },
      {
        id: "toggle-theme",
        group: isSi ? "ක්‍රියා" : "Actions",
        label:
          theme === "dark"
            ? isSi
              ? "Light Theme වෙත මාරු වන්න"
              : "Switch to Light theme"
            : isSi
              ? "Dark Theme වෙත මාරු වන්න"
              : "Switch to Dark theme",
        icon: "theme",
        action: onToggleTheme,
      },
      {
        id: "toggle-lang",
        group: isSi ? "ක්‍රියා" : "Actions",
        label: isSi ? "Switch UI to English" : "සිංහල අතුරුමුහුණතට මාරු වන්න",
        icon: "lang",
        action: onToggleLang,
      },
      {
        id: "nav-games",
        group: isSi ? "පිටු" : "Navigate",
        label: isSi ? "JARVIS Games & Storm Blade 3D" : "JARVIS Games (6 Games)",
        subtitle: isSi ? "3D Fighters 9 · Local Rank" : "Storm Blade 3D · 9 Fighters",
        icon: "games",
        action: () => onNavigate("games"),
      },
      {
        id: "nav-updates",
        group: isSi ? "පිටු" : "Navigate",
        label: isSi ? "දෛනික Evolution & Updates" : "Daily Evolution & Updates",
        subtitle: "12:05 AM Asia/Colombo",
        icon: "updates",
        action: () => onNavigate("updates"),
      },
      {
        id: "nav-images",
        group: isSi ? "පිටු" : "Navigate",
        label: isSi ? "Image Generator Studio" : "Open Image Studio",
        subtitle: isSi ? "Free Vector Art & PNG" : "Free Vector Art & 2× PNG",
        icon: "images",
        action: () => onNavigate("images"),
      },
      {
        id: "nav-download",
        group: isSi ? "පිටු" : "Navigate",
        label: isSi ? "App එක Install කරන්න" : "Install App (PWA)",
        subtitle: "Android · Windows · iPhone",
        icon: "download",
        action: () => onNavigate("download"),
      },
      {
        id: "nav-about",
        group: isSi ? "පිටු" : "Navigate",
        label: isSi ? "JARVIS AI ගැන" : "About JARVIS AI",
        subtitle: "Pulaja Kahandawala · Sri Lanka",
        icon: "about",
        action: () => onNavigate("about"),
      },
      {
        id: "nav-settings",
        group: isSi ? "පිටු" : "Navigate",
        label: isSi ? "සැකසුම් සහ දත්ත Backup" : "Profile & Settings",
        icon: "settings",
        action: () => onNavigate("settings"),
      },
      ...(Object.keys(MODE_LABELS[uiLang]) as ChatMode[]).map((m) => ({
        id: `mode-${m}`,
        group: isSi ? "Modes" : "Switch Mode",
        label: `${MODE_LABELS[uiLang][m].label} mode`,
        subtitle: MODE_LABELS[uiLang][m].description,
        icon: "mode" as const,
        action: () => onSelectMode(m),
      })),
    ];

    const convItems: PaletteItem[] = conversations.slice(0, 15).map((conv) => ({
      id: `conv-${conv.id}`,
      group: isSi ? "මෑත කතාබහ" : "Conversations",
      label: conv.title,
      subtitle: `${conv.messages.length} msgs`,
      icon: "chat",
      action: () => onSelectConversation(conv.id),
    }));

    const all = [...actions, ...convItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subtitle || "").toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [
    conversations,
    isSi,
    onNavigate,
    onNewChat,
    onSelectConversation,
    onSelectMode,
    onToggleLang,
    onToggleTheme,
    query,
    theme,
    uiLang,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleRun = (item?: PaletteItem) => {
    if (!item) return;
    item.action();
    onClose();
  };

  const renderIcon = (kind: PaletteItem["icon"]) => {
    switch (kind) {
      case "new":
        return <Plus className="h-4 w-4" />;
      case "theme":
        return theme === "dark" ? (
          <Sun className="h-4 w-4" />
        ) : (
          <Moon className="h-4 w-4" />
        );
      case "lang":
        return <Globe className="h-4 w-4" />;
      case "images":
        return <ImageIcon className="h-4 w-4" />;
      case "games":
        return <Gamepad2 className="h-4 w-4 text-cyan-500" />;
      case "updates":
        return <CalendarClock className="h-4 w-4 text-sky-500" />;
      case "download":
        return <Download className="h-4 w-4" />;
      case "about":
        return <Info className="h-4 w-4" />;
      case "settings":
        return <Settings className="h-4 w-4" />;
      case "mode":
        return <Command className="h-4 w-4" />;
      default:
        return <MessageSquare className="h-4 w-4" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-[#0d1322]"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((prev) =>
                  items.length ? (prev + 1) % items.length : 0
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((prev) =>
                  items.length ? (prev - 1 + items.length) % items.length : 0
                );
              } else if (e.key === "Enter") {
                e.preventDefault();
                handleRun(items[activeIndex]);
              }
            }}
            placeholder={
              isSi
                ? "කතාබහක්, mode එකක් හෝ ක්‍රියාවක් සොයන්න..."
                : "Search chats, switch modes, or run a command..."
            }
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none dark:text-white dark:placeholder-slate-500"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500">
              {isSi ? "ගැලපෙන ප්‍රතිඵල නැහැ." : "No matching commands or chats."}
            </div>
          ) : (
            items.map((item, idx) => {
              const showGroup =
                idx === 0 || items[idx - 1].group !== item.group;
              const isSelected = idx === activeIndex;
              return (
                <div key={item.id}>
                  {showGroup && (
                    <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleRun(item)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                      isSelected
                        ? "bg-sky-50 text-sky-900 dark:bg-sky-400/15 dark:text-sky-200"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="shrink-0 opacity-70">
                        {renderIcon(item.icon)}
                      </span>
                      <span className="truncate font-medium">{item.label}</span>
                    </div>
                    {item.subtitle && (
                      <span className="hidden shrink-0 text-[11px] text-slate-400 sm:inline dark:text-slate-500">
                        {item.subtitle}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-[#090e19] dark:text-slate-400">
          <span>↑↓ navigate · Enter select · Esc close</span>
          <span className="font-mono">Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>
  );
}
