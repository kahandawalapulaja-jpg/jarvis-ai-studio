import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  callGeminiModelsWithFallback,
  extractGroundingSources,
  loadAiConfig,
  logEvent,
  type GroundingSource,
} from "./aiReliability.js";

export type EvolutionSourceMode =
  | "gemini-grounded"
  | "gemini-generated"
  | "offline-template";

export type GameSlug =
  | "storm"
  | "robot"
  | "space"
  | "racing"
  | "puzzle"
  | "memory";

export interface KnowledgeDigestItem {
  topic: string;
  titleEn: string;
  titleSi: string;
  summaryEn: string;
  summarySi: string;
  sourceTitle: string;
  sourceUrl: string;
}

export interface DailyGameDrop {
  featuredGame: GameSlug;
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

export interface DailyEvolutionRecord {
  dateKey: string; // YYYY-MM-DD in Asia/Colombo
  version: string;
  generatedAt: string; // ISO UTC timestamp
  colomboTimestamp: string; // Human-readable Asia/Colombo timestamp
  scheduleCronUtc: "35 18 * * *";
  scheduleLabel: "12:05 AM Asia/Colombo (daily)";
  sourceMode: EvolutionSourceMode;
  modelUsed: string;
  honestNoticeEn: string;
  honestNoticeSi: string;
  titleEn: string;
  titleSi: string;
  summaryEn: string;
  summarySi: string;
  highlights: string[];
  knowledge: KnowledgeDigestItem[];
  gameDrop: DailyGameDrop;
  sources: GroundingSource[];
  runId: string;
}

export interface EvolutionHistoryFile {
  updatedAt: string;
  timezone: "Asia/Colombo";
  scheduleCronUtc: "35 18 * * *";
  entries: DailyEvolutionRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), "data", "evolution");
const LATEST_PATH = path.join(DATA_DIR, "latest.json");
const HISTORY_PATH = path.join(DATA_DIR, "history.json");
const MAX_HISTORY_ENTRIES = 60;

const ORIGINAL_FIGHTERS = [
  "KAZE",
  "GIN",
  "KOHAKU",
  "AETHER",
  "HAYATE",
  "HANA",
  "KURO",
  "ENMA",
  "MIZU",
];

const ALL_GAMES: GameSlug[] = [
  "storm",
  "robot",
  "space",
  "racing",
  "puzzle",
  "memory",
];

const HONEST_NOTICE_EN =
  "Gemini model weights are never retrained. JARVIS AI evolves daily by saving grounded knowledge with verified source links, rotating playable game missions, and shipping tested updates.";
const HONEST_NOTICE_SI =
  "Gemini AI model weights කිසිදා retrain නොවේ. JARVIS AI දිනපතා දියුණු වන්නේ සත්‍යාපිත මූලාශ්‍ර සබැඳි (source links) සහිත දැනුම, අලුත් game missions සහ පරීක්ෂා කළ code updates හරහාය.";

