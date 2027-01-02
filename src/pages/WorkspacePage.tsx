import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Brain,
  CalendarClock,
  Check,
  Command,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  FileCode2,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  Keyboard,
  LogIn,
  LogOut,
  Maximize2,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Square,
  Sun,
  Sunrise,
  Sunset,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import siteBackdropDark from "../assets/images/site_backdrop_dark_v3_1798294134897.jpg";
import siteBackdropLight from "../assets/images/site_backdrop_light_1798290941927.jpg";
import { BrandLogo } from "../components/BrandLogo.tsx";
import { CanvasReaderModal } from "../components/CanvasReaderModal.tsx";
import { CommandPalette } from "../components/CommandPalette.tsx";
import { FrostComposerDecor } from "../components/FrostComposerDecor.tsx";
import { MarkdownRenderer } from "../components/MarkdownRenderer.tsx";
import { MemoryDrawer } from "../components/MemoryDrawer.tsx";
import { MiniGameDrawer } from "../components/MiniGameDrawer.tsx";
import { ParticleField } from "../components/ParticleField.tsx";
import { PWAInstallButton } from "../components/PWAInstallButton.tsx";
import { ShortcutsModal } from "../components/ShortcutsModal.tsx";
import { SvgArtworkPreview } from "../components/SvgArtworkPreview.tsx";
import { useAuth } from "../context/AuthContext.tsx";
import { MODE_LABELS, STARTER_PROMPTS } from "../i18n.ts";
import {
  loadCloudUserProfile,
  signInWithGoogle,
  signOutUser,
  syncCloudUserProfile,
} from "../lib/firebase.ts";
import type {
  AppRoute,
  ChatAttachment,
  ChatMessage,
  ChatMode,
  Conversation,
  GroundingSource,
  ImageAspectRatio,
  UserProfile,
} from "../types.ts";
import {
  loadCustomBackdrop,
  subscribeBackdropChange,
  type CustomBackdropRecord,
} from "../utils/backdropPreference.ts";
import {
  TEXT_FILE_ACCEPT,
  formatFileSize,
  isSupportedTextFile,
  readTextFileAttachment,
} from "../utils/files.ts";
import type { TextFileAttachment } from "../utils/files.ts";
import { processImageFile } from "../utils/image.ts";
import {
  fetchLatestEvolution,
  getLastSeenEvolutionDate,
  type EvolutionRecord,
} from "../utils/dailyEvolutionClient.ts";
import { getRankInfo, loadStormRank, saveStormRank } from "../utils/gameRank.ts";
import { fetchAndComposeFreePhoto } from "../utils/freePhoto.ts";
import { getTimeGreetingParts, useCurrentTime } from "../utils/greeting.ts";
import {
  addMemoryItem,
  extractMemoryFactFromPrompt,
  parseMemoryItems,
} from "../utils/memoryHelpers.ts";
import {
  clearAllLocalData,
  createId,
  loadConversations,
  saveConversations,
} from "../utils/storage.ts";

interface WorkspacePageProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onNavigate: (route: AppRoute) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

const ASPECT_RATIOS: ImageAspectRatio[] = ["1:1", "3:4", "4:5", "16:9", "4:3", "9:16"];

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

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function hasSinhalaScript(text: string): boolean {
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (code !== undefined && code >= 0x0d80 && code <= 0x0dff) return true;
  }
  return false;
}

function getDateBucket(ts: number, isSi: boolean): string {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const oneDay = 86_400_000;
  if (ts >= startOfToday) return isSi ? "අද" : "Today";
  if (ts >= startOfToday - oneDay) return isSi ? "ඊයේ" : "Yesterday";
  if (ts >= startOfToday - 7 * oneDay)
    return isSi ? "පසුගිය දින 7" : "Previous 7 days";
  return isSi ? "පැරණි" : "Older";
}

interface SlashCommand {
  cmd: string;
  label: string;
  description: string;
}

function getSlashCommands(isSi: boolean): SlashCommand[] {
  return [
    {
      cmd: "/coding",
      label: "Coding mode",
      description: isSi ? "Code ලියන්න සහ debug කරන්න" : "Write & debug code",
    },
    {
      cmd: "/study",
      label: "Study mode",
      description: isSi ? "පියවරෙන් පියවර පාඩම් කියාදෙන්න" : "Step-by-step tutor",
    },
    {
      cmd: "/writing",
      label: "Writing mode",
      description: isSi ? "රචනා, email සහ translation" : "Draft, edit & translate",
    },
    {
      cmd: "/ideas",
      label: "Ideas mode",
      description: isSi ? "අලුත් අදහස් සහ brainstorm" : "Brainstorm creative ideas",
    },
    {
      cmd: "/chat",
      label: "General chat",
      description: isSi ? "සාමාන්‍ය කතාබහ" : "Balanced everyday assistant",
    },
    {
      cmd: "/search",
      label: "Toggle Web Search",
      description: isSi ? "සජීවී Google Search ON/OFF" : "Toggle live search grounding",
    },
    {
      cmd: "/image",
      label: "Image prompt mode",
      description: isSi ? "රූප සෑදීමේ mode එක" : "Switch composer to image generation",
    },
    {
      cmd: "/new",
      label: "New chat",
      description: isSi ? "අලුත් කතාබහක් අරඹන්න" : "Start a fresh conversation",
    },
  ];
}

