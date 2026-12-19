import type { ChatMessage, Conversation, UserProfile } from "../types.ts";

const PROFILE_KEY = "jv-profile-v2";
const CONVS_KEY = "jv-conversations-v2";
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
      };
    }
    const legacyName = localStorage.getItem(LEGACY_NAME_KEY) || "";
    const legacyMemory = localStorage.getItem(LEGACY_MEMORY_KEY) || "";
    return {
      name: legacyName.slice(0, 50),
      memory: legacyMemory.slice(0, 1500),
      uiLang: "si",
    };
  } catch {
    return { name: "", memory: "", uiLang: "si" };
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
    // Handle storage full (e.g., many base64 images) by trimming older image data
    try {
      const lighter = conversations.slice(0, 20).map((conv) => ({
        ...conv,
        messages: conv.messages.slice(-30).map((msg) => ({
          ...msg,
          image: undefined,
        })),
      }));
      localStorage.setItem(CONVS_KEY, JSON.stringify(lighter));
    } catch {
      // Ignore if still unable to persist
    }
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(CONVS_KEY);
    localStorage.removeItem(LEGACY_HISTORY_KEY);
  } catch {
    // Ignore
  }
}
