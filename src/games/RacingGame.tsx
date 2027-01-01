import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Trophy, Zap } from "lucide-react";
import { playSfx, readGameBest, writeGameBest } from "../utils/gameAudio.ts";
import type { GameDifficulty } from "./RobotBattleGame.tsx";

interface GameProps {
  isSi: boolean;
  difficulty: GameDifficulty;
  soundOn: boolean;
}

interface RoadItem {
  lane: number; // 0..3
  z: number; // 0 (horizon) -> 1 (player)
  kind: "block" | "orb";
}

const W = 720;
const H = 420;
const LANES = 4;
const BEST_KEY = "jarvis_racing_best_v1";

export default function RacingGame({ isSi, difficulty, soundOn }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [crashed, setCrashed] = useState(false);
  const [hud, setHud] = useState({ score: 0, km: "0.0", speed: 120, best: readGameBest(BEST_KEY) });

  const laneRef = useRef(1);
  const boostRef = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const crashedRef = useRef(crashed);
  crashedRef.current = crashed;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const diffRef = useRef(difficulty);
  diffRef.current = difficulty;

  const stateRef = useRef({
    carX: 1,
    distance: 0,
    score: 0,
    scroll: 0,
    spawnTimer: 0.45,
    items: [] as RoadItem[],
    lastHud: 0,
  });

  const reset = useCallback(() => {
    laneRef.current = 1;
    boostRef.current = false;
    stateRef.current = {
      carX: 1,
      distance: 0,
      score: 0,
      scroll: 0,
      spawnTimer: 0.45,
      items: [],
      lastHud: 0,
    };
    setPaused(false);
    setCrashed(false);
    setHud({ score: 0, km: "0.0", speed: 120, best: readGameBest(BEST_KEY) });
    playSfx("click", soundRef.current);
  }, []);

  useEffect(() => {
    reset();
  }, [difficulty, reset]);

  const steer = (delta: number) => {
    if (pausedRef.current || crashedRef.current) return;
    laneRef.current = Math.max(0, Math.min(LANES - 1, laneRef.current + delta));
    playSfx("click", soundRef.current);
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") {
        e.preventDefault();
        steer(-1);
      } else if (k === "arrowright" || k === "d") {
        e.preventDefault();
        steer(1);
      } else if (k === "arrowup" || k === "w" || k === " ") {
        e.preventDefault();
        boostRef.current = true;
      } else if (k === "p") {
        setPaused((v) => !v);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w" || k === " ") boostRef.current = false;
    };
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

    const project = (lane: number, z: number) => {
      const horizonY = 148;
      const roadY = horizonY + (H - horizonY) * (z * z);
      const halfRoadTop = 44;
      const halfRoadBot = 310;
      const halfRoad = halfRoadTop + (halfRoadBot - halfRoadTop) * (z * z);
      const laneW = (halfRoad * 2) / LANES;
      const x = W / 2 - halfRoad + (lane + 0.5) * laneW;
      return { x, y: roadY, scale: 0.2 + z * 0.95, halfRoad, laneW };
    };

    const tick = (ts: number) => {
      const dt = Math.min(0.035, (ts - lastTs) / 1000);
      lastTs = ts;
      const st = stateRef.current;
      const diffMul = diffRef.current === "hard" ? 1.32 : diffRef.current === "easy" ? 0.8 : 1;

      if (!pausedRef.current && !crashedRef.current) {
        const baseSpeed = 0.58 + Math.min(0.9, st.distance * 0.04);
        const spd = baseSpeed * diffMul * (boostRef.current ? 1.5 : 1);
        st.scroll += spd * dt * 6;
        st.distance += spd * dt * 0.8;
        st.score += Math.round(spd * dt * 18);
        st.carX += (laneRef.current - st.carX) * Math.min(1, dt * 14);

        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          st.spawnTimer = Math.max(0.32, 0.92 / (diffMul * (boostRef.current ? 1.25 : 1)));
          const lane = Math.floor(Math.random() * LANES);
          st.items.push({
            lane,
            z: 0.08,
            kind: Math.random() < 0.28 ? "orb" : "block",
          });
        }

        for (let i = st.items.length - 1; i >= 0; i--) {
          const item = st.items[i];
          item.z += spd * dt * 0.92;
          if (item.z > 0.86 && item.z < 0.98 && Math.abs(item.lane - st.carX) < 0.55) {
            if (item.kind === "orb") {
              st.score += 75;
              st.items.splice(i, 1);
              playSfx("score", soundRef.current);
              continue;
            }
            const best = Math.max(readGameBest(BEST_KEY), st.score);
            writeGameBest(BEST_KEY, best);
            setCrashed(true);
            playSfx("crash", soundRef.current);
            setHud({
              score: st.score,
              km: st.distance.toFixed(1),
              speed: Math.round(spd * 210),
              best,
            });
            break;
          }
          if (item.z > 1.08) st.items.splice(i, 1);
        }

        if (ts - st.lastHud > 90 && !crashedRef.current) {
          st.lastHud = ts;
          setHud({
            score: st.score,
            km: st.distance.toFixed(1),
            speed: Math.round(spd * 210),
            best: Math.max(readGameBest(BEST_KEY), st.score),
          });
        }
      }

      // Draw sky & neon skyline
      const sky = ctx.createLinearGradient(0, 0, 0, 155);
      sky.addColorStop(0, "#040715");
      sky.addColorStop(1, "#1e1147");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 155);

      // Synth sun halo
      const sun = ctx.createRadialGradient(W / 2, 138, 8, W / 2, 138, 95);
      sun.addColorStop(0, "rgba(56,189,248,0.8)");
      sun.addColorStop(0.5, "rgba(139,92,246,0.38)");
      sun.addColorStop(1, "rgba(139,92,246,0)");
      ctx.fillStyle = sun;
      ctx.fillRect(W / 2 - 110, 40, 220, 120);

      // Distant city
      ctx.fillStyle = "#0a0f26";
      for (let i = 0; i < 18; i++) {
        const bw = 34 + ((i * 17) % 18);
        const bh = 22 + ((i * 31) % 62);
        ctx.fillRect(i * 41, 148 - bh, bw, bh);
      }

      // Ground
      ctx.fillStyle = "#070b1a";
      ctx.fillRect(0, 148, W, H - 148);

      // Road trapezoid
      ctx.fillStyle = "#111936";
      ctx.beginPath();
      ctx.moveTo(W / 2 - 44, 148);
      ctx.lineTo(W / 2 + 44, 148);
      ctx.lineTo(W / 2 + 310, H);
      ctx.lineTo(W / 2 - 310, H);
      ctx.closePath();
      ctx.fill();

      // Glowing outer borders
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 44, 148);
      ctx.lineTo(W / 2 - 310, H);
      ctx.moveTo(W / 2 + 44, 148);
      ctx.lineTo(W / 2 + 310, H);
      ctx.stroke();

      // Lane dividers scrolling forward
      ctx.strokeStyle = "rgba(129, 140, 248, 0.55)";
      ctx.lineWidth = 2;
      for (let l = 1; l < LANES; l++) {
        const offset = st.scroll % 1;
        for (let k = 0; k < 8; k++) {
          const z1 = Math.max(0, (k + offset) / 8);
          const z2 = Math.min(1, (k + offset + 0.45) / 8);
          const y1 = 148 + (H - 148) * (z1 * z1);
          const y2 = 148 + (H - 148) * (z2 * z2);
          const r1 = 44 + 266 * (z1 * z1);
          const r2 = 44 + 266 * (z2 * z2);
          const x1 = W / 2 - r1 + ((r1 * 2) / LANES) * l;
          const x2 = W / 2 - r2 + ((r2 * 2) / LANES) * l;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      // Draw obstacles & energy orbs back-to-front
      const sorted = [...st.items].sort((a, b) => a.z - b.z);
      for (const item of sorted) {
        const pr = project(item.lane, item.z);
        if (item.kind === "orb") {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(pr.x, pr.y - 12 * pr.scale, 14 * pr.scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#e0f2fe";
          ctx.beginPath();
          ctx.arc(pr.x, pr.y - 12 * pr.scale, 6 * pr.scale, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const bw = 54 * pr.scale;
          const bh = 36 * pr.scale;
          ctx.fillStyle = "#4c1d95";
          ctx.strokeStyle = "#f472b6";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(pr.x - bw / 2, pr.y - bh, bw, bh, 6 * pr.scale);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fb7185";
          ctx.fillRect(pr.x - bw * 0.35, pr.y - bh * 0.55, bw * 0.7, bh * 0.22);
        }
      }

      // Draw Player Hover Supercar
      const car = project(st.carX, 0.92);
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.fillStyle = "rgba(56,189,248,0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 6, 46, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0ea5e9";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-36, 4);
      ctx.lineTo(-26, -24);
      ctx.lineTo(26, -24);
      ctx.lineTo(36, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rear neon tail lights
      ctx.fillStyle = boostRef.current ? "#a5f3fc" : "#f43f5e";
      ctx.fillRect(-30, -10, 16, 6);
      ctx.fillRect(14, -10, 16, 6);
      // Canopy
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(-16, -22, 32, 11, 4);
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-300">
        <div className="flex items-center gap-4 tabular-nums">
          <span>
            {isSi ? "ලකුණු" : "Score"}: <strong className="text-sky-400">{hud.score}</strong>
          </span>
          <span>
            {isSi ? "දුර" : "Distance"}: <strong className="text-purple-300">{hud.km} km</strong>
          </span>
          <span>
            {hud.speed} km/h
          </span>
        </div>
        <span className="inline-flex items-center gap-1 tabular-nums text-amber-400">
          <Trophy className="h-3.5 w-3.5" /> {hud.best}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-[#040715]">
        <canvas ref={canvasRef} width={W} height={H} className="block aspect-[72/42] w-full" />

        {(paused || crashed) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 p-4 text-center backdrop-blur-sm">
            <h3 className="text-2xl font-bold text-white">
              {crashed ? (isSi ? "Crash වුණා!" : "Race Over") : isSi ? "විරාමය" : "Paused"}
            </h3>
            <p className="mt-1 text-sm tabular-nums text-sky-300">
              {isSi
                ? `ලකුණු: ${hud.score} · ${hud.km} km · හොඳම: ${hud.best}`
                : `Score: ${hud.score} · ${hud.km} km · Local Best: ${hud.best}`}
            </p>
            <div className="mt-4 flex gap-3">
              {!crashed && (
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => steer(-1)}
            className="flex h-11 w-16 select-none items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-base font-bold text-white active:bg-sky-500 active:text-slate-950"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => steer(1)}
            className="flex h-11 w-16 select-none items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-base font-bold text-white active:bg-sky-500 active:text-slate-950"
          >
            →
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => (boostRef.current = true)}
            onPointerUp={() => (boostRef.current = false)}
            onPointerLeave={() => (boostRef.current = false)}
            className="inline-flex h-11 select-none items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-purple-500 px-4 text-xs font-bold text-slate-950 active:brightness-110"
          >
            <Zap className="h-4 w-4" />
            <span>Nitro</span>
          </button>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400">
        {isSi
          ? "A/D හෝ ←/→ (Steering) · W/↑/Space (Nitro Boost) · නිල් Energy Orbs එකතු කරන්න!"
          : "Use A/D or Arrows to steer · Hold W/↑/Space or Nitro for boost · Collect blue energy orbs!"}
      </p>
    </div>
  );
}
