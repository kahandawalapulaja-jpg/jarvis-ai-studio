const BACKDROP_STORAGE_KEY = "jarvis_custom_backdrop_v1";
const BACKDROP_EVENT_NAME = "jarvis:backdrop-changed";
const MAX_BACKDROP_DATA_URL_LENGTH = 3_500_000;

export interface CustomBackdropRecord {
  dataUrl: string;
  prompt: string;
  format: "svg" | "raster";
  createdAt: string;
}

const ALLOWED_IMAGE_DATA_PREFIXES = [
  "data:image/svg+xml;base64,",
  "data:image/png;base64,",
  "data:image/jpeg;base64,",
  "data:image/webp;base64,",
];

export function isSafeBackdropDataUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  if (url.length > MAX_BACKDROP_DATA_URL_LENGTH) return false;
  return ALLOWED_IMAGE_DATA_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export function loadCustomBackdrop(): CustomBackdropRecord | null {
  try {
    const raw = window.localStorage.getItem(BACKDROP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomBackdropRecord>;
    if (!parsed || typeof parsed.dataUrl !== "string") return null;
    if (!isSafeBackdropDataUrl(parsed.dataUrl)) return null;
    return {
      dataUrl: parsed.dataUrl,
      prompt: typeof parsed.prompt === "string" ? parsed.prompt.slice(0, 140) : "",
      format: parsed.format === "raster" ? "raster" : "svg",
      createdAt:
        typeof parsed.createdAt === "string" ? parsed.createdAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveCustomBackdrop(record: CustomBackdropRecord): boolean {
  if (!isSafeBackdropDataUrl(record.dataUrl)) return false;
  try {
    window.localStorage.setItem(BACKDROP_STORAGE_KEY, JSON.stringify(record));
    window.dispatchEvent(new CustomEvent(BACKDROP_EVENT_NAME, { detail: record }));
    return true;
  } catch {
    return false;
  }
}

export function clearCustomBackdrop(): void {
  try {
    window.localStorage.removeItem(BACKDROP_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(BACKDROP_EVENT_NAME, { detail: null }));
  } catch {
    // Ignore storage access errors in restricted browsers.
  }
}

export function subscribeBackdropChange(
  callback: (record: CustomBackdropRecord | null) => void
): () => void {
  const handler = (event: Event) => {
    const custom = event as CustomEvent<CustomBackdropRecord | null>;
    callback(custom.detail ?? loadCustomBackdrop());
  };
  window.addEventListener(BACKDROP_EVENT_NAME, handler);
  return () => window.removeEventListener(BACKDROP_EVENT_NAME, handler);
}