export function getColomboDateKey(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

export function formatColomboTimestamp(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${formatter.format(now)} (Asia/Colombo)`;
}

/**
 * Computes the next 12:05 AM Asia/Colombo (UTC+05:30) run timestamp,
 * which equals 18:35 UTC on the preceding UTC calendar day.
 */
export function getNextColomboScheduleIso(now: Date = new Date()): string {
  // Sri Lanka has no DST (fixed UTC+05:30 = +330 min).
  const offsetMs = 330 * 60_000;
  const localNow = new Date(now.getTime() + offsetMs);
  const nextLocalMidnight05 = new Date(
    Date.UTC(
      localNow.getUTCFullYear(),
      localNow.getUTCMonth(),
      localNow.getUTCDate(),
      0,
      5,
      0,
      0
    )
  );
  if (nextLocalMidnight05.getTime() <= localNow.getTime()) {
    nextLocalMidnight05.setUTCDate(nextLocalMidnight05.getUTCDate() + 1);
  }
  return new Date(nextLocalMidnight05.getTime() - offsetMs).toISOString();
}

export function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "::1" ||
      host === "[::1]"
    ) {
      return "";
    }
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const a = Number(ipv4[1]);
      const b = Number(ipv4[2]);
      if (
        a === 10 ||
        a === 127 ||
        a === 0 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        a >= 224
      ) {
        return "";
      }
    }
    return parsed.toString();
  } catch {
    return "";
  }
}

function cleanText(raw: unknown, maxLen: number, fallback = ""): string {
  if (typeof raw !== "string") return fallback;
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[\u0590-\u05FF\u0600-\u06FF\u0400-\u04FF]/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, maxLen);
}

function deterministicHash(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function buildFallbackGameDrop(dateKey: string): DailyGameDrop {
  const h = deterministicHash(dateKey);
  const featuredGame = ALL_GAMES[h % ALL_GAMES.length];
  const pIdx = h % ORIGINAL_FIGHTERS.length;
  const rIdx = (pIdx + 1 + (h % (ORIGINAL_FIGHTERS.length - 1))) % ORIGINAL_FIGHTERS.length;
  const playerFighter = ORIGINAL_FIGHTERS[pIdx];
  const rivalFighter = ORIGINAL_FIGHTERS[rIdx];

  const arenaThemes = [
    "Tempest Shrine Dusk",
    "Cloudstep Citadel",
    "Monsoon Glass Bridge",
    "Aurora Lantern Court",
    "Obsidian Peak Horizon",
  ];
  const bossNames = [
    "TITAN-VORTEX",
    "AEGIS-MK9",
    "SOLAR-HYDRA",
    "CHRONO-CORE",
    "VOLT-SENTINEL",
  ];
  const tracks = [
    "Colombo Harbor Express",
    "Lotus Skyway Loop",
    "Neon Ridge Circuit",
    "Southern Coast Drift",
    "Midnight Orbit Strip",
  ];
  const memoryThemes = [
    "Cyber Glyphs",
    "Solar Relics",
    "Island Flora",
    "Deep Space Signals",
    "Storm Sigils",
  ];
  const gridSizes: Array<3 | 4 | 5> = [3, 4, 5];
  const gridSize = gridSizes[h % gridSizes.length];
  const bonusXp = 50 + ((h % 6) * 20);

  return {
    featuredGame,
    titleEn: `Daily Mission · ${dateKey}`,
    titleSi: `දෛනික මෙහෙයුම · ${dateKey}`,
    missionEn: `Complete today's ${playerFighter} vs ${rivalFighter} Storm Blade duel or push your high score in ${featuredGame.toUpperCase()} for +${bonusXp} bonus XP.`,
    missionSi: `අද ${playerFighter} vs ${rivalFighter} Storm Blade සටන ජයගෙන හෝ ${featuredGame.toUpperCase()} ක්‍රීඩා කර +${bonusXp} bonus XP දිනාගන්න.`,
    xpBonus: bonusXp,
    stormBladeChallenge: {
      playerFighter,
      rivalFighter,
      arenaTheme: arenaThemes[h % arenaThemes.length],
      ruleEn: `Best-of-3 duel: finish a match as ${playerFighter} against ${rivalFighter} with at least one Substitution teleport (Q).`,
      ruleSi: `Best-of-3 සටන: ${playerFighter} ලෙස ${rivalFighter} සමඟ Substitution teleport (Q) භාවිතා කර ජයගන්න.`,
      bonusXp,
    },
    robotArenaBoss: {
      bossName: bossNames[(h >> 3) % bossNames.length],
      titleEn: "Daily Overclocked Rival",
      hpMultiplier: Number((1.1 + ((h % 4) * 0.1)).toFixed(1)),
      aggression: h % 3 === 0 ? "elite" : h % 2 === 0 ? "high" : "normal",
      rewardEn: `+${bonusXp} XP badge on completion`,
    },
    spaceSector: {
      sectorCode: `SL-${String((h % 89) + 10)}`,
      waveCount: 4 + (h % 4),
      hazardEn: h % 2 === 0 ? "Cross-drift interceptor swarm" : "Rapid plasma drone pulse",
      targetScore: 1200 + (h % 6) * 250,
    },
    racingCircuit: {
      trackName: tracks[(h >> 2) % tracks.length],
      hazardEn: h % 2 === 0 ? "Double barrier weaves" : "High-speed lane shifts",
      targetDistance: 1500 + (h % 5) * 350,
      nitroBonus: 3 + (h % 3),
    },
    puzzleSeed: {
      gridSize,
      seed: h % 999999,
      targetMoves: gridSize === 3 ? 28 : gridSize === 4 ? 75 : 140,
    },
    memoryTheme: {
      themeName: memoryThemes[(h >> 4) % memoryThemes.length],
      targetCombo: 3 + (h % 3),
    },
  };
}

