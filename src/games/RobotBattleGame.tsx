import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Shield, Sparkles, Swords, Trophy } from "lucide-react";
import { playSfx, readGameBest, writeGameBest } from "../utils/gameAudio.ts";

export type GameDifficulty = "easy" | "normal" | "hard";

interface GameProps {
  isSi: boolean;
  difficulty: GameDifficulty;
  soundOn: boolean;
}

interface Fighter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  energy: number;
  shielding: boolean;
  attackTimer: number;
  specialTimer: number;
  hurtTimer: number;
  cooldown: number;
  combo: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const W = 800;
const H = 400;
const FLOOR_Y = 332;
const GRAVITY = 1580;
const BEST_KEY = "jarvis_robot_best_v1";

export default function RobotBattleGame({ isSi, difficulty, soundOn }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [phase, setPhase] = useState<"playing" | "win" | "lose">("playing");
  const [hud, setHud] = useState({ pHp: 100, eHp: 100, pEnergy: 0, score: 0, best: readGameBest(BEST_KEY), combo: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const touchRef = useRef({ left: false, right: false, shield: false });
  const pendingActionRef = useRef<{ jump: boolean; attack: boolean; special: boolean }>({
    jump: false,
    attack: false,
    special: false,
  });
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const diffRef = useRef(difficulty);
  diffRef.current = difficulty;

  const stateRef = useRef<{
    player: Fighter;
    enemy: Fighter;
    sparks: Spark[];
    score: number;
    aiTimer: number;
    shake: number;
    lastHud: number;
  }>({
    player: { x: 190, y: FLOOR_Y, vx: 0, vy: 0, facing: 1, hp: 100, maxHp: 100, energy: 30, shielding: false, attackTimer: 0, specialTimer: 0, hurtTimer: 0, cooldown: 0, combo: 0 },
    enemy: { x: 610, y: FLOOR_Y, vx: 0, vy: 0, facing: -1, hp: 100, maxHp: 100, energy: 0, shielding: false, attackTimer: 0, specialTimer: 0, hurtTimer: 0, cooldown: 0, combo: 0 },
    sparks: [],
    score: 0,
    aiTimer: 0,
    shake: 0,
    lastHud: 0,
  });

  const reset = useCallback(() => {
    const enemyMaxHp = difficulty === "hard" ? 130 : difficulty === "easy" ? 85 : 100;
    stateRef.current = {
      player: { x: 190, y: FLOOR_Y, vx: 0, vy: 0, facing: 1, hp: 100, maxHp: 100, energy: 30, shielding: false, attackTimer: 0, specialTimer: 0, hurtTimer: 0, cooldown: 0, combo: 0 },
      enemy: { x: 610, y: FLOOR_Y, vx: 0, vy: 0, facing: -1, hp: enemyMaxHp, maxHp: enemyMaxHp, energy: 0, shielding: false, attackTimer: 0, specialTimer: 0, hurtTimer: 0, cooldown: 0, combo: 0 },
      sparks: [],
      score: 0,
      aiTimer: 0,
      shake: 0,
      lastHud: 0,
    };
    setPaused(false);
    setPhase("playing");
    setHud({ pHp: 100, eHp: 100, pEnergy: 30, score: 0, best: readGameBest(BEST_KEY), combo: 0 });
    playSfx("click", soundRef.current);
  }, [difficulty]);

  useEffect(() => {
    reset();
  }, [difficulty, reset]);

  const spawnSparks = (x: number, y: number, color: string, n: number) => {
    const arr = stateRef.current.sparks;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 240;
      arr.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 60, life: 0.32 + Math.random() * 0.25, color });
    }
    if (arr.length > 90) arr.splice(0, arr.length - 90);
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) {
        e.preventDefault();
      }
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === "w" || k === "arrowup") pendingActionRef.current.jump = true;
      if (k === " " || k === "j") pendingActionRef.current.attack = true;
      if (k === "l" || k === "e") pendingActionRef.current.special = true;
      if (k === "p") setPaused((v) => !v);
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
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

    const drawRobot = (f: Fighter, isPlayer: boolean, time: number) => {
      const bob = f.y >= FLOOR_Y ? Math.sin(time * 7 + (isPlayer ? 0 : 2)) * 2.2 : 0;
      const hurtFlash = f.hurtTimer > 0 && Math.floor(time * 30) % 2 === 0;
      const primary = hurtFlash ? "#ffffff" : isPlayer ? "#38bdf8" : "#a855f7";
      const dark = isPlayer ? "#0f2744" : "#271242";
      const accent = isPlayer ? "#7dd3fc" : "#e879f9";

      ctx.save();
      ctx.translate(f.x, f.y + bob);
      ctx.scale(f.facing, 1);

      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(0, FLOOR_Y - f.y + 4, 34, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      const walkSwing = Math.abs(f.vx) > 20 && f.y >= FLOOR_Y ? Math.sin(time * 16) * 9 : 0;
      ctx.fillStyle = dark;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2;
      ctx.fillRect(-16 - walkSwing * 0.5, -34, 12, 34);
      ctx.strokeRect(-16 - walkSwing * 0.5, -34, 12, 34);
      ctx.fillRect(4 + walkSwing * 0.5, -34, 12, 34);
      ctx.strokeRect(4 + walkSwing * 0.5, -34, 12, 34);

      // Thruster pack glow
      if (f.y < FLOOR_Y || Math.abs(f.vx) > 120) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(-22, -62);
        ctx.lineTo(-38 - Math.random() * 12, -52);
        ctx.lineTo(-22, -46);
        ctx.closePath();
        ctx.fill();
      }

      // Torso armor
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.roundRect(-22, -84, 44, 52, 10);
      ctx.fill();
      ctx.stroke();

      // Core reactor
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(2, -62, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Head + visor
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.roundRect(-16, -114, 32, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.roundRect(-4, -106, 17, 7, 3);
      ctx.fill();

      // Antenna fin
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-8, -114);
      ctx.lineTo(-14, -126);
      ctx.stroke();

      // Weapon arm (Blade for JARVIS-01, Pulse Hammer for TITAN-X)
      const swing = f.specialTimer > 0 ? 1.0 : f.attackTimer > 0 ? 0.65 : 0;
      ctx.save();
      ctx.translate(14, -70);
      ctx.rotate(-0.35 + swing * 1.1);
      if (isPlayer) {
        ctx.fillStyle = f.specialTimer > 0 ? "#a5f3fc" : "#38bdf8";
        ctx.beginPath();
        ctx.roundRect(0, -5, f.specialTimer > 0 ? 64 : 44, 10, 4);
        ctx.fill();
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = f.attackTimer > 0 || f.specialTimer > 0 ? 18 : 6;
        ctx.fillRect(10, -2, f.specialTimer > 0 ? 52 : 32, 4);
      } else {
        ctx.fillStyle = "#6b21a8";
        ctx.fillRect(0, -4, 38, 8);
        ctx.fillStyle = f.specialTimer > 0 ? "#f0abfc" : "#a855f7";
        ctx.beginPath();
        ctx.roundRect(30, -16, 20, 32, 5);
        ctx.fill();
      }
      ctx.restore();

      // Energy Shield Dome
      if (f.shielding) {
        ctx.strokeStyle = isPlayer ? "rgba(56,189,248,0.85)" : "rgba(192,132,252,0.85)";
        ctx.fillStyle = isPlayer ? "rgba(56,189,248,0.16)" : "rgba(192,132,252,0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(4, -58, 66, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.stroke();
        ctx.fill();
      }

      // Special plasma beam wave
      if (f.specialTimer > 0.12) {
        const beamGrad = ctx.createLinearGradient(22, -62, 165, -62);
        beamGrad.addColorStop(0, accent);
        beamGrad.addColorStop(1, "rgba(56,189,248,0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.ellipse(90, -62, 68, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const tick = (ts: number) => {
      const dt = Math.min(0.035, (ts - lastTs) / 1000);
      lastTs = ts;
      const st = stateRef.current;
      const t = ts / 1000;

      if (!pausedRef.current && phaseRef.current === "playing") {
        const p = st.player;
        const e = st.enemy;
        const keys = keysRef.current;

        const moveLeft = keys.has("a") || keys.has("arrowleft") || touchRef.current.left;
        const moveRight = keys.has("d") || keys.has("arrowright") || touchRef.current.right;
        p.shielding = keys.has("k") || keys.has("shift") || touchRef.current.shield;

        const speed = p.shielding ? 150 : 300;
        p.vx = moveLeft ? -speed : moveRight ? speed : 0;
        p.facing = e.x >= p.x ? 1 : -1;
        e.facing = p.x >= e.x ? 1 : -1;

        if (pendingActionRef.current.jump && p.y >= FLOOR_Y) {
          p.vy = -640;
          playSfx("jump", soundRef.current);
        }
        pendingActionRef.current.jump = false;

        if (pendingActionRef.current.special && p.energy >= 100 && p.cooldown <= 0) {
          p.energy = 0;
          p.specialTimer = 0.42;
          p.cooldown = 0.55;
          playSfx("special", soundRef.current);
          if (Math.abs(e.x - p.x) < 175 && Math.abs(e.y - p.y) < 110) {
            const dmg = e.shielding ? 10 : 26;
            e.hp = Math.max(0, e.hp - dmg);
            e.hurtTimer = 0.28;
            e.vx = p.facing * 260;
            st.score += dmg * 15;
            p.combo += 1;
            st.shake = 9;
            spawnSparks(e.x, e.y - 62, "#7dd3fc", 24);
          }
        } else if (pendingActionRef.current.attack && p.cooldown <= 0 && !p.shielding) {
          p.attackTimer = 0.2;
          p.cooldown = 0.34;
          if (Math.abs(e.x - p.x) < 108 && Math.abs(e.y - p.y) < 92) {
            const dmg = e.shielding ? 3 : 10;
            e.hp = Math.max(0, e.hp - dmg);
            e.hurtTimer = 0.16;
            p.energy = Math.min(100, p.energy + 18);
            p.combo += 1;
            st.score += dmg * 10 + p.combo * 5;
            st.shake = 4.5;
            playSfx(e.shielding ? "shield" : "hit", soundRef.current);
            spawnSparks(e.x, e.y - 62, "#38bdf8", 12);
          } else {
            playSfx("click", soundRef.current);
          }
        }
        pendingActionRef.current.attack = false;
        pendingActionRef.current.special = false;

        // AI Fighter logic
        st.aiTimer -= dt;
        const diff = diffRef.current;
        const aiSpeed = diff === "hard" ? 235 : diff === "easy" ? 135 : 185;
        const aiInterval = diff === "hard" ? 0.45 : diff === "easy" ? 1.1 : 0.72;
        const dist = Math.abs(e.x - p.x);

        if (st.aiTimer <= 0) {
          st.aiTimer = aiInterval * (0.75 + Math.random() * 0.5);
          e.shielding = dist < 115 && Math.random() < (diff === "hard" ? 0.35 : 0.16);
          if (dist < 102 && e.cooldown <= 0 && !e.shielding) {
            e.attackTimer = 0.22;
            e.cooldown = diff === "hard" ? 0.48 : 0.85;
            if (Math.abs(e.y - p.y) < 90) {
              const dmg = p.shielding ? 3 : diff === "hard" ? 12 : diff === "easy" ? 6 : 9;
              p.hp = Math.max(0, p.hp - dmg);
              p.hurtTimer = 0.16;
              p.energy = Math.min(100, p.energy + 10);
              if (!p.shielding) p.combo = 0;
              st.shake = p.shielding ? 2 : 5;
              playSfx(p.shielding ? "shield" : "hit", soundRef.current);
              spawnSparks(p.x, p.y - 60, "#c084fc", 12);
            }
          } else if (Math.random() < 0.14 && e.y >= FLOOR_Y) {
            e.vy = -560;
          }
        }
        e.vx = dist > 92 ? (p.x < e.x ? -aiSpeed : aiSpeed) : 0;

        // Physics & timers
        for (const f of [p, e]) {
          f.x = Math.max(46, Math.min(W - 46, f.x + f.vx * dt));
          f.vy += GRAVITY * dt;
          f.y += f.vy * dt;
          if (f.y >= FLOOR_Y) {
            f.y = FLOOR_Y;
            f.vy = 0;
          }
          f.attackTimer = Math.max(0, f.attackTimer - dt);
          f.specialTimer = Math.max(0, f.specialTimer - dt);
          f.hurtTimer = Math.max(0, f.hurtTimer - dt);
          f.cooldown = Math.max(0, f.cooldown - dt);
        }

        // Prevent exact overlap
        if (Math.abs(p.x - e.x) < 52 && Math.abs(p.y - e.y) < 80) {
          const mid = (p.x + e.x) / 2;
          if (p.x <= e.x) {
            p.x = mid - 26;
            e.x = mid + 26;
          } else {
            p.x = mid + 26;
            e.x = mid - 26;
          }
        }

        // Sparks
        for (let i = st.sparks.length - 1; i >= 0; i--) {
          const sp = st.sparks[i];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy += 420 * dt;
          sp.life -= dt;
          if (sp.life <= 0) st.sparks.splice(i, 1);
        }
        st.shake = Math.max(0, st.shake - dt * 28);

        // Passive energy regen
        p.energy = Math.min(100, p.energy + dt * 5);

        // Win / Lose checks
        if (e.hp <= 0) {
          const bonus = Math.round(p.hp * 8);
          st.score += bonus;
          const best = Math.max(readGameBest(BEST_KEY), st.score);
          writeGameBest(BEST_KEY, best);
          setPhase("win");
          playSfx("win", soundRef.current);
          setHud({ pHp: Math.round(p.hp), eHp: 0, pEnergy: Math.round(p.energy), score: st.score, best, combo: p.combo });
        } else if (p.hp <= 0) {
          const best = Math.max(readGameBest(BEST_KEY), st.score);
          writeGameBest(BEST_KEY, best);
          setPhase("lose");
          playSfx("lose", soundRef.current);
          setHud({ pHp: 0, eHp: Math.round((e.hp / e.maxHp) * 100), pEnergy: Math.round(p.energy), score: st.score, best, combo: 0 });
        } else if (ts - st.lastHud > 90) {
          st.lastHud = ts;
          setHud({
            pHp: Math.round((p.hp / p.maxHp) * 100),
            eHp: Math.round((e.hp / e.maxHp) * 100),
            pEnergy: Math.round(p.energy),
            score: st.score,
            best: Math.max(readGameBest(BEST_KEY), st.score),
            combo: p.combo,
          });
        }
      }

      // Draw futuristic arena
      ctx.save();
      if (st.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake);
      }

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#050918");
      bg.addColorStop(0.65, "#0d1633");
      bg.addColorStop(1, "#180d33");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Ambient arena lights
      const lGlow = ctx.createRadialGradient(140, 120, 10, 140, 120, 260);
      lGlow.addColorStop(0, "rgba(56,189,248,0.22)");
      lGlow.addColorStop(1, "rgba(56,189,248,0)");
      ctx.fillStyle = lGlow;
      ctx.fillRect(0, 0, W, H);

      const rGlow = ctx.createRadialGradient(660, 120, 10, 660, 120, 260);
      rGlow.addColorStop(0, "rgba(168,85,247,0.22)");
      rGlow.addColorStop(1, "rgba(168,85,247,0)");
      ctx.fillStyle = rGlow;
      ctx.fillRect(0, 0, W, H);

      // Distant city silhouette
      ctx.fillStyle = "#080f24";
      for (let i = 0; i < 16; i++) {
        const bw = 42 + ((i * 19) % 24);
        const bh = 70 + ((i * 47) % 120);
        ctx.fillRect(i * 52, FLOOR_Y - bh, bw, bh);
      }

      // Glowing cyber arena floor grid
      ctx.fillStyle = "#0b1228";
      ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, FLOOR_Y);
      ctx.lineTo(W, FLOOR_Y);
      ctx.stroke();

      ctx.strokeStyle = "rgba(99,102,241,0.32)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, FLOOR_Y);
        ctx.lineTo((x - W / 2) * 1.45 + W / 2, H);
        ctx.stroke();
      }
      for (let y = FLOOR_Y + 18; y < H; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Draw fighters
      drawRobot(st.player, true, t);
      drawRobot(st.enemy, false, t);

      // Draw energy sparks
      for (const sp of st.sparks) {
        ctx.globalAlpha = Math.max(0, sp.life * 2.2);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="space-y-4">
      {/* Arena HUD */}
      <div className="grid grid-cols-12 items-center gap-3">
        <div className="col-span-5">
          <div className="mb-1 flex justify-between text-xs font-semibold">
            <span className="text-sky-400">JARVIS-01</span>
            <span className="tabular-nums text-white">{hud.pHp}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-100"
              style={{ width: `${hud.pHp}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.pEnergy >= 100
                    ? "bg-gradient-to-r from-amber-300 via-cyan-300 to-purple-400"
                    : "bg-indigo-400"
                }`}
                style={{ width: `${hud.pEnergy}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold tabular-nums text-sky-300">
              {hud.pEnergy >= 100 ? (isSi ? "SPECIAL සූදානම්!" : "SPECIAL READY") : `${hud.pEnergy}%`}
            </span>
          </div>
        </div>

        <div className="col-span-2 text-center">
          <div className="text-[11px] font-bold tabular-nums text-white">{hud.score}</div>
          <div className="inline-flex items-center gap-1 text-[10px] text-amber-400 tabular-nums">
            <Trophy className="h-3 w-3" /> {hud.best}
          </div>
        </div>

        <div className="col-span-5">
          <div className="mb-1 flex justify-between text-xs font-semibold">
            <span className="tabular-nums text-white">{hud.eHp}%</span>
            <span className="text-purple-400">TITAN-X</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-800">
            <div
              className="ml-auto h-full bg-gradient-to-l from-purple-500 to-fuchsia-400 transition-all duration-100"
              style={{ width: `${hud.eHp}%` }}
            />
          </div>
        </div>
      </div>

      {/* Arena Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-[#050918] shadow-[0_0_40px_rgba(56,189,248,0.14)]">
        <canvas ref={canvasRef} width={W} height={H} className="block aspect-[2/1] w-full" />

        {(paused || phase !== "playing") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/78 p-4 text-center backdrop-blur-sm">
            <h3 className="text-2xl font-bold text-white">
              {phase === "win"
                ? isSi
                  ? "ජයග්‍රහණය! JARVIS-01 දිනුවා!"
                  : "Victory! JARVIS-01 Wins!"
                : phase === "lose"
                  ? isSi
                    ? "TITAN-X දිනුවා — ආයෙ ට්‍රයි කරන්න!"
                    : "TITAN-X Wins — Try Again!"
                  : isSi
                    ? "විරාමය (Paused)"
                    : "Paused"}
            </h3>
            <p className="mt-1 text-sm tabular-nums text-sky-300">
              {isSi ? `ලකුණු: ${hud.score} · හොඳම: ${hud.best}` : `Score: ${hud.score} · Local Best: ${hud.best}`}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {phase === "playing" && (
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
                >
                  <Play className="h-4 w-4" />
                  <span>{isSi ? "ඉදිරියට" : "Resume"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isSi ? "නැවත අරඹන්න" : "Restart"}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls Bar (Desktop & Touch-friendly Mobile) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => (touchRef.current.left = true)}
            onPointerUp={() => (touchRef.current.left = false)}
            onPointerLeave={() => (touchRef.current.left = false)}
            className="flex h-11 w-14 select-none items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-sm font-bold text-white active:bg-sky-500 active:text-slate-950"
          >
            ←
          </button>
          <button
            type="button"
            onPointerDown={() => (touchRef.current.right = true)}
            onPointerUp={() => (touchRef.current.right = false)}
            onPointerLeave={() => (touchRef.current.right = false)}
            className="flex h-11 w-14 select-none items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-sm font-bold text-white active:bg-sky-500 active:text-slate-950"
          >
            →
          </button>
          <button
            type="button"
            onPointerDown={() => (pendingActionRef.current.jump = true)}
            className="flex h-11 select-none items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-xs font-semibold text-sky-300 active:bg-sky-500 active:text-slate-950"
          >
            {isSi ? "පනින්න" : "Jump"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onPointerDown={() => (touchRef.current.shield = true)}
            onPointerUp={() => (touchRef.current.shield = false)}
            onPointerLeave={() => (touchRef.current.shield = false)}
            className="inline-flex h-11 select-none items-center gap-1.5 rounded-xl border border-indigo-500/50 bg-indigo-950/70 px-3.5 text-xs font-semibold text-indigo-200 active:bg-indigo-500 active:text-white"
          >
            <Shield className="h-4 w-4" />
            <span>{isSi ? "පලිහ" : "Shield"}</span>
          </button>
          <button
            type="button"
            onPointerDown={() => (pendingActionRef.current.attack = true)}
            className="inline-flex h-11 select-none items-center gap-1.5 rounded-xl bg-sky-500 px-4 text-xs font-bold text-slate-950 active:bg-sky-300"
          >
            <Swords className="h-4 w-4" />
            <span>{isSi ? "පහර" : "Strike"}</span>
          </button>
          <button
            type="button"
            onPointerDown={() => (pendingActionRef.current.special = true)}
            disabled={hud.pEnergy < 100}
            className={`inline-flex h-11 select-none items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-all ${
              hud.pEnergy >= 100
                ? "bg-gradient-to-r from-cyan-400 to-purple-500 text-slate-950 shadow-[0_0_20px_rgba(168,85,247,0.45)]"
                : "cursor-not-allowed border border-slate-700 bg-slate-900/60 text-slate-500"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>{isSi ? "Special" : "Special"}</span>
          </button>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            aria-label="Pause or resume"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400">
        {isSi
          ? "Keyboard: ←/→ හෝ A/D (යන්න) · W/↑ (පනින්න) · Space/J (පහර) · K/Shift (පලිහ) · L/E (Special) · P (Pause)"
          : "Keyboard: A/D or Arrows (Move) · W/↑ (Jump) · Space/J (Strike) · K/Shift (Shield) · L/E (Special) · P (Pause)"}
      </p>
    </div>
  );
}
