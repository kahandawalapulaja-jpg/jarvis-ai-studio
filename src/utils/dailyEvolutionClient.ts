export type EvolutionSourceMode =
  | "gemini-grounded"
  | "gemini-generated"
  | "offline-template";

export type EvolutionGameSlug =
  | "storm"
  | "robot"
  | "space"
  | "racing"
  | "puzzle"
  | "memory";

export interface EvolutionSource {
  title: string;
  uri: string;
}

export interface EvolutionKnowledgeItem {
  topic: string;
  titleEn: string;
  titleSi: string;
  summaryEn: string;
  summarySi: string;
  sourceTitle: string;
  sourceUrl: string;
}

export interface EvolutionGameDrop {
  featuredGame: EvolutionGameSlug;
  titleEn: string;
  titleSi: string;
  missionEn: string;
  missionSi: string;
  xpBonus: number;
  stormBladeChallenge: {
    playerFighter: string;
    rivalFighter: string;
    arenaTheme: string;
    ruleEn: string;
    ruleSi: string;
    bonusXp: number;
  };
  robotArenaBoss: {
    bossName: string;
    titleEn: string;
    hpMultiplier: number;
    aggression: "normal" | "high" | "elite";
    rewardEn: string;
  };
  spaceSector: {
    sectorCode: string;
    waveCount: number;
    hazardEn: string;
    targetScore: number;
  };
  racingCircuit: {
    trackName: string;
    hazardEn: string;
    targetDistance: number;
    nitroBonus: number;
  };
  puzzleSeed: {
    gridSize: 3 | 4 | 5;
    seed: number;
    targetMoves: number;
  };
  memoryTheme: {
    themeName: string;
    targetCombo: number;
  };
}

export interface EvolutionRecord {
  dateKey: string;
  version: string;
  generatedAt: string;
  colomboTimestamp: string;
  scheduleCronUtc: string;
  scheduleLabel: string;
  sourceMode: EvolutionSourceMode;
  modelUsed: string;
  honestNoticeEn: string;
  honestNoticeSi: string;
  titleEn: string;
  titleSi: string;
  summaryEn: string;
  summarySi: string;
  highlights: string[];
  knowledge: EvolutionKnowledgeItem[];
  gameDrop: EvolutionGameDrop;
  sources: EvolutionSource[];
  runId: string;
}

export interface EvolutionLatestResponse {
  ok: boolean;
  latest: EvolutionRecord;
  nextScheduledRunUtc: string;
  scheduleLabel: string;
  cronUtc: string;
}

export interface EvolutionHistoryResponse {
  ok: boolean;
  updatedAt: string;
  timezone: string;
  scheduleCronUtc: string;
  nextScheduledRunUtc: string;
  entries: EvolutionRecord[];
}

const SEEN_KEY = "jarvis_evolution_last_seen_v1";
const CLAIMS_KEY = "jarvis_evolution_claimed_dates_v1";

export function safeExternalUrl(raw: string): string {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export async function fetchLatestEvolution(): Promise<EvolutionLatestResponse | null> {
  try {
    const res = await fetch("/api/evolution/latest", {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as EvolutionLatestResponse;
    return data?.ok && data.latest ? data : null;
  } catch {
    return null;
  }
}

export async function fetchEvolutionHistory(
  limit = 30
): Promise<EvolutionHistoryResponse | null> {
  try {
    const res = await fetch(`/api/evolution/history?limit=${encodeURIComponent(String(limit))}`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as EvolutionHistoryResponse;
    return data?.ok && Array.isArray(data.entries) ? data : null;
  } catch {
    return null;
  }
}

export function getLastSeenEvolutionDate(): string {
  try {
    return localStorage.getItem(SEEN_KEY) || "";
  } catch {
    return "";
  }
}

export function markEvolutionDateSeen(dateKey: string): void {
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      localStorage.setItem(SEEN_KEY, dateKey);
    }
  } catch {
    // ignore storage errors
  }
}

export function getLocalClaimedDates(): string[] {
  try {
    const raw = localStorage.getItem(CLAIMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string").slice(-60)
      : [];
  } catch {
    return [];
  }
}

export function markLocalDateClaimed(dateKey: string): void {
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    const existing = getLocalClaimedDates();
    if (!existing.includes(dateKey)) {
      existing.push(dateKey);
      localStorage.setItem(CLAIMS_KEY, JSON.stringify(existing.slice(-60)));
    }
  } catch {
    // ignore storage errors
  }
}