export function buildFallbackEvolution(
  dateKey: string,
  now: Date = new Date()
): DailyEvolutionRecord {
  const gameDrop = buildFallbackGameDrop(dateKey);
  return {
    dateKey,
    version: `daily-${dateKey}`,
    generatedAt: now.toISOString(),
    colomboTimestamp: formatColomboTimestamp(now),
    scheduleCronUtc: "35 18 * * *",
    scheduleLabel: "12:05 AM Asia/Colombo (daily)",
    sourceMode: "offline-template",
    modelUsed: "deterministic-seed",
    honestNoticeEn: HONEST_NOTICE_EN,
    honestNoticeSi: HONEST_NOTICE_SI,
    titleEn: `JARVIS Daily Edition — ${dateKey}`,
    titleSi: `JARVIS දෛනික යාවත්කාලීනය — ${dateKey}`,
    summaryEn:
      "Today's rotating game missions, bonus XP rewards, and featured challenges are live across all 6 JARVIS games.",
    summarySi:
      "අද දවසේ අලුත් game missions, bonus XP rewards සහ challenges සියලුම JARVIS ක්‍රීඩා 6 තුළම සූදානම්.",
    highlights: [
      `Storm Blade 3D Daily Duel: ${gameDrop.stormBladeChallenge.playerFighter} vs ${gameDrop.stormBladeChallenge.rivalFighter}`,
      `Robot Arena Boss: ${gameDrop.robotArenaBoss.bossName} (${gameDrop.robotArenaBoss.aggression})`,
      `Space Sector ${gameDrop.spaceSector.sectorCode}: ${gameDrop.spaceSector.waveCount} waves`,
      `Racing Circuit: ${gameDrop.racingCircuit.trackName}`,
    ],
    knowledge: [],
    gameDrop,
    sources: [],
    runId: crypto.createHash("sha256").update(`fallback-${dateKey}`).digest("hex").slice(0, 12),
  };
}

