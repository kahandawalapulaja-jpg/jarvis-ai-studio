import type {
  ChatMessage,
  Conversation,
  ImageHistoryItem,
  UserProfile,
} from "../types.ts";

const PROFILE_KEY = "jv-profile-v2";
const CONVS_KEY = "jv-conversations-v2";
const IMAGES_KEY = "jv-images-v1";
const LEGACY_NAME_KEY = "jv-name";
const LEGACY_MEMORY_KEY = "jv-memory";
const LEGACY_HISTORY_KEY = "jv-history";

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      return {
        name: typeof parsed.name === "string" ? parsed.name.slice(0, 50) : "",
        memory:
          typeof parsed.memory === "string" ? parsed.memory.slice(0, 1500) : "",
        uiLang: parsed.uiLang === "en" ? "en" : "si",
        theme: parsed.theme === "light" ? "light" : "dark",
      };
    }
    const legacyName = localStorage.getItem(LEGACY_NAME_KEY) || "";
    const legacyMemory = localStorage.getItem(LEGACY_MEMORY_KEY) || "";
    return {
      name: legacyName.slice(0, 50),
      memory: legacyMemory.slice(0, 1500),
      uiLang: "si",
      theme: "dark",
    };
  } catch {
    return { name: "", memory: "", uiLang: "si", theme: "dark" };
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is Conversation =>
            item &&
            typeof item === "object" &&
            typeof item.id === "string" &&
            Array.isArray(item.messages)
        );
      }
    }

    const legacyRaw = localStorage.getItem(LEGACY_HISTORY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (Array.isArray(legacy) && legacy.length > 0) {
        const now = Date.now();
        const messages: ChatMessage[] = legacy
          .filter(
            (m): m is { role: string; content?: string; image?: string } =>
              m && typeof m === "object"
          )
          .map((m, idx) => ({
            id: `legacy-${idx}-${now}`,
            role: m.role === "assistant" ? "assistant" : "user",
            content: typeof m.content === "string" ? m.content : "",
            image: typeof m.image === "string" ? m.image : undefined,
            kind: m.image ? "image" : "chat",
            createdAt: now - (legacy.length - idx) * 1000,
          }));
        const firstUser = messages.find((m) => m.role === "user");
        const title = firstUser
          ? firstUser.content.slice(0, 42)
          : "Imported Chat";
        const migrated: Conversation[] = [
          {
            id: createId(),
            title,
            mode: "chat",
            messages,
            createdAt: now,
            updatedAt: now,
          },
        ];
        saveConversations(migrated);
        return migrated;
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    const trimmed = conversations.slice(0, 40).map((conv) => ({
      ...conv,
      messages: conv.messages.slice(-60),
    }));
    localStorage.setItem(CONVS_KEY, JSON.stringify(trimmed));
  } catch {
    try {
      const lighter = conversations.slice(0, 20).map((conv) => ({
        ...conv,
        messages: conv.messages.slice(-30).map((msg) => ({
          ...msg,
          image: undefined,
          attachment: undefined,
          retryPayload: undefined,
        })),
      }));
      localStorage.setItem(CONVS_KEY, JSON.stringify(lighter));
    } catch {
      // Ignore if still unable to persist
    }
  }
}

export function loadImageHistory(): ImageHistoryItem[] {
  try {
    const raw = localStorage.getItem(IMAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ImageHistoryItem =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.image === "string"
    );
  } catch {
    return [];
  }
}

export function saveImageHistory(items: ImageHistoryItem[]): void {
  try {
    localStorage.setItem(IMAGES_KEY, JSON.stringify(items.slice(0, 12)));
  } catch {
    // Keep most recent few items if storage is nearly full
    try {
      localStorage.setItem(IMAGES_KEY, JSON.stringify(items.slice(0, 4)));
    } catch {
      // Ignore
    }
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(CONVS_KEY);
    localStorage.removeItem(LEGACY_HISTORY_KEY);
    localStorage.removeItem(IMAGES_KEY);
  } catch {
    // Ignore
  }
}

export function exportAllDataJson(): string {
  return JSON.stringify(
    {
      version: "2.3.0",
      exportedAt: new Date().toISOString(),
      profile: loadProfile(),
      conversations: loadConversations(),
    },
    null,
    2
  );
}

export function importConversationsJson(raw: string): number {
  const parsed = JSON.parse(raw) as { conversations?: unknown };
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.conversations)
      ? parsed.conversations
      : null;
  if (!list) throw new Error("Invalid backup file format.");
  const valid = list.filter(
    (item): item is Conversation =>
      item &&
      typeof item === "object" &&
      typeof (item as Conversation).id === "string" &&
      Array.isArray((item as Conversation).messages)
  );
  if (valid.length === 0) throw new Error("No valid conversations found.");
  const existing = loadConversations();
  const seen = new Set(existing.map((c) => c.id));
  const merged = [...existing];
  let added = 0;
  for (const conv of valid) {
    if (!seen.has(conv.id)) {
      seen.add(conv.id);
      merged.push(conv);
      added += 1;
    }
  }
  merged.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  saveConversations(merged);
  return added;
}
