export interface TextFileAttachment {
  name: string;
  extension: string;
  size: number;
  content: string;
  truncated: boolean;
}

const ALLOWED_TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "csv",
  "json",
  "js",
  "mjs",
  "cjs",
  "jsx",
  "ts",
  "tsx",
  "py",
  "java",
  "c",
  "cpp",
  "h",
  "cs",
  "go",
  "rs",
  "php",
  "rb",
  "sql",
  "html",
  "htm",
  "css",
  "xml",
  "yaml",
  "yml",
  "sh",
]);

export const TEXT_FILE_ACCEPT = Array.from(ALLOWED_TEXT_EXTENSIONS)
  .map((ext) => `.${ext}`)
  .join(",");

export function isSupportedTextFile(file: File): boolean {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (ALLOWED_TEXT_EXTENSIONS.has(ext)) return true;
  if (file.type.startsWith("text/")) return true;
  return false;
}

export async function readTextFileAttachment(
  file: File
): Promise<TextFileAttachment> {
  const maxRawBytes = 250_000;
  if (file.size > maxRawBytes) {
    throw new Error("File is too large (max 250 KB for text/code files).");
  }
  const ext = file.name.split(".").pop()?.toLowerCase() || "txt";
  const raw = await file.text();
  const maxChars = 4800;
  const truncated = raw.length > maxChars;
  return {
    name: file.name,
    extension: ext,
    size: file.size,
    content: truncated ? raw.slice(0, maxChars) : raw,
    truncated,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
