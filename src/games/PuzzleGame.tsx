import { useCallback, useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Trophy } from "lucide-react";
import { playSfx, readGameBest, writeGameBest } from "../utils/gameAudio.ts";
import type { GameDifficulty } from "./RobotBattleGame.tsx";

interface GameProps {
  isSi: boolean;
  difficulty: GameDifficulty;
  soundOn: boolean;
}

function getGridSize(difficulty: GameDifficulty): number {
  if (difficulty === "easy") return 3;
  if (difficulty === "hard") return 5;
  return 4;
}

function createSolvedBoard(size: number): number[] {
  const total = size * size;
  return Array.from({ length: total }, (_, i) => (i + 1) % total);
}

function isSolved(board: number[]): boolean {
  for (let i = 0; i < board.length - 1; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[board.length - 1] === 0;
}

function getNeighborIndices(emptyIdx: number, size: number): number[] {
  const row = Math.floor(emptyIdx / size);
  const col = emptyIdx % size;
  const neighbors: number[] = [];
  if (row > 0) neighbors.push(emptyIdx - size);
  if (row < size - 1) neighbors.push(emptyIdx + size);
  if (col > 0) neighbors.push(emptyIdx - 1);
  if (col < size - 1) neighbors.push(emptyIdx + 1);
  return neighbors;
}

/** Shuffle via guaranteed-solvable legal blank moves. */
function shuffleBoard(size: number): number[] {
  const board = createSolvedBoard(size);
  let emptyIdx = board.length - 1;
  let lastIdx = -1;
  const steps = size === 3 ? 60 : size === 4 ? 130 : 220;
  for (let i = 0; i < steps; i++) {
    const candidates = getNeighborIndices(emptyIdx, size).filter((n) => n !== lastIdx);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
    board[emptyIdx] = board[pick];
    board[pick] = 0;
    lastIdx = emptyIdx;
    emptyIdx = pick;
  }
  if (isSolved(board)) {
    const n = getNeighborIndices(emptyIdx, size)[0];
    board[emptyIdx] = board[n];
    board[n] = 0;
  }
  return board;
}

function bestKey(difficulty: GameDifficulty): string {
  return `jarvis_puzzle_best_v1_${difficulty}`;
}

export default function PuzzleGame({ isSi, difficulty, soundOn }: GameProps) {
  const size = getGridSize(difficulty);
  const [board, setBoard] = useState<number[]>(() => shuffleBoard(size));
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [won, setWon] = useState(false);
  const [started, setStarted] = useState(false);
  const [bestMoves, setBestMoves] = useState(() => readGameBest(bestKey(difficulty)));

  const restart = useCallback(
    (diff: GameDifficulty = difficulty) => {
      const nextSize = getGridSize(diff);
      setBoard(shuffleBoard(nextSize));
      setMoves(0);
      setSeconds(0);
      setPaused(false);
      setWon(false);
      setStarted(false);
      setBestMoves(readGameBest(bestKey(diff)));
      playSfx("click", soundOn);
    },
    [difficulty, soundOn]
  );

  useEffect(() => {
    setBoard(shuffleBoard(getGridSize(difficulty)));
    setMoves(0);
    setSeconds(0);
    setPaused(false);
    setWon(false);
    setStarted(false);
    setBestMoves(readGameBest(bestKey(difficulty)));
  }, [difficulty]);

  useEffect(() => {
    if (!started || paused || won) return;
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [started, paused, won]);

  const moveTile = useCallback(
    (tileIdx: number) => {
      if (paused || won) return;
      const emptyIdx = board.indexOf(0);
      const rowA = Math.floor(tileIdx / size);
      const colA = tileIdx % size;
      const rowB = Math.floor(emptyIdx / size);
      const colB = emptyIdx % size;
      if (Math.abs(rowA - rowB) + Math.abs(colA - colB) !== 1) return;

      const next = board.slice();
      next[emptyIdx] = next[tileIdx];
      next[tileIdx] = 0;

      const nextMoves = moves + 1;
      setBoard(next);
      setMoves(nextMoves);
      if (!started) setStarted(true);

      if (isSolved(next)) {
        setWon(true);
        playSfx("win", soundOn);
        const currentBest = readGameBest(bestKey(difficulty));
        if (currentBest === 0 || nextMoves < currentBest) {
          writeGameBest(bestKey(difficulty), nextMoves);
          setBestMoves(nextMoves);
        }
      } else {
        const landedCorrect = next[emptyIdx] === emptyIdx + 1;
        playSfx(landedCorrect ? "score" : "click", soundOn);
      }
    },
    [board, difficulty, moves, paused, size, soundOn, started, won]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused || won) return;
      const emptyIdx = board.indexOf(0);
      const row = Math.floor(emptyIdx / size);
      const col = emptyIdx % size;
      let target = -1;
      if (e.key === "ArrowUp" && row < size - 1) target = emptyIdx + size;
      if (e.key === "ArrowDown" && row > 0) target = emptyIdx - size;
      if (e.key === "ArrowLeft" && col < size - 1) target = emptyIdx + 1;
      if (e.key === "ArrowRight" && col > 0) target = emptyIdx - 1;
      if (target >= 0) {
        e.preventDefault();
        moveTile(target);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [board, moveTile, paused, size, won]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const inOrderCount = board.filter((v, i) => v !== 0 && v === i + 1).length;

  return (
    <div className="flex flex-col items-center">
      {/* HUD */}
      <div className="mb-4 flex w-full max-w-md flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/20 bg-slate-950/70 px-4 py-3 text-xs text-slate-200">
        <div className="flex items-center gap-4 tabular-nums">
          <div>
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">
              {isSi ? "Moves" : "Moves"}
            </div>
            <div className="text-lg font-bold text-cyan-300">{moves}</div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">
              {isSi ? "කාලය" : "Time"}
            </div>
            <div className="text-lg font-bold text-white">
              {mins}:{secs}
            </div>
          </div>
          <div>
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">
              {isSi ? "සැකසුම" : "Aligned"}
            </div>
            <div className="text-lg font-bold text-violet-300">
              {inOrderCount}/{size * size - 1}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 tabular-nums">
            <Trophy className="h-3.5 w-3.5" />
            <span>
              {isSi ? "Local Best:" : "Local Best:"} {bestMoves > 0 ? `${bestMoves}` : "—"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            disabled={won}
            aria-label={paused ? "Resume game" : "Pause game"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/50 hover:text-cyan-300 disabled:opacity-40"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => restart()}
            aria-label="Restart puzzle"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/50 hover:text-cyan-300"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Board */}
      <div className="relative w-full max-w-md rounded-2xl border border-cyan-500/30 bg-[#060c1a] p-3.5 shadow-[0_0_40px_rgba(34,211,238,0.12)] sm:p-4">
        <div
          className="grid gap-2 sm:gap-2.5"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {board.map((val, idx) => {
            if (val === 0) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="aspect-square rounded-xl border border-dashed border-slate-800 bg-slate-950/60"
                />
              );
            }
            const correct = val === idx + 1;
            return (
              <button
                key={val}
                type="button"
                onClick={() => moveTile(idx)}
                className={`aspect-square rounded-xl border text-lg font-bold tabular-nums transition-all active:scale-95 sm:text-xl ${
                  correct
                    ? "border-cyan-400/70 bg-gradient-to-br from-cyan-500/25 via-blue-600/25 to-indigo-600/25 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.22)]"
                    : "border-slate-700/80 bg-gradient-to-br from-slate-800 to-slate-900 text-white hover:border-violet-400/60 hover:from-slate-700 hover:to-slate-800"
                }`}
              >
                {val}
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
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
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
              {isSi ? "ප්‍රහේලිකාව ජයගත්තා!" : "Puzzle Solved!"}
            </h3>
            <p className="mt-1.5 text-sm text-cyan-200 tabular-nums">
              {moves} {isSi ? "moves" : "moves"} · {mins}:{secs}
            </p>
            <button
              type="button"
              onClick={() => restart()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:from-cyan-300 hover:to-blue-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isSi ? "නැවත ක්‍රීඩා කරන්න" : "Play Again"}</span>
            </button>
          </div>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-slate-400">
        {isSi
          ? `1 සිට ${size * size - 1} දක්වා පිළිවෙළට සකස් කරන්න. Tile එක click කරන්න හෝ Arrow keys භාවිතා කරන්න.`
          : `Arrange numbers 1 to ${size * size - 1} in order. Tap/click adjacent tiles or use Arrow keys.`}
      </p>
    </div>
  );
}
