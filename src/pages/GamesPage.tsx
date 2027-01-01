import { Suspense, lazy, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Flame,
  Gamepad2,
  MessageSquare,
  Play,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
} from "lucide-react";
import neonRacingArt from "../assets/images/jarvis_neon_racing_1797957080131.jpg";
import neuralMemoryArt from "../assets/images/jarvis_neural_memory_1797957082960.jpg";
import quantumPuzzleArt from "../assets/images/jarvis_quantum_puzzle_1797957080820.jpg";
import robotArenaArt from "../assets/images/jarvis_robot_arena_1797957079748.jpg";
import spaceBattleArt from "../assets/images/jarvis_space_battle_1797957079285.jpg";
import stormBladeArt from "../assets/images/jarvis_games_banner_v2_1798290943494.jpg";
import { ParticleField } from "../components/ParticleField.tsx";
import { useAuth } from "../context/AuthContext.tsx";
import type { GameDifficulty } from "../games/RobotBattleGame.tsx";
import {
  claimDailyMissionCloud,
  listClaimedDailyDatesCloud,
  syncCloudUserProfile,
} from "../lib/firebase.ts";
import type { AppRoute, UserProfile } from "../types.ts";
import {
  fetchLatestEvolution,
  getLocalClaimedDates,
  markLocalDateClaimed,
  type EvolutionRecord,
} from "../utils/dailyEvolutionClient.ts";
import {
  getGameSoundEnabled,
  playSfx,
  readGameBest,
  setGameSoundEnabled,
} from "../utils/gameAudio.ts";
import { getRankInfo, loadStormRank, saveStormRank } from "../utils/gameRank.ts";

const StormBlade3DGame = lazy(() => import("../games/StormBlade3DGame.tsx"));
const RobotBattleGame = lazy(() => import("../games/RobotBattleGame.tsx"));
const SpaceBattleGame = lazy(() => import("../games/SpaceBattleGame.tsx"));
const RacingGame = lazy(() => import("../games/RacingGame.tsx"));
const PuzzleGame = lazy(() => import("../games/PuzzleGame.tsx"));
const MemoryGame = lazy(() => import("../games/MemoryGame.tsx"));

type GameSlug = "storm" | "robot" | "space" | "racing" | "puzzle" | "memory";

interface GameCatalogItem {
  id: GameSlug;
  title: string;
  genreSi: string;
  genreEn: string;
  descSi: string;
  descEn: string;
  art: string;
  featured?: boolean;
  readBest: (difficulty: GameDifficulty) => string;
}

