/**
 * Lightweight Web Audio API arcade sound synthesizer (zero external audio files).
 * Respects persistent Sound On/Off preference in localStorage.
 */

const SOUND_KEY = "jarvis_game_sound_v1";
let audioCtx: AudioContext | null = null;

export function getGameSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setGameSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? "1" : "0");
  } catch {
    // ignore storage errors
  }
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!getGameSoundEnabled()) return null;
  if (!audioCtx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function beep(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08,
  endFreq?: number,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export type GameSfx =
  | "click"
  | "jump"
  | "hit"
  | "shield"
  | "special"
  | "laser"
  | "score"
  | "crash"
  | "flip"
  | "match"
  | "win"
  | "lose";

export function playSfx(name: GameSfx, enabled = true): void {
  if (!enabled || !getGameSoundEnabled()) return;
  try {
    switch (name) {
      case "click":
        beep(520, 0.06, "triangle", 0.05, 680);
        break;
      case "jump":
        beep(240, 0.14, "sine", 0.06, 520);
        break;
      case "hit":
        beep(180, 0.11, "sawtooth", 0.07, 75);
        break;
      case "shield":
        beep(420, 0.12, "triangle", 0.05, 360);
        break;
      case "special":
        beep(320, 0.24, "sawtooth", 0.07, 880);
        beep(640, 0.22, "sine", 0.06, 1220, 0.05);
        break;
      case "laser":
        beep(780, 0.08, "square", 0.03, 280);
        break;
      case "score":
        beep(660, 0.09, "triangle", 0.06, 990);
        break;
      case "crash":
        beep(140, 0.28, "sawtooth", 0.08, 42);
        break;
      case "flip":
        beep(460, 0.05, "sine", 0.04, 620);
        break;
      case "match":
        beep(523, 0.1, "triangle", 0.06);
        beep(784, 0.16, "triangle", 0.06, undefined, 0.08);
        break;
      case "win":
        beep(523, 0.12, "triangle", 0.07, undefined, 0);
        beep(659, 0.12, "triangle", 0.07, undefined, 0.1);
        beep(784, 0.14, "triangle", 0.07, undefined, 0.2);
        beep(1046, 0.28, "triangle", 0.08, undefined, 0.32);
        break;
      case "lose":
        beep(320, 0.18, "sawtooth", 0.05, 220, 0);
        beep(220, 0.28, "sawtooth", 0.05, 110, 0.16);
        break;
    }
  } catch {
    // ignore Web Audio autoplay restrictions
  }
}

export function readGameBest(key: string): number {
  try {
    const val = Number(localStorage.getItem(key) || "0");
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function writeGameBest(key: string, val: number): void {
  try {
    localStorage.setItem(key, String(val));
  } catch {
    // ignore storage errors
  }
}
