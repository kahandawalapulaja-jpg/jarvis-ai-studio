import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Gamepad2,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";

interface MiniGameDrawerProps {
  open: boolean;
  isSi: boolean;
  isGenerating?: boolean;
  initialGame?: GameId;
  onClose: () => void;
  onOpenGames?: () => void;
}

type GameId = "snake" | "tictactoe" | "catcher";

const LS_SNAKE_BEST = "jarvis_game_snake_best_v1";
const LS_CATCH_BEST = "jarvis_game_catch_best_v1";
const LS_TTT_WINS = "jarvis_game_ttt_wins_v1";

function readBest(key: string): number {
  try {
    const val = Number(localStorage.getItem(key) || "0");
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function writeBest(key: string, val: number) {
  try {
    localStorage.setItem(key, String(val));
  } catch {
    // ignore storage errors
  }
}

// --- Game 1: Neon Snake ---
const GRID = 16;

type Point = { x: number; y: number };

function SnakeGame({ isSi }: { isSi: boolean }) {
  const [snake, setSnake] = useState<Point[]>([
    { x: 7, y: 8 },
    { x: 6, y: 8 },
    { x: 5, y: 8 },
  ]);
  const [food, setFood] = useState<Point>({ x: 12, y: 8 });
  const [dir, setDir] = useState<Point>({ x: 1, y: 0 });
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readBest(LS_SNAKE_BEST));
  const [gameOver, setGameOver] = useState(false);
  const [running, setRunning] = useState(true);

  const dirRef = useRef(dir);
  dirRef.current = dir;

  const spawnFood = useCallback((body: Point[]): Point => {
    const occupied = new Set(body.map((p) => `${p.x},${p.y}`));
    for (let i = 0; i < 64; i++) {
      const p = {
        x: Math.floor(Math.random() * GRID),
        y: Math.floor(Math.random() * GRID),
      };
      if (!occupied.has(`${p.x},${p.y}`)) return p;
    }
    return { x: 0, y: 0 };
  }, []);

  const reset = () => {
    const init = [
      { x: 7, y: 8 },
      { x: 6, y: 8 },
      { x: 5, y: 8 },
    ];
    setSnake(init);
    setFood(spawnFood(init));
    setDir({ x: 1, y: 0 });
    dirRef.current = { x: 1, y: 0 };
    setScore(0);
    setGameOver(false);
    setRunning(true);
  };

  const changeDir = useCallback((nx: number, ny: number) => {
    const cur = dirRef.current;
    if (cur.x === -nx && cur.y === -ny) return;
    setDir({ x: nx, y: ny });
    dirRef.current = { x: nx, y: ny };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        changeDir(0, -1);
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        changeDir(0, 1);
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        changeDir(-1, 0);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        changeDir(1, 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [changeDir]);

  useEffect(() => {
    if (!running || gameOver) return;
    const speed = Math.max(95, 165 - score * 4);
    const timer = window.setInterval(() => {
      setSnake((prev) => {
        const d = dirRef.current;
        const head = {
          x: (prev[0].x + d.x + GRID) % GRID,
          y: (prev[0].y + d.y + GRID) % GRID,
        };
        if (prev.some((s) => s.x === head.x && s.y === head.y)) {
          setGameOver(true);
          setRunning(false);
          return prev;
        }
        const next = [head, ...prev];
        if (head.x === food.x && head.y === food.y) {
          setScore((sc) => {
            const ns = sc + 1;
            if (ns > best) {
              setBest(ns);
              writeBest(LS_SNAKE_BEST, ns);
            }
            return ns;
          });
          setFood(spawnFood(next));
          return next;
        }
        next.pop();
        return next;
      });
    }, speed);
    return () => window.clearInterval(timer);
  }, [running, gameOver, food, best, score, spawnFood]);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 flex w-full items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
        <span className="tabular-nums">
          {isSi ? "ලකුණු" : "Score"}:{" "}
          <strong className="text-sky-600 dark:text-sky-400">{score}</strong>
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Trophy className="h-3.5 w-3.5 text-amber-500" />
          <strong>{best}</strong>
        </span>
      </div>

      <div
        className="relative grid aspect-square w-full max-w-[280px] overflow-hidden rounded-xl border border-sky-300/60 bg-slate-950 p-1 shadow-inner dark:border-sky-500/30"
        style={{
          gridTemplateColumns: `repeat(${GRID}, 1fr)`,
          gridTemplateRows: `repeat(${GRID}, 1fr)`,
        }}
      >
        {Array.from({ length: GRID * GRID }).map((_, idx) => {
          const x = idx % GRID;
          const y = Math.floor(idx / GRID);
          const isHead = snake[0].x === x && snake[0].y === y;
          const isBody = !isHead && snake.some((s) => s.x === x && s.y === y);
          const isFood = food.x === x && food.y === y;
          return (
            <div key={idx} className="p-[1px]">
              <div
                className={`h-full w-full rounded-[3px] transition-colors ${
                  isHead
                    ? "bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
                    : isBody
                      ? "bg-sky-500/80"
                      : isFood
                        ? "animate-pulse rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                        : "bg-slate-900/60"
                }`}
              />
            </div>
          );
        })}

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <div className="text-base font-bold text-white">
              {isSi ? "Game Over!" : "Game Over"}
            </div>
            <div className="mt-1 text-xs text-sky-300 tabular-nums">
              {isSi ? `ලකුණු: ${score}` : `Score: ${score}`}
            </div>
            <button
              type="button"
              onClick={reset}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isSi ? "නැවත" : "Play again"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Touch / Mouse D-Pad */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <div />
        <button
          type="button"
          onClick={() => changeDir(0, -1)}
          aria-label="Up"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-sky-500/25"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <div />
        <button
          type="button"
          onClick={() => changeDir(-1, 0)}
          aria-label="Left"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-sky-500/25"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => changeDir(0, 1)}
          aria-label="Down"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-sky-500/25"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => changeDir(1, 0)}
          aria-label="Right"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-sky-500/25"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 text-[10px] text-slate-500">
        {isSi ? "Arrow keys / WASD හෝ buttons භාවිතා කරන්න" : "Use Arrow keys, WASD, or buttons"}
      </p>
    </div>
  );
}

// --- Game 2: Multi-Grid X/O Arena (Gomoku / Tic-Tac-Toe vs JARVIS) ---
type Cell = "X" | "O" | null;
type BoardSize = 3 | 6 | 9;

const BOARD_PRESETS: Array<{ size: BoardSize; winLen: number; label: string }> = [
  { size: 9, winLen: 5, label: "9×9 (5)" },
  { size: 6, winLen: 4, label: "6×6 (4)" },
  { size: 3, winLen: 3, label: "3×3 (3)" },
];

const AXES: Array<[number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

function checkWinnerN(
  b: Cell[],
  size: number,
  winLen: number
): { winner: Cell; line: number[] } | null {
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const start = b[r * size + c];
      if (!start) continue;
      for (const [dc, dr] of AXES) {
        const endC = c + dc * (winLen - 1);
        const endR = r + dr * (winLen - 1);
        if (endC < 0 || endC >= size || endR < 0 || endR >= size) continue;
        const line: number[] = [r * size + c];
        let ok = true;
        for (let k = 1; k < winLen; k++) {
          const idx = (r + dr * k) * size + (c + dc * k);
          if (b[idx] !== start) {
            ok = false;
            break;
          }
          line.push(idx);
        }
        if (ok) return { winner: start, line };
      }
    }
  }
  return null;
}

function scoreLineForCell(
  b: Cell[],
  size: number,
  winLen: number,
  r: number,
  c: number,
  mark: "X" | "O"
): number {
  let score = 0;
  for (const [dc, dr] of AXES) {
    let count = 1;
    let openEnds = 0;
    for (const dir of [-1, 1]) {
      let nr = r + dr * dir;
      let nc = c + dc * dir;
      while (
        nr >= 0 &&
        nr < size &&
        nc >= 0 &&
        nc < size &&
        b[nr * size + nc] === mark
      ) {
        count++;
        nr += dr * dir;
        nc += dc * dir;
      }
      if (
        nr >= 0 &&
        nr < size &&
        nc >= 0 &&
        nc < size &&
        b[nr * size + nc] === null
      ) {
        openEnds++;
      }
    }
    if (count >= winLen) score += 100000;
    else if (count === winLen - 1 && openEnds === 2) score += 12000;
    else if (count === winLen - 1 && openEnds === 1) score += 3200;
    else if (count === winLen - 2 && openEnds === 2) score += 650;
    else if (count === winLen - 2 && openEnds === 1) score += 120;
    else if (openEnds > 0) score += count * 18 + openEnds * 6;
  }
  return score;
}

function pickJarvisMoveN(b: Cell[], size: number, winLen: number): number {
  const empty: number[] = [];
  for (let i = 0; i < b.length; i++) {
    if (b[i] === null) empty.push(i);
  }
  if (empty.length === 0) return -1;

  // On larger boards, prefer candidates near existing marks (or center if empty)
  const center = (size - 1) / 2;
  const hasAny = empty.length < b.length;
  let bestScore = -1;
  let bestMoves: number[] = [];

  for (const idx of empty) {
    const r = Math.floor(idx / size);
    const c = idx % size;

    if (hasAny && size >= 6) {
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && b[nr * size + nc] !== null) {
            near = true;
            break;
          }
        }
      }
      if (!near) continue;
    }

    const attack = scoreLineForCell(b, size, winLen, r, c, "O");
    const defend = scoreLineForCell(b, size, winLen, r, c, "X");
    const centerBias = Math.max(0, size - (Math.abs(r - center) + Math.abs(c - center))) * 2.5;
    const total = attack * 1.08 + defend + centerBias + Math.random() * 4;

    if (total > bestScore + 0.01) {
      bestScore = total;
      bestMoves = [idx];
    } else if (Math.abs(total - bestScore) <= 0.01) {
      bestMoves.push(idx);
    }
  }

  if (bestMoves.length > 0) {
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }
  return Math.floor(size / 2) * size + Math.floor(size / 2);
}

