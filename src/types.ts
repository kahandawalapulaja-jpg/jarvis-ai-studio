export type ChatMode = "chat" | "coding" | "study" | "writing" | "ideas";

export type UiLang = "si" | "en";

export type ThemeMode = "dark" | "light";

export type AppRoute =
  | "home"
  | "app"
  | "images"
  | "games"
  | "updates"
  | "features"
  | "about"
  | "download"
  | "settings"
  | "privacy"
  | "terms"
  | "contact";

export type ImageAspectRatio = "1:1" | "3:4" | "4:5" | "16:9" | "4:3" | "9:16";

export type ImageStyle =
  | "photorealistic"
  | "editorial"
  | "illustration"
  | "minimalist"
  | "isometric"
  | "watercolor";

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatAttachment {
  name: string;
  mimeType: string;
  data: string; // base64 string without data: prefix
  previewUrl: string; // data URL for rendering thumbnail
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  mode?: ChatMode;
  kind?: "chat" | "image";
  image?: string;
  imagePrompt?: string;
  attachment?: {
    name: string;
    mimeType: string;
    previewUrl: string;
  };
  textFile?: {
    name: string;
    size: number;
    extension: string;
  };
  modelLabel?: string;
  sources?: GroundingSource[];
  feedback?: "up" | "down";
  isError?: boolean;
  retryPayload?: {
    prompt: string;
    kind: "chat" | "image";
    mode: ChatMode;
    webSearch: boolean;
    aspectRatio?: ImageAspectRatio;
    imageFormat?: "raster" | "svg" | "free_photo";
    attachment?: ChatAttachment;
  };
}

export interface Conversation {
  id: string;
  title: string;
  mode: ChatMode;
  pinned?: boolean;
  isTemporary?: boolean;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface ImageHistoryItem {
  id: string;
  prompt: string;
  style: ImageStyle;
  aspectRatio: ImageAspectRatio;
  image: string;
  format?: "raster" | "svg";
  createdAt: number;
}

export interface UserProfile {
  name: string;
  memory: string;
  uiLang: UiLang;
  theme: ThemeMode;
  reducedMotion?: boolean;
}