function validateAndNormalizeGameDrop(raw: unknown, dateKey: string): DailyGameDrop {
  const fallback = buildFallbackGameDrop(dateKey);
  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Record<string, unknown>;
  const featuredCandidate = cleanText(obj.featuredGame, 20).toLowerCase() as GameSlug;
  const featuredGame = ALL_GAMES.includes(featuredCandidate)
    ? featuredCandidate
    : fallback.featuredGame;

  const sb = (obj.stormBladeChallenge || {}) as Record<string, unknown>;
  const playerCandidate = cleanText(sb.playerFighter, 20).toUpperCase();
  const rivalCandidate = cleanText(sb.rivalFighter, 20).toUpperCase();
  const playerFighter = ORIGINAL_FIGHTERS.includes(playerCandidate)
    ? playerCandidate
    : fallback.stormBladeChallenge.playerFighter;
  let rivalFighter = ORIGINAL_FIGHTERS.includes(rivalCandidate)
    ? rivalCandidate
    : fallback.stormBladeChallenge.rivalFighter;
  if (rivalFighter === playerFighter) {
    rivalFighter = ORIGINAL_FIGHTERS[(ORIGINAL_FIGHTERS.indexOf(playerFighter) + 1) % ORIGINAL_FIGHTERS.length];
  }

  const rb = (obj.robotArenaBoss || {}) as Record<string, unknown>;
  const aggRaw = cleanText(rb.aggression, 16).toLowerCase();
  const aggression =
    aggRaw === "elite" || aggRaw === "high" || aggRaw === "normal"
      ? aggRaw
      : fallback.robotArenaBoss.aggression;

  const sp = (obj.spaceSector || {}) as Record<string, unknown>;
  const rc = (obj.racingCircuit || {}) as Record<string, unknown>;
  const pz = (obj.puzzleSeed || {}) as Record<string, unknown>;
  const mem = (obj.memoryTheme || {}) as Record<string, unknown>;

  const rawGrid = Number(pz.gridSize);
  const gridSize: 3 | 4 | 5 = rawGrid === 3 || rawGrid === 4 || rawGrid === 5 ? rawGrid : fallback.puzzleSeed.gridSize;
  const xpBonus = Math.round(clampNum(obj.xpBonus, fallback.xpBonus, 25, 250));

  return {
    featuredGame,
    titleEn: cleanText(obj.titleEn, 100, fallback.titleEn),
    titleSi: cleanText(obj.titleSi, 140, fallback.titleSi),
    missionEn: cleanText(obj.missionEn, 320, fallback.missionEn),
    missionSi: cleanText(obj.missionSi, 400, fallback.missionSi),
    xpBonus,
    stormBladeChallenge: {
      playerFighter,
      rivalFighter,
      arenaTheme: cleanText(sb.arenaTheme, 80, fallback.stormBladeChallenge.arenaTheme),
      ruleEn: cleanText(sb.ruleEn, 240, fallback.stormBladeChallenge.ruleEn),
      ruleSi: cleanText(sb.ruleSi, 320, fallback.stormBladeChallenge.ruleSi),
      bonusXp: Math.round(clampNum(sb.bonusXp, xpBonus, 25, 250)),
    },
    robotArenaBoss: {
      bossName: cleanText(rb.bossName, 40, fallback.robotArenaBoss.bossName).toUpperCase(),
      titleEn: cleanText(rb.titleEn, 80, fallback.robotArenaBoss.titleEn),
      hpMultiplier: Number(clampNum(rb.hpMultiplier, fallback.robotArenaBoss.hpMultiplier, 0.9, 2.0).toFixed(1)),
      aggression,
      rewardEn: cleanText(rb.rewardEn, 120, fallback.robotArenaBoss.rewardEn),
    },
    spaceSector: {
      sectorCode: cleanText(sp.sectorCode, 20, fallback.spaceSector.sectorCode).toUpperCase(),
      waveCount: Math.round(clampNum(sp.waveCount, fallback.spaceSector.waveCount, 3, 10)),
      hazardEn: cleanText(sp.hazardEn, 120, fallback.spaceSector.hazardEn),
      targetScore: Math.round(clampNum(sp.targetScore, fallback.spaceSector.targetScore, 500, 10000)),
    },
    racingCircuit: {
      trackName: cleanText(rc.trackName, 60, fallback.racingCircuit.trackName),
      hazardEn: cleanText(rc.hazardEn, 120, fallback.racingCircuit.hazardEn),
      targetDistance: Math.round(clampNum(rc.targetDistance, fallback.racingCircuit.targetDistance, 800, 10000)),
      nitroBonus: Math.round(clampNum(rc.nitroBonus, fallback.racingCircuit.nitroBonus, 1, 8)),
    },
    puzzleSeed: {
      gridSize,
      seed: Math.round(clampNum(pz.seed, fallback.puzzleSeed.seed, 1, 9999999)),
      targetMoves: Math.round(clampNum(pz.targetMoves, fallback.puzzleSeed.targetMoves, 15, 250)),
    },
    memoryTheme: {
      themeName: cleanText(mem.themeName, 60, fallback.memoryTheme.themeName),
      targetCombo: Math.round(clampNum(mem.targetCombo, fallback.memoryTheme.targetCombo, 2, 10)),
    },
  };
}

