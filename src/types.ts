export type ChatMode = "chat" | "coding" | "study" | "writing" | "ideas";

export type UiLang = "si" | "en";

export type ImageAspectRatio = "1:1" | "16:9" | "4:3" | "9:16";

export interface GroundingSource {
  title: string;
  uri: string;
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
  sources?: GroundingSource[];
  isError?: boolean;
  retryPayload?: {
    prompt: string;
    kind: "chat" | "image";
    mode: ChatMode;
    webSearch: boolean;
    aspectRatio?: ImageAspectRatio;
  };
}

export interface Conversation {
  id: string;
  title: string;
  mode: ChatMode;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  name: string;
  memory: string;
  uiLang: UiLang;
}
