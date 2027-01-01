import { useCallback, useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Atom,
  Compass,
  Cpu,
  Flame,
  Globe,
  Layers,
  Orbit,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from "lucide-react";
import { playSfx, readGameBest, writeGameBest } from "../utils/gameAudio.ts";
import type { GameDifficulty } from "./RobotBattleGame.tsx";

interface GameProps {
  isSi: boolean;
  difficulty: GameDifficulty;
  soundOn: boolean;
}

interface IconDef {
  id: string;
  label: string;
  Icon: LucideIcon;
  tint: string;
}

interface Card {
  uid: number;
  iconId: string;
  flipped: boolean;
  matched: boolean;
}

const ICON_POOL: IconDef[] = [
  { id: "cpu", label: "Core", Icon: Cpu, tint: "text-cyan-300" },
  { id: "rocket", label: "Rocket", Icon: Rocket, tint: "text-sky-300" },
  { id: "shield", label: "Shield", Icon: Shield, tint: "text-emerald-300" },
  { id: "zap", label: "Energy", Icon: Zap, tint: "text-amber-300" },
  { id: "globe", label: "World", Icon: Globe, tint: "text-blue-300" },
  { id: "sparkles", label: "Pulse", Icon: Sparkles, tint: "text-violet-300" },
  { id: "atom", label: "Atom", Icon: Atom, tint: "text-fuchsia-300" },
  { id: "compass", label: "Nav", Icon: Compass, tint: "text-teal-300" },
  { id: "flame", label: "Nova", Icon: Flame, tint: "text-orange-300" },
  { id: "star", label: "Star", Icon: Star, tint: "text-yellow-300" },
  { id: "orbit", label: "Orbit", Icon: Orbit, tint: "text-indigo-300" },
  { id: "layers", label: "Matrix", Icon: Layers, tint: "text-rose-300" },
];

const ICON_MAP = new Map<string, IconDef>(ICON_POOL.map((d) => [d.id, d]));

function getConfig(difficulty: GameDifficulty): { pairs: number; cols: number } {
  if (difficulty === "easy") return { pairs: 6, cols: 4 };
  if (difficulty === "hard") return { pairs: 12, cols: 6 };
  return { pairs: 8, cols: 4 };
}

function buildDeck(pairs: number): Card[] {
  const chosen = ICON_POOL.slice(0, pairs);
  const raw: Card[] = [];
  let uid = 1;
  for (const item of chosen) {
    raw.push({ uid: uid++, iconId: item.id, flipped: false, matched: false });
    raw.push({ uid: uid++, iconId: item.id, flipped: false, matched: false });
  }
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw;
}

function bestKey(difficulty: GameDifficulty): string {
  return `jarvis_memory_best_v1_${difficulty}`;
}

export default function MemoryGame({ isSi, difficulty, soundOn }: GameProps) {
  const { pairs, cols } = getConfig(difficulty);
  const [deck, setDeck] = useState<Card[]>(() => buildDeck(pairs));
  const [openIndices, setOpenIndices] = useState<number[]>([]);
  const [flips, setFlips] = useState(0);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [won, setWon] = useState(false);
  const [bestScore, setBestScore] = useState(() => readGameBest(bestKey(difficulty)));
  const lockRef = useRef(false);

  const reset = useCallback(
    (diff: GameDifficulty = difficulty) => {
      const cfg = getConfig(diff);
      lockRef.current = false;
      setDeck(buildDeck(cfg.pairs));
      setOpenIndices([]);
      setFlips(0);
      setCombo(0);
      setScore(0);
      setSeconds(0);
      setStarted(false);
      setPaused(false);
      setWon(false);
      setBestScore(readGameBest(bestKey(diff)));
      playSfx("click", soundOn);
    },
    [difficulty, soundOn]
  );

  useEffect(() => {
    const cfg = getConfig(difficulty);
    lockRef.current = false;
    setDeck(buildDeck(cfg.pairs));
    setOpenIndices([]);
    setFlips(0);
    setCombo(0);
    setScore(0);
    setSeconds(0);
    setStarted(false);
    setPaused(false);
    setWon(false);
    setBestScore(readGameBest(bestKey(difficulty)));
  }, [difficulty]);

  useEffect(() => {
    if (!started || paused || won) return;
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [started, paused, won]);

  const handleFlip = (idx: number) => {
    if (paused || won || lockRef.current) return;
    const card = deck[idx];
    if (!card || card.flipped || card.matched) return;
    if (openIndices.includes(idx)) return;

    if (!started) setStarted(true);
    playSfx("flip", soundOn);

    const nextDeck = deck.slice();
    nextDeck[idx] = { ...card, flipped: true };
    const nextOpen = [...openIndices, idx];
    setDeck(nextDeck);
    setOpenIndices(nextOpen);
    setFlips((f) => f + 1);

    if (nextOpen.length === 2) {
      const [firstIdx, secondIdx] = nextOpen;
      const first = nextDeck[firstIdx];
      const second = nextDeck[secondIdx];
      lockRef.current = true;

      if (first.iconId === second.iconId) {
        window.setTimeout(() => {
          setDeck((prev) => {
            const updated = prev.slice();
            updated[firstIdx] = { ...updated[firstIdx], matched: true };
            updated[secondIdx] = { ...updated[secondIdx], matched: true };
            const allMatched = updated.every((c) => c.matched);
            if (allMatched) {
              setWon(true);
              playSfx("win", soundOn);
            } else {
              playSfx("match", soundOn);
            }
            return updated;
          });
          setCombo((c) => {
            const nextCombo = c + 1;
            setScore((s) => {
              const nextScore = s + 100 * nextCombo;
              const currentBest = readGameBest(bestKey(difficulty));
              if (nextScore > currentBest) {
                writeGameBest(bestKey(difficulty), nextScore);
                setBestScore(nextScore);
              }
              return nextScore;
            });
            return nextCombo;
          });
          setOpenIndices([]);
          lockRef.current = false;
        }, 260);
      } else {
        window.setTimeout(() => {
          setDeck((prev) => {
            const updated = prev.slice();
            updated[firstIdx] = { ...updated[firstIdx], flipped: false };
            updated[secondIdx] = { ...updated[secondIdx], flipped: false };
            return updated;
          });
          setCombo(0);
          setOpenIndices([]);
          lockRef.current = false;
        }, 680);
      }
    }
  };

  const matchedPairs = Math.floor(deck.filter((c) => c.matched).length / 2);
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div className="flex flex-col items-center">
      {/* HUD */}
      <div className="mb-4 flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/20 bg-slate-950/70 px-4 py-3 text-xs text-slate-200">
        <div className="flex items-center gap-4 tabular-nums">
          <div>
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">Score</div>
            <div className="text-lg font-bold text-cyan-300">{score}</div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">Combo</div>
            <div className="text-lg font-bold text-violet-300">×{Math.max(1, combo)}</div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">
              {isSi ? "යුගල" : "Pairs"}
            </div>
            <div className="text-lg font-bold text-white">
              {matchedPairs}/{pairs}
            </div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">
              {isSi ? "කාලය" : "Time"}
            </div>
            <div className="text-lg font-bold text-slate-200">
              {mins}:{secs}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 tabular-nums">
            <Trophy className="h-3.5 w-3.5" />
            <span>Local Best: {bestScore}</span>
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            disabled={won}
            aria-label={paused ? "Resume game" : "Pause game"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-violet-400/50 hover:text-violet-300 disabled:opacity-40"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => reset()}
            aria-label="Restart memory game"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-violet-400/50 hover:text-violet-300"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Card Grid */}
      <div className="relative w-full max-w-2xl rounded-2xl border border-violet-500/30 bg-[#060c1a] p-3.5 shadow-[0_0_40px_rgba(139,92,246,0.14)] sm:p-5">
        <div
          className={`grid gap-2 sm:gap-3 ${
            cols === 6 ? "grid-cols-4 sm:grid-cols-6" : "grid-cols-4"
          }`}
        >
          {deck.map((card, idx) => {
            const def = ICON_MAP.get(card.iconId);
            const revealed = card.flipped || card.matched;
            const Icon = def?.Icon ?? Sparkles;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(idx)}
                aria-label={revealed ? def?.label ?? "Matched card" : "Hidden memory card"}
                className={`group flex aspect-square flex-col items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 ${
                  card.matched
                    ? "border-emerald-400/60 bg-gradient-to-br from-emerald-500/20 via-cyan-500/15 to-blue-600/20 shadow-[0_0_16px_rgba(16,185,129,0.22)]"
                    : card.flipped
                      ? "border-cyan-400/75 bg-gradient-to-br from-sky-900/90 to-indigo-950/90"
                      : "border-slate-700/80 bg-gradient-to-br from-slate-900 to-[#0e172d] hover:border-violet-400/60"
                }`}
              >
                {revealed ? (
                  <>
                    <Icon className={`h-6 w-6 sm:h-7 sm:w-7 ${def?.tint ?? "text-cyan-300"}`} />
                    <span className="mt-1 hidden text-[10px] font-medium text-slate-300 sm:block">
                      {def?.label}
                    </span>
                  </>
                ) : (
                  <span className="text-lg font-bold tracking-wider text-slate-600 transition-colors group-hover:text-violet-300">
                    J
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {paused && !won && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/85 backdrop-blur-sm">
            <p className="text-lg font-bold text-white">
              {isSi ? "විරාමය (Paused)" : "Paused"}
            </p>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-400"
            >
              <Play className="h-4 w-4" />
              <span>{isSi ? "නැවත අරඹන්න" : "Resume"}</span>
            </button>
          </div>
        )}

        {won && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/90 p-6 text-center backdrop-blur-sm">
            <Trophy className="h-10 w-10 text-amber-300" />
            <h3 className="mt-3 text-2xl font-bold text-white">
              {isSi ? "සියලු යුගල සොයාගත්තා!" : "Memory Matrix Complete!"}
            </h3>
            <p className="mt-1.5 text-sm text-cyan-200 tabular-nums">
              {isSi ? "Score:" : "Score:"} {score} · {flips} {isSi ? "flips" : "flips"} · {mins}:
              {secs}
            </p>
            <button
              type="button"
              onClick={() => reset()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-400 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:from-violet-300 hover:to-cyan-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isSi ? "නැවත ක්‍රීඩා කරන්න" : "Play Again"}</span>
            </button>
          </div>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-slate-400">
        {isSi
          ? "එකම සංකේත යුගල සොයාගන්න. අඛණ්ඩව නිවැරදිව ගැළපුවොත් combo bonus ලැබේ!"
          : "Match identical icon pairs. Consecutive matches multiply your score combo!"}
      </p>
    </div>
  );
}