export function validateEvolutionRecord(raw: unknown): DailyEvolutionRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const dateKey = cleanText(obj.dateKey, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const fallback = buildFallbackEvolution(dateKey);

  const rawSources = Array.isArray(obj.sources) ? obj.sources : [];
  const sources: GroundingSource[] = [];
  const seenUris = new Set<string>();
  for (const s of rawSources.slice(0, 12)) {
    if (!s || typeof s !== "object") continue;
    const item = s as Record<string, unknown>;
    const uri = sanitizeHttpUrl(item.uri);
    if (!uri || seenUris.has(uri)) continue;
    seenUris.add(uri);
    sources.push({ title: cleanText(item.title, 120, uri), uri });
  }

  const rawKnowledge = Array.isArray(obj.knowledge) ? obj.knowledge : [];
  const knowledge: KnowledgeDigestItem[] = [];
  for (const k of rawKnowledge.slice(0, 6)) {
    if (!k || typeof k !== "object") continue;
    const item = k as Record<string, unknown>;
    const titleEn = cleanText(item.titleEn, 140);
    const summaryEn = cleanText(item.summaryEn, 400);
    if (!titleEn || !summaryEn) continue;
    const safeUrl = sanitizeHttpUrl(item.sourceUrl);
    knowledge.push({
      topic: cleanText(item.topic, 40, "Tech"),
      titleEn,
      titleSi: cleanText(item.titleSi, 180, titleEn),
      summaryEn,
      summarySi: cleanText(item.summarySi, 520, summaryEn),
      sourceTitle: cleanText(item.sourceTitle, 100, safeUrl || "Verified web source"),
      sourceUrl: safeUrl,
    });
  }

  const sourceModeRaw = cleanText(obj.sourceMode, 30);
  const sourceMode: EvolutionSourceMode =
    sourceModeRaw === "gemini-grounded" ||
    sourceModeRaw === "gemini-generated" ||
    sourceModeRaw === "offline-template"
      ? sourceModeRaw
      : "offline-template";

  const rawHighlights = Array.isArray(obj.highlights) ? obj.highlights : [];
  const highlights = rawHighlights
    .slice(0, 8)
    .map((h) => cleanText(h, 200))
    .filter(Boolean);

  return {
    dateKey,
    version: cleanText(obj.version, 40, `daily-${dateKey}`),
    generatedAt: cleanText(obj.generatedAt, 40, fallback.generatedAt),
    colomboTimestamp: cleanText(obj.colomboTimestamp, 60, fallback.colomboTimestamp),
    scheduleCronUtc: "35 18 * * *",
    scheduleLabel: "12:05 AM Asia/Colombo (daily)",
    sourceMode,
    modelUsed: cleanText(obj.modelUsed, 60, fallback.modelUsed),
    honestNoticeEn: HONEST_NOTICE_EN,
    honestNoticeSi: HONEST_NOTICE_SI,
    titleEn: cleanText(obj.titleEn, 160, fallback.titleEn),
    titleSi: cleanText(obj.titleSi, 200, fallback.titleSi),
    summaryEn: cleanText(obj.summaryEn, 1200, fallback.summaryEn),
    summarySi: cleanText(obj.summarySi, 1500, fallback.summarySi),
    highlights: highlights.length ? highlights : fallback.highlights,
    knowledge,
    gameDrop: validateAndNormalizeGameDrop(obj.gameDrop, dateKey),
    sources,
    runId: cleanText(obj.runId, 24, fallback.runId),
  };
}

function extractFirstJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function readEvolutionHistory(maxItems = 30): EvolutionHistoryFile {
  try {
    if (!fs.existsSync(HISTORY_PATH)) {
      const today = buildFallbackEvolution(getColomboDateKey());
      return {
        updatedAt: today.generatedAt,
        timezone: "Asia/Colombo",
        scheduleCronUtc: "35 18 * * *",
        entries: [today],
      };
    }
    const raw = JSON.parse(fs.readFileSync(HISTORY_PATH, "utf-8")) as Partial<EvolutionHistoryFile>;
    const validEntries = (Array.isArray(raw.entries) ? raw.entries : [])
      .map((item) => validateEvolutionRecord(item))
      .filter((item): item is DailyEvolutionRecord => item !== null)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .slice(0, Math.max(1, Math.min(MAX_HISTORY_ENTRIES, maxItems)));
    return {
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
      timezone: "Asia/Colombo",
      scheduleCronUtc: "35 18 * * *",
      entries: validEntries,
    };
  } catch {
    const today = buildFallbackEvolution(getColomboDateKey());
    return {
      updatedAt: today.generatedAt,
      timezone: "Asia/Colombo",
      scheduleCronUtc: "35 18 * * *",
      entries: [today],
    };
  }
}