function TicTacToeGame({ isSi }: { isSi: boolean }) {
  const [size, setSize] = useState<BoardSize>(9);
  const winLen = BOARD_PRESETS.find((p) => p.size === size)?.winLen ?? 5;
  const [board, setBoard] = useState<Cell[]>(() => Array(9 * 9).fill(null));
  const [wins, setWins] = useState(() => readBest(LS_TTT_WINS));
  const [losses, setLosses] = useState(0);
  const [draws, setDraws] = useState(0);
  const [lastAiIdx, setLastAiIdx] = useState<number | null>(null);
  const [status, setStatus] = useState<"playing" | "win" | "lose" | "draw">(
    "playing"
  );
  const [winLine, setWinLine] = useState<number[]>([]);

  const switchSize = (nextSize: BoardSize) => {
    setSize(nextSize);
    setBoard(Array(nextSize * nextSize).fill(null));
    setStatus("playing");
    setWinLine([]);
    setLastAiIdx(null);
  };

  const reset = () => {
    setBoard(Array(size * size).fill(null));
    setStatus("playing");
    setWinLine([]);
    setLastAiIdx(null);
  };

  const handleCell = (idx: number) => {
    if (board[idx] !== null || status !== "playing") return;
    const next = [...board];
    next[idx] = "X";

    const playerRes = checkWinnerN(next, size, winLen);
    if (playerRes?.winner === "X") {
      setBoard(next);
      setWinLine(playerRes.line);
      setStatus("win");
      const nw = wins + 1;
      setWins(nw);
      writeBest(LS_TTT_WINS, nw);
      return;
    }
    if (next.every((c) => c !== null)) {
      setBoard(next);
      setStatus("draw");
      setDraws((d) => d + 1);
      return;
    }

    const aiIdx = pickJarvisMoveN(next, size, winLen);
    if (aiIdx !== -1) {
      next[aiIdx] = "O";
      setLastAiIdx(aiIdx);
    }
    const aiRes = checkWinnerN(next, size, winLen);
    setBoard(next);
    if (aiRes?.winner === "O") {
      setWinLine(aiRes.line);
      setStatus("lose");
      setLosses((l) => l + 1);
    } else if (next.every((c) => c !== null)) {
      setStatus("draw");
      setDraws((d) => d + 1);
    }
  };

  const moveCount = board.reduce((acc, c) => acc + (c ? 1 : 0), 0);
  const gridClass =
    size === 9
      ? "w-full grid-cols-9 gap-[3px]"
      : size === 6
        ? "w-full grid-cols-6 gap-1.5"
        : "w-full max-w-[216px] grid-cols-3 gap-2";

  const cellTextClass =
    size === 9
      ? "rounded-[6px] text-[13px] font-extrabold leading-none"
      : size === 6
        ? "rounded-lg text-lg font-extrabold leading-none"
        : "rounded-xl text-2xl font-extrabold leading-none";

  return (
    <div className="flex flex-col items-center">
      {/* Compact board size selector */}
      <div className="mb-2.5 flex w-full items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900">
          {BOARD_PRESETS.map((preset) => (
            <button
              key={preset.size}
              type="button"
              onClick={() => switchSize(preset.size)}
              className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors tabular-nums ${
                size === preset.size
                  ? "bg-white text-sky-700 shadow-sm dark:bg-sky-400 dark:text-slate-950"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={reset}
          title={isSi ? "අලුතෙන් අරඹන්න" : "Reset board"}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{isSi ? "නැවත" : "Reset"}</span>
        </button>
      </div>

      {/* Quiet inline score line (no pills) */}
      <div className="mb-2.5 flex w-full items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
        <span className="font-medium">
          <span className="font-bold text-sky-600 dark:text-sky-400">X</span>
          <span className="mx-1 text-slate-400">vs</span>
          <span className="font-bold text-rose-500 dark:text-rose-400">O</span>
          <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
          <span className="tabular-nums text-slate-500 dark:text-slate-400">
            {isSi ? `${winLen}ක් පේළියට` : `${winLen} in a row`}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Trophy className="h-3 w-3 text-amber-500" />
          <strong className="text-slate-900 dark:text-white">{wins}</strong>
          <span className="text-slate-400">·</span>
          <span className="text-slate-500 dark:text-slate-400">
            {losses}L / {draws}D
          </span>
        </span>
      </div>

      {/* Compact multi-grid board */}
      <div
        className={`grid rounded-xl border border-slate-200/90 bg-slate-100/70 p-1.5 dark:border-slate-800 dark:bg-[#060c18] ${gridClass}`}
      >
        {board.map((cell, idx) => {
          const highlight = winLine.includes(idx);
          const isLastAi = idx === lastAiIdx && status === "playing";
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCell(idx)}
              aria-label={`Row ${Math.floor(idx / size) + 1} Column ${(idx % size) + 1}`}
              className={`flex aspect-square items-center justify-center border transition-all ${cellTextClass} ${
                highlight
                  ? "border-emerald-400 bg-emerald-500/25 text-emerald-600 shadow-[0_0_8px_rgba(16,185,129,0.35)] dark:text-emerald-300"
                  : isLastAi
                    ? "border-rose-400/80 bg-rose-50 dark:border-rose-400/70 dark:bg-rose-500/15"
                    : "border-slate-200/90 bg-white hover:border-sky-400 hover:bg-sky-50/80 dark:border-slate-800 dark:bg-[#0f172a] dark:hover:border-sky-500/60 dark:hover:bg-slate-800"
              } ${
                highlight
                  ? ""
                  : cell === "X"
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-rose-500 dark:text-rose-400"
              }`}
            >
              {cell}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex min-h-[30px] w-full items-center justify-between gap-2">
        {status !== "playing" ? (
          <>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {status === "win"
                ? isSi
                  ? "සුපිරි! ඔයා දිනුවා!"
                  : "You won!"
                : status === "lose"
                  ? isSi
                    ? "JARVIS දිනුවා — ආයෙ ට්‍රයි කරන්න!"
                    : "JARVIS won!"
                  : isSi
                    ? "සම වුණා!"
                    : "Draw!"}
            </span>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isSi ? "ආයෙ" : "Again"}</span>
            </button>
          </>
        ) : (
          <span className="w-full text-center text-[10px] text-slate-500 tabular-nums">
            {isSi
              ? `${size}×${size} පුවරුව · පියවර ${moveCount} · එක පේළියට ${winLen}ක් තබා දිනන්න`
              : `${size}×${size} grid · Move ${moveCount} · Connect ${winLen} to win`}
          </span>
        )}
      </div>
    </div>
  );
}

// --- Game 3: Star Catcher Arcade ---
type FallingItem = {
  id: number;
  x: number;
  y: number;
  speed: number;
  kind: "star" | "meteor";
};

function StarCatcherGame({ isSi }: { isSi: boolean }) {
  const [playerX, setPlayerX] = useState(50);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readBest(LS_CATCH_BEST));
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);

  const playerRef = useRef(playerX);
  playerRef.current = playerX;
  const idRef = useRef(1);
  const areaRef = useRef<HTMLDivElement>(null);

  const reset = () => {
    setPlayerX(50);
    setItems([]);
    setScore(0);
    setLives(3);
    setGameOver(false);
  };

  const moveByPointer = (clientX: number) => {
    const rect = areaRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPlayerX(Math.max(8, Math.min(92, pct)));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        setPlayerX((p) => Math.max(8, p - 8));
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        setPlayerX((p) => Math.min(92, p + 8));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (gameOver) return;
    const spawner = window.setInterval(() => {
      const kind = Math.random() < 0.7 ? "star" : "meteor";
      setItems((prev) => [
        ...prev,
        {
          id: idRef.current++,
          x: 8 + Math.random() * 84,
          y: -6,
          speed: 2.3 + Math.random() * 1.8 + Math.min(2.2, score * 0.08),
          kind,
        },
      ]);
    }, 620);

    const loop = window.setInterval(() => {
      setItems((prev) => {
        const kept: FallingItem[] = [];
        for (const it of prev) {
          const ny = it.y + it.speed;
          const hitPlayer =
            ny >= 82 && ny <= 94 && Math.abs(it.x - playerRef.current) < 12;
          if (hitPlayer) {
            if (it.kind === "star") {
              setScore((sc) => {
                const ns = sc + 1;
                if (ns > best) {
                  setBest(ns);
                  writeBest(LS_CATCH_BEST, ns);
                }
                return ns;
              });
            } else {
              setLives((lv) => {
                if (lv <= 1) {
                  setGameOver(true);
                  return 0;
                }
                return lv - 1;
              });
            }
            continue;
          }
          if (ny <= 104) kept.push({ ...it, y: ny });
        }
        return kept;
      });
    }, 40);

    return () => {
      window.clearInterval(spawner);
      window.clearInterval(loop);
    };
  }, [gameOver, best, score]);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 flex w-full items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
        <span className="tabular-nums">
          {isSi ? "ලකුණු" : "Score"}:{" "}
          <strong className="text-sky-600 dark:text-sky-400">{score}</strong>
        </span>
        <span className="tabular-nums">{"❤️".repeat(lives)}</span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Trophy className="h-3.5 w-3.5 text-amber-500" />
          <strong>{best}</strong>
        </span>
      </div>

      <div
        ref={areaRef}
        onMouseMove={(e) => moveByPointer(e.clientX)}
        onTouchMove={(e) => {
          if (e.touches[0]) moveByPointer(e.touches[0].clientX);
        }}
        className="relative h-[260px] w-full max-w-[300px] touch-none select-none overflow-hidden rounded-xl border border-sky-400/40 bg-gradient-to-b from-[#04091a] via-[#07142b] to-[#0a1e3c]"
      >
        {items.map((it) => (
          <div
            key={it.id}
            style={{ left: `${it.x}%`, top: `${it.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${
              it.kind === "star"
                ? "h-3.5 w-3.5 rotate-45 rounded-[2px] bg-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.95)]"
                : "h-4 w-4 rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.85)]"
            }`}
          />
        ))}

        {/* Player catcher ship */}
        <div
          style={{ left: `${playerX}%` }}
          className="absolute bottom-3 h-3 w-12 -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-400 via-white to-sky-400 shadow-[0_0_14px_rgba(56,189,248,0.9)]"
        />

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <div className="text-base font-bold text-white">
              {isSi ? "Game Over!" : "Game Over"}
            </div>
            <div className="mt-1 text-xs text-sky-300 tabular-nums">
              {isSi ? `ලකුණු: ${score}` : `Score: ${score}`}
            </div>
            <button
              type="button"
              onClick={reset}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isSi ? "නැවත" : "Play again"}</span>
            </button>
          </div>
        )}
      </div>

      <p className="mt-2 text-[10px] text-slate-500">
        {isSi
          ? "නිල් තරු අල්ලන්න · රතු ගල් මඟහරින්න (Mouse / Touch / Arrows)"
          : "Catch blue stars · Dodge red meteors (Mouse / Touch / Arrows)"}
      </p>
    </div>
  );
}

