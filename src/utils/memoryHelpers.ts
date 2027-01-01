export const MAX_MEMORY_LENGTH = 1500;
export const MAX_MEMORY_ITEMS = 25;

export function parseMemoryItems(rawMemory: string): string[] {
  if (!rawMemory || typeof rawMemory !== "string") return [];
  return rawMemory
    .split(/\r?\n+/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, MAX_MEMORY_ITEMS);
}

export function serializeMemoryItems(items: string[]): string {
  const cleaned = items
    .map((s) => s.replace(/[\r\n]+/g, " ").trim())
    .filter(Boolean)
    .slice(0, MAX_MEMORY_ITEMS);
  let out = "";
  for (const item of cleaned) {
    const candidate = out ? `${out}\n${item}` : item;
    if (candidate.length > MAX_MEMORY_LENGTH) break;
    out = candidate;
  }
  return out;
}

export function addMemoryItem(rawMemory: string, newFact: string): {
  nextMemory: string;
  added: boolean;
  cleanFact: string;
} {
  const cleanFact = newFact.replace(/[\r\n]+/g, " ").trim().slice(0, 220);
  if (cleanFact.length < 3) {
    return { nextMemory: rawMemory, added: false, cleanFact: "" };
  }
  const existing = parseMemoryItems(rawMemory);
  const normalizedNew = cleanFact.toLowerCase();
  if (existing.some((item) => item.toLowerCase() === normalizedNew)) {
    return { nextMemory: rawMemory, added: false, cleanFact };
  }
  const nextMemory = serializeMemoryItems([cleanFact, ...existing]);
  return {
    nextMemory,
    added: nextMemory !== rawMemory,
    cleanFact,
  };
}

export function removeMemoryItem(rawMemory: string, indexToRemove: number): string {
  const items = parseMemoryItems(rawMemory);
  if (indexToRemove < 0 || indexToRemove >= items.length) return rawMemory;
  const next = items.filter((_, idx) => idx !== indexToRemove);
  return serializeMemoryItems(next);
}

const REMEMBER_PATTERNS: RegExp[] = [
  /^(?:please\s+)?remember\s+(?:that\s+)?(.+)$/i,
  /^(?:jarvis[,:\s]+)?(?:please\s+)?remember\s+(?:that\s+)?(.+)$/i,
  /^(?:jarvis[,:\s]+)?(?:mathaka|mataka)\s+(?:thiyaganna|thiyanna|tiyaganna|tiyanna)(?:\s*[:-]?\s*)(.+)$/i,
  /^(?:mage|magē)\s+(?:nama|name)\s+(?:ek[ae]?\s+)?(?:is\s+)?([a-zA-Z\s]{2,40})$/i,
  /^(?:jarvis[,:\s]+)?මතක\s+(?:තියාගන්න|තබාගන්න|තියන්න)(?:\s*[:-]?\s*)(.+)$/u,
];

/**
 * Detects explicit "remember..." / "mathaka thiyaganna..." / "මතක තියාගන්න..."
 * instructions in user prompts and returns a clean standalone memory fact.
 */
export function extractMemoryFactFromPrompt(prompt: string): string | null {
  const trimmed = prompt.trim();
  if (!trimmed || trimmed.length > 260) return null;

  for (let i = 0; i < REMEMBER_PATTERNS.length; i += 1) {
    const match = trimmed.match(REMEMBER_PATTERNS[i]);
    if (!match || !match[1]) continue;
    let fact = match[1].trim().replace(/[.!?]+$/, "");
    if (fact.length < 3) return null;
    if (i === 3) {
      fact = `My name is ${fact}`;
    }
    return fact.slice(0, 200);
  }
  return null;
}