export function readLatestEvolution(): DailyEvolutionRecord {
  try {
    if (fs.existsSync(LATEST_PATH)) {
      const parsed = validateEvolutionRecord(
        JSON.parse(fs.readFileSync(LATEST_PATH, "utf-8"))
      );
      if (parsed) return parsed;
    }
  } catch {
    // Fall through to history or fallback
  }
  const history = readEvolutionHistory(1);
  return history.entries[0] ?? buildFallbackEvolution(getColomboDateKey());
}

export function persistEvolutionRecord(record: DailyEvolutionRecord): EvolutionHistoryFile {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const existing = readEvolutionHistory(MAX_HISTORY_ENTRIES);
  const filtered = existing.entries.filter((e) => e.dateKey !== record.dateKey);
  const merged = [record, ...filtered]
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, MAX_HISTORY_ENTRIES);

  const history: EvolutionHistoryFile = {
    updatedAt: record.generatedAt,
    timezone: "Asia/Colombo",
    scheduleCronUtc: "35 18 * * *",
    entries: merged,
  };

  const latestTmp = `${LATEST_PATH}.tmp`;
  const historyTmp = `${HISTORY_PATH}.tmp`;
  fs.writeFileSync(latestTmp, `${JSON.stringify(record, null, 2)}\n`, "utf-8");
  fs.renameSync(latestTmp, LATEST_PATH);
  fs.writeFileSync(historyTmp, `${JSON.stringify(history, null, 2)}\n`, "utf-8");
  fs.renameSync(historyTmp, HISTORY_PATH);
  return history;
}