const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: "storm",
    title: "Storm Blade: 3D Arena",
    genreSi: "3D Anime Fighter",
    genreEn: "3D Anime Fighter",
    descSi:
      "KAZE, GIN, KOHAKU, AETHER, HAYATE, HANA, KURO, ENMA, MIZU — original 3D ninjas 9ක්! Substitution teleport (Q), Shuriken (E), Best-of-3 rounds, Ultimate cut-in සහ Local Rank XP.",
    descEn:
      "Choose from 9 original cel-shaded 3D fighters (KAZE, GIN, KOHAKU, AETHER, HAYATE, HANA, KURO, ENMA, MIZU) with unique hairstyles, masks, cloaks, sage orbs, and signature Ultimates.",
    art: stormBladeArt,
    featured: true,
    readBest: () => {
      const r = loadStormRank();
      const info = getRankInfo(r.xp);
      return `${info.tier.label} · ${r.xp} XP`;
    },
  },
  {
    id: "robot",
    title: "JARVIS Robot Battle Arena",
    genreSi: "2D Energy Combat",
    genreEn: "2D Energy Combat",
    descSi:
      "JARVIS-01 සහ TITAN-X අතර වේගවත් energy සටනක්. Jump, strike, shield සහ special blasts භාවිතා කරන්න.",
    descEn:
      "Fast-paced 2D energy combat between JARVIS-01 and TITAN-X with strike, shield, jump, and plasma special attacks.",
    art: robotArenaArt,
    readBest: () => {
      const v = readGameBest("jarvis_robot_best_v1");
      return v > 0 ? `${v} pts` : "—";
    },
  },
  {
    id: "space",
    title: "JARVIS Space Battle",
    genreSi: "Arcade Shooter",
    genreEn: "Arcade Shooter",
    descSi:
      "තරුවලින් පිරුණු අභ්‍යවකාශයේ drone waves පරාජය කරමින් ස්වයංක්‍රීය ලේසර් සහ touch/keyboard පාලනයෙන් ලකුණු රැස් කරන්න.",
    descEn:
      "Pilot through escalating drone waves with auto-fire blasters, shield integrity, and crisp touch or keyboard steering.",
    art: spaceBattleArt,
    readBest: () => {
      const v = readGameBest("jarvis_space_best_v1");
      return v > 0 ? `${v} pts` : "—";
    },
  },
  {
    id: "racing",
    title: "JARVIS Racing",
    genreSi: "Cyber Racer",
    genreEn: "Cyber Racer",
    descSi:
      "Neon highway එකේ බාධක මගහරිමින් energy orbs එකතු කර Nitro boost එකෙන් උපරිම වේගයට යන්න.",
    descEn:
      "Weave across four futuristic neon lanes, collect energy orbs, trigger Nitro boost, and push your distance record.",
    art: neonRacingArt,
    readBest: () => {
      const v = readGameBest("jarvis_racing_best_v1");
      return v > 0 ? `${v} pts` : "—";
    },
  },
  {
    id: "puzzle",
    title: "JARVIS Puzzle Challenge",
    genreSi: "Logic Grid",
    genreEn: "Logic Grid",
    descSi:
      "3×3, 4×4 සහ 5×5 sliding number ප්‍රහේලිකාව අඩුම moves ගණනින් විසඳන්න.",
    descEn:
      "Solve guaranteed-solvable 3×3, 4×4, and 5×5 sliding number grids in the fewest moves using clicks or arrow keys.",
    art: quantumPuzzleArt,
    readBest: (diff) => {
      const v = readGameBest(`jarvis_puzzle_best_v1_${diff}`);
      return v > 0 ? `${v} moves` : "—";
    },
  },
  {
    id: "memory",
    title: "JARVIS Memory Challenge",
    genreSi: "Pattern Match",
    genreEn: "Pattern Match",
    descSi:
      "එකම vector සංකේත යුගල මතක තබාගෙන ගැළපෙන්න. Combo multiplier ලකුණු රැස් කරන්න.",
    descEn:
      "Flip futuristic icon cards to uncover matching pairs and stack combo multipliers across three difficulty grids.",
    art: neuralMemoryArt,
    readBest: (diff) => {
      const v = readGameBest(`jarvis_memory_best_v1_${diff}`);
      return v > 0 ? `${v} pts` : "—";
    },
  },
];

interface GamesPageProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  onNavigate: (route: AppRoute) => void;
}

