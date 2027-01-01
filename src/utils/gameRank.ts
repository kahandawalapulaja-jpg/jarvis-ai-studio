/**
 * Persistent Local Rank & XP progression system for Storm Blade: JARVIS Arena.
 * Stored strictly on-device in localStorage (no fake online global leaderboard).
 */

export interface RankTier {
  id: string;
  label: string;
  minXp: number;
  color: string;
  badgeBg: string;
}

export const RANK_TIERS: RankTier[] = [
  {
    id: "initiate",
    label: "Initiate",
    minXp: 0,
    color: "text-slate-300",
    badgeBg: "border-slate-500/50 bg-slate-800/80",
  },
  {
    id: "striker",
    label: "Striker",
    minXp: 250,
    color: "text-sky-300",
    badgeBg: "border-sky-500/50 bg-sky-950/80",
  },
  {
    id: "shadow",
    label: "Shadow Blade",
    minXp: 700,
    color: "text-cyan-300",
    badgeBg: "border-cyan-400/60 bg-cyan-950/80",
  },
  {
    id: "knight",
    label: "Storm Knight",
    minXp: 1400,
    color: "text-indigo-300",
    badgeBg: "border-indigo-400/60 bg-indigo-950/80",
  },
  {
    id: "master",
    label: "Tempest Master",
    minXp: 2500,
    color: "text-violet-300",
    badgeBg: "border-violet-400/70 bg-violet-950/80",
  },
  {
    id: "sovereign",
    label: "Grand Sovereign",
    minXp: 4200,
    color: "text-amber-300",
    badgeBg: "border-amber-400/75 bg-amber-950/80",
  },
];

export interface StormRankState {
  xp: number;
  wins: number;
  matches: number;
  streak: number;
  bestStreak: number;
  bestCombo: number;
  perfectWins: number;
  ultimatesLanded: number;
}

const RANK_KEY = "jarvis_storm_rank_v1";

const DEFAULT_STATE: StormRankState = {
  xp: 0,
  wins: 0,
  matches: 0,
  streak: 0,
  bestStreak: 0,
  bestCombo: 0,
  perfectWins: 0,
  ultimatesLanded: 0,
};

export function loadStormRank(): StormRankState {
  try {
    const raw = localStorage.getItem(RANK_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<StormRankState>;
    return {
      xp: Math.max(0, Math.floor(Number(parsed.xp) || 0)),
      wins: Math.max(0, Math.floor(Number(parsed.wins) || 0)),
      matches: Math.max(0, Math.floor(Number(parsed.matches) || 0)),
      streak: Math.max(0, Math.floor(Number(parsed.streak) || 0)),
      bestStreak: Math.max(0, Math.floor(Number(parsed.bestStreak) || 0)),
      bestCombo: Math.max(0, Math.floor(Number(parsed.bestCombo) || 0)),
      perfectWins: Math.max(0, Math.floor(Number(parsed.perfectWins) || 0)),
      ultimatesLanded: Math.max(0, Math.floor(Number(parsed.ultimatesLanded) || 0)),
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveStormRank(state: StormRankState): void {
  try {
    localStorage.setItem(RANK_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getRankInfo(xp: number): {
  tier: RankTier;
  nextTier: RankTier | null;
  progress: number;
  xpIntoTier: number;
  xpNeeded: number;
} {
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) idx = i;
  }
  const tier = RANK_TIERS[idx];
  const nextTier = idx < RANK_TIERS.length - 1 ? RANK_TIERS[idx + 1] : null;
  if (!nextTier) {
    return {
      tier,
      nextTier: null,
      progress: 1,
      xpIntoTier: xp - tier.minXp,
      xpNeeded: 0,
    };
  }
  const span = nextTier.minXp - tier.minXp;
  const into = Math.max(0, xp - tier.minXp);
  return {
    tier,
    nextTier,
    progress: Math.min(1, into / span),
    xpIntoTier: into,
    xpNeeded: Math.max(0, nextTier.minXp - xp),
  };
}

export interface MatchRewardResult {
  prevTier: RankTier;
  newTier: RankTier;
  rankedUp: boolean;
  xpGained: number;
  nextState: StormRankState;
}

export function recordStormMatch(params: {
  won: boolean;
  maxCombo: number;
  remainingHpRatio: number;
  ultimatesLanded: number;
  difficulty: "easy" | "normal" | "hard";
}): MatchRewardResult {
  const prev = loadStormRank();
  const prevTier = getRankInfo(prev.xp).tier;
  const diffMult =
    params.difficulty === "hard" ? 1.5 : params.difficulty === "normal" ? 1.15 : 0.85;
  const base = params.won ? 140 : 45;
  const comboBonus = Math.min(120, params.maxCombo * 14);
  const ultBonus = params.ultimatesLanded * 35;
  const perfectBonus = params.won && params.remainingHpRatio >= 0.85 ? 65 : 0;
  const streakBonus = params.won ? Math.min(100, prev.streak * 20) : 0;

  const xpGained = Math.round((base + comboBonus + ultBonus + perfectBonus + streakBonus) * diffMult);
  const nextStreak = params.won ? prev.streak + 1 : 0;

  const nextState: StormRankState = {
    xp: prev.xp + xpGained,
    wins: prev.wins + (params.won ? 1 : 0),
    matches: prev.matches + 1,
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    bestCombo: Math.max(prev.bestCombo, params.maxCombo),
    perfectWins: prev.perfectWins + (perfectBonus > 0 ? 1 : 0),
    ultimatesLanded: prev.ultimatesLanded + params.ultimatesLanded,
  };
  saveStormRank(nextState);

  const newTier = getRankInfo(nextState.xp).tier;
  return {
    prevTier,
    newTier,
    rankedUp: newTier.id !== prevTier.id,
    xpGained,
    nextState,
  };
}