export async function runDailyEvolution(options?: {
  now?: Date;
  force?: boolean;
  persist?: boolean;
}): Promise<{
  record: DailyEvolutionRecord;
  skipped: boolean;
  historyCount: number;
}> {
  const now = options?.now ?? new Date();
  const dateKey = getColomboDateKey(now);
  const shouldPersist = options?.persist !== false;

  if (!options?.force) {
    const existing = readEvolutionHistory(MAX_HISTORY_ENTRIES);
    const sameDay = existing.entries.find(
      (e) =>
        e.dateKey === dateKey &&
        (e.sourceMode === "gemini-grounded" || e.sourceMode === "gemini-generated") &&
        !e.summaryEn.includes("GEMINI_API_KEY") &&
        !e.summarySi.includes("GEMINI_API_KEY")
    );
    if (sameDay) {
      return { record: sameDay, skipped: true, historyCount: existing.entries.length };
    }
  }

  const config = loadAiConfig();
  const requestId = `evo-${crypto.randomBytes(4).toString("hex")}`;
  const secrets = [config.geminiApiKey].filter(Boolean);

  if (!config.geminiApiKey) {
    const fallback = buildFallbackEvolution(dateKey, now);
    const historyCount = shouldPersist ? persistEvolutionRecord(fallback).entries.length : 1;
    logEvent({
      level: "warn",
      event: "daily_evolution_no_api_key",
      requestId,
      detail: `Saved deterministic rotation for ${dateKey} (GEMINI_API_KEY unset).`,
    });
    return { record: fallback, skipped: false, historyCount };
  }

  const prompt = `Today is ${dateKey} (Sri Lanka time, Asia/Colombo).
You are the automated daily content & knowledge curator for JARVIS AI (created by Pulaja Kahandawala in Sri Lanka).
STRICT RULES:
- Use Google Search to discover 3 genuine, recent, verifiable AI, science, software engineering, or Sri Lanka tech facts/updates.
- NEVER fabricate URLs, facts, or dates. Leave sourceUrl empty if unsure.
- NEVER claim that Gemini model weights are retrained.
- For Storm Blade 3D Arena, ONLY use these original fighter names: ${ORIGINAL_FIGHTERS.join(", ")}. Never mention any copyrighted anime or Naruto/Boruto characters.
- Provide clean bilingual copy in English (en) and natural Sri Lankan Sinhala Unicode (si). Do NOT mix Tamil or Hindi characters.
- Return ONLY one valid JSON object matching this exact structure (no markdown commentary outside JSON):
{
  "titleEn": "short title <= 80 chars",
  "titleSi": "short Sinhala title <= 100 chars",
  "summaryEn": "2 concise sentences",
  "summarySi": "2 concise Sinhala sentences",
  "highlights": ["3 to 5 crisp bullets"],
  "knowledge": [
    {
      "topic": "AI | Science | Dev | Sri Lanka",
      "titleEn": "...",
      "titleSi": "...",
      "summaryEn": "1-2 verified sentences",
      "summarySi": "1-2 concise Sinhala sentences",
      "sourceTitle": "publisher name",
      "sourceUrl": "https://..."
    }
  ],
  "gameDrop": {
    "featuredGame": "storm | robot | space | racing | puzzle | memory",
    "titleEn": "Daily mission title",
    "titleSi": "දෛනික මෙහෙයුම් මාතෘකාව",
    "missionEn": "1 concise mission instruction",
    "missionSi": "1 concise Sinhala mission instruction",
    "xpBonus": 80,
    "stormBladeChallenge": {
      "playerFighter": "one of ${ORIGINAL_FIGHTERS.join(", ")}",
      "rivalFighter": "different one from the same list",
      "arenaTheme": "original atmospheric arena theme",
      "ruleEn": "short challenge rule",
      "ruleSi": "short Sinhala challenge rule",
      "bonusXp": 80
    },
    "robotArenaBoss": {
      "bossName": "ORIGINAL-CODE-NAME",
      "titleEn": "boss subtitle",
      "hpMultiplier": 1.2,
      "aggression": "normal | high | elite",
      "rewardEn": "+80 XP bonus badge"
    },
    "spaceSector": {
      "sectorCode": "SL-42",
      "waveCount": 5,
      "hazardEn": "short wave hazard description",
      "targetScore": 1500
    },
    "racingCircuit": {
      "trackName": "original cyber track name",
      "hazardEn": "short track hazard",
      "targetDistance": 2000,
      "nitroBonus": 4
    },
    "puzzleSeed": {
      "gridSize": 4,
      "seed": 42012,
      "targetMoves": 70
    },
    "memoryTheme": {
      "themeName": "original theme name",
      "targetCombo": 4
    }
  }
}`;

  const groundingInCooldown =
    searchGroundingQuotaCooldownUntil > Date.now();
  const trySearchGrounding = !groundingInCooldown;

  let response: Awaited<ReturnType<typeof callGeminiModelsWithFallback>> | null = null;
  let usedSearchGrounding = false;

  if (trySearchGrounding) {
    // Probe search grounding with the primary search model first to avoid 429 bursts.
    const searchRes = await callGeminiModelsWithFallback({
      models: [config.searchModel],
      apiKey: config.geminiApiKey,
      buildPayload: () => ({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: {
          maxOutputTokens: 3072,
        },
      }),
      timeoutMs: Math.max(config.chatTimeoutMs, 45_000),
      maxRetries: 1,
      requestId,
      route: "chat",
      webSearch: true,
      secrets,
    });
    if (searchRes.ok) {
      response = searchRes;
      usedSearchGrounding = true;
    } else if (searchRes.errorCode === "quota_hard") {
      searchGroundingQuotaCooldownUntil = Date.now() + SEARCH_GROUNDING_COOLDOWN_MS;
    }
  }

  // Note: omit deprecated temperature/top_p so modern Gemini models accept the request cleanly.
  if (!response) {
    response = await callGeminiModelsWithFallback({
      models: [config.primaryModel, ...config.fallbackModels],
      apiKey: config.geminiApiKey,
      buildPayload: () => ({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 3072,
        },
      }),
      timeoutMs: Math.max(config.chatTimeoutMs, 35_000),
      maxRetries: 2,
      requestId,
      route: "chat",
      webSearch: false,
      secrets,
    });
  }

  if (!response.ok) {
    const fallback = buildFallbackEvolution(dateKey, now);
    const historyCount = shouldPersist ? persistEvolutionRecord(fallback).entries.length : 1;
    logEvent(
      {
        level: "warn",
        event: "daily_evolution_fallback_used",
        requestId,
        errorCode: response.errorCode,
        detail: `Using deterministic rotation for ${dateKey}.`,
      },
      secrets
    );
    return { record: fallback, skipped: false, historyCount };
  }

  const candidate = response.data.candidates?.[0];
  const rawText = (candidate?.content?.parts || [])
    .map((p) => p.text || "")
    .join("\n");
  const sources: GroundingSource[] = [];
  const seenUris = new Set<string>();
  extractGroundingSources(candidate, seenUris, sources);

  const parsedJson = extractFirstJsonObject(rawText);
  if (!parsedJson) {
    const fallback = buildFallbackEvolution(dateKey, now);
    const historyCount = shouldPersist ? persistEvolutionRecord(fallback).entries.length : 1;
    return { record: fallback, skipped: false, historyCount };
  }

  const verifiedKnowledge = Array.isArray(parsedJson.knowledge)
    ? parsedJson.knowledge.map((k, idx) => {
        if (!k || typeof k !== "object") return k;
        const item = k as Record<string, unknown>;
        // Prefer actual grounding chunk URLs if provided by Gemini Search
        const chunkFallback = sources[idx]?.uri || "";
        const provided = sanitizeHttpUrl(item.sourceUrl);
        return {
          ...item,
          sourceUrl: provided || chunkFallback,
          sourceTitle:
            cleanText(item.sourceTitle, 100) ||
            sources[idx]?.title ||
            "Verified source",
        };
      })
    : [];

  const assembled = validateEvolutionRecord({
    ...parsedJson,
    dateKey,
    version: `daily-${dateKey}`,
    generatedAt: now.toISOString(),
    colomboTimestamp: formatColomboTimestamp(now),
    sourceMode:
      usedSearchGrounding && sources.length > 0
        ? "gemini-grounded"
        : "gemini-generated",
    modelUsed: response.model,
    knowledge: verifiedKnowledge,
    sources,
    runId: requestId,
  });

  const finalRecord = assembled ?? buildFallbackEvolution(dateKey, now);
  const historyCount = shouldPersist ? persistEvolutionRecord(finalRecord).entries.length : 1;
  logEvent(
    {
      event: "daily_evolution_completed",
      requestId,
      model: finalRecord.modelUsed,
      status: 200,
      detail: `dateKey=${dateKey} mode=${finalRecord.sourceMode} knowledge=${finalRecord.knowledge.length} sources=${finalRecord.sources.length}`,
    },
    secrets
  );
  return { record: finalRecord, skipped: false, historyCount };
}

