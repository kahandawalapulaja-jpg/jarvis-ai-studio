import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import { MarkdownRenderer } from "../components/MarkdownRenderer.tsx";
import { MODE_LABELS, STARTER_PROMPTS } from "../i18n.ts";
import type {
  ChatMessage,
  ChatMode,
  Conversation,
  GroundingSource,
  ImageAspectRatio,
  UiLang,
  UserProfile,
} from "../types.ts";
import {
  clearAllLocalData,
  createId,
  loadConversations,
  saveConversations,
} from "../utils/storage.ts";

interface WorkspacePageProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onGoHome: () => void;
}

const ASPECT_RATIOS: ImageAspectRatio[] = ["1:1", "16:9", "4:3", "9:16"];

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function WorkspacePage({
  profile,
  onUpdateProfile,
  onGoHome,
}: WorkspacePageProps) {
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations()
  );
  const [activeId, setActiveId] = useState<string | null>(() => {
    const existing = loadConversations();
    return existing[0]?.id ?? null;
  });
  const [mode, setMode] = useState<ChatMode>("chat");
  const [input, setInput] = useState("");
  const [webSearch, setWebSearch] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>("1:1");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingKind, setLoadingKind] = useState<"chat" | "image">("chat");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftMemory, setDraftMemory] = useState(profile.memory);
  const [draftLang, setDraftLang] = useState<UiLang>(profile.uiLang);
  const [saveNotice, setSaveNotice] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isSi = profile.uiLang === "si";

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  useEffect(() => {
    if (activeConversation) {
      setMode(activeConversation.mode);
    }
  }, [activeConversation?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length, isLoading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (conv) =>
        conv.title.toLowerCase().includes(q) ||
        conv.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const openSettings = () => {
    setDraftName(profile.name);
    setDraftMemory(profile.memory);
    setDraftLang(profile.uiLang);
    setSaveNotice("");
    setSettingsOpen(true);
  };

  const handleSaveSettings = () => {
    onUpdateProfile({
      name: draftName.trim().slice(0, 50),
      memory: draftMemory.trim().slice(0, 1500),
      uiLang: draftLang,
    });
    setSaveNotice(draftLang === "si" ? "විස්තර සුරැකුවා." : "Preferences saved.");
    setTimeout(() => {
      setSettingsOpen(false);
      setSaveNotice("");
    }, 550);
  };

  const startNewChat = () => {
    setActiveId(null);
    setInput("");
    setSidebarOpen(false);
    setImageMode(false);
    textareaRef.current?.focus();
  };

  const deleteConversation = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    clearAllLocalData();
    setConversations([]);
    setActiveId(null);
    setConfirmClearAll(false);
    setSidebarOpen(false);
  };

  const handleExportChat = () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    const lines = [
      `# ${activeConversation.title}`,
      `Exported from JARVIS AI (${new Date().toLocaleString()})`,
      "",
    ];
    for (const msg of activeConversation.messages) {
      const who = msg.role === "user" ? profile.name || "User" : "JARVIS AI";
      lines.push(`## ${who}`);
      if (msg.content) lines.push(msg.content);
      if (msg.image) lines.push(`[Generated image: ${msg.imagePrompt || ""}]`);
      if (msg.sources?.length) {
        lines.push("", "Sources:");
        for (const s of msg.sources) {
          lines.push(`- ${s.title}: ${s.uri}`);
        }
      }
      lines.push("");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jarvis-chat-${activeConversation.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const downloadImage = (dataUrl: string, prompt?: string) => {
    const a = document.createElement("a");
    a.href = dataUrl;
    const slug = (prompt || "jarvis-image")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    a.download = `${slug || "jarvis-image"}.png`;
    a.click();
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
  };

  const sendPrompt = async (options: {
    prompt: string;
    kind: "chat" | "image";
    targetMode: ChatMode;
    targetWebSearch: boolean;
    targetAspectRatio: ImageAspectRatio;
    skipAddingUserMessage?: boolean;
    conversationIdOverride?: string;
    historyOverride?: ChatMessage[];
  }) => {
    const trimmed = options.prompt.trim();
    if (!trimmed || isLoading) return;

    const now = Date.now();
    let convId = options.conversationIdOverride || activeId;
    let priorMessages: ChatMessage[] = [];

    if (!convId) {
      convId = createId();
      const newConv: Conversation = {
        id: convId,
        title:
          options.kind === "image"
            ? `${trimmed.slice(0, 34)}`
            : trimmed.slice(0, 42),
        mode: options.targetMode,
        messages: [],
        createdAt: now,
        updatedAt: now,
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(convId);
    } else {
      const found = conversations.find((c) => c.id === convId);
      priorMessages = options.historyOverride ?? found?.messages ?? [];
    }

    if (!options.skipAddingUserMessage) {
      const userMsg: ChatMessage = {
        id: createId(),
        role: "user",
        content: trimmed,
        createdAt: now,
        mode: options.targetMode,
        kind: options.kind,
      };
      const nextConvId = convId;
      setConversations((prev) => {
        const updated = prev.map((c) =>
          c.id === nextConvId
            ? {
                ...c,
                mode: options.targetMode,
                title:
                  c.messages.length === 0
                    ? trimmed.slice(0, 42)
                    : c.title,
                messages: [...c.messages, userMsg],
                updatedAt: now,
              }
            : c
        );
        return updated.sort((a, b) => b.updatedAt - a.updatedAt);
      });
    }

    setInput("");
    setIsLoading(true);
    setLoadingKind(options.kind);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (options.kind === "image") {
        const res = await fetch("/api/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: trimmed,
            aspect_ratio: options.targetAspectRatio,
          }),
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          image?: string;
          text?: string;
          detail?: string;
        };
        if (!res.ok || !data.image) {
          throw new Error(
            data.detail ||
              (isSi
                ? "රූපය සෑදිය නොහැක."
                : "Unable to generate image right now.")
          );
        }
        const botMsg: ChatMessage = {
          id: createId(),
          role: "assistant",
          content: data.text || (isSi ? "ඔයාගේ රූපය සූදානම්!" : "Your image is ready."),
          image: data.image,
          imagePrompt: trimmed,
          kind: "image",
          createdAt: Date.now(),
        };
        const targetId = convId;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetId
              ? { ...c, messages: [...c.messages, botMsg], updatedAt: Date.now() }
              : c
          )
        );
      } else {
        const apiHistory = priorMessages
          .filter((m) => !m.isError && m.kind !== "image" && m.content)
          .slice(-16)
          .map((m) => ({ role: m.role, content: m.content }));

        const memoryPayload =
          (profile.name ? `User name: ${profile.name}. ` : "") + profile.memory;

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history: apiHistory,
            memory: memoryPayload.slice(0, 1500),
            mode: options.targetMode,
            web_search: options.targetWebSearch,
          }),
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          answer?: string;
          sources?: GroundingSource[];
          detail?: string;
        };
        if (!res.ok || !data.answer) {
          throw new Error(
            data.detail || (isSi ? "පිළිතුර ලබා ගැනීමේ දෝෂයක්." : "Request failed.")
          );
        }

        const botMsg: ChatMessage = {
          id: createId(),
          role: "assistant",
          content: data.answer,
          sources: Array.isArray(data.sources) ? data.sources : [],
          kind: "chat",
          mode: options.targetMode,
          createdAt: Date.now(),
        };
        const targetId = convId;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetId
              ? { ...c, messages: [...c.messages, botMsg], updatedAt: Date.now() }
              : c
          )
        );
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        return;
      }
      const message =
        err instanceof Error ? err.message : isSi ? "දෝෂයක් ඇති වුණා." : "Unexpected error.";
      const errMsg: ChatMessage = {
        id: createId(),
        role: "assistant",
        content: message,
        isError: true,
        kind: options.kind,
        createdAt: Date.now(),
        retryPayload: {
          prompt: trimmed,
          kind: options.kind,
          mode: options.targetMode,
          webSearch: options.targetWebSearch,
          aspectRatio: options.targetAspectRatio,
        },
      };
      const targetId = convId;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? { ...c, messages: [...c.messages, errMsg], updatedAt: Date.now() }
            : c
        )
      );
    } finally {
      abortRef.current = null;
      setIsLoading(false);
    }
  };

  const handleSubmit = () => {
    void sendPrompt({
      prompt: input,
      kind: imageMode ? "image" : "chat",
      targetMode: mode,
      targetWebSearch: webSearch,
      targetAspectRatio: aspectRatio,
    });
  };

  const handleRetryErrorMessage = (errorMsg: ChatMessage) => {
    if (!activeConversation || !errorMsg.retryPayload) return;
    const withoutError = activeConversation.messages.filter(
      (m) => m.id !== errorMsg.id
    );
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id ? { ...c, messages: withoutError } : c
      )
    );
    const priorBeforeUser = withoutError.slice(0, -1);
    void sendPrompt({
      prompt: errorMsg.retryPayload.prompt,
      kind: errorMsg.retryPayload.kind,
      targetMode: errorMsg.retryPayload.mode,
      targetWebSearch: errorMsg.retryPayload.webSearch,
      targetAspectRatio: errorMsg.retryPayload.aspectRatio || "1:1",
      skipAddingUserMessage: true,
      conversationIdOverride: activeConversation.id,
      historyOverride: priorBeforeUser,
    });
  };

  const handleRegenerateLast = () => {
    if (!activeConversation || isLoading) return;
    const msgs = activeConversation.messages;
    const lastUserIdx = [...msgs]
      .reverse()
      .findIndex((m) => m.role === "user");
    if (lastUserIdx === -1) return;
    const idx = msgs.length - 1 - lastUserIdx;
    const userMsg = msgs[idx];
    const kept = msgs.slice(0, idx + 1);
    const historyBefore = msgs.slice(0, idx);

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id ? { ...c, messages: kept } : c
      )
    );

    void sendPrompt({
      prompt: userMsg.content,
      kind: userMsg.kind || "chat",
      targetMode: userMsg.mode || mode,
      targetWebSearch: webSearch,
      targetAspectRatio: aspectRatio,
      skipAddingUserMessage: true,
      conversationIdOverride: activeConversation.id,
      historyOverride: historyBefore,
    });
  };

  const starters = STARTER_PROMPTS[profile.uiLang];

  return (
    <div className="flex h-screen overflow-hidden bg-[#090d16] text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] shrink-0 flex-col border-r border-slate-800/80 bg-[#0b101b] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-white transition-colors hover:text-sky-300"
          >
            <span>JARVIS AI</span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={startNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
          >
            <Plus className="h-4 w-4" />
            <span>{isSi ? "අලුත් කතාබහ" : "New Chat"}</span>
          </button>

          {conversations.length > 0 && (
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isSi ? "කතාබහ සොයන්න..." : "Search chats..."}
                className="w-full rounded-lg border border-slate-800 bg-[#090d16] py-2 pr-3 pl-8 text-xs text-slate-200 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {filteredConversations.length === 0 ? (
            <div className="px-2 py-8 text-center text-xs text-slate-500">
              {searchQuery
                ? isSi
                  ? "ගැලපෙන කතාබහක් නැහැ."
                  : "No matching chats."
                : isSi
                  ? "තවම කතාබහක් නැහැ."
                  : "No conversations yet."}
            </div>
          ) : (
            <div className="space-y-1">
              {filteredConversations.map((conv) => {
                const isActive = conv.id === activeId;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                      isActive
                        ? "bg-slate-800/90 text-white"
                        : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(conv.id);
                        setSidebarOpen(false);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                      <span className="truncate">{conv.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteConversation(conv.id);
                      }}
                      aria-label="Delete conversation"
                      className="rounded p-1 text-slate-500 opacity-0 transition-opacity hover:bg-slate-700 hover:text-rose-300 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar Footer Actions */}
        <div className="space-y-1 border-t border-slate-800/80 p-3 text-xs">
          <button
            type="button"
            onClick={openSettings}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white"
          >
            <Settings className="h-4 w-4 text-slate-400" />
            <span className="truncate">
              {profile.name
                ? `${profile.name} · ${isSi ? "මතකය" : "Memory"}`
                : isSi
                  ? "මගේ නම සහ මතකය"
                  : "Profile & Memory"}
            </span>
          </button>

          {conversations.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
              <span>{isSi ? "සියලු කතාබහ මකන්න" : "Clear all chats"}</span>
            </button>
          )}

          {confirmClearAll && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 p-2.5">
              <div className="mb-2 text-[11px] text-rose-200">
                {isSi ? "සියල්ල මකන්නද?" : "Delete all local chats?"}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="flex-1 rounded bg-rose-500 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-400"
                >
                  {isSi ? "මකන්න" : "Delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="flex-1 rounded bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                >
                  {isSi ? "අවලංගු" : "Cancel"}
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isSi ? "මුල් පිටුවට" : "Back to home"}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Workspace Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#090d16]/95 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">
                {activeConversation
                  ? activeConversation.title
                  : isSi
                    ? "අලුත් කතාබහ"
                    : "New conversation"}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as ChatMode)}
              aria-label="Assistant mode"
              className="rounded-lg border border-slate-800 bg-[#101725] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-sky-500 focus:outline-none sm:text-sm"
            >
              {(Object.keys(MODE_LABELS[profile.uiLang]) as ChatMode[]).map(
                (m) => (
                  <option key={m} value={m}>
                    {MODE_LABELS[profile.uiLang][m].label}
                  </option>
                )
              )}
            </select>

            {activeConversation && activeConversation.messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportChat}
                title={isSi ? "Export Markdown" : "Export conversation"}
                aria-label="Export conversation"
                className="rounded-lg border border-slate-800 bg-[#101725] p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <Download className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Message Stream / Empty State */}
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-3xl">
            {!activeConversation || activeConversation.messages.length === 0 ? (
              <div className="flex min-h-[55vh] flex-col items-center justify-center py-8 text-center">
                <h1 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {profile.name
                    ? isSi
                      ? `ආයුබෝවන්, ${profile.name}!`
                      : `Welcome back, ${profile.name}`
                    : isSi
                      ? "ආයුබෝවන්! මම JARVIS AI"
                      : "How can I help today?"}
                </h1>
                <p className="mt-2.5 max-w-md sinhala-text text-sm text-slate-400">
                  {isSi
                    ? "සිංහල, Singlish හෝ English වලින් අහන්න — ඉගෙනගන්න, code ලියන්න, වෙබ් සොයන්න සහ රූප හදන්න."
                    : "Ask in Sinhala, Singlish, or English. Switch modes anytime or toggle Web Search and Image Studio below."}
                </p>

                <div className="mt-8 grid w-full gap-3 text-left sm:grid-cols-2">
                  {starters.map((starter) => (
                    <button
                      key={starter.title}
                      type="button"
                      onClick={() => {
                        setMode(starter.mode);
                        setImageMode(starter.kind === "image");
                        void sendPrompt({
                          prompt: starter.prompt,
                          kind: starter.kind,
                          targetMode: starter.mode,
                          targetWebSearch: webSearch,
                          targetAspectRatio: aspectRatio,
                        });
                      }}
                      className="rounded-xl border border-slate-800/80 bg-[#101725] p-4 transition-colors hover:border-slate-700 hover:bg-[#141d2e]"
                    >
                      <div className="flex items-center justify-between text-xs font-medium text-sky-400">
                        <span>{starter.title}</span>
                        {starter.kind === "image" ? (
                          <ImageIcon className="h-3.5 w-3.5" />
                        ) : null}
                      </div>
                      <p className="mt-1.5 line-clamp-2 sinhala-text text-sm text-slate-300">
                        {starter.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {activeConversation.messages.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  const isLastAssistant =
                    !isUser && idx === activeConversation.messages.length - 1;

                  if (isUser) {
                    return (
                      <div
                        key={msg.id}
                        className="animate-message-in flex justify-end"
                      >
                        <div className="max-w-[85%] rounded-2xl bg-slate-800 px-4 py-3 sm:max-w-[75%]">
                          <div className="mb-1 flex items-center justify-end gap-2 text-[11px] text-slate-400">
                            <span>
                              {msg.kind === "image"
                                ? isSi
                                  ? "රූප ඉල්ලීම"
                                  : "Image prompt"
                                : profile.name || (isSi ? "ඔයා" : "You")}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {formatTime(msg.createdAt)}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap sinhala-text text-[15px] text-slate-100">
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className="animate-message-in flex items-start gap-3"
                    >
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#101725] text-xs font-bold text-sky-400">
                        J
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-semibold text-slate-200">
                            JARVIS AI
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatTime(msg.createdAt)}
                          </span>
                        </div>

                        {msg.isError ? (
                          <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-4 text-sm text-rose-200">
                            <p className="sinhala-text">{msg.content}</p>
                            {msg.retryPayload && (
                              <button
                                type="button"
                                onClick={() => handleRetryErrorMessage(msg)}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-500/30"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>{isSi ? "නැවත උත්සාහ කරන්න" : "Retry"}</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <>
                            <MarkdownRenderer content={msg.content} />

                            {msg.image && (
                              <div className="mt-3 overflow-hidden rounded-xl border border-slate-800 bg-[#101725]">
                                <img
                                  src={msg.image}
                                  alt={msg.imagePrompt || "JARVIS AI generated image"}
                                  className="max-h-[520px] w-full object-contain bg-[#06090f]"
                                />
                                <div className="flex items-center justify-between gap-3 border-t border-slate-800 px-3.5 py-2.5 text-xs text-slate-400">
                                  <span className="truncate">
                                    {msg.imagePrompt || "Generated image"}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadImage(msg.image!, msg.imagePrompt)
                                    }
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 hover:text-white"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>{isSi ? "බාගත කරන්න" : "Download"}</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {msg.sources && msg.sources.length > 0 && (
                              <div className="mt-3 border-t border-slate-800/70 pt-3">
                                <div className="mb-1.5 text-[11px] font-medium text-slate-400">
                                  {isSi ? "මූලාශ්‍ර" : "Sources"}
                                </div>
                                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                                  {msg.sources.map((src) => (
                                    <a
                                      key={src.uri}
                                      href={src.uri}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex max-w-full items-center gap-1 text-xs text-sky-400 transition-colors hover:text-sky-300"
                                    >
                                      <span className="truncate max-w-[260px]">
                                        {src.title}
                                      </span>
                                      <ExternalLink className="h-3 w-3 shrink-0" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500">
                              <button
                                type="button"
                                onClick={() => copyMessage(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 rounded py-1 transition-colors hover:text-slate-200"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    <span className="text-emerald-400">
                                      {isSi ? "පිටපත් කළා" : "Copied"}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>{isSi ? "Copy" : "Copy"}</span>
                                  </>
                                )}
                              </button>
                              {isLastAssistant && !isLoading && (
                                <button
                                  type="button"
                                  onClick={handleRegenerateLast}
                                  className="inline-flex items-center gap-1 rounded py-1 transition-colors hover:text-slate-200"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  <span>
                                    {isSi ? "නැවත සකස් කරන්න" : "Regenerate"}
                                  </span>
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

                {isLoading && (
                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#101725] text-xs font-bold text-sky-400">
                      J
                    </div>
                    <div className="flex items-center gap-2 pt-1.5 text-sm text-slate-400">
                      <span>
                        {loadingKind === "image"
                          ? isSi
                            ? "රූපය නිර්මාණය කරමින්..."
                            : "Generating image..."
                          : isSi
                            ? "සිතමින්..."
                            : "Thinking"}
                      </span>
                      <span className="inline-flex gap-1">
                        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-sky-400" />
                        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-sky-400" />
                        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-sky-400" />
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </main>

        {/* Composer */}
        <footer className="shrink-0 border-t border-slate-800/80 bg-[#090d16] px-4 py-3 sm:px-6">
          <div className="mx-auto max-w-3xl">
            <div className="rounded-2xl border border-slate-800 bg-[#101725] p-3 focus-within:border-slate-700">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={
                  imageMode
                    ? isSi
                      ? "ඔබට සාදාගන්න ඕනේ රූපය විස්තර කරන්න..."
                      : "Describe the image you want to create..."
                    : isSi
                      ? "JARVIS ට පණිවිඩයක් ලියන්න... (සිංහල / Singlish / English)"
                      : "Ask JARVIS anything in Sinhala, Singlish, or English..."
                }
                className="max-h-[180px] w-full resize-none bg-transparent px-1.5 py-1 text-[15px] text-slate-100 placeholder-slate-500 focus:outline-none"
              />

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setImageMode((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      imageMode
                        ? "bg-sky-400/20 text-sky-300"
                        : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{isSi ? "Image" : "Image"}</span>
                  </button>

                  {!imageMode ? (
                    <button
                      type="button"
                      onClick={() => setWebSearch((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        webSearch
                          ? "bg-sky-400/20 text-sky-300"
                          : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>{isSi ? "Web Search" : "Web Search"}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1">
                      {ASPECT_RATIOS.map((ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setAspectRatio(ratio)}
                          className={`rounded px-2 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                            aspectRatio === ratio
                              ? "bg-slate-700 text-white"
                              : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                          }`}
                        >
                          {ratio}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {input.length > 4000 && (
                    <span className="tabular-nums text-[11px] text-slate-400">
                      {input.length}/{imageMode ? 1200 : 6000}
                    </span>
                  )}

                  {isLoading ? (
                    <button
                      type="button"
                      onClick={stopGeneration}
                      className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-600"
                    >
                      {isSi ? "නවත්වන්න" : "Stop"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={!input.trim()}
                      aria-label={imageMode ? "Generate image" : "Send message"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-400 text-slate-950 transition-colors hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-2 text-center text-[11px] text-slate-500">
              {isSi
                ? "AI පිළිතුරු වැරදි විය හැක. වැදගත් තොරතුරු තහවුරු කරන්න · Created by Pulaja Kahandawala"
                : "AI responses may be inaccurate—verify important facts · Created by Pulaja Kahandawala"}
            </div>
          </div>
        </footer>
      </div>

      {/* Profile & Memory Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#101725] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h2 className="text-lg font-semibold text-white">
                {draftLang === "si" ? "මගේ නම සහ මතකය" : "Profile & Memory"}
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {draftLang === "si" ? "Interface භාෂාව" : "Interface language"}
                </label>
                <div className="inline-flex rounded-lg border border-slate-800 bg-[#090d16] p-1">
                  <button
                    type="button"
                    onClick={() => setDraftLang("si")}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      draftLang === "si"
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    සිංහල
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftLang("en")}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      draftLang === "en"
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  {draftLang === "si" ? "ඔයාගේ නම" : "Your name"}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  maxLength={50}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder={draftLang === "si" ? "උදා: කසුන්" : "e.g., Kasun"}
                  className="w-full rounded-lg border border-slate-800 bg-[#090d16] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-memory"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  {draftLang === "si"
                    ? "JARVIS මතක තබාගත යුතු දේ"
                    : "Optional memory instructions"}
                </label>
                <textarea
                  id="profile-memory"
                  rows={4}
                  maxLength={1500}
                  value={draftMemory}
                  onChange={(e) => setDraftMemory(e.target.value)}
                  placeholder={
                    draftLang === "si"
                      ? "උදා: මම Python ඉගෙනගන්නවා, සරල පැහැදිලි කිරීම් දෙන්න."
                      : "e.g., I'm learning Python; prefer short practical examples."
                  }
                  className="w-full resize-none rounded-lg border border-slate-800 bg-[#090d16] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {draftLang === "si"
                    ? "මෙම තොරතුරු සුරැකෙන්නේ ඔබේ browser එකේ පමණයි. Passwords දාන්න එපා."
                    : "Stored only in your browser. Never enter passwords or secrets."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <span className="text-xs text-emerald-400">{saveNotice}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800"
                >
                  {draftLang === "si" ? "අවලංගු" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="rounded-lg bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
                >
                  {draftLang === "si" ? "සුරකින්න" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