export function WorkspacePage({
  profile,
  onUpdateProfile,
  onNavigate,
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
  const [depth, setDepth] = useState<"fast" | "deep">("fast");
  const [imageMode, setImageMode] = useState(false);
  const [imageFormat, setImageFormat] = useState<"free_photo" | "svg" | "raster">("free_photo");
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>("3:4");
  const [responseLength, setResponseLength] = useState<
    "short" | "balanced" | "detailed"
  >("balanced");
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [copiedChat, setCopiedChat] = useState(false);
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [textFile, setTextFile] = useState<TextFileAttachment | null>(null);
  const [composerNotice, setComposerNotice] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingKind, setLoadingKind] = useState<"chat" | "image">("chat");
  const [isListening, setIsListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tempChatMode, setTempChatMode] = useState(false);
  const [frostEnabled, setFrostEnabled] = useState(true);
  const [arcadeOpen, setArcadeOpen] = useState(false);
  const [arcadeGame, setArcadeGame] = useState<"snake" | "tictactoe" | "catcher">("snake");
  const [canvasMsg, setCanvasMsg] = useState<{ title: string; content: string } | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [lightbox, setLightbox] = useState<{
    src: string;
    caption?: string;
    canDownload?: boolean;
  } | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [customBackdrop, setCustomBackdrop] = useState<CustomBackdropRecord | null>(() =>
    loadCustomBackdrop()
  );

  const { user, isCreator } = useAuth();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLElement>(null);
  const isNearBottomRef = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const isSi = profile.uiLang === "si";
  const isDark = profile.theme === "dark";
  const stormRank = useMemo(() => loadStormRank(), [arcadeOpen]);
  const stormTier = getRankInfo(stormRank.xp).tier;
  const memoryCount = useMemo(() => parseMemoryItems(profile.memory).length, [profile.memory]);
  const greetingName =
    profile.name || (isCreator ? (isSi ? "පුලජ" : "Pulaja") : "");
  const currentTime = useCurrentTime();
  const timeGreeting = getTimeGreetingParts(isSi, greetingName, currentTime);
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
  const [hasNewEvolution, setHasNewEvolution] = useState(false);
  const [latestBrief, setLatestBrief] = useState<EvolutionRecord | null>(null);

  useEffect(() => {
    return subscribeBackdropChange((rec) => setCustomBackdrop(rec));
  }, []);

  const persistMemoryChange = (nextMemory: string) => {
    const nextProfile = { ...profile, memory: nextMemory.slice(0, 1500) };
    onUpdateProfile(nextProfile);
    if (user) {
      void syncCloudUserProfile(user.uid, {
        displayName: nextProfile.name || (isCreator ? "Pulaja Kahandawala" : ""),
        memory: nextProfile.memory,
        uiLang: nextProfile.uiLang,
        theme: nextProfile.theme,
        rank: loadStormRank(),
      }).catch(() => {
        // Keep local memory even when offline.
      });
    }
  };

  const handleSidebarGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      const signedIn = await signInWithGoogle();
      const cloud = await loadCloudUserProfile(signedIn.uid);
      const localRank = loadStormRank();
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
        const mergedMemory = cloud.memory || profile.memory;
        onUpdateProfile({
          ...profile,
          name: profile.name || cloud.displayName || signedIn.displayName?.split(" ")[0] || "",
          memory: mergedMemory,
        });
      } else {
        await syncCloudUserProfile(signedIn.uid, {
          displayName: profile.name || signedIn.displayName || "",
          memory: profile.memory,
          uiLang: profile.uiLang,
          theme: profile.theme,
          rank: localRank,
        });
      }
      setComposerNotice(
        isSi
          ? "Google ගිණුම සාර්ථකව සම්බන්ධ කළා!"
          : "Signed in with Google and synced your memory."
      );
      window.setTimeout(() => setComposerNotice(""), 3200);
    } catch {
      setComposerNotice(
        isSi ? "Google Sign-In අවලංගු කළා." : "Google Sign-In was cancelled."
      );
      window.setTimeout(() => setComposerNotice(""), 2800);
    } finally {
      setAuthBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    void fetchLatestEvolution().then((res) => {
      if (!active || !res?.latest?.dateKey) return;
      const seen = getLastSeenEvolutionDate();
      setHasNewEvolution(res.latest.dateKey > seen);
      setLatestBrief(res.latest);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveConversations(conversations.filter((c) => !c.isTemporary));
  }, [conversations]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Global keyboard shortcuts (Ctrl/Cmd+K, Alt+N, Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setActiveId(null);
        setInput("");
        setAttachment(null);
        setTextFile(null);
        setImageMode(false);
        textareaRef.current?.focus();
        return;
      }
      if (e.key === "Escape") {
        setLightbox(null);
        setEditingMsgId(null);
        setRenamingId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  useEffect(() => {
    if (activeConversation) {
      setMode(activeConversation.mode);
    }
    isNearBottomRef.current = true;
    setShowScrollDown(false);
    setEditingMsgId(null);
  }, [activeConversation?.id]);

  const lastMessageContentLen =
    activeConversation?.messages[activeConversation.messages.length - 1]?.content
      ?.length ?? 0;

  useEffect(() => {
    if (isNearBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({
        behavior: isLoading ? "auto" : "smooth",
      });
    }
  }, [activeConversation?.messages.length, lastMessageContentLen, isLoading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const showNotice = (msg: string) => {
    setComposerNotice(msg);
    setTimeout(() => {
      setComposerNotice((current) => (current === msg ? "" : current));
    }, 3500);
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? conversations
      : conversations.filter(
          (conv) =>
            conv.title.toLowerCase().includes(q) ||
            conv.messages.some((m) => m.content.toLowerCase().includes(q))
        );
    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }, [conversations, searchQuery]);

  const groupedConversations = useMemo(() => {
    const groups: Array<{ label: string; items: Conversation[] }> = [];
    const byLabel = new Map<string, Conversation[]>();
    for (const conv of filteredConversations) {
      const label = conv.pinned
        ? isSi
          ? "Pin කළ කතාබහ"
          : "Pinned"
        : getDateBucket(conv.updatedAt || conv.createdAt, isSi);
      let bucket = byLabel.get(label);
      if (!bucket) {
        bucket = [];
        byLabel.set(label, bucket);
        groups.push({ label, items: bucket });
      }
      bucket.push(conv);
    }
    return groups;
  }, [filteredConversations, isSi]);

  const slashMatches = useMemo(() => {
    const trimmed = input.trimStart();
    if (!trimmed.startsWith("/") || trimmed.includes(" ") || trimmed.includes("\n")) {
      return [];
    }
    const q = trimmed.toLowerCase();
    return getSlashCommands(isSi).filter((c) => c.cmd.startsWith(q));
  }, [input, isSi]);

  const toggleTheme = () => {
    onUpdateProfile({ ...profile, theme: isDark ? "light" : "dark" });
  };

  const toggleLang = () => {
    onUpdateProfile({ ...profile, uiLang: isSi ? "en" : "si" });
  };

  const togglePinConversation = (id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c))
    );
  };

  const handleScrollMessages = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance < 120;
    isNearBottomRef.current = nearBottom;
    setShowScrollDown(!nearBottom && distance > 200);
  };

  const scrollToBottom = () => {
    isNearBottomRef.current = true;
    setShowScrollDown(false);
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const startNewChat = () => {
    setActiveId(null);
    setInput("");
    setAttachment(null);
    setTextFile(null);
    setSidebarOpen(false);
    setImageMode(false);
    setEditingMsgId(null);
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

  const startRename = (conv: Conversation) => {
    setRenamingId(conv.id);
    setRenameDraft(conv.title);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const nextTitle = renameDraft.trim().slice(0, 60);
    if (nextTitle) {
      setConversations((prev) =>
        prev.map((c) => (c.id === renamingId ? { ...c, title: nextTitle } : c))
      );
    }
    setRenamingId(null);
    setRenameDraft("");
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
      if (msg.attachment) lines.push(`[Attached image: ${msg.attachment.name}]`);
      if (msg.content) lines.push(msg.content);
      if (msg.image) lines.push(`[Generated image: ${msg.imagePrompt || ""}]`);
      if (msg.sources?.length) {
        lines.push("", "Web Search Sources:");
        for (const s of msg.sources) lines.push(`- ${s.title}: ${s.uri}`);
      }
      lines.push("");
    }
    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jarvis-chat-${activeConversation.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyFullChat = async () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    const lines = [`# ${activeConversation.title}`, ""];
    for (const msg of activeConversation.messages) {
      const who = msg.role === "user" ? profile.name || "User" : "JARVIS AI";
      lines.push(`**${who}:**`, msg.content || "", "");
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n").trim());
      setCopiedChat(true);
      setTimeout(() => setCopiedChat(false), 1800);
    } catch {
      showNotice(isSi ? "Copy කළ නොහැක." : "Could not copy conversation.");
    }
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}/`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "JARVIS AI",
          text: isSi
            ? "සිංහල සහ English AI සහායක — JARVIS AI!"
            : "Try JARVIS AI — Sinhala & English AI assistant.",
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled native share or fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showNotice(
        isSi
          ? "Link එක copy වුණා! දැන් යාළුවන්ට paste කරලා යවන්න."
          : "Link copied! Paste it to share with friends."
      );
    } catch {
      showNotice(shareUrl);
    }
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

  const toggleSpeakMessage = (id: string, text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showNotice(
        isSi
          ? "මෙම browser එකේ කියවීමේ (Read aloud) පහසුකම නැහැ."
          : "Read aloud is not supported in this browser."
      );
      return;
    }

    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleaned = text
      .replace(/```[\s\S]*?```/g, " code block ")
      .replace(/[`*_#>-]/g, " ")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = hasSinhalaScript(cleaned) ? "si-LK" : "en-US";
    utterance.rate = 0.98;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showNotice(
        isSi
          ? "මෙම browser එකේ voice typing නැහැ (Chrome භාවිත කරන්න)."
          : "Voice input isn't supported here — try Chrome or Edge."
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = isSi ? "si-LK" : "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        showNotice(
          isSi
            ? "Microphone අවසරය පරීක්ෂා කර නැවත උත්සාහ කරන්න."
            : "Please allow microphone access and try again."
        );
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      showNotice(
        isSi ? "Voice input ආරම්භ කළ නොහැක." : "Could not start voice input."
      );
    }
  };

  const handleAnyFile = async (file: File) => {
    if (file.type.startsWith("image/")) {
      try {
        const processed = await processImageFile(file);
        setImageMode(false);
        setTextFile(null);
        setAttachment(processed);
      } catch (err) {
        showNotice(
          err instanceof Error
            ? err.message
            : isSi
              ? "රූපය කියවිය නොහැක."
              : "Could not load image."
        );
      }
      return;
    }
    if (isSupportedTextFile(file)) {
      try {
        const doc = await readTextFileAttachment(file);
        setImageMode(false);
        setAttachment(null);
        setTextFile(doc);
        if (doc.truncated) {
          showNotice(
            isSi
              ? "විශාල ගොනුවේ මුල් අකුරු 4800 පමණක් අමුණා ඇත."
              : "Large file truncated to first 4,800 characters."
          );
        }
      } catch (err) {
        showNotice(
          err instanceof Error
            ? err.message
            : isSi
              ? "ගොනුව කියවිය නොහැක."
              : "Could not read file."
        );
      }
      return;
    }
    showNotice(
      isSi
        ? "JPEG/PNG/WebP රූප හෝ code/text ගොනු (.txt, .py, .js, .md...) පමණක් පිළිගනී."
        : "Supported files: images (JPEG/PNG/WebP/GIF) or code/text files."
    );
  };

  const downloadImage = (dataUrl: string, prompt?: string) => {
    const a = document.createElement("a");
    a.href = dataUrl;
    const slug = (prompt || "jarvis-image")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    const ext = dataUrl.startsWith("data:image/svg+xml") ? "svg" : "png";
    a.download = `${slug || "jarvis-image"}.${ext}`;
    a.click();
  };

  const downloadImageAsPng = (dataUrl: string, prompt?: string) => {
    if (!dataUrl.startsWith("data:image/svg+xml")) {
      downloadImage(dataUrl, prompt);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const baseW = img.naturalWidth || 1024;
      const baseH = img.naturalHeight || 1024;
      const scale = Math.min(2, 2560 / Math.max(baseW, baseH));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(baseW * scale));
      canvas.height = Math.max(1, Math.round(baseH * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#070b14";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const slug = (prompt || "jarvis-artwork")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 32);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `${slug || "jarvis-artwork"}-2x.png`;
      a.click();
    };
    img.src = dataUrl;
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
    targetImageFormat?: "raster" | "svg" | "free_photo";
    targetAttachment?: ChatAttachment | null;
    targetTextFile?: TextFileAttachment | null;
    skipAddingUserMessage?: boolean;
    conversationIdOverride?: string;
    historyOverride?: ChatMessage[];
  }) => {
    const trimmed = options.prompt.trim();
    const attached = options.targetAttachment || null;
    const attachedDoc = options.targetTextFile || null;
    if ((!trimmed && !attached && !attachedDoc) || isLoading) return;

    if (
      options.kind === "chat" &&
      /\b(snake|tic[\s-]?tac[\s-]?toe|star\s*catch|play\s+a?\s*game|mini\s*game)\b|ගේම්|සෙල්ලම්|sellam/i.test(
        trimmed,
      )
    ) {
      if (/snake/i.test(trimmed)) {
        setArcadeGame("snake");
      } else if (/star\s*catch|catcher/i.test(trimmed)) {
        setArcadeGame("catcher");
      } else {
        setArcadeGame("tictactoe");
      }
      setArcadeOpen(true);
    }

    const displayPrompt =
      trimmed ||
      (attachedDoc
        ? isSi
          ? `${attachedDoc.name} ගොනුව පරීක්ෂා කර පැහැදිලි කරන්න.`
          : `Analyze and explain ${attachedDoc.name}.`
        : isSi
          ? "මෙම රූපය පැහැදිලි කරන්න."
          : "Explain what is in this image.");

    const lengthHint =
      options.kind === "chat" && responseLength === "short"
        ? "\n\n[Instruction: Keep your answer concise (2-5 short sentences or tight bullet points).]"
        : options.kind === "chat" && responseLength === "detailed"
          ? "\n\n[Instruction: Provide a thorough, well-structured explanation with clear examples and key takeaways.]"
          : "";

    const apiPrompt = (
      attachedDoc
        ? `${displayPrompt}\n\nFile: ${attachedDoc.name}\n\`\`\`${attachedDoc.extension}\n${attachedDoc.content}\n\`\`\``
        : displayPrompt
    )
      .concat(lengthHint)
      .slice(0, 6000);

    const now = Date.now();
    let convId = options.conversationIdOverride || activeId;
    let priorMessages: ChatMessage[] = [];

    if (!convId) {
      convId = createId();
      const newConv: Conversation = {
        id: convId,
        title: displayPrompt.slice(0, 42),
        mode: options.targetMode,
        isTemporary: tempChatMode || undefined,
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
        content: displayPrompt,
        createdAt: now,
        mode: options.targetMode,
        kind: options.kind,
        attachment: attached
          ? {
              name: attached.name,
              mimeType: attached.mimeType,
              previewUrl: attached.previewUrl,
            }
          : undefined,
        textFile: attachedDoc
          ? {
              name: attachedDoc.name,
              size: attachedDoc.size,
              extension: attachedDoc.extension,
            }
          : undefined,
      };
      const nextConvId = convId;
      setConversations((prev) => {
        const updated = prev.map((c) =>
          c.id === nextConvId
            ? {
                ...c,
                mode: options.targetMode,
                title:
                  c.messages.length === 0 ? displayPrompt.slice(0, 42) : c.title,
                messages: [...c.messages, userMsg],
                updatedAt: now,
              }
            : c
        );
        return updated.sort((a, b) => b.updatedAt - a.updatedAt);
      });
    }

    setInput("");
    setAttachment(null);
    setTextFile(null);
    isNearBottomRef.current = true;
    setShowScrollDown(false);
    setIsLoading(true);
    setLoadingKind(options.kind);

    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const timeoutMs = options.kind === "image" ? 120_000 : 95_000;
    const timeoutTimer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      if (options.kind === "image") {
        const res = await fetch("/api/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: displayPrompt,
            aspect_ratio: options.targetAspectRatio,
            format: options.targetImageFormat || "free_photo",
            lang: profile.uiLang,
          }),
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          mode?: "free_photo";
          photoUrl?: string;
          width?: number;
          height?: number;
          seed?: number;
          enhancedPrompt?: string;
          overlayTitle?: string;
          overlaySubtitle?: string;
          image?: string;
          text?: string;
          detail?: string;
        };
        if (!res.ok) {
          throw new Error(
            data.detail ||
              (isSi
                ? "රූපය සෑදිය නොහැක."
                : "Unable to generate image right now.")
          );
        }
        let finalImage = data.image || "";
        if (data.mode === "free_photo" && (data.enhancedPrompt || data.photoUrl)) {
          const composed = await fetchAndComposeFreePhoto({
            photoUrl: data.photoUrl,
            enhancedPrompt: data.enhancedPrompt || displayPrompt,
            width: data.width,
            height: data.height,
            seed: data.seed,
            overlayTitle: data.overlayTitle,
            overlaySubtitle: data.overlaySubtitle,
            isSi,
            signal: controller.signal,
          });
          finalImage = composed.imageDataUrl;
        }
        if (!finalImage) {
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
          content:
            data.text ||
            (isSi ? "ඔයාගේ රූපය සූදානම්!" : "Your image is ready."),
          image: finalImage,
          imagePrompt: displayPrompt,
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

        const extractedFact = extractMemoryFactFromPrompt(displayPrompt);
        let liveMemoryText = profile.memory;
        if (extractedFact && !tempChatMode) {
          const addedRes = addMemoryItem(profile.memory, extractedFact);
          if (addedRes.added) {
            liveMemoryText = addedRes.nextMemory;
            persistMemoryChange(addedRes.nextMemory);
            setComposerNotice(
              isSi
                ? `මතකයේ සුරැකුවා: ${addedRes.cleanFact}`
                : `Saved to Memory: ${addedRes.cleanFact}`
            );
            window.setTimeout(() => setComposerNotice(""), 3600);
          }
        }

        const creatorPrefix = isCreator
          ? "The signed-in user is Pulaja Kahandawala, the verified creator of this JARVIS AI application. Address him warmly and respectfully as Pulaja. "
          : "";
        const memoryPayload =
          creatorPrefix +
          (greetingName ? `User name: ${greetingName}. ` : "") +
          liveMemoryText;

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: apiPrompt,
            history: apiHistory,
            memory: memoryPayload.slice(0, 1500),
            mode: options.targetMode,
            depth,
            web_search: options.targetWebSearch,
            stream: true,
            lang: profile.uiLang,
            attachment: attached
              ? { mimeType: attached.mimeType, data: attached.data }
              : undefined,
          }),
          signal: controller.signal,
        });

        const contentType = res.headers.get("content-type") || "";
        if (!res.ok || !contentType.includes("text/event-stream") || !res.body) {
          const data = (await res.json()) as {
            answer?: string;
            sources?: GroundingSource[];
            model?: string;
            detail?: string;
          };
          if (!res.ok || !data.answer) {
            throw new Error(
              data.detail ||
                (isSi ? "පිළිතුර ලබා ගැනීමේ දෝෂයක්." : "Request failed.")
            );
          }
          const botMsg: ChatMessage = {
            id: createId(),
            role: "assistant",
            content: data.answer,
            sources: Array.isArray(data.sources) ? data.sources : [],
            modelLabel: data.model,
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
        } else {
          const targetId = convId;
          const botMsgId = createId();
          let streamedText = "";
          let inserted = false;
          let streamSources: GroundingSource[] = [];
          let streamError: string | null = null;

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          const upsertBotMessage = (
            content: string,
            sources?: GroundingSource[],
            modelLabel?: string
          ) => {
            if (!inserted) {
              inserted = true;
              const initialMsg: ChatMessage = {
                id: botMsgId,
                role: "assistant",
                content,
                sources: sources || [],
                modelLabel,
                kind: "chat",
                mode: options.targetMode,
                createdAt: Date.now(),
              };
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === targetId
                    ? {
                        ...c,
                        messages: [...c.messages, initialMsg],
                        updatedAt: Date.now(),
                      }
                    : c
                )
              );
            } else {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === targetId
                    ? {
                        ...c,
                        updatedAt: Date.now(),
                        messages: c.messages.map((m) =>
                          m.id === botMsgId
                            ? {
                                ...m,
                                content,
                                sources: sources ?? m.sources,
                                modelLabel: modelLabel ?? m.modelLabel,
                              }
                            : m
                        ),
                      }
                    : c
                )
              );
            }
          };

          const processSseLine = (rawLine: string) => {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) return;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) return;
            try {
              const evt = JSON.parse(jsonStr) as {
                delta?: string;
                done?: boolean;
                error?: string;
                model?: string;
                sources?: GroundingSource[];
              };
              if (evt.error) {
                streamError = evt.error;
                return;
              }
              if (evt.delta) {
                streamedText += evt.delta;
                upsertBotMessage(streamedText);
              }
              if (evt.done) {
                streamSources = Array.isArray(evt.sources) ? evt.sources : [];
                upsertBotMessage(streamedText, streamSources, evt.model);
              }
            } catch {
              // Ignore malformed SSE line
            }
          };

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const rawLine of lines) {
              processSseLine(rawLine);
              if (streamError) break;
            }
            if (streamError) break;
          }
          buffer += decoder.decode();
          if (!streamError && buffer.trim()) {
            processSseLine(buffer);
          }

          if (streamError && !streamedText) {
            throw new Error(streamError);
          }
          if (!streamedText) {
            throw new Error(
              isSi
                ? "JARVIS වෙතින් පිළිතුරක් ලැබුණේ නැහැ."
                : "Empty response from AI."
            );
          }
        }
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError" && !timedOut) return;
      const message = timedOut
        ? isSi
          ? "AI පිළිතුර ලැබීමට වැඩි වේලාවක් ගත වුණා. නැවත උත්සාහ කරන්න."
          : "The request timed out. Please try again."
        : err instanceof Error
          ? err.message
          : isSi
            ? "දෝෂයක් ඇති වුණා."
            : "Unexpected error.";
      const errMsg: ChatMessage = {
        id: createId(),
        role: "assistant",
        content: message,
        isError: true,
        kind: options.kind,
        createdAt: Date.now(),
        retryPayload: {
          prompt: displayPrompt,
          kind: options.kind,
          mode: options.targetMode,
          webSearch: options.targetWebSearch,
          aspectRatio: options.targetAspectRatio,
          imageFormat: options.targetImageFormat,
          attachment: attached || undefined,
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
      window.clearTimeout(timeoutTimer);
      abortRef.current = null;
      setIsLoading(false);
    }
  };

  const applySlashCommand = (cmd: string) => {
    setInput("");
    switch (cmd) {
      case "/coding":
      case "/study":
      case "/writing":
      case "/ideas":
      case "/chat":
        setMode(cmd.slice(1) as ChatMode);
        setImageMode(false);
        break;
      case "/search":
        setWebSearch((v) => !v);
        setImageMode(false);
        break;
      case "/image":
        setImageMode(true);
        break;
      case "/new":
        startNewChat();
        break;
      default:
        break;
    }
    textareaRef.current?.focus();
  };

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (trimmed.startsWith("/") && !trimmed.includes(" ") && !trimmed.includes("\n")) {
      const match = getSlashCommands(isSi).find(
        (c) => c.cmd === trimmed.toLowerCase()
      );
      if (match) {
        applySlashCommand(match.cmd);
        return;
      }
    }
    void sendPrompt({
      prompt: input,
      kind: imageMode ? "image" : "chat",
      targetMode: mode,
      targetWebSearch: webSearch,
      targetAspectRatio: aspectRatio,
      targetImageFormat: imageMode ? imageFormat : undefined,
      targetAttachment: imageMode ? null : attachment,
      targetTextFile: imageMode ? null : textFile,
    });
  };

  const handleSaveUserEdit = (msgId: string) => {
    if (!activeConversation || isLoading) return;
    const nextPrompt = editDraft.trim();
    if (!nextPrompt) return;
    const idx = activeConversation.messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;
    const original = activeConversation.messages[idx];
    const historyBefore = activeConversation.messages.slice(0, idx);
    const updatedUserMsg: ChatMessage = {
      ...original,
      content: nextPrompt,
      createdAt: Date.now(),
    };
    const nextMessages = [...historyBefore, updatedUserMsg];
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              title: idx === 0 ? nextPrompt.slice(0, 42) : c.title,
              messages: nextMessages,
              updatedAt: Date.now(),
            }
          : c
      )
    );
    setEditingMsgId(null);
    setEditDraft("");
    void sendPrompt({
      prompt: nextPrompt,
      kind: original.kind || "chat",
      targetMode: original.mode || mode,
      targetWebSearch: webSearch,
      targetAspectRatio: aspectRatio,
      skipAddingUserMessage: true,
      conversationIdOverride: activeConversation.id,
      historyOverride: historyBefore,
    });
  };

  const handleRefine = (promptText: string) => {
    if (isLoading) return;
    void sendPrompt({
      prompt: promptText,
      kind: "chat",
      targetMode: mode,
      targetWebSearch: false,
      targetAspectRatio: aspectRatio,
    });
  };

  const handleRetryErrorMessage = (
    errorMsg: ChatMessage,
    formatOverride?: "raster" | "svg" | "free_photo"
  ) => {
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
      targetImageFormat: formatOverride || errorMsg.retryPayload.imageFormat,
      targetAttachment: errorMsg.retryPayload.attachment || null,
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
    <div
      className="relative isolate flex h-screen overflow-hidden text-slate-900 dark:text-slate-100"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes("Files")) {
          e.preventDefault();
          if (!isDragging) setIsDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) void handleAnyFile(file);
      }}
    >
      {/* Full-bleed atmospheric architectural backdrop with WCAG AA scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-slate-50 dark:bg-[#060911]"
      >
        {customBackdrop ? (
          <img
            src={customBackdrop.dataUrl}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-85"
          />
        ) : (
          <>
            <img
              src={siteBackdropLight}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
              className="block h-full w-full object-cover opacity-90 dark:hidden"
            />
            <img
              src={siteBackdropDark}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
              className="hidden h-full w-full object-cover opacity-95 dark:block"
            />
          </>
        )}
        <div
          className={`absolute inset-0 ${
            customBackdrop
              ? "bg-white/64 dark:bg-[#060911]/68"
              : "bg-white/58 dark:bg-[#060911]/60"
          }`}
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={`image/jpeg,image/png,image/webp,image/gif,${TEXT_FILE_ACCEPT}`}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleAnyFile(file);
          e.target.value = "";
        }}
      />

      {isDragging && (
        <div
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-sky-950/60 backdrop-blur-sm"
        >
          <div className="rounded-2xl border-2 border-dashed border-sky-400 bg-[#0d1322]/95 px-10 py-8 text-center text-white">
            <FileCode2 className="mx-auto h-9 w-9 text-sky-400" />
            <div className="mt-3 text-base font-semibold">
              {isSi
                ? "රූපයක් හෝ Code/Text ගොනුවක් මෙහි Drop කරන්න"
                : "Drop an image or code/text file here"}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              JPEG, PNG, WebP, GIF, .txt, .md, .py, .js, .ts, .html, .json, .csv
            </div>
          </div>
        </div>
      )}

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[278px] shrink-0 flex-col border-r border-slate-200/75 bg-white/80 backdrop-blur-xl transition-all duration-200 dark:border-slate-800/75 dark:bg-[#080d18]/80 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${sidebarCollapsed ? "lg:hidden" : "lg:static lg:translate-x-0"}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200/75 px-4 dark:border-slate-800/75">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-950 transition-colors hover:text-sky-600 dark:text-white dark:hover:text-sky-400"
          >
            <BrandLogo size={24} />
            <span>JARVIS AI</span>
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title={isSi ? "Sidebar වහන්න" : "Collapse sidebar"}
              className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:inline-flex dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={startNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
          >
            <Plus className="h-4 w-4" />
            <span>{isSi ? "අලුත් කතාබහ" : "New Chat"}</span>
          </button>

          {conversations.length > 0 && (
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isSi ? "කතාබහ සොයන්න..." : "Search chats..."}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-8 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#070b14] dark:text-slate-200 dark:placeholder-slate-500"
              />
            </div>
          )}
        </div>

        {/* Conversation List (Pinned + Date Grouped) */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {groupedConversations.length === 0 ? (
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
            <div className="space-y-4">
              {groupedConversations.map((group) => (
                <div key={group.label}>
                  <div className="mb-1 px-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                    {group.label}
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map((conv) => {
                      const isActive = conv.id === activeId;
                      const isRenaming = renamingId === conv.id;

                      if (isRenaming) {
                        return (
                          <div
                            key={conv.id}
                            className="flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 dark:bg-slate-800"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={renameDraft}
                              maxLength={60}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") commitRename();
                                if (e.key === "Escape") setRenamingId(null);
                              }}
                              onBlur={commitRename}
                              className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 focus:outline-none dark:text-white"
                            />
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                commitRename();
                              }}
                              aria-label="Save chat title"
                              className="rounded p-1 text-emerald-600 hover:bg-slate-200 dark:text-emerald-400 dark:hover:bg-slate-700"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={conv.id}
                          className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 transition-colors ${
                            isActive
                              ? "bg-sky-50 text-sky-900 dark:bg-slate-800/90 dark:text-white"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200"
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
                            {conv.pinned ? (
                              <Pin className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                            ) : (
                              <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                            )}
                            <span className="truncate">{conv.title}</span>
                          </button>
                          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                togglePinConversation(conv.id);
                              }}
                              aria-label={conv.pinned ? "Unpin chat" : "Pin chat"}
                              title={conv.pinned ? "Unpin" : "Pin"}
                              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-sky-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-sky-300"
                            >
                              {conv.pinned ? (
                                <PinOff className="h-3 w-3" />
                              ) : (
                                <Pin className="h-3 w-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startRename(conv);
                              }}
                              aria-label="Rename conversation"
                              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-800 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteConversation(conv.id);
                              }}
                              aria-label="Delete conversation"
                              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-rose-300"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Navigation & Profile Footer */}
        <div className="space-y-1 border-t border-slate-200 p-3 text-xs dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => onNavigate("games")}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Gamepad2 className="h-4 w-4 shrink-0 text-cyan-500 dark:text-cyan-400" />
              <span className="truncate">JARVIS Games</span>
            </span>
            <span className="shrink-0 text-[10px] font-medium tabular-nums text-slate-500 dark:text-cyan-300/80">
              {stormTier.label}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("updates")}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <CalendarClock className="h-4 w-4 shrink-0 text-sky-500 dark:text-sky-400" />
              <span className="truncate">{isSi ? "දෛනික Updates" : "Daily Updates"}</span>
            </span>
            {hasNewEvolution && (
              <span
                aria-label="New daily update available"
                className="h-2 w-2 shrink-0 rounded-full bg-amber-400"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate("images")}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <ImageIcon className="h-4 w-4 text-slate-400" />
            <span>{isSi ? "Image Generator" : "Image Generator"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              setMemoryOpen(true);
            }}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-slate-700 transition-colors hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Brain className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <span className="truncate">{isSi ? "JARVIS මතකය" : "Memory"}</span>
            </span>
            {memoryCount > 0 && (
              <span className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                {memoryCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate("settings")}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-700 transition-colors hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white"
          >
            <Settings className="h-4 w-4 text-slate-400" />
            <span className="truncate">
              {isSi ? "සැකසුම්" : "Settings"}
            </span>
          </button>

          {/* Compact Verified Account Card */}
          <div className="my-1 rounded-xl border border-slate-200/80 bg-white/65 px-3 py-2.5 dark:border-slate-800/80 dark:bg-[#0d1424]/70">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 truncate text-xs font-semibold text-slate-950 dark:text-white">
                    {isCreator && (
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                    )}
                    <span className="truncate">
                      {isCreator ? "Pulaja Kahandawala" : user.displayName || user.email}
                    </span>
                  </div>
                  <div
                    className={`truncate text-[10px] font-medium ${
                      isCreator
                        ? "text-sky-700 dark:text-sky-300"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {isCreator
                      ? isSi
                        ? "නිර්මාතෘ · Cloud Sync"
                        : "Owner · Cloud Sync"
                      : isSi
                        ? "Cloud Sync සක්‍රීයයි"
                        : "Cloud Synced"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  aria-label="Sign out"
                  title={isSi ? "ඉවත් වන්න" : "Sign out"}
                  className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleSidebarGoogleSignIn()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>
                  {authBusy ? "..." : isSi ? "පිවිසෙන්න" : "Sign in"}
                </span>
              </button>
            )}
          </div>

          {conversations.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
              <span>{isSi ? "සියලු කතාබහ මකන්න" : "Clear all chats"}</span>
            </button>
          )}

          {confirmClearAll && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-2.5 dark:border-rose-500/30 dark:bg-rose-950/30">
              <div className="mb-2 text-[11px] text-rose-800 dark:text-rose-200">
                {isSi ? "සියල්ල මකන්නද?" : "Delete all local chats?"}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="flex-1 rounded bg-rose-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-500"
                >
                  {isSi ? "මකන්න" : "Delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="flex-1 rounded bg-slate-200 px-2 py-1 text-[11px] text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {isSi ? "අවලංගු" : "Cancel"}
                </button>
              </div>
            </div>
          )}

          <div className="py-1">
            <PWAInstallButton uiLang={profile.uiLang} variant="sidebar" />
          </div>

          <button
            type="button"
            onClick={() => onNavigate("download")}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-sky-300"
          >
            <Download className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <span>{isSi ? "Install & Devices" : "Install options"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <Keyboard className="h-4 w-4 text-slate-400" />
            <span>{isSi ? "Keyboard Shortcuts" : "Keyboard shortcuts"}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isSi ? "වෙබ් අඩවියේ විස්තර" : "About & overview"}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/75 bg-white/74 px-4 backdrop-blur-xl sm:px-6 dark:border-slate-800/75 dark:bg-[#080d18]/74">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Open sidebar"
                title={isSi ? "Sidebar පෙන්වන්න" : "Show sidebar"}
                className="hidden rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:inline-flex dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 truncate text-sm font-semibold text-slate-950 dark:text-white">
                <span className="truncate">
                  {activeConversation
                    ? activeConversation.title
                    : tempChatMode
                      ? isSi
                        ? "Temporary Chat (Private)"
                        : "Temporary Chat"
                      : isSi
                        ? "අලුත් කතාබහ"
                        : "New conversation"}
                </span>
                {(tempChatMode || activeConversation?.isTemporary) && (
                  <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                    {isSi ? "Private" : "Not saved"}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as ChatMode)}
              aria-label="Assistant mode"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none sm:text-sm dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-200"
            >
              {(Object.keys(MODE_LABELS[profile.uiLang]) as ChatMode[]).map(
                (m) => (
                  <option key={m} value={m}>
                    {MODE_LABELS[profile.uiLang][m].label}
                  </option>
                )
              )}
            </select>

            <button
              type="button"
              onClick={() => {
                const next = !tempChatMode;
                setTempChatMode(next);
                if (next) setActiveId(null);
              }}
              aria-label="Toggle temporary private chat"
              title={
                isSi
                  ? "Temporary Chat (History save නොවේ)"
                  : "Temporary Chat (not saved to history)"
              }
              className={`rounded-lg border p-2 transition-colors ${
                tempChatMode
                  ? "border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-300"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              }`}
            >
              <EyeOff className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setArcadeOpen((v) => !v)}
              aria-label="Open JARVIS Arcade mini-games"
              title={isSi ? "JARVIS Arcade (ගේම් ගහන්න)" : "JARVIS Arcade Mini-Games"}
              className={`inline-flex rounded-lg border p-2 transition-colors ${
                arcadeOpen
                  ? "border-sky-400 bg-sky-100 text-sky-700 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-300"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setFrostEnabled((v) => !v)}
              aria-label="Toggle frost theme"
              title={isSi ? "Frost winter style on/off" : "Toggle frosty composer theme"}
              className={`hidden rounded-lg border p-2 transition-colors sm:inline-flex ${
                frostEnabled
                  ? "border-sky-300 bg-sky-50 text-sky-600 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300"
                  : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-400"
              }`}
            >
              <Snowflake className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              title="Command palette (Ctrl+K)"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Command className="h-3.5 w-3.5" />
              <span className="font-mono text-[11px]">⌘K</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareLink()}
              title={isSi ? "යාළුවන්ට link එක යවන්න" : "Share JARVIS AI link"}
              aria-label="Share JARVIS AI link"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-sky-700 dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-sky-300"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {isDark ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {activeConversation && activeConversation.messages.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => void handleCopyFullChat()}
                  title={isSi ? "සම්පූර්ණ කතාබහ Copy" : "Copy full conversation"}
                  aria-label="Copy full conversation"
                  className="hidden rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  {copiedChat ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  title={isSi ? "Print / Save PDF" : "Print or save PDF"}
                  aria-label="Print conversation"
                  className="hidden rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <Printer className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleExportChat}
                  title={isSi ? "Export Markdown" : "Export conversation"}
                  aria-label="Export conversation"
                  className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <Download className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </header>

        {/* Message Stream / Empty State */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScrollMessages}
          className="relative flex-1 overflow-y-auto px-4 py-6 sm:px-6"
        >
          <div className="mx-auto max-w-3xl">
            {!activeConversation || activeConversation.messages.length === 0 ? (
              <div className="relative flex min-h-[58vh] flex-col items-center justify-center py-8 text-center">
                {/* Subtle ambient particle field behind welcome screen only */}
                <div className="pointer-events-none absolute -inset-x-6 inset-y-0 overflow-hidden opacity-60">
                  <ParticleField
                    intensity="subtle"
                    reducedMotion={Boolean(profile.reducedMotion)}
                  />
                </div>
                {/* Subtle sapphire/cobalt ambient depth */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 left-1/2 h-56 w-[440px] max-w-full -translate-x-1/2 rounded-full bg-gradient-to-tr from-sky-400/18 via-blue-500/12 to-cyan-300/14 blur-3xl dark:from-sky-500/18 dark:via-blue-600/12 dark:to-cyan-400/12"
                />

                <div className="relative rounded-2xl border border-slate-200/80 bg-white/85 p-2.5 shadow-[0_14px_38px_rgba(2,132,199,0.16)] backdrop-blur-md dark:border-sky-400/25 dark:bg-[#0c1428]/85 dark:shadow-[0_18px_48px_rgba(2,132,199,0.24)]">
                  <BrandLogo size={50} />
                </div>

                {isCreator && (
                  <p className="relative mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>
                      {isSi ? "Pulaja Kahandawala · නිර්මාතෘ" : "Pulaja Kahandawala · Owner"}
                    </span>
                  </p>
                )}

                <p className="relative mt-4 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 dark:text-slate-300">
                  <GreetingIcon className={`h-3.5 w-3.5 ${greetingIconColor}`} />
                  <span>{timeGreeting.salutation}</span>
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    {timeGreeting.subtitle}
                  </span>
                </p>

                <h1 className="font-display relative mt-2 max-w-2xl text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
                  {timeGreeting.heading}
                </h1>
                <p className="relative mt-3 max-w-lg sinhala-text text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {isSi
                    ? "සිංහල සහ English වලින් කතා කරන්න — ඔබ ගැන මතක තබාගෙන පාඩම්, කේත, වෙබ් සෙවුම්, Vector Art සහ Storm Blade 3D ඇතුළු ක්‍රීඩා 6කින් උදව් කරයි."
                    : "Bilingual AI built in Sri Lanka — remembers your preferences, codes, searches the live web, crafts Vector Art, and powers 6 games including Storm Blade 3D."}
                </p>

                <div className="relative mt-6 flex flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-white/75 p-1 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1425]/80">
                  {(Object.keys(MODE_LABELS[profile.uiLang]) as ChatMode[]).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMode(m);
                          setImageMode(false);
                        }}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          mode === m && !imageMode
                            ? "bg-slate-950 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950"
                            : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                        }`}
                      >
                        {MODE_LABELS[profile.uiLang][m].label}
                      </button>
                    )
                  )}
                </div>

                <div className="relative mt-6 grid w-full gap-3 text-left sm:grid-cols-2">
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
                      className="group rounded-2xl border border-slate-200/80 bg-white/82 p-4 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-sky-400/70 hover:bg-white/95 dark:border-slate-800/80 dark:bg-[#0d1424]/78 dark:hover:border-sky-400/50 dark:hover:bg-[#101a2e]/90"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-sky-700 dark:text-sky-400">
                        <span>{starter.title}</span>
                        {starter.kind === "image" ? (
                          <ImageIcon className="h-3.5 w-3.5 transition-transform group-hover:scale-110" />
                        ) : (
                          <ArrowUp className="h-3.5 w-3.5 rotate-45 opacity-40 transition-all group-hover:opacity-100" />
                        )}
                      </div>
                      <p className="mt-1.5 line-clamp-2 sinhala-text text-sm text-slate-700 dark:text-slate-300">
                        {starter.prompt}
                      </p>
                    </button>
                  ))}
                </div>

                {latestBrief && (
                  <div className="relative mt-5 flex w-full flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4 text-left backdrop-blur-md sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80 dark:bg-[#0d1424]/76">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                        <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {isSi ? "අද දැනුම යාවත්කාලීනය" : "Today's Intelligence Brief"}
                        </span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          · {latestBrief.dateKey}
                        </span>
                      </div>
                      <p className="mt-1 truncate sinhala-text text-sm font-semibold text-slate-950 dark:text-white">
                        {isSi ? latestBrief.titleSi : latestBrief.titleEn}
                      </p>
                      <p className="mt-0.5 line-clamp-1 sinhala-text text-xs text-slate-600 dark:text-slate-400">
                        {isSi ? latestBrief.summarySi : latestBrief.summaryEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const topic = isSi ? latestBrief.titleSi : latestBrief.titleEn;
                        const summary = isSi ? latestBrief.summarySi : latestBrief.summaryEn;
                        void sendPrompt({
                          prompt: isSi
                            ? `අද (${latestBrief.dateKey}) දැනුම යාවත්කාලීනය ගැන ඉහළ නිලධාරීන්ට ගැළපෙන කෙටි විශ්ලේෂණයක් සකසන්න: "${topic}" — ${summary}`
                            : `Provide a concise executive briefing on today's (${latestBrief.dateKey}) update: "${topic}" — ${summary}`,
                          kind: "chat",
                          targetMode: "ideas",
                          targetWebSearch: false,
                          targetAspectRatio: aspectRatio,
                        });
                      }}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:bg-[#091020] dark:text-white dark:hover:border-sky-400/60"
                    >
                      <span>{isSi ? "විශ්ලේෂණය කරන්න" : "Brief me"}</span>
                      <ArrowUp className="h-3 w-3 rotate-45" />
                    </button>
                  </div>
                )}

                {/* Quiet one-click discovery links */}
                <div className="relative mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => onNavigate("games")}
                    className="inline-flex items-center gap-1.5 font-semibold text-cyan-700 transition-colors hover:text-cyan-600 dark:text-cyan-300 dark:hover:text-cyan-200"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>
                      {isSi ? "JARVIS Games (ක්‍රීඩා 6 · 3D Fighters 9)" : "JARVIS Games (6 · Storm Blade 3D)"}
                    </span>
                  </button>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      setArcadeGame("tictactoe");
                      setArcadeOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-sky-700 dark:hover:text-sky-300"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>{isSi ? "X/O කොටු ගේම් එක" : "9×9 X/O Grid"}</span>
                  </button>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate("images")}
                    className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-sky-700 dark:hover:text-sky-300"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{isSi ? "Image Studio" : "Image Studio"}</span>
                  </button>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate("home")}
                    className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-sky-700 dark:hover:text-sky-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{isSi ? "විස්තර බලන්න" : "Overview"}</span>
                  </button>
                  <span aria-hidden="true" className="hidden text-slate-300 sm:inline dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    className="hidden items-center gap-1 font-medium transition-colors hover:text-sky-700 sm:inline-flex dark:hover:text-sky-300"
                  >
                    <Command className="h-3 w-3" />
                    <span>Ctrl+K</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {activeConversation.messages.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  const isLastAssistant =
                    !isUser && idx === activeConversation.messages.length - 1;

                  if (isUser) {
                    const isEditing = editingMsgId === msg.id;
                    return (
                      <div
                        key={msg.id}
                        className="group animate-message-in flex flex-col items-end"
                      >
                        <div className="w-fit max-w-[85%] rounded-2xl bg-slate-900 px-4 py-3 text-white sm:max-w-[75%] dark:bg-slate-800">
                          <div className="mb-1 flex items-center justify-end gap-2 text-[11px] text-slate-300">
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
                          {msg.attachment?.previewUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightbox({
                                  src: msg.attachment!.previewUrl,
                                  caption: msg.attachment!.name,
                                  canDownload: false,
                                })
                              }
                              className="mb-2 block overflow-hidden rounded-lg border border-slate-700"
                            >
                              <img
                                src={msg.attachment.previewUrl}
                                alt={msg.attachment.name}
                                className="max-h-56 w-auto object-cover"
                              />
                            </button>
                          )}
                          {msg.textFile && (
                            <div className="mb-2 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/50 px-2.5 py-1.5 text-xs text-sky-200">
                              <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                              <span className="max-w-[200px] truncate font-mono">
                                {msg.textFile.name}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {formatFileSize(msg.textFile.size)}
                              </span>
                            </div>
                          )}
                          {isEditing ? (
                            <div className="w-[min(560px,75vw)]">
                              <textarea
                                autoFocus
                                rows={3}
                                value={editDraft}
                                onChange={(e) => setEditDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (
                                    e.key === "Enter" &&
                                    (e.ctrlKey || e.metaKey)
                                  ) {
                                    e.preventDefault();
                                    handleSaveUserEdit(msg.id);
                                  }
                                }}
                                className="w-full resize-none rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMsgId(null);
                                    setEditDraft("");
                                  }}
                                  className="rounded-md bg-slate-700 px-3 py-1 text-xs text-slate-200 hover:bg-slate-600"
                                >
                                  {isSi ? "අවලංගු" : "Cancel"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveUserEdit(msg.id)}
                                  className="rounded-md bg-sky-400 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-300"
                                >
                                  {isSi ? "සුරැක යවන්න" : "Save & resend"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="whitespace-pre-wrap sinhala-text text-[15px]">
                              {msg.content}
                            </p>
                          )}
                        </div>
                        {!isEditing && !isLoading && (
                          <div className="mt-1 flex items-center gap-2 pr-1 text-[11px] text-slate-400 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => copyMessage(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMsgId(msg.id);
                                setEditDraft(msg.content);
                              }}
                              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>{isSi ? "සංස්කරණය" : "Edit"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className="animate-message-in flex items-start gap-3"
                    >
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-xs font-bold text-sky-700 dark:border-slate-700 dark:bg-[#0d1322] dark:text-sky-400">
                        J
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span
                            className="font-semibold text-slate-900 dark:text-slate-200"
                            title={msg.modelLabel || undefined}
                          >
                            JARVIS AI
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatTime(msg.createdAt)}
                          </span>
                        </div>

                        {msg.isError ? (
                          <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/25 dark:text-rose-200">
                            <p className="sinhala-text">{msg.content}</p>
                            {msg.retryPayload && (
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleRetryErrorMessage(msg)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600/15 px-3 py-1.5 text-xs font-medium text-rose-800 transition-colors hover:bg-rose-600/25 dark:bg-rose-500/20 dark:text-rose-100 dark:hover:bg-rose-500/30"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>
                                    {isSi ? "නැවත උත්සාහ කරන්න" : "Retry"}
                                  </span>
                                </button>
                                {msg.retryPayload.kind === "image" &&
                                  msg.retryPayload.imageFormat !== "svg" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRetryErrorMessage(msg, "svg")
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-sky-500"
                                    >
                                      <span>
                                        {isSi
                                          ? "නොමිලේ Vector Art (SVG) සාදන්න"
                                          : "Create Free Vector Art (SVG)"}
                                      </span>
                                    </button>
                                  )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <>
                            <MarkdownRenderer content={msg.content} />
                            {isLastAssistant && isLoading && (
                              <span
                                aria-hidden="true"
                                className="ml-0.5 inline-block h-4 w-2 animate-pulse rounded-[2px] bg-sky-500 align-middle dark:bg-sky-400"
                              />
                            )}

                            {msg.image && (
                              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1322]">
                                <div
                                  className="block w-full bg-slate-950"
                                >
                                  <SvgArtworkPreview
                                    src={msg.image}
                                    alt={
                                      msg.imagePrompt ||
                                      "JARVIS AI generated artwork"
                                    }
                                    onClick={() =>
                                      setLightbox({
                                        src: msg.image!,
                                        caption: msg.imagePrompt,
                                        canDownload: true,
                                      })
                                    }
                                  />
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                                  <span className="min-w-0 flex-1 truncate">
                                    {msg.imagePrompt || "Generated artwork"}
                                  </span>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    {msg.image.startsWith("data:image/svg+xml") && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          downloadImage(msg.image!, msg.imagePrompt)
                                        }
                                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                      >
                                        <Download className="h-3 w-3" />
                                        <span>SVG</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        downloadImageAsPng(
                                          msg.image!,
                                          msg.imagePrompt
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                      <span>
                                        {msg.image.startsWith("data:image/svg+xml")
                                          ? isSi
                                            ? "PNG බාගත"
                                            : "Download PNG"
                                          : isSi
                                            ? "බාගත කරන්න"
                                            : "Download"}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Clearly separated Web Search citations vs AI explanation */}
                            {msg.sources && msg.sources.length > 0 && (
                              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-100/70 p-3 dark:border-slate-800 dark:bg-[#0d1322]">
                                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                  <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                                  <span>
                                    {isSi
                                      ? "Web Search මූලාශ්‍ර (බාහිර සබැඳි)"
                                      : "Web Search Sources (external citations)"}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                                  {msg.sources.map((src) => (
                                    <a
                                      key={src.uri}
                                      href={src.uri}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex max-w-full items-center gap-1 text-xs text-sky-700 transition-colors hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
                                    >
                                      <span className="max-w-[260px] truncate">
                                        {src.title}
                                      </span>
                                      <ExternalLink className="h-3 w-3 shrink-0" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                              <button
                                type="button"
                                onClick={() => copyMessage(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 rounded py-1 transition-colors hover:text-slate-900 dark:hover:text-slate-200"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                      {isSi ? "පිටපත් කළා" : "Copied"}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>

                              {msg.content && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleSpeakMessage(msg.id, msg.content)
                                  }
                                  className="inline-flex items-center gap-1 rounded py-1 transition-colors hover:text-slate-900 dark:hover:text-slate-200"
                                >
                                  {speakingId === msg.id ? (
                                    <>
                                      <VolumeX className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                                      <span className="text-sky-600 dark:text-sky-400">
                                        {isSi ? "නවත්වන්න" : "Stop"}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="h-3.5 w-3.5" />
                                      <span>{isSi ? "අහන්න" : "Listen"}</span>
                                    </>
                                  )}
                                </button>
                              )}

                              {msg.content && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCanvasMsg({
                                      title:
                                        activeConversation.title ||
                                        "JARVIS Canvas",
                                      content: msg.content,
                                    })
                                  }
                                  title={isSi ? "Canvas reader එකේ අරින්න" : "Open in Canvas reader"}
                                  className="inline-flex items-center gap-1 rounded py-1 transition-colors hover:text-slate-900 dark:hover:text-slate-200"
                                >
                                  <Maximize2 className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">Canvas</span>
                                </button>
                              )}

                              {!isLoading && (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    aria-label="Good response"
                                    title={isSi ? "හොඳ පිළිතුරක්" : "Good response"}
                                    onClick={() =>
                                      setConversations((prev) =>
                                        prev.map((c) =>
                                          c.id === activeConversation.id
                                            ? {
                                                ...c,
                                                messages: c.messages.map((m) =>
                                                  m.id === msg.id
                                                    ? {
                                                        ...m,
                                                        feedback:
                                                          m.feedback === "up"
                                                            ? undefined
                                                            : "up",
                                                      }
                                                    : m
                                                ),
                                              }
                                            : c
                                        )
                                      )
                                    }
                                    className={`rounded p-1 transition-colors ${
                                      msg.feedback === "up"
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : "hover:text-slate-900 dark:hover:text-slate-200"
                                    }`}
                                  >
                                    <ThumbsUp className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Needs improvement"
                                    title={isSi ? "තව හොඳ කළ හැක" : "Needs improvement"}
                                    onClick={() =>
                                      setConversations((prev) =>
                                        prev.map((c) =>
                                          c.id === activeConversation.id
                                            ? {
                                                ...c,
                                                messages: c.messages.map((m) =>
                                                  m.id === msg.id
                                                    ? {
                                                        ...m,
                                                        feedback:
                                                          m.feedback === "down"
                                                            ? undefined
                                                            : "down",
                                                      }
                                                    : m
                                                ),
                                              }
                                            : c
                                        )
                                      )
                                    }
                                    className={`rounded p-1 transition-colors ${
                                      msg.feedback === "down"
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "hover:text-slate-900 dark:hover:text-slate-200"
                                    }`}
                                  >
                                    <ThumbsDown className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}

                              {isLastAssistant && !isLoading && (
                                <button
                                  type="button"
                                  onClick={handleRegenerateLast}
                                  className="inline-flex items-center gap-1 rounded py-1 transition-colors hover:text-slate-900 dark:hover:text-slate-200"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  <span>
                                    {isSi ? "නැවත සකස් කරන්න" : "Regenerate"}
                                  </span>
                                </button>
                              )}
                            </div>

                            {isLastAssistant &&
                              !isLoading &&
                              msg.kind !== "image" &&
                              msg.content.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                  {(isSi
                                    ? [
                                        {
                                          label: "කෙටියෙන්",
                                          prompt: "කලින් පිළිතුර තව කෙටියෙන් සාරාංශ කරන්න.",
                                        },
                                        {
                                          label: "සරලව පැහැදිලි කරන්න",
                                          prompt: "මේක තවත් සරල උදාහරණයක් සමඟ පැහැදිලි කරන්න.",
                                        },
                                        {
                                          label: "උදාහරණයක් දෙන්න",
                                          prompt: "මේකට ප්‍රායෝගික උදාහරණ 2ක් දෙන්න.",
                                        },
                                        {
                                          label: "English / සිංහල",
                                          prompt:
                                            "Translate your previous answer between Sinhala and English.",
                                        },
                                      ]
                                    : [
                                        {
                                          label: "Make shorter",
                                          prompt: "Summarize your previous answer more concisely.",
                                        },
                                        {
                                          label: "Explain simply",
                                          prompt:
                                            "Explain that in simpler terms with an analogy.",
                                        },
                                        {
                                          label: "Give examples",
                                          prompt: "Give 2 practical examples for that.",
                                        },
                                        {
                                          label: "Translate to Sinhala",
                                          prompt: "Translate your previous answer into natural Sinhala.",
                                        },
                                      ]
                                  ).map((chip) => (
                                    <button
                                      key={chip.label}
                                      type="button"
                                      onClick={() => handleRefine(chip.prompt)}
                                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-400 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                                    >
                                      {chip.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

                {isLoading &&
                  (loadingKind === "image" ||
                    activeConversation.messages[
                      activeConversation.messages.length - 1
                    ]?.role !== "assistant") && (
                    <div className="flex items-start gap-3">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-xs font-bold text-sky-700 dark:border-slate-700 dark:bg-[#0d1322] dark:text-sky-400">
                        J
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1.5 text-sm text-slate-500 dark:text-slate-400">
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
                          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
                          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
                          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
                        </span>
                        {!arcadeOpen && (
                          <button
                            type="button"
                            onClick={() => setArcadeOpen(true)}
                            className="ml-1 inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                          >
                            <Gamepad2 className="h-3 w-3" />
                            <span>{isSi ? "ගේම් එකක් ගහන්න" : "Play a game"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
          {showScrollDown && (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="Scroll to latest message"
              className="sticky bottom-3 left-1/2 z-20 mx-auto flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-slate-300 bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-lg backdrop-blur hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0d1322]/95 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              <span>{isSi ? "පහළට" : "Latest"}</span>
            </button>
          )}
        </main>

        {/* Composer */}
        <footer className="relative shrink-0 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6 dark:border-slate-800/80 dark:bg-[#070b14]">
          <div className="relative mx-auto max-w-3xl">
            {composerNotice && (
              <div className="mb-2 text-center text-xs text-amber-700 dark:text-amber-300">
                {composerNotice}
              </div>
            )}

            {slashMatches.length > 0 && (
              <div className="mb-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-[#0d1322]">
                {slashMatches.map((sc) => (
                  <button
                    key={sc.cmd}
                    type="button"
                    onClick={() => applySlashCommand(sc.cmd)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-xs transition-colors hover:bg-sky-50 dark:hover:bg-slate-800"
                  >
                    <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                      {sc.cmd}
                    </span>
                    <span className="truncate text-slate-500 dark:text-slate-400">
                      {sc.description}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div
              className={`relative rounded-[26px] p-3.5 transition-all ${
                frostEnabled
                  ? "border border-sky-300/90 bg-gradient-to-b from-sky-100/90 via-sky-50/92 to-cyan-100/85 pb-8 shadow-[0_14px_40px_rgba(14,165,233,0.24),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl focus-within:border-sky-400 focus-within:shadow-[0_18px_46px_rgba(14,165,233,0.3)] dark:border-sky-300/35 dark:from-[#0f2b4a]/90 dark:via-[#0b203a]/94 dark:to-[#0f3152]/90 dark:shadow-[0_14px_42px_rgba(2,132,199,0.26),inset_0_1px_0_rgba(186,230,253,0.26)] dark:focus-within:border-sky-400/65"
                  : "border border-slate-300 bg-white shadow-sm focus-within:border-sky-500 dark:border-slate-800 dark:bg-[#0d1322] dark:focus-within:border-slate-700"
              }`}
            >
              {frostEnabled && <FrostComposerDecor />}
              <div className="relative z-10">
              {attachment && !imageMode && (
                <div className="mb-2.5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-[#070b14]">
                  <div className="flex items-center gap-3">
                    <img
                      src={attachment.previewUrl}
                      alt={attachment.name}
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-slate-900 dark:text-slate-200">
                        {attachment.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isSi
                          ? "පහළ button එකක් click කරන්න හෝ ඔයාගේ ප්‍රශ්නය ලියන්න"
                          : "Pick a quick action below or type your question"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      aria-label="Remove attachment"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(isSi
                      ? [
                          { label: "විස්තර කරන්න", prompt: "මේ රූපයේ තියෙන දේ සරලව සහ පැහැදිලිව විස්තර කරන්න." },
                          { label: "අකුරු කියවන්න (OCR)", prompt: "මේ රූපයේ තියෙන සියලුම අකුරු නිවැරදිව උපුටා දක්වන්න." },
                          { label: "ගැටළුව විසඳන්න", prompt: "මේ රූපයේ තියෙන පාඩම්/ගණිත ගැටළුව පියවරෙන් පියවර විසඳන්න." },
                          { label: "Code Error හදන්න", prompt: "මේ screenshot එකේ තියෙන code error එක හඳුනාගෙන fix කරන විදිහ දෙන්න." },
                          { label: "සිංහලට පරිවර්තනය", prompt: "මේ රූපයේ තියෙන text එක ස්වාභාවික සිංහලට පරිවර්තනය කරන්න." },
                        ]
                      : [
                          { label: "Explain", prompt: "Explain clearly what is in this image." },
                          { label: "Read Text (OCR)", prompt: "Extract and transcribe all visible text from this image accurately." },
                          { label: "Solve Homework", prompt: "Solve the problem shown in this image step by step." },
                          { label: "Fix Code Error", prompt: "Identify the coding error in this screenshot and show how to fix it." },
                          { label: "Translate to Sinhala", prompt: "Translate all text visible in this image into natural Sinhala." },
                        ]
                    ).map((qa) => (
                      <button
                        key={qa.label}
                        type="button"
                        onClick={() =>
                          void sendPrompt({
                            prompt: qa.prompt,
                            kind: "chat",
                            targetMode: mode,
                            targetWebSearch: false,
                            targetAspectRatio: aspectRatio,
                            targetAttachment: attachment,
                          })
                        }
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:border-sky-500/60 dark:hover:text-sky-300"
                      >
                        {qa.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {textFile && !imageMode && (
                <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-[#070b14]">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                    <FileCode2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-mono text-xs font-medium text-slate-900 dark:text-slate-200">
                      {textFile.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatFileSize(textFile.size)}
                      {textFile.truncated
                        ? isSi
                          ? " · මුල් අකුරු 4800"
                          : " · first 4,800 chars"
                        : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTextFile(null)}
                    aria-label="Remove attached file"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={(e) => {
                  const items = e.clipboardData?.items;
                  if (!items) return;
                  for (const item of Array.from(items)) {
                    if (item.type.startsWith("image/")) {
                      const file = item.getAsFile();
                      if (file) {
                        e.preventDefault();
                        void handleAnyFile(file);
                        break;
                      }
                    }
                  }
                }}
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
                      ? "JARVIS ට ලියන්න, '/' commands, voice, photo හෝ code file එකක් drop කරන්න..."
                      : "Ask JARVIS, type '/' for commands, drop a file, or paste an image..."
                }
                className="max-h-[180px] w-full resize-none bg-transparent px-1.5 py-1 text-[15px] text-slate-900 placeholder-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder-slate-500"
              />

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-sky-300/45 pt-2.5 dark:border-sky-400/20">
                <div className="flex flex-wrap items-center gap-1.5">
                  {!imageMode && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title={
                        isSi
                          ? "Photo හෝ Code/Text ගොනුවක් අමුණන්න"
                          : "Attach image or code/text file"
                      }
                      aria-label="Attach file"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/65 text-slate-700 shadow-sm backdrop-blur transition-colors hover:bg-white hover:text-sky-700 dark:border-sky-300/25 dark:bg-sky-950/55 dark:text-sky-100 dark:hover:bg-sky-900/70"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setImageMode((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      imageMode
                        ? "bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-300"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Image</span>
                  </button>

                  {!imageMode ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setWebSearch((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          webSearch
                            ? "bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-300"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        }`}
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Web Search</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDepth((d) => (d === "fast" ? "deep" : "fast"))}
                        title={
                          isSi
                            ? "Fast: ඉක්මන් පිළිතුරු · Deep: ගැඹුරු විශ්ලේෂණාත්මක පිළිතුරු"
                            : "Toggle between Fast answers and Deep executive analysis"
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          depth === "deep"
                            ? "bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-200"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        }`}
                      >
                        {depth === "deep" ? (
                          <Sparkles className="h-3.5 w-3.5" />
                        ) : (
                          <Zap className="h-3.5 w-3.5" />
                        )}
                        <span>{depth === "deep" ? "Deep" : "Fast"}</span>
                      </button>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setTemplatesOpen((v) => !v)}
                          aria-expanded={templatesOpen}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            templatesOpen
                              ? "bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-300"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          }`}
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">
                            {isSi ? "Templates" : "Templates"}
                          </span>
                        </button>

                        {templatesOpen && (
                          <div className="absolute bottom-10 left-0 z-30 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#0d1322]">
                            {(isSi
                              ? [
                                  {
                                    label: "පාඩම් ගුරුතුමා",
                                    mode: "study" as ChatMode,
                                    prompt: "මේ මාතෘකාව සරලව පියවරෙන් පියවර උගන්වලා අවසානයේ ප්‍රශ්න 3ක් අහන්න: ",
                                  },
                                  {
                                    label: "Bug Fixer (Code)",
                                    mode: "coding" as ChatMode,
                                    prompt: "මේ code එකේ වැරැද්ද සොයලා නිවැරදි කරලා සරලව පැහැදිලි කරන්න:\n",
                                  },
                                  {
                                    label: "Email / රචනා",
                                    mode: "writing" as ChatMode,
                                    prompt: "පහත අදහස ගැන වෘත්තීයමය, පැහැදිලි email / රචනාවක් ලියන්න: ",
                                  },
                                  {
                                    label: "SI ↔ EN පරිවර්තනය",
                                    mode: "writing" as ChatMode,
                                    prompt: "මේක ස්වාභාවික සිංහල හෝ English භාෂාවට පරිවර්තනය කරන්න:\n",
                                  },
                                  {
                                    label: "ගණිත ගැටළු විසඳුම",
                                    mode: "study" as ChatMode,
                                    prompt: "මේ ගණිත ගැටළුව පියවරෙන් පියවර විසඳලා අවසාන පිළිතුර පෙන්වන්න: ",
                                  },
                                  {
                                    label: "Exam Quiz සාදන්නා",
                                    mode: "study" as ChatMode,
                                    prompt: "මේ පාඩමෙන් MCQ ප්‍රශ්න 5ක් සහ පිළිතුරු ලැයිස්තුවක් සාදන්න: ",
                                  },
                                  {
                                    label: "CV & Interview Coach",
                                    mode: "writing" as ChatMode,
                                    prompt: "මගේ CV summary එකක් සහ interview ප්‍රශ්න 5ක් සාදා දෙන්න (තනතුර): ",
                                  },
                                  {
                                    label: "YouTube / TikTok Script",
                                    mode: "ideas" as ChatMode,
                                    prompt: "පහත මාතෘකාවට ආකර්ෂණීය YouTube/TikTok video script එකක් ලියන්න: ",
                                  },
                                  {
                                    label: "Business Plan උදව්",
                                    mode: "ideas" as ChatMode,
                                    prompt: "ශ්‍රී ලංකාවේ ආරම්භ කළ හැකි මේ ව්‍යාපාරයට සරල සැලැස්මක් සාදා දෙන්න: ",
                                  },
                                  {
                                    label: "Notes සාරාංශය",
                                    mode: "study" as ChatMode,
                                    prompt: "පහත සටහන් කෙටි කරුණු (bullet points) විදිහට සාරාංශ කරන්න:\n",
                                  },
                                ]
                              : [
                                  {
                                    label: "Study Tutor",
                                    mode: "study" as ChatMode,
                                    prompt: "Teach me this topic step by step, then give me 3 practice questions: ",
                                  },
                                  {
                                    label: "Code Bug Fixer",
                                    mode: "coding" as ChatMode,
                                    prompt: "Find the bugs in this code, explain them clearly, and return the fixed version:\n",
                                  },
                                  {
                                    label: "Email & Essay Writer",
                                    mode: "writing" as ChatMode,
                                    prompt: "Write a clear, polished professional email or short essay about: ",
                                  },
                                  {
                                    label: "Translate SI ↔ EN",
                                    mode: "writing" as ChatMode,
                                    prompt: "Translate naturally between Sinhala and English:\n",
                                  },
                                  {
                                    label: "Step-by-Step Math",
                                    mode: "study" as ChatMode,
                                    prompt: "Solve this math problem step by step and verify the final answer: ",
                                  },
                                  {
                                    label: "Exam Quiz Generator",
                                    mode: "study" as ChatMode,
                                    prompt: "Create 5 multiple-choice exam questions with an answer key for: ",
                                  },
                                  {
                                    label: "CV & Interview Coach",
                                    mode: "writing" as ChatMode,
                                    prompt: "Help me write a strong CV summary and 5 likely interview questions for: ",
                                  },
                                  {
                                    label: "YouTube / Social Script",
                                    mode: "ideas" as ChatMode,
                                    prompt: "Write an engaging short video script with a hook and call-to-action about: ",
                                  },
                                  {
                                    label: "Business Plan Helper",
                                    mode: "ideas" as ChatMode,
                                    prompt: "Outline a practical startup plan tailored for Sri Lanka for: ",
                                  },
                                  {
                                    label: "Summarize Notes",
                                    mode: "study" as ChatMode,
                                    prompt: "Summarize these notes into crisp key bullet points:\n",
                                  },
                                ]
                            ).map((tpl) => (
                              <button
                                key={tpl.label}
                                type="button"
                                onClick={() => {
                                  setMode(tpl.mode);
                                  setInput(tpl.prompt);
                                  setTemplatesOpen(false);
                                  textareaRef.current?.focus();
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-sky-50 hover:text-sky-800 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                              >
                                <span>{tpl.label}</span>
                                <span className="text-[10px] text-slate-400 capitalize">
                                  {tpl.mode}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <select
                        value={responseLength}
                        onChange={(e) =>
                          setResponseLength(
                            e.target.value as "short" | "balanced" | "detailed"
                          )
                        }
                        aria-label="Response length"
                        title="Response length"
                        className="rounded-lg border border-transparent bg-transparent px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:border-sky-500 focus:outline-none dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <option value="short" className="bg-white text-slate-900 dark:bg-[#0d1322] dark:text-slate-200">
                          {isSi ? "කෙටි" : "Short"}
                        </option>
                        <option value="balanced" className="bg-white text-slate-900 dark:bg-[#0d1322] dark:text-slate-200">
                          {isSi ? "සාමාන්‍ය" : "Balanced"}
                        </option>
                        <option value="detailed" className="bg-white text-slate-900 dark:bg-[#0d1322] dark:text-slate-200">
                          {isSi ? "විස්තරාත්මක" : "Detailed"}
                        </option>
                      </select>
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-[#070b14]">
                        <button
                          type="button"
                          onClick={() => setImageFormat("free_photo")}
                          title={
                            isSi
                              ? "නොමිලේ High-Quality photorealistic AI රූප සහ සිංහල පෝස්ටර්"
                              : "Free high-quality photorealistic AI photos & Sinhala posters"
                          }
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                            imageFormat === "free_photo"
                              ? "bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950"
                              : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                          }`}
                        >
                          AI Photo (Free)
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageFormat("svg")}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                            imageFormat === "svg"
                              ? "bg-slate-900 text-white dark:bg-slate-700"
                              : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                          }`}
                        >
                          Vector Art
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        {ASPECT_RATIOS.map((ratio) => (
                          <button
                            key={ratio}
                            type="button"
                            onClick={() => setAspectRatio(ratio)}
                            className={`rounded px-2 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                              aspectRatio === ratio
                                ? "bg-slate-900 text-white dark:bg-slate-700"
                                : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            }`}
                          >
                            {ratio}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {input.length > 4000 && (
                    <span className="tabular-nums text-[11px] text-slate-500">
                      {input.length}/{imageMode ? 1200 : 6000}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    aria-label={isListening ? "Stop voice input" : "Voice input"}
                    title={isSi ? "කටහඬින් ලියන්න" : "Speak to type"}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur transition-colors ${
                      isListening
                        ? "border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/25 dark:text-rose-200"
                        : "border-white/70 bg-white/60 text-slate-700 hover:bg-white hover:text-sky-700 dark:border-sky-300/25 dark:bg-sky-950/55 dark:text-sky-100 dark:hover:bg-sky-900/70"
                    }`}
                  >
                    {isListening ? (
                      <MicOff className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </button>

                  {isLoading ? (
                    <button
                      type="button"
                      onClick={stopGeneration}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-slate-900 px-3 text-xs font-medium text-white shadow-sm transition-colors hover:bg-slate-800 dark:bg-sky-100 dark:text-slate-950"
                    >
                      <Square className="h-3 w-3 fill-current" />
                      <span>{isSi ? "නවත්වන්න" : "Stop"}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={
                        !input.trim() &&
                        !(attachment && !imageMode) &&
                        !(textFile && !imageMode)
                      }
                      aria-label={imageMode ? "Generate image" : "Send message"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white shadow-md transition-all hover:scale-105 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 dark:bg-sky-300 dark:text-slate-950 dark:hover:bg-sky-200"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  )}
                </div>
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

      {/* Image Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-slate-800 bg-[#090d16]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightbox.src}
              alt={lightbox.caption || "Preview"}
              className="max-h-[78vh] w-auto object-contain"
            />
            <div className="flex items-center justify-between gap-4 border-t border-slate-800 px-4 py-3 text-xs text-slate-300">
              <span className="truncate">{lightbox.caption || ""}</span>
              <div className="flex shrink-0 items-center gap-2">
                {lightbox.canDownload && (
                  <button
                    type="button"
                    onClick={() => downloadImage(lightbox.src, lightbox.caption)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isSi ? "බාගත කරන්න" : "Download"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  aria-label="Close image preview"
                  className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        conversations={conversations}
        uiLang={profile.uiLang}
        theme={profile.theme}
        onNewChat={startNewChat}
        onSelectConversation={(id) => {
          setActiveId(id);
          setSidebarOpen(false);
        }}
        onSelectMode={(m) => {
          setMode(m);
          setImageMode(false);
        }}
        onToggleTheme={toggleTheme}
        onToggleLang={toggleLang}
        onNavigate={onNavigate}
      />
      {canvasMsg && (
        <CanvasReaderModal
          title={canvasMsg.title}
          content={canvasMsg.content}
          isSi={isSi}
          onClose={() => setCanvasMsg(null)}
        />
      )}
      {shortcutsOpen && (
        <ShortcutsModal isSi={isSi} onClose={() => setShortcutsOpen(false)} />
      )}
      <MiniGameDrawer
        open={arcadeOpen}
        isSi={isSi}
        isGenerating={isLoading}
        initialGame={arcadeGame}
        onClose={() => setArcadeOpen(false)}
        onOpenGames={() => {
          setArcadeOpen(false);
          onNavigate("games");
        }}
      />
      <MemoryDrawer
        open={memoryOpen}
        uiLang={profile.uiLang}
        memory={profile.memory}
        isCreator={isCreator}
        isSignedIn={Boolean(user)}
        onClose={() => setMemoryOpen(false)}
        onChangeMemory={persistMemoryChange}
      />
    </div>
  );
}