let inFlightAutoRefresh: Promise<void> | null = null;
let searchGroundingQuotaCooldownUntil = 0;
const SEARCH_GROUNDING_COOLDOWN_MS = 6 * 60 * 60 * 1000;

/**
 * Checks whether today's Asia/Colombo evolution record is already saved and
 * triggers a non-blocking server-side refresh using GEMINI_API_KEY when needed.
 */
export async function ensureDailyEvolutionFresh(now: Date = new Date()): Promise<void> {
  if (inFlightAutoRefresh) return inFlightAutoRefresh;
  const todayKey = getColomboDateKey(now);
  const current = readLatestEvolution();
  const hasCleanGeminiToday =
    current.dateKey === todayKey &&
    (current.sourceMode === "gemini-grounded" ||
      current.sourceMode === "gemini-generated") &&
    !current.summaryEn.includes("GEMINI_API_KEY") &&
    !current.summarySi.includes("GEMINI_API_KEY");
  if (hasCleanGeminiToday) {
    return;
  }
  const alreadyToday =
    current.dateKey === todayKey &&
    !current.summaryEn.includes("GEMINI_API_KEY") &&
    !current.summarySi.includes("GEMINI_API_KEY");
  if (alreadyToday && !process.env.GEMINI_API_KEY?.trim()) {
    return;
  }
  inFlightAutoRefresh = runDailyEvolution({ now, force: false, persist: true })
    .then(() => undefined)
    .catch((err) => {
      logEvent({
        level: "warn",
        event: "daily_evolution_auto_refresh_failed",
        detail: err instanceof Error ? err.message : "Auto refresh failed.",
      });
    })
    .finally(() => {
      inFlightAutoRefresh = null;
    });
  return inFlightAutoRefresh;
}

