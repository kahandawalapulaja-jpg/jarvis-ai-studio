import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Trophy } from "lucide-react";
import { playSfx, readGameBest, writeGameBest } from "../utils/gameAudio.ts";
import type { GameDifficulty } from "./RobotBattleGame.tsx";

interface GameProps {
  isSi: boolean;
  difficulty: GameDifficulty;
  soundOn: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vy: number;
  fromPlayer: boolean;
}

interface Enemy {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  size: number;
  fireTimer: number;
}

const W = 720;
const H = 440;
const BEST_KEY = "jarvis_space_best_v1";

export default function SpaceBattleGame({ isSi, difficulty, soundOn }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [hud, setHud] = useState({ score: 0, best: readGameBest(BEST_KEY), level: 1, lives: 3 });

  const keysRef = useRef<Set<string>>(new Set());
  const pointerTargetRef = useRef<{ x: number; y: number } | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const overRef = useRef(gameOver);
  overRef.current = gameOver;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const diffRef = useRef(difficulty);
  diffRef.current = difficulty;

  const stateRef = useRef({
    px: W / 2,
    py: H - 62,
    lives: 3,
    score: 0,
    level: 1,
    fireCooldown: 0,
    spawnTimer: 0.4,
    invuln: 0,
    bullets: [] as Bullet[],
    enemies: [] as Enemy[],
    stars: Array.from({ length: 70 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: 0.6 + Math.random() * 1.8,
      spd: 28 + Math.random() * 75,
    })),
    lastHud: 0,
  });

  const reset = useCallback(() => {
    stateRef.current.px = W / 2;
    stateRef.current.py = H - 62;
    stateRef.current.lives = difficulty === "easy" ? 4 : difficulty === "hard" ? 2 : 3;
    stateRef.current.score = 0;
    stateRef.current.level = 1;
    stateRef.current.fireCooldown = 0;
    stateRef.current.spawnTimer = 0.4;
    stateRef.current.invuln = 1;
    stateRef.current.bullets = [];
    stateRef.current.enemies = [];
    setPaused(false);
    setGameOver(false);
    setHud({ score: 0, best: readGameBest(BEST_KEY), level: 1, lives: stateRef.current.lives });
    playSfx("click", soundRef.current);
  }, [difficulty]);

  useEffect(() => {
    reset();
  }, [difficulty, reset]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
      keysRef.current.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === "p") setPaused((v) => !v);
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (ts: number) => {
      const dt = Math.min(0.035, (ts - lastTs) / 1000);
      lastTs = ts;
      const st = stateRef.current;

      // Always gently drift stars
      for (const s of st.stars) {
        if (!pausedRef.current) {
          s.y += s.spd * dt;
          if (s.y > H) {
            s.y = 0;
            s.x = Math.random() * W;
          }
        }
      }

      if (!pausedRef.current && !overRef.current) {
        const keys = keysRef.current;
        const speed = 340;
        if (pointerTargetRef.current) {
          st.px += (pointerTargetRef.current.x - st.px) * Math.min(1, dt * 12);
          st.py += (pointerTargetRef.current.y - st.py) * Math.min(1, dt * 12);
        } else {
          if (keys.has("a") || keys.has("arrowleft")) st.px -= speed * dt;
          if (keys.has("d") || keys.has("arrowright")) st.px += speed * dt;
          if (keys.has("w") || keys.has("arrowup")) st.py -= speed * dt;
          if (keys.has("s") || keys.has("arrowdown")) st.py += speed * dt;
        }
        st.px = Math.max(26, Math.min(W - 26, st.px));
        st.py = Math.max(80, Math.min(H - 30, st.py));

        // Auto-fire smoothly on both touch & desktop
        st.fireCooldown -= dt;
        if (st.fireCooldown <= 0) {
          st.fireCooldown = 0.19;
          st.bullets.push({ x: st.px - 9, y: st.py - 18, vy: -560, fromPlayer: true });
          st.bullets.push({ x: st.px + 9, y: st.py - 18, vy: -560, fromPlayer: true });
          playSfx("laser", soundRef.current);
        }

        // Level scaling
        st.level = 1 + Math.floor(st.score / 250);
        const diffMul = diffRef.current === "hard" ? 1.4 : diffRef.current === "easy" ? 0.72 : 1;

        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          st.spawnTimer = Math.max(0.32, (1.18 - st.level * 0.08) / diffMul);
          const isHeavy = st.level >= 2 && Math.random() < 0.25;
          st.enemies.push({
            x: 34 + Math.random() * (W - 68),
            y: -28,
            vx: (Math.random() - 0.5) * 90 * diffMul,
            vy: (isHeavy ? 62 : 95 + st.level * 12) * diffMul,
            hp: isHeavy ? 3 : 1,
            size: isHeavy ? 26 : 17,
            fireTimer: 1.1 + Math.random() * 1.4,
          });
        }

        // Update bullets
        for (let i = st.bullets.length - 1; i >= 0; i--) {
          const b = st.bullets[i];
          b.y += b.vy * dt;
          if (b.y < -20 || b.y > H + 20) st.bullets.splice(i, 1);
        }

        // Update enemies & collisions
        st.invuln = Math.max(0, st.invuln - dt);
        for (let i = st.enemies.length - 1; i >= 0; i--) {
          const en = st.enemies[i];
          en.x += en.vx * dt;
          en.y += en.vy * dt;
          if (en.x < en.size || en.x > W - en.size) en.vx *= -1;
          en.fireTimer -= dt;
          if (en.fireTimer <= 0 && en.y > 20 && en.y < H - 140) {
            en.fireTimer = Math.max(1.1, 2.4 / diffMul);
            st.bullets.push({ x: en.x, y: en.y + en.size, vy: 220 * diffMul, fromPlayer: false });
          }

          if (Math.hypot(en.x - st.px, en.y - st.py) < en.size + 16 && st.invuln <= 0) {
            st.enemies.splice(i, 1);
            st.lives -= 1;
            st.invuln = 1.4;
            playSfx("crash", soundRef.current);
            continue;
          }

          if (en.y > H + 40) st.enemies.splice(i, 1);
        }

        // Bullet vs enemy / player
        for (let i = st.bullets.length - 1; i >= 0; i--) {
          const b = st.bullets[i];
          if (b.fromPlayer) {
            let hit = false;
            for (let j = st.enemies.length - 1; j >= 0; j--) {
              const en = st.enemies[j];
              if (Math.hypot(b.x - en.x, b.y - en.y) < en.size + 6) {
                en.hp -= 1;
                hit = true;
                if (en.hp <= 0) {
                  st.score += en.size > 20 ? 45 : 20;
                  st.enemies.splice(j, 1);
                  playSfx("score", soundRef.current);
                }
                break;
              }
            }
            if (hit) st.bullets.splice(i, 1);
          } else if (Math.hypot(b.x - st.px, b.y - st.py) < 18 && st.invuln <= 0) {
            st.bullets.splice(i, 1);
            st.lives -= 1;
            st.invuln = 1.4;
            playSfx("crash", soundRef.current);
          }
        }

        if (st.lives <= 0) {
          const best = Math.max(readGameBest(BEST_KEY), st.score);
          writeGameBest(BEST_KEY, best);
          setGameOver(true);
          playSfx("lose", soundRef.current);
          setHud({ score: st.score, best, level: st.level, lives: 0 });
        } else if (ts - st.lastHud > 90) {
          st.lastHud = ts;
          setHud({
            score: st.score,
            best: Math.max(readGameBest(BEST_KEY), st.score),
            level: st.level,
            lives: st.lives,
          });
        }
      }

      // Draw deep space canvas
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#030614");
      bg.addColorStop(0.5, "#090f28");
      bg.addColorStop(1, "#160d2f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      for (const s of st.stars) {
        ctx.fillStyle = s.s > 1.8 ? "#c4b5fd" : "#bae6fd";
        ctx.fillRect(s.x, s.y, s.s, s.s);
      }

      // Enemy drones
      for (const en of st.enemies) {
        ctx.save();
        ctx.translate(en.x, en.y);
        ctx.fillStyle = en.size > 20 ? "#581c87" : "#312e81";
        ctx.strokeStyle = en.size > 20 ? "#f0abfc" : "#a855f7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k - Math.PI / 6;
          const x = Math.cos(ang) * en.size;
          const y = Math.sin(ang) * en.size;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.arc(0, 0, en.size * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Bullets
      for (const b of st.bullets) {
        ctx.fillStyle = b.fromPlayer ? "#38bdf8" : "#fb7185";
        ctx.fillRect(b.x - 2.2, b.y - 8, 4.4, 16);
      }

      // Player Starfighter
      if (st.invuln <= 0 || Math.floor(ts / 80) % 2 === 0) {
        ctx.save();
        ctx.translate(st.px, st.py);
        ctx.fillStyle = "#0ea5e9";
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(22, 16);
        ctx.lineTo(6, 10);
        ctx.lineTo(0, 20);
        ctx.lineTo(-6, 10);
        ctx.lineTo(-22, 16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#7dd3fc";
        ctx.beginPath();
        ctx.arc(0, -2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerTargetRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-300">
        <div className="flex items-center gap-4 tabular-nums">
          <span>
            {isSi ? "ලකුණු" : "Score"}: <strong className="text-sky-400">{hud.score}</strong>
          </span>
          <span>
            {isSi ? "මට්ටම" : "Level"}: <strong className="text-purple-300">{hud.level}</strong>
          </span>
          <span>
            {isSi ? "පණ" : "Shields"}: <strong className="text-emerald-400">{hud.lives}</strong>
          </span>
        </div>
        <span className="inline-flex items-center gap-1 tabular-nums text-amber-400">
          <Trophy className="h-3.5 w-3.5" /> {hud.best}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-[#030614]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={handlePointer}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === "touch") handlePointer(e);
          }}
          onPointerUp={() => (pointerTargetRef.current = null)}
          onPointerLeave={() => (pointerTargetRef.current = null)}
          className="block aspect-[72/44] w-full touch-none"
        />

        {(paused || gameOver) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 p-4 text-center backdrop-blur-sm">
            <h3 className="text-2xl font-bold text-white">
              {gameOver ? (isSi ? "මෙහෙයුම අවසන්!" : "Mission Over") : isSi ? "විරාමය" : "Paused"}
            </h3>
            <p className="mt-1 text-sm tabular-nums text-sky-300">
              {isSi ? `ලකුණු: ${hud.score} · හොඳම: ${hud.best}` : `Score: ${hud.score} · Local Best: ${hud.best}`}
            </p>
            <div className="mt-4 flex gap-3">
              {!gameOver && (
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950"
                >
                  <Play className="h-4 w-4" />
                  <span>{isSi ? "ඉදිරියට" : "Resume"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isSi ? "නැවත" : "Restart"}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-slate-400">
          {isSi
            ? "Touch/Mouse drag කරලා හෝ WASD / Arrow keys වලින් යානය පාලනය කරන්න (Auto-fire සක්‍රීයයි)."
            : "Drag with touch/mouse or use WASD / Arrow keys to steer (auto-fire enabled)."}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={reset}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