export function GamesPage({ profile, onUpdateProfile, onNavigate }: GamesPageProps) {
  const isSi = profile.uiLang === "si";
  const reducedMotion = Boolean(profile.reducedMotion);
  const { user, authReady } = useAuth();
  const [selectedGame, setSelectedGame] = useState<GameSlug | null>(null);
  const [difficulty, setDifficulty] = useState<GameDifficulty>("normal");
  const [soundOn, setSoundOn] = useState<boolean>(() => getGameSoundEnabled());
  const [dailyDrop, setDailyDrop] = useState<EvolutionRecord | null>(null);
  const [claimedDates, setClaimedDates] = useState<string[]>(() => getLocalClaimedDates());
  const [claimBusy, setClaimBusy] = useState(false);
  const [, setRefreshTick] = useState(0);

  useEffect(() => {
    if (selectedGame === null) {
      setRefreshTick((n) => n + 1);
    }
  }, [selectedGame]);

  useEffect(() => {
    let active = true;
    void fetchLatestEvolution().then((res) => {
      if (active && res?.latest) setDailyDrop(res.latest);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    void listClaimedDailyDatesCloud(user.uid)
      .then((dates) => {
        if (!active) return;
        setClaimedDates((prev) => Array.from(new Set([...prev, ...dates])));
      })
      .catch(() => {
        // Keep local claims if offline or not synced
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const dailyClaimed = Boolean(
    dailyDrop && claimedDates.includes(dailyDrop.dateKey)
  );

  const handleClaimDailyBonus = async () => {
    if (!dailyDrop || dailyClaimed || claimBusy) return;
    setClaimBusy(true);
    try {
      const bonus = Math.max(10, Math.min(250, dailyDrop.gameDrop.xpBonus));
      if (user) {
        await syncCloudUserProfile(user.uid, {
          displayName: profile.name,
          memory: profile.memory,
          uiLang: profile.uiLang,
          theme: profile.theme,
          rank: loadStormRank(),
        });
        const ok = await claimDailyMissionCloud(
          user.uid,
          dailyDrop.dateKey,
          dailyDrop.gameDrop.featuredGame,
          bonus
        );
        if (!ok) {
          markLocalDateClaimed(dailyDrop.dateKey);
          setClaimedDates((prev) => Array.from(new Set([...prev, dailyDrop.dateKey])));
          return;
        }
      }
      const nextRank = loadStormRank();
      nextRank.xp += bonus;
      saveStormRank(nextRank);
      if (user) {
        await syncCloudUserProfile(user.uid, {
          displayName: profile.name,
          memory: profile.memory,
          uiLang: profile.uiLang,
          theme: profile.theme,
          rank: nextRank,
        });
      }
      markLocalDateClaimed(dailyDrop.dateKey);
      setClaimedDates((prev) => Array.from(new Set([...prev, dailyDrop.dateKey])));
      setRefreshTick((n) => n + 1);
      playSfx("special", soundOn);
    } catch {
      // ignore offline claim failure; user can retry
    } finally {
      setClaimBusy(false);
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setGameSoundEnabled(next);
    if (next) playSfx("click", true);
  };

  const toggleReducedMotion = () => {
    onUpdateProfile({ ...profile, reducedMotion: !reducedMotion });
    playSfx("click", soundOn);
  };

  const activeItem = GAME_CATALOG.find((g) => g.id === selectedGame) ?? null;
  const stormRank = loadStormRank();
  const rankInfo = getRankInfo(stormRank.xp);

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-[#050914] dark:text-slate-100">
      {/* Ambient particle background only when browsing hub (keeps WebGL arena crisp & fast) */}
      {!activeItem && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-75">
          <ParticleField intensity="gaming" reducedMotion={reducedMotion} />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Controls Toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-3 dark:border-cyan-500/20 dark:bg-[#0a1224]/92">
          <div className="flex items-center gap-2">
            {activeItem ? (
              <button
                type="button"
                onClick={() => {
                  playSfx("click", soundOn);
                  setSelectedGame(null);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-cyan-500 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-cyan-400 dark:hover:text-cyan-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{isSi ? "Games Hub" : "All Games"}</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 px-2 text-xs font-semibold text-sky-700 dark:text-cyan-300">
                <Gamepad2 className="h-4 w-4" />
                <span>JARVIS GAMES</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Difficulty Selector */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-medium dark:border-slate-800 dark:bg-[#060b16]">
              {(["easy", "normal", "hard"] as GameDifficulty[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => {
                    setDifficulty(level);
                    playSfx("click", soundOn);
                  }}
                  className={`rounded-lg px-2.5 py-1 capitalize transition-colors ${
                    difficulty === level
                      ? "bg-white text-slate-950 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-200"
                      : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                soundOn
                  ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-800 dark:text-cyan-300"
                  : "border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
              }`}
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{soundOn ? "Sound On" : "Muted"}</span>
            </button>

            {/* Reduced Motion Toggle */}
            <button
              type="button"
              onClick={toggleReducedMotion}
              aria-pressed={reducedMotion}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                reducedMotion
                  ? "border-violet-500/40 bg-violet-500/15 text-violet-800 dark:text-violet-200"
                  : "border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
              <span>Reduced Motion</span>
            </button>
          </div>
        </div>

        {/* Active Game Arena */}
        {activeItem ? (
          <section className="rounded-3xl border border-slate-200 bg-slate-950 p-3 text-slate-100 shadow-[0_24px_80px_rgba(6,182,212,0.16)] sm:p-5 dark:border-cyan-500/25">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <p className="text-[11px] font-medium text-cyan-400">
                  {isSi ? activeItem.genreSi : activeItem.genreEn} ·{" "}
                  <span className="capitalize">{difficulty}</span>
                </p>
                <h1 className="mt-0.5 text-xl font-bold text-white sm:text-2xl">
                  {activeItem.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {GAME_CATALOG.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSfx("click", soundOn);
                      setSelectedGame(item.id);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      item.id === selectedGame
                        ? "bg-cyan-500 text-slate-950"
                        : "border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400/50 hover:text-white"
                    }`}
                  >
                    {item.id === "storm"
                      ? "Storm 3D"
                      : item.title.replace("JARVIS ", "").split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            <Suspense
              fallback={
                <div className="flex h-96 flex-col items-center justify-center gap-3 text-sm text-cyan-300">
                  <Sparkles className="h-6 w-6" />
                  <span>{isSi ? "3D Arena සූදානම් වෙමින්..." : "Loading game arena..."}</span>
                </div>
              }
            >
              {selectedGame === "storm" && (
                <StormBlade3DGame isSi={isSi} difficulty={difficulty} soundOn={soundOn} />
              )}
              {selectedGame === "robot" && (
                <RobotBattleGame isSi={isSi} difficulty={difficulty} soundOn={soundOn} />
              )}
              {selectedGame === "space" && (
                <SpaceBattleGame isSi={isSi} difficulty={difficulty} soundOn={soundOn} />
              )}
              {selectedGame === "racing" && (
                <RacingGame isSi={isSi} difficulty={difficulty} soundOn={soundOn} />
              )}
              {selectedGame === "puzzle" && (
                <PuzzleGame isSi={isSi} difficulty={difficulty} soundOn={soundOn} />
              )}
              {selectedGame === "memory" && (
                <MemoryGame isSi={isSi} difficulty={difficulty} soundOn={soundOn} />
              )}
            </Suspense>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-[11px] text-slate-400">
              <span>
                {isSi
                  ? "Local Rank / XP සහ Best scores ඔබේ browser එකේ පෞද්ගලිකවම සුරැකේ."
                  : "Local Rank / XP and Best scores are saved privately on this device (no fake global leaderboard)."}
              </span>
              <span className="tabular-nums text-amber-300">
                Local Best: {activeItem.readBest(difficulty)}
              </span>
            </div>
          </section>
        ) : (
          <>
            {/* Flagship Storm Blade 3D Hero */}
            <section className="relative mb-8 overflow-hidden rounded-3xl border border-cyan-500/35 bg-[#050914] shadow-[0_24px_80px_rgba(6,182,212,0.22)]">
              <img
                src={stormBladeArt}
                alt="Storm Blade 3D Arena warriors clashing above a floating shrine"
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-72 w-full object-cover opacity-70 sm:h-96"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#050914]/95 via-[#071024]/72 to-[#050914]/30" />
              <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Flame className="h-3.5 w-3.5" />
                  <span>{isSi ? "Featured 3D Game · Fighters 9" : "Featured 3D Arena Fighter · 9 Original Fighters"}</span>
                </p>
                <h1 className="mt-2 max-w-2xl text-balance text-3xl font-black tracking-tight text-white italic sm:text-5xl">
                  STORM BLADE: 3D ARENA
                </h1>
                <p className="mt-3 max-w-xl sinhala-text text-sm text-slate-100 sm:text-base">
                  {isSi
                    ? "100% original 3D elemental shinobi චරිත 9ක් — විවිධ කොණ්ඩා styles, face mask, cloaks, orbiting spirit orbs සහ signature Ultimates."
                    : "Choose from 9 original cel-shaded 3D elemental fighters with distinct hairstyles, cloth masks, cloaks, cosmic orbs, Substitution teleports, and Best-of-3 rounds."}
                </p>
                <p className="mt-2.5 text-xs font-medium tracking-wide text-cyan-300">
                  KAZE · GIN · KOHAKU · AETHER · HAYATE · HANA · KURO · ENMA · MIZU
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("special", soundOn);
                      setSelectedGame("storm");
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-6 py-3 text-sm font-black text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.45)] transition-transform hover:-translate-y-0.5"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isSi ? "Play Storm Blade 3D" : "Play Storm Blade 3D"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("app")}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-slate-950/60 px-4 py-3 text-sm font-medium text-white hover:bg-slate-900/80"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>{isSi ? "AI Chat වෙත යන්න" : "Back to AI Chat"}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Local Rank & XP Progress Bar */}
            <section className="mb-10 rounded-2xl border border-cyan-500/25 bg-white/90 p-5 dark:bg-[#0b1326]/92">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${rankInfo.tier.badgeBg} ${rankInfo.tier.color}`}
                  >
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {isSi ? "ඔබේ Local Rank (Storm Blade)" : "Your Local Rank (On-Device)"}
                    </div>
                    <div className={`text-lg font-black ${rankInfo.tier.color}`}>
                      {rankInfo.tier.label}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  <div>
                    <span className="text-slate-400">XP:</span>{" "}
                    <strong className="text-slate-950 dark:text-cyan-300">{stormRank.xp}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Wins:</span>{" "}
                    <strong className="text-slate-950 dark:text-white">
                      {stormRank.wins}/{stormRank.matches}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Best Combo:</span>{" "}
                    <strong className="text-slate-950 dark:text-amber-300">
                      {stormRank.bestCombo}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Streak:</span>{" "}
                    <strong className="text-slate-950 dark:text-violet-300">
                      {stormRank.streak}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-900">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-[width] duration-300"
                    style={{ width: `${Math.round(rankInfo.progress * 100)}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  <span>Initiate → Striker → Shadow Blade → Storm Knight → Tempest Master → Grand Sovereign</span>
                  <span>
                    {rankInfo.nextTier
                      ? `${rankInfo.xpNeeded} XP to ${rankInfo.nextTier.label}`
                      : "MAX RANK"}
                  </span>
                </div>
              </div>
            </section>

            {/* Today's Automated Daily Mission (from /api/evolution/latest) */}
            {dailyDrop && (
              <section className="mb-8 rounded-2xl border border-amber-400/40 bg-white/95 p-5 shadow-sm dark:bg-[#0d152a]/95">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>
                        {isSi ? "අද දවසේ Daily Mission" : "Today's Daily Mission"} ·{" "}
                        {dailyDrop.dateKey}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base font-bold text-slate-950 dark:text-white">
                      {dailyDrop.gameDrop.stormBladeChallenge.playerFighter} vs{" "}
                      {dailyDrop.gameDrop.stormBladeChallenge.rivalFighter} ·{" "}
                      {dailyDrop.gameDrop.stormBladeChallenge.arenaTheme}
                    </h2>
                    <p className="mt-1 sinhala-text text-xs text-slate-600 dark:text-slate-300">
                      {isSi ? dailyDrop.gameDrop.missionSi : dailyDrop.gameDrop.missionEn}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("click", soundOn);
                        setSelectedGame(dailyDrop.gameDrop.featuredGame);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:border-cyan-400"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Play {dailyDrop.gameDrop.featuredGame.toUpperCase()}</span>
                    </button>

                    <button
                      type="button"
                      disabled={dailyClaimed || claimBusy}
                      onClick={() => void handleClaimDailyBonus()}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        dailyClaimed
                          ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {dailyClaimed
                          ? isSi
                            ? "Claimed"
                            : "Claimed"
                          : claimBusy
                            ? "..."
                            : `Claim +${dailyDrop.gameDrop.xpBonus} XP`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate("updates")}
                      className="rounded-xl px-2.5 py-2 text-xs font-medium text-sky-600 hover:underline dark:text-cyan-300"
                    >
                      {isSi ? "All Updates" : "Updates"}
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* All 6 Original Games Grid */}
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-slate-950 sm:text-2xl dark:text-white">
                  {isSi ? "සියලු ක්‍රීඩා (6 Games)" : "All Playable Games (6)"}
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {isSi
                    ? "සියලුම Rank සහ ලකුණු ඔබේ browser එකේ Local ලෙස සුරැකේ (online global leaderboard නැත)."
                    : "All ranks and records are stored privately on this device (no fake global leaderboard)."}
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {GAME_CATALOG.map((game) => (
                  <article
                    key={game.id}
                    className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(6,182,212,0.18)] dark:bg-[#0b1222] ${
                      game.featured
                        ? "border-cyan-400/70 ring-1 ring-cyan-400/30"
                        : "border-slate-200 hover:border-cyan-500/50 dark:border-slate-800"
                    }`}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
                      <img
                        src={game.art}
                        alt={game.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
                      <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between text-[11px] font-medium text-white">
                        <span className={game.featured ? "text-amber-300 font-bold" : "text-cyan-300"}>
                          {isSi ? game.genreSi : game.genreEn}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums text-amber-300">
                          <Trophy className="h-3 w-3" />
                          <span>{game.readBest(difficulty)}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="text-base font-bold text-slate-950 dark:text-white">
                        {game.title}
                      </h3>
                      <p className="mt-2 flex-1 sinhala-text text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {isSi ? game.descSi : game.descEn}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx(game.featured ? "special" : "click", soundOn);
                          setSelectedGame(game.id);
                        }}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:from-sky-500 hover:to-indigo-500 dark:from-cyan-400 dark:via-sky-400 dark:to-blue-500 dark:text-slate-950"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>{game.featured ? "Play 3D Arena" : "Play Now"}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Quick In-Chat Arcade Callout */}
            <section className="mt-10 rounded-2xl border border-slate-200 bg-white/85 p-6 sm:p-7 dark:border-slate-800 dark:bg-[#0b1222]/85">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-950 dark:text-white">
                    {isSi
                      ? "AI Chat අතරතුර කුඩා ක්‍රීඩා (Mini-Games)"
                      : "Quick Mini-Games inside AI Chat"}
                  </h2>
                  <p className="mt-1 sinhala-text text-xs text-slate-600 dark:text-slate-400">
                    {isSi
                      ? "Chat පිටුවේදී X/O (9×9, 6×6, 3×3 Grid), Snake සහ Star Catch drawer එක ඕනෑම වේලාවක විවෘත කළ හැක."
                      : "While chatting with JARVIS AI, open the floating Arcade drawer anytime for 9×9 / 6×6 / 3×3 X/O Grid, Snake, and Star Catch."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("app")}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-900 hover:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:border-cyan-400"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>{isSi ? "Chat එකට යන්න" : "Open Chat Workspace"}</span>
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