export function MiniGameDrawer({
  open,
  isSi,
  isGenerating = false,
  initialGame = "snake",
  onClose,
  onOpenGames,
}: MiniGameDrawerProps) {
  const [game, setGame] = useState<GameId>(initialGame);

  useEffect(() => {
    if (open) setGame(initialGame);
  }, [open, initialGame]);

  if (!open) return null;

  const tabs: Array<{ id: GameId; label: string }> = [
    { id: "tictactoe", label: isSi ? "X/O කොටු" : "X/O Grid" },
    { id: "snake", label: "Snake" },
    { id: "catcher", label: "Star Catch" },
  ];

  return (
    <div
      role="dialog"
      aria-label="JARVIS Mini-Game Arcade"
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-[388px] overflow-hidden rounded-2xl border border-sky-300/70 bg-white/95 shadow-[0_24px_60px_rgba(2,132,199,0.28)] backdrop-blur-xl dark:border-sky-400/35 dark:bg-[#0b1528]/95"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Gamepad2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            JARVIS Arcade
          </span>
          {isGenerating && (
            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
              {isSi ? "AI ලියමින්..." : "AI replying..."}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {onOpenGames && (
            <button
              type="button"
              onClick={onOpenGames}
              className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[10px] font-semibold text-sky-700 hover:bg-sky-100 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300 dark:hover:bg-cyan-500/20"
            >
              {isSi ? "Games Hub" : "All 5 Games"}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game arcade"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-[#070d1a]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setGame(t.id)}
            className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
              game === t.id
                ? "bg-sky-600 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4">
        {game === "snake" && <SnakeGame isSi={isSi} />}
        {game === "tictactoe" && <TicTacToeGame isSi={isSi} />}
        {game === "catcher" && <StarCatcherGame isSi={isSi} />}
      </div>
    </div>
  );
}
