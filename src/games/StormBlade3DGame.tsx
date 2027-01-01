import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  ChevronDown,
  ChevronUp,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Wind,
  Zap,
} from "lucide-react";
import { playSfx } from "../utils/gameAudio.ts";
import {
  getRankInfo,
  loadStormRank,
  recordStormMatch,
} from "../utils/gameRank.ts";
import type { MatchRewardResult, StormRankState } from "../utils/gameRank.ts";
import type { GameDifficulty } from "./RobotBattleGame.tsx";
import {
  ARENA_RADIUS,
  NINJA_ROSTER,
  buildStormArena,
  createContactShadowTexture,
  createDecoyLog,
  createHumanNinjaRig,
  createShurikenMesh,
  createToonGradientMap,
  getNinjaDef,
} from "./stormBladeScene.ts";
import type { ArenaPreset, NinjaId, WarriorRig } from "./stormBladeScene.ts";

interface StormBladeProps {
  isSi: boolean;
  difficulty: GameDifficulty;
  soundOn: boolean;
}

interface FighterState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  energy: number;
  subs: number;
  subRegenTimer: number;
  attackTimer: number;
  comboStep: number;
  comboResetTimer: number;
  hurtTimer: number;
  dashTimer: number;
  chargeActive: boolean;
  guardActive: boolean;
  ultimateTimer: number;
  cooldown: number;
  jumpsLeft: number;
  awakened: boolean;
  hitConfirmed: boolean;
}

interface Projectile {
  mesh: THREE.Group;
  owner: "player" | "rival";
  kind: "orb" | "shuriken" | "ultimate";
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  damage: number;
}

interface DecoyProp {
  mesh: THREE.Group;
  life: number;
}

interface Spark {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

interface RingWave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _lookAtNow = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function makeFighter(x: number, z: number, yaw: number, maxHp: number): FighterState {
  return {
    x,
    y: 0,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    hp: maxHp,
    maxHp,
    energy: 40,
    subs: 4,
    subRegenTimer: 0,
    attackTimer: 0,
    comboStep: 0,
    comboResetTimer: 0,
    hurtTimer: 0,
    dashTimer: 0,
    chargeActive: false,
    guardActive: false,
    ultimateTimer: 0,
    cooldown: 0,
    jumpsLeft: 2,
    awakened: false,
    hitConfirmed: false,
  };
}

interface HudSnapshot {
  pHp: number;
  pMaxHp: number;
  pEnergy: number;
  pSubs: number;
  pAwakened: boolean;
  pRounds: number;
  rHp: number;
  rMaxHp: number;
  rEnergy: number;
  rSubs: number;
  rAwakened: boolean;
  rRounds: number;
  roundNum: number;
  combo: number;
  timeLeft: number;
  phase: "select" | "fighting" | "paused" | "victory" | "defeat";
  banner: string;
  ultimateCutIn: string;
}

const ARENA_OPTIONS: Array<{ id: ArenaPreset; label: string }> = [
  { id: "twilight", label: "Twilight Shrine" },
  { id: "dawn", label: "Dawn Summit" },
  { id: "eclipse", label: "Crimson Eclipse" },
];

export default function StormBlade3DGame({ isSi, difficulty, soundOn }: StormBladeProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const soundRef = useRef(soundOn);
  const diffRef = useRef(difficulty);
  soundRef.current = soundOn;
  diffRef.current = difficulty;

  const [playerId, setPlayerId] = useState<NinjaId>("kaze");
  const [rivalId, setRivalId] = useState<NinjaId>("kuro");
  const [pickSlot, setPickSlot] = useState<"p1" | "rival">("p1");
  const [preset, setPreset] = useState<ArenaPreset>("twilight");
  const playerIdRef = useRef<NinjaId>("kaze");
  const rivalIdRef = useRef<NinjaId>("kuro");
  const presetRef = useRef<ArenaPreset>("twilight");
  playerIdRef.current = playerId;
  rivalIdRef.current = rivalId;
  presetRef.current = preset;

  const [dockOpen, setDockOpen] = useState(true);
  const [rankState, setRankState] = useState<StormRankState>(() => loadStormRank());
  const [reward, setReward] = useState<MatchRewardResult | null>(null);
  const [hud, setHud] = useState<HudSnapshot>({
    pHp: 1000,
    pMaxHp: 1000,
    pEnergy: 40,
    pSubs: 4,
    pAwakened: false,
    pRounds: 0,
    rHp: 1000,
    rMaxHp: 1000,
    rEnergy: 40,
    rSubs: 4,
    rAwakened: false,
    rRounds: 0,
    roundNum: 1,
    combo: 0,
    timeLeft: 99,
    phase: "select",
    banner: "",
    ultimateCutIn: "",
  });

  const keysRef = useRef<Set<string>>(new Set());
  const holdRef = useRef({
    charge: false,
    guard: false,
    left: false,
    right: false,
  });
  const pendingActionRef = useRef<
    Array<"attack" | "dash" | "blast" | "shuriken" | "sub" | "jump" | "ultimate">
  >([]);
  const startMatchSignalRef = useRef(0);
  const phaseRef = useRef<HudSnapshot["phase"]>("select");
  const resultRecordedRef = useRef(false);

  const enqueueAction = useCallback(
    (act: "attack" | "dash" | "blast" | "shuriken" | "sub" | "jump" | "ultimate") => {
      pendingActionRef.current.push(act);
    },
    []
  );

  const startNewMatch = useCallback(() => {
    startMatchSignalRef.current += 1;
    resultRecordedRef.current = false;
    setReward(null);
    phaseRef.current = "fighting";
    playSfx("special", soundRef.current);
  }, []);

  const returnToSelect = useCallback(() => {
    phaseRef.current = "select";
    setReward(null);
    setHud((prev) => ({ ...prev, phase: "select", banner: "", ultimateCutIn: "" }));
    playSfx("click", soundRef.current);
  }, []);

  const togglePause = useCallback(() => {
    if (phaseRef.current === "select" || phaseRef.current === "victory" || phaseRef.current === "defeat") {
      return;
    }
    phaseRef.current = phaseRef.current === "paused" ? "fighting" : "paused";
    setHud((prev) => ({ ...prev, phase: phaseRef.current }));
    playSfx("click", soundRef.current);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
        e.preventDefault();
      }
      if (!keysRef.current.has(k) && phaseRef.current === "fighting") {
        if (k === "j") enqueueAction("attack");
        if (k === "l" || k === "shift") enqueueAction("dash");
        if (k === "u") enqueueAction("blast");
        if (k === "e") enqueueAction("shuriken");
        if (k === "q") enqueueAction("sub");
        if (k === " ") enqueueAction("jump");
        if (k === "o") enqueueAction("ultimate");
      }
      if (!keysRef.current.has(k) && k === "p") togglePause();
      keysRef.current.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [enqueueAction, togglePause]);

  // Mount Three.js scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    renderer.setSize(width, height);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c1328);
    scene.fog = new THREE.FogExp2(0x0c1328, 0.018);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 180);
    camera.position.set(0, 5.2, 13.5);
    _lookAtNow.set(0, 1.5, 0);
    camera.lookAt(_lookAtNow);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
    keyLight.position.set(11, 18, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimA = new THREE.DirectionalLight(0x38bdf8, 1.05);
    rimA.position.set(-14, 6, -12);
    scene.add(rimA);

    const rimB = new THREE.DirectionalLight(0xf97316, 0.9);
    rimB.position.set(14, 5, -10);
    scene.add(rimB);

    const arena = buildStormArena(
      scene,
      renderer.capabilities.getMaxAnisotropy(),
      !isSoftwareGl
    );
    const toonGrad = createToonGradientMap();
    const shadowTex = createContactShadowTexture();

    let mountedPlayerId: NinjaId = playerIdRef.current;
    let mountedRivalId: NinjaId = rivalIdRef.current;
    let playerRig: WarriorRig = createHumanNinjaRig(
      getNinjaDef(mountedPlayerId),
      toonGrad,
      shadowTex,
      !isSoftwareGl
    );
    let rivalRig: WarriorRig = createHumanNinjaRig(
      getNinjaDef(mountedRivalId),
      toonGrad,
      shadowTex,
      !isSoftwareGl
    );
    scene.add(playerRig.root, rivalRig.root, playerRig.shadowDisc, rivalRig.shadowDisc);

    const swapRig = (which: "player" | "rival", nextId: NinjaId) => {
      const oldRig = which === "player" ? playerRig : rivalRig;
      scene.remove(oldRig.root, oldRig.shadowDisc);
      const nextRig = createHumanNinjaRig(
        getNinjaDef(nextId),
        toonGrad,
        shadowTex,
        !isSoftwareGl
      );
      scene.add(nextRig.root, nextRig.shadowDisc);
      if (which === "player") {
        playerRig = nextRig;
        mountedPlayerId = nextId;
      } else {
        rivalRig = nextRig;
        mountedRivalId = nextId;
      }
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const projectiles: Projectile[] = [];
    const decoys: DecoyProp[] = [];
    const sparks: Spark[] = [];
    const ringWaves: RingWave[] = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.14, 0);
    const ringGeo = new THREE.RingGeometry(0.42, 0.72, 28);

    const spawnSparks = (x: number, y: number, z: number, colorHex: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(sparkGeo, mat);
        mesh.position.set(x, y, z);
        scene.add(mesh);
        sparks.push({
          mesh,
          vx: (Math.random() - 0.5) * 11,
          vy: 2 + Math.random() * 8,
          vz: (Math.random() - 0.5) * 11,
          life: 0.32 + Math.random() * 0.25,
        });
      }
    };

    const spawnRing = (x: number, y: number, z: number, colorHex: number, vertical = false) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.position.set(x, y, z);
      if (!vertical) mesh.rotation.x = -Math.PI / 2;
      scene.add(mesh);
      ringWaves.push({ mesh, life: 0.42, maxLife: 0.42 });
    };

    const spawnOrb = (
      owner: "player" | "rival",
      sx: number,
      sy: number,
      sz: number,
      tx: number,
      tz: number,
      colorHex: number,
      damage: number,
      isUlt = false
    ) => {
      const g = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(isUlt ? 1.15 : 0.48, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(isUlt ? 1.65 : 0.72, 16, 16),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const ringA = new THREE.Mesh(
        new THREE.TorusGeometry(isUlt ? 2.1 : 0.95, 0.06, 6, 24),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      ringA.rotation.x = Math.PI / 2.6;
      const ringB = ringA.clone();
      ringB.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      g.add(core, shell, ringA, ringB);
      g.position.set(sx, sy, sz);
      scene.add(g);

      const dx = tx - sx;
      const dz = tz - sz;
      const len = Math.max(0.01, Math.hypot(dx, dz));
      const speed = isUlt ? 13.5 : 17;
      projectiles.push({
        mesh: g,
        owner,
        kind: isUlt ? "ultimate" : "orb",
        x: sx,
        y: sy,
        z: sz,
        vx: (dx / len) * speed,
        vz: (dz / len) * speed,
        life: 2.2,
        damage,
      });
    };

    const spawnShurikenFan = (
      owner: "player" | "rival",
      sx: number,
      sy: number,
      sz: number,
      tx: number,
      tz: number,
      colorHex: number
    ) => {
      const baseAngle = Math.atan2(tz - sz, tx - sx);
      for (const offset of [-0.14, 0, 0.14]) {
        const mesh = createShurikenMesh(colorHex);
        mesh.position.set(sx, sy, sz);
        scene.add(mesh);
        const speed = 22;
        projectiles.push({
          mesh,
          owner,
          kind: "shuriken",
          x: sx,
          y: sy,
          z: sz,
          vx: Math.cos(baseAngle + offset) * speed,
          vz: Math.sin(baseAngle + offset) * speed,
          life: 1.4,
          damage: 28,
        });
      }
    };

    const performSubstitution = (
      user: FighterState,
      opponent: FighterState,
      colorHex: number
    ) => {
      if (user.subs <= 0) return false;
      user.subs -= 1;
      // Drop wooden decoy log where user stood
      const log = createDecoyLog();
      log.position.set(user.x, Math.max(0.55, user.y + 0.55), user.z);
      scene.add(log);
      decoys.push({ mesh: log, life: 1.1 });
      spawnSparks(user.x, user.y + 1.2, user.z, 0xe2e8f0, 14);
      spawnRing(user.x, user.y + 1.0, user.z, 0xffffff, false);

      // Teleport behind opponent!
      const bx = opponent.x - Math.sin(opponent.yaw) * 2.4;
      const bz = opponent.z - Math.cos(opponent.yaw) * 2.4;
      const rad = Math.hypot(bx, bz);
      if (rad > ARENA_RADIUS - 1.0) {
        user.x = (bx / rad) * (ARENA_RADIUS - 1.0);
        user.z = (bz / rad) * (ARENA_RADIUS - 1.0);
      } else {
        user.x = bx;
        user.z = bz;
      }
      user.y = Math.max(0, opponent.y + 0.4);
      user.vx = 0;
      user.vz = 0;
      user.hurtTimer = 0;
      spawnSparks(user.x, user.y + 1.2, user.z, colorHex, 12);
      playSfx("jump", soundRef.current);
      return true;
    };

    let player = makeFighter(-4.2, 0, Math.PI / 2, 1000);
    let rival = makeFighter(4.2, 0, -Math.PI / 2, 1000);
    let pRounds = 0;
    let rRounds = 0;
    let roundNum = 1;
    let roundResetTimer = 0;
    let lastStartSeen = startMatchSignalRef.current;
    let comboCount = 0;
    let maxCombo = 0;
    let ultimatesLanded = 0;
    let comboDisplayTimer = 0;
    let roundTime = 99;
    let hitStop = 0;
    let shake = 0;
    let banner = "";
    let bannerTimer = 0;
    let cutInText = "";
    let cutInTimer = 0;
    let aiDecisionTimer = 0.35;
    let aiGoal: "approach" | "retreat" | "strafe" | "charge" | "guard" = "approach";
    let hudEmitTimer = 0;
    let elapsed = 0;
    let lastPreset: ArenaPreset = presetRef.current;

    const clearVfx = () => {
      for (const p of projectiles) scene.remove(p.mesh);
      projectiles.length = 0;
      for (const d of decoys) scene.remove(d.mesh);
      decoys.length = 0;
      for (const s of sparks) scene.remove(s.mesh);
      sparks.length = 0;
      for (const r of ringWaves) scene.remove(r.mesh);
      ringWaves.length = 0;
      pendingActionRef.current.length = 0;
    };

    const startRound = (num: number) => {
      const rivalHp =
        diffRef.current === "hard" ? 1180 : diffRef.current === "easy" ? 860 : 1000;
      player = makeFighter(-4.6, 0, Math.PI / 2, 1000);
      rival = makeFighter(4.6, 0, -Math.PI / 2, rivalHp);
      roundNum = num;
      roundTime = 99;
      hitStop = 0;
      shake = 0;
      comboCount = 0;
      banner = num === 3 ? "FINAL ROUND — FIGHT!" : `ROUND ${num} — FIGHT!`;
      bannerTimer = 1.4;
      cutInTimer = 0;
      cutInText = "";
      clearVfx();
    };

    const startFullMatch = () => {
      pRounds = 0;
      rRounds = 0;
      maxCombo = 0;
      ultimatesLanded = 0;
      roundResetTimer = 0;
      resultRecordedRef.current = false;
      phaseRef.current = "fighting";
      startRound(1);
    };

    const finishMatch = (won: boolean) => {
      if (resultRecordedRef.current) return;
      resultRecordedRef.current = true;
      phaseRef.current = won ? "victory" : "defeat";
      banner = won ? "VICTORY!" : "DEFEAT";
      bannerTimer = 3;
      playSfx(won ? "win" : "lose", soundRef.current);

      const res = recordStormMatch({
        won,
        maxCombo,
        remainingHpRatio: player.hp / player.maxHp,
        ultimatesLanded,
        difficulty: diffRef.current,
      });
      setRankState(res.nextState);
      setReward(res);
    };

    const applyDamage = (
      attacker: FighterState,
      defender: FighterState,
      isPlayerAttacking: boolean,
      baseDmg: number,
      knockSpeed: number,
      liftY: number,
      isUltimate = false
    ) => {
      const atkDef = getNinjaDef(isPlayerAttacking ? playerIdRef.current : rivalIdRef.current);
      const dmgMult = (attacker.awakened ? 1.28 : 1) * atkDef.powerBonus;
      const guarded = defender.guardActive && !isUltimate;
      const finalDmg = Math.max(8, Math.round(baseDmg * dmgMult * (guarded ? 0.22 : 1)));

      defender.hp = Math.max(0, defender.hp - finalDmg);
      attacker.energy = Math.min(100, attacker.energy + (isUltimate ? 0 : 9));
      defender.energy = Math.min(100, defender.energy + 6);

      const dx = defender.x - attacker.x;
      const dz = defender.z - attacker.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      defender.vx = (dx / dist) * (guarded ? knockSpeed * 0.35 : knockSpeed);
      defender.vz = (dz / dist) * (guarded ? knockSpeed * 0.35 : knockSpeed);
      if (!guarded && liftY > 0) defender.vy = liftY;
      defender.hurtTimer = guarded ? 0.14 : isUltimate ? 0.72 : 0.34;
      defender.attackTimer = 0;

      const fxColor = guarded ? 0xe2e8f0 : atkDef.energyHex;
      spawnSparks(defender.x, defender.y + 1.35, defender.z, fxColor, isUltimate ? 28 : 10);
      spawnRing(defender.x, defender.y + 1.2, defender.z, fxColor, true);

      if (isPlayerAttacking) {
        if (!guarded) {
          comboCount += 1;
          maxCombo = Math.max(maxCombo, comboCount);
          comboDisplayTimer = 2.1;
          if (isUltimate) ultimatesLanded += 1;
        }
        playSfx(isUltimate ? "special" : guarded ? "shield" : "hit", soundRef.current);
      } else {
        comboCount = 0;
        playSfx(guarded ? "shield" : "hit", soundRef.current);
      }
      hitStop = isUltimate ? 0.11 : guarded ? 0.02 : 0.05;
      shake = isUltimate ? 0.85 : guarded ? 0.14 : 0.32;
    };

    const poseRig = (rig: WarriorRig, f: FighterState, isPlayer: boolean, t: number) => {
      rig.root.position.set(f.x, f.y, f.z);
      rig.root.rotation.y = f.yaw;
      rig.shadowDisc.position.set(f.x, 0.03, f.z);
      const sScale = Math.max(0.45, 1 - f.y * 0.1);
      rig.shadowDisc.scale.set(sScale, sScale, 1);

      const moveSpeed = Math.hypot(f.vx, f.vz);
      const isMoving = moveSpeed > 0.6 && f.y <= 0.05;
      const runCycle = t * 14;

      rig.scarfA.rotation.x = 0.45 + Math.sin(t * 9) * 0.2 + Math.min(0.85, moveSpeed * 0.06);
      rig.scarfB.rotation.x = 0.54 + Math.cos(t * 8.2) * 0.2 + Math.min(0.85, moveSpeed * 0.06);
      if (rig.cloak) {
        rig.cloak.rotation.x = 0.16 + Math.sin(t * 6.5) * 0.08 + Math.min(0.55, moveSpeed * 0.045);
      }
      if (rig.sageOrbs) {
        rig.sageOrbs.rotation.z = t * 1.1;
      }

      rig.body.rotation.set(0, 0, 0);
      rig.leftArm.rotation.set(0, 0, 0.15);
      rig.rightArm.rotation.set(0, 0, -0.15);
      rig.leftLeg.rotation.set(0, 0, 0);
      rig.rightLeg.rotation.set(0, 0, 0);

      if (f.hurtTimer > 0) {
        rig.body.rotation.x = -0.36;
        rig.leftArm.rotation.x = -0.65;
        rig.rightArm.rotation.x = -0.65;
      } else if (f.ultimateTimer > 0) {
        rig.body.rotation.x = 0.25;
        rig.rightArm.rotation.x = -1.7;
        rig.leftArm.rotation.x = -0.8;
      } else if (f.attackTimer > 0) {
        const swing = Math.sin((1 - f.attackTimer / 0.28) * Math.PI);
        rig.body.rotation.y = (f.comboStep % 2 === 0 ? -1 : 1) * swing * 0.65;
        rig.body.rotation.x = 0.26;
        if (f.comboStep === 2) rig.rightLeg.rotation.x = -1.45 * swing;
        else if (f.comboStep % 2 === 0) rig.rightArm.rotation.x = -1.75 * swing;
        else rig.leftArm.rotation.x = -1.75 * swing;
      } else if (f.chargeActive) {
        rig.body.rotation.x = -0.06;
        rig.leftArm.rotation.set(-0.55, 0, 0.55);
        rig.rightArm.rotation.set(-0.55, 0, -0.55);
      } else if (f.guardActive) {
        rig.leftArm.rotation.set(-1.15, 0, -0.35);
        rig.rightArm.rotation.set(-1.15, 0, 0.35);
      } else if (f.dashTimer > 0) {
        // Classic anime ninja sprint lean forward with arms swept back!
        rig.body.rotation.x = 0.68;
        rig.leftArm.rotation.x = 1.05;
        rig.rightArm.rotation.x = 1.05;
      } else if (isMoving) {
        rig.body.rotation.x = 0.42;
        rig.leftLeg.rotation.x = Math.sin(runCycle) * 0.72;
        rig.rightLeg.rotation.x = -Math.sin(runCycle) * 0.72;
        rig.leftArm.rotation.x = 0.85;
        rig.rightArm.rotation.x = 0.85;
      } else {
        rig.body.position.y = 1.16 + Math.sin(t * 3.4 + (isPlayer ? 0 : 1.5)) * 0.045;
        rig.leftArm.rotation.x = -0.45;
        rig.rightArm.rotation.x = -0.7;
        rig.leftLeg.rotation.x = -0.15;
        rig.rightLeg.rotation.x = 0.15;
      }

      if (f.hurtTimer <= 0 && !isMoving && f.attackTimer <= 0 && f.dashTimer <= 0) {
        rig.body.position.y = 1.16 + Math.sin(t * 3.4 + (isPlayer ? 0 : 1.5)) * 0.045;
      } else {
        rig.body.position.y = 1.16;
      }

      const orbMat = rig.rightOrb.material as THREE.MeshBasicMaterial;
      const orbShow = f.chargeActive || f.ultimateTimer > 0 || (f.attackTimer > 0 && f.comboStep >= 3);
      orbMat.opacity = orbShow ? 0.92 : 0;
      rig.rightOrb.scale.setScalar(
        f.ultimateTimer > 0 ? 3.2 : f.chargeActive ? 1.5 + Math.sin(t * 18) * 0.25 : 1.25
      );

      (rig.auraDome.material as THREE.MeshBasicMaterial).opacity = f.chargeActive
        ? 0.42 + Math.sin(t * 22) * 0.12
        : f.awakened
          ? 0.14
          : 0;
      rig.auraDome.rotation.y += 0.06;

      (rig.shieldBubble.material as THREE.MeshBasicMaterial).opacity = f.guardActive ? 0.44 : 0;
      rig.shieldBubble.rotation.y -= 0.04;

      rig.awakeningHalo.visible = f.awakened;
      if (f.awakened) rig.awakeningHalo.rotation.z += 0.04;
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      if (mountedPlayerId !== playerIdRef.current) swapRig("player", playerIdRef.current);
      if (mountedRivalId !== rivalIdRef.current) swapRig("rival", rivalIdRef.current);

      if (startMatchSignalRef.current !== lastStartSeen) {
        lastStartSeen = startMatchSignalRef.current;
        startFullMatch();
      }

      if (presetRef.current !== lastPreset) {
        lastPreset = presetRef.current;
        if (lastPreset === "dawn") {
          scene.background = new THREE.Color(0x28325c);
          (scene.fog as THREE.FogExp2).color.setHex(0x28325c);
          hemi.color.setHex(0xfde68a);
          hemi.groundColor.setHex(0x312e81);
          keyLight.color.setHex(0xffd6a5);
          keyLight.intensity = 2.7;
        } else if (lastPreset === "eclipse") {
          scene.background = new THREE.Color(0x230d19);
          (scene.fog as THREE.FogExp2).color.setHex(0x230d19);
          hemi.color.setHex(0xfca5a5);
          hemi.groundColor.setHex(0x1f0a17);
          keyLight.color.setHex(0xff8fa3);
          keyLight.intensity = 2.45;
        } else {
          scene.background = new THREE.Color(0x0c1328);
          (scene.fog as THREE.FogExp2).color.setHex(0x0c1328);
          hemi.color.setHex(0x93c5fd);
          hemi.groundColor.setHex(0x1e1b4b);
          keyLight.color.setHex(0xfff1d6);
          keyLight.intensity = 2.35;
        }
      }

      // Drifting blossom petals
      for (let i = 0; i < arena.petalData.length; i++) {
        const pd = arena.petalData[i];
        pd.x += pd.vx * dt;
        pd.y += pd.vy * dt;
        pd.z += pd.vz * dt;
        pd.rot += pd.speed * dt;
        if (pd.y < -1) {
          pd.y = 13.5;
          pd.x = (Math.random() - 0.5) * 32;
          pd.z = (Math.random() - 0.5) * 32;
        }
        if (pd.x > 16) pd.x = -16;
        _pos.set(pd.x, pd.y, pd.z);
        _euler.set(pd.rot, pd.rot * 0.7, 0);
        _quat.setFromEuler(_euler);
        _mat4.compose(_pos, _quat, _scale);
        arena.petals.setMatrixAt(i, _mat4);
      }
      arena.petals.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < arena.floatingRocks.length; i++) {
        arena.floatingRocks[i].position.y =
          1.6 + (i % 3) * 1.3 + Math.sin(elapsed * 0.8 + i) * 0.45;
      }

      if (phaseRef.current === "select") {
        // Dramatic orbiting face-off camera on the character select screen
        player.x = -3.1;
        player.z = 0;
        player.yaw = Math.PI / 2;
        rival.x = 3.1;
        rival.z = 0;
        rival.yaw = -Math.PI / 2;
        poseRig(playerRig, player, true, elapsed);
        poseRig(rivalRig, rival, false, elapsed);
        camera.position.set(Math.sin(elapsed * 0.25) * 3.2, 4.2, 10.6);
        camera.lookAt(0, 1.5, 0);
      } else if (phaseRef.current === "fighting") {
        if (roundResetTimer > 0) {
          roundResetTimer -= dt;
          if (roundResetTimer <= 0) startRound(roundNum + 1);
        } else if (hitStop > 0) {
          hitStop -= dt;
        } else {
          roundTime = Math.max(0, roundTime - dt);
          if (bannerTimer > 0) {
            bannerTimer -= dt;
            if (bannerTimer <= 0) banner = "";
          }
          if (cutInTimer > 0) {
            cutInTimer -= dt;
            if (cutInTimer <= 0) cutInText = "";
          }
          if (comboDisplayTimer > 0) {
            comboDisplayTimer -= dt;
            if (comboDisplayTimer <= 0) comboCount = 0;
          }

          const pDef = getNinjaDef(playerIdRef.current);
          const rDef = getNinjaDef(rivalIdRef.current);

          if (!player.awakened && player.hp > 0 && player.hp <= player.maxHp * 0.35) {
            player.awakened = true;
            banner = `${pDef.name} — AWAKENING!`;
            bannerTimer = 1.4;
            spawnRing(player.x, 1.2, player.z, pDef.energyHex, false);
            playSfx("special", soundRef.current);
          }
          if (!rival.awakened && rival.hp > 0 && rival.hp <= rival.maxHp * 0.35) {
            rival.awakened = true;
            spawnRing(rival.x, 1.2, rival.z, rDef.energyHex, false);
          }

          const dxPR = rival.x - player.x;
          const dzPR = rival.z - player.z;
          const distPR = Math.max(0.01, Math.hypot(dxPR, dzPR));
          player.yaw = Math.atan2(dxPR, dzPR);
          rival.yaw = Math.atan2(-dxPR, -dzPR);

          const keys = keysRef.current;
          const holds = holdRef.current;
          player.chargeActive =
            (keys.has("k") || holds.charge) && player.hurtTimer <= 0 && player.attackTimer <= 0;
          player.guardActive =
            (keys.has("i") || holds.guard) && player.hurtTimer <= 0 && !player.chargeActive;

          while (pendingActionRef.current.length > 0) {
            const act = pendingActionRef.current.shift()!;
            if (act === "sub") {
              performSubstitution(player, rival, pDef.energyHex);
              continue;
            }
            if (player.hurtTimer > 0 || player.ultimateTimer > 0) continue;

            if (act === "jump" && player.jumpsLeft > 0) {
              player.vy = 11.4;
              player.jumpsLeft -= 1;
              spawnRing(player.x, 0.15, player.z, pDef.energyHex, false);
              playSfx("jump", soundRef.current);
            } else if (act === "dash" && player.energy >= 12) {
              player.energy -= 12;
              player.dashTimer = 0.25;
              player.vx = (dxPR / distPR) * 21;
              player.vz = (dzPR / distPR) * 21;
              spawnRing(player.x, 1.1, player.z, pDef.energyHex, true);
              playSfx("jump", soundRef.current);
            } else if (act === "shuriken" && player.cooldown <= 0) {
              player.cooldown = 0.36;
              player.attackTimer = 0.2;
              spawnShurikenFan(
                "player",
                player.x + (dxPR / distPR) * 1.0,
                player.y + 1.35,
                player.z + (dzPR / distPR) * 1.0,
                rival.x,
                rival.z,
                pDef.energyHex
              );
              playSfx("click", soundRef.current);
            } else if (act === "attack" && player.cooldown <= 0) {
              player.attackTimer = 0.28;
              player.cooldown = 0.24;
              player.hitConfirmed = false;
              player.comboStep = player.comboResetTimer > 0 ? (player.comboStep + 1) % 4 : 0;
              player.comboResetTimer = 0.9;
              if (distPR > 1.85) {
                player.vx = (dxPR / distPR) * 12;
                player.vz = (dzPR / distPR) * 12;
              }
              playSfx("click", soundRef.current);
            } else if (act === "blast" && player.energy >= 24 && player.cooldown <= 0) {
              player.energy -= 24;
              player.cooldown = 0.42;
              player.attackTimer = 0.26;
              spawnOrb(
                "player",
                player.x + (dxPR / distPR) * 1.15,
                player.y + 1.35,
                player.z + (dzPR / distPR) * 1.15,
                rival.x,
                rival.z,
                pDef.energyHex,
                118,
                false
              );
              playSfx("laser", soundRef.current);
            } else if (act === "ultimate" && player.energy >= 100) {
              player.energy = 0;
              player.ultimateTimer = 0.95;
              cutInTimer = 1.15;
              cutInText = `${pDef.name} — ${pDef.ultimateName}`;
              shake = 0.65;
              spawnRing(player.x, 1.2, player.z, pDef.energyHex, false);
              spawnOrb(
                "player",
                player.x + (dxPR / distPR) * 1.4,
                player.y + 1.5,
                player.z + (dzPR / distPR) * 1.4,
                rival.x,
                rival.z,
                pDef.energyHex,
                295,
                true
              );
              playSfx("special", soundRef.current);
            }
          }

          // Movement
          let moveX = 0;
          let moveZ = 0;
          if (keys.has("a") || keys.has("arrowleft") || holds.left) moveX -= 1;
          if (keys.has("d") || keys.has("arrowright") || holds.right) moveX += 1;
          if (keys.has("w") || keys.has("arrowup")) moveZ -= 1;
          if (keys.has("s") || keys.has("arrowdown")) moveZ += 1;

          const pSpeed = (player.awakened ? 9.8 : 8.2) * pDef.speedBonus;
          if (
            player.hurtTimer <= 0 &&
            player.dashTimer <= 0 &&
            !player.chargeActive &&
            !player.guardActive &&
            player.ultimateTimer <= 0
          ) {
            if (moveX !== 0 || moveZ !== 0) {
              const ml = Math.hypot(moveX, moveZ);
              player.vx = THREE.MathUtils.damp(player.vx, (moveX / ml) * pSpeed, 12, dt);
              player.vz = THREE.MathUtils.damp(player.vz, (moveZ / ml) * pSpeed, 12, dt);
            } else {
              player.vx = THREE.MathUtils.damp(player.vx, 0, 10, dt);
              player.vz = THREE.MathUtils.damp(player.vz, 0, 10, dt);
            }
          } else if (player.chargeActive) {
            player.energy = Math.min(100, player.energy + 36 * dt);
            player.vx = THREE.MathUtils.damp(player.vx, 0, 14, dt);
            player.vz = THREE.MathUtils.damp(player.vz, 0, 14, dt);
          } else {
            player.vx = THREE.MathUtils.damp(player.vx, 0, 6, dt);
            player.vz = THREE.MathUtils.damp(player.vz, 0, 6, dt);
          }

          // AI Rival
          const aiAgg =
            diffRef.current === "hard" ? 0.92 : diffRef.current === "easy" ? 0.45 : 0.7;
          aiDecisionTimer -= dt;
          if (aiDecisionTimer <= 0 && rival.hurtTimer <= 0) {
            aiDecisionTimer = 0.28 + Math.random() * 0.42;
            const roll = Math.random();
            if (rival.energy < 25 && distPR > 5.4 && roll < 0.52) aiGoal = "charge";
            else if (distPR < 3.4 && player.attackTimer > 0 && roll < aiAgg * 0.55) aiGoal = "guard";
            else if (distPR > 3.6) aiGoal = roll < aiAgg ? "approach" : "strafe";
            else aiGoal = roll < 0.3 ? "retreat" : "strafe";

            if (distPR <= 3.1 && rival.cooldown <= 0 && roll < aiAgg) {
              rival.attackTimer = 0.28;
              rival.cooldown = diffRef.current === "hard" ? 0.38 : 0.62;
              rival.hitConfirmed = false;
              rival.comboStep = (rival.comboStep + 1) % 3;
            } else if (distPR > 5.5 && rival.energy >= 28 && rival.cooldown <= 0 && roll < aiAgg * 0.5) {
              rival.energy -= 28;
              rival.cooldown = 1.1;
              spawnOrb(
                "rival",
                rival.x - (dxPR / distPR) * 1.1,
                rival.y + 1.35,
                rival.z - (dzPR / distPR) * 1.1,
                player.x,
                player.z,
                rDef.energyHex,
                diffRef.current === "hard" ? 95 : 70,
                false
              );
              playSfx("laser", soundRef.current);
            } else if (distPR > 4.2 && rival.cooldown <= 0 && roll < aiAgg * 0.28) {
              rival.cooldown = 0.9;
              spawnShurikenFan(
                "rival",
                rival.x - (dxPR / distPR) * 1.0,
                rival.y + 1.35,
                rival.z - (dzPR / distPR) * 1.0,
                player.x,
                player.z,
                rDef.energyHex
              );
            } else if (rival.energy >= 100 && roll < aiAgg * 0.35) {
              rival.energy = 0;
              rival.ultimateTimer = 0.85;
              spawnOrb(
                "rival",
                rival.x - (dxPR / distPR) * 1.4,
                rival.y + 1.5,
                rival.z - (dzPR / distPR) * 1.4,
                player.x,
                player.z,
                rDef.energyHex,
                165,
                true
              );
              playSfx("special", soundRef.current);
            }
          } else if (rival.hurtTimer > 0 && rival.subs > 0 && Math.random() < dt * (aiAgg * 0.55)) {
            performSubstitution(rival, player, rDef.energyHex);
          }

          rival.chargeActive = aiGoal === "charge" && rival.hurtTimer <= 0 && rival.attackTimer <= 0;
          rival.guardActive = aiGoal === "guard" && rival.hurtTimer <= 0 && rival.attackTimer <= 0;
          if (rival.hurtTimer <= 0 && !rival.chargeActive && !rival.guardActive) {
            const rs = (diffRef.current === "hard" ? 6.8 : 5.2) * rDef.speedBonus;
            const nx = -dxPR / distPR;
            const nz = -dzPR / distPR;
            if (aiGoal === "approach") {
              rival.vx = THREE.MathUtils.damp(rival.vx, -nx * rs, 8, dt);
              rival.vz = THREE.MathUtils.damp(rival.vz, -nz * rs, 8, dt);
            } else if (aiGoal === "retreat") {
              rival.vx = THREE.MathUtils.damp(rival.vx, nx * rs * 0.7, 8, dt);
              rival.vz = THREE.MathUtils.damp(rival.vz, nz * rs * 0.7, 8, dt);
            } else {
              rival.vx = THREE.MathUtils.damp(rival.vx, -nz * rs * 0.7, 8, dt);
              rival.vz = THREE.MathUtils.damp(rival.vz, nx * rs * 0.7, 8, dt);
            }
          } else {
            if (rival.chargeActive) rival.energy = Math.min(100, rival.energy + 24 * dt);
            rival.vx = THREE.MathUtils.damp(rival.vx, 0, 10, dt);
            rival.vz = THREE.MathUtils.damp(rival.vz, 0, 10, dt);
          }

          for (const f of [player, rival]) {
            f.attackTimer = Math.max(0, f.attackTimer - dt);
            f.comboResetTimer = Math.max(0, f.comboResetTimer - dt);
            f.hurtTimer = Math.max(0, f.hurtTimer - dt);
            f.dashTimer = Math.max(0, f.dashTimer - dt);
            f.ultimateTimer = Math.max(0, f.ultimateTimer - dt);
            f.cooldown = Math.max(0, f.cooldown - dt);
            f.energy = Math.min(100, f.energy + 3.4 * dt);
            if (f.subs < 4) {
              f.subRegenTimer += dt;
              if (f.subRegenTimer >= 5.5) {
                f.subRegenTimer = 0;
                f.subs += 1;
              }
            }
            f.x += f.vx * dt;
            f.z += f.vz * dt;
            f.vy -= 26 * dt;
            f.y += f.vy * dt;
            if (f.y <= 0) {
              f.y = 0;
              f.vy = 0;
              f.jumpsLeft = 2;
            }
            const rad = Math.hypot(f.x, f.z);
            if (rad > ARENA_RADIUS - 0.75) {
              f.x = (f.x / rad) * (ARENA_RADIUS - 0.75);
              f.z = (f.z / rad) * (ARENA_RADIUS - 0.75);
            }
          }

          // Fighter separation
          const minSep = 1.4;
          const sepX = rival.x - player.x;
          const sepZ = rival.z - player.z;
          const sep = Math.hypot(sepX, sepZ);
          if (sep > 0.001 && sep < minSep && Math.abs(player.y - rival.y) < 1.8) {
            const push = (minSep - sep) * 0.5;
            player.x -= (sepX / sep) * push;
            player.z -= (sepZ / sep) * push;
            rival.x += (sepX / sep) * push;
            rival.z += (sepZ / sep) * push;
          }

          // Melee hits
          if (
            player.attackTimer > 0.08 &&
            !player.hitConfirmed &&
            distPR < 2.95 &&
            Math.abs(player.y - rival.y) < 2.2
          ) {
            player.hitConfirmed = true;
            const finisher = player.comboStep === 3;
            applyDamage(
              player,
              rival,
              true,
              finisher ? 92 : 52 + player.comboStep * 8,
              finisher ? 15 : 6.5,
              finisher ? 7.5 : 1.5,
              false
            );
          }
          if (
            rival.attackTimer > 0.08 &&
            !rival.hitConfirmed &&
            distPR < 2.85 &&
            Math.abs(player.y - rival.y) < 2.2
          ) {
            rival.hitConfirmed = true;
            applyDamage(
              rival,
              player,
              false,
              diffRef.current === "hard" ? 68 : 44,
              7.5,
              1.5,
              false
            );
          }

          // Projectiles
          for (let i = projectiles.length - 1; i >= 0; i--) {
            const pr = projectiles[i];
            pr.x += pr.vx * dt;
            pr.z += pr.vz * dt;
            pr.life -= dt;
            pr.mesh.position.set(pr.x, pr.y, pr.z);
            pr.mesh.rotation.y += pr.kind === "shuriken" ? dt * 24 : dt * 10;

            const target = pr.owner === "player" ? rival : player;
            const shooter = pr.owner === "player" ? player : rival;
            const dHit = Math.hypot(pr.x - target.x, pr.z - target.z);
            const isUlt = pr.kind === "ultimate";
            if (dHit < (isUlt ? 2.15 : 1.35) && Math.abs(pr.y - (target.y + 1.25)) < 2.3) {
              applyDamage(
                shooter,
                target,
                pr.owner === "player",
                pr.damage,
                isUlt ? 18 : pr.kind === "shuriken" ? 3 : 9,
                isUlt ? 9.5 : pr.kind === "shuriken" ? 0.5 : 3.2,
                isUlt
              );
              scene.remove(pr.mesh);
              projectiles.splice(i, 1);
            } else if (pr.life <= 0 || Math.hypot(pr.x, pr.z) > ARENA_RADIUS + 4) {
              scene.remove(pr.mesh);
              projectiles.splice(i, 1);
            }
          }

          // Round win check (Best of 3!)
          if (rival.hp <= 0 || player.hp <= 0 || roundTime <= 0) {
            const pWonRound =
              rival.hp <= 0 ? true : player.hp <= 0 ? false : player.hp >= rival.hp;
            if (pWonRound) pRounds += 1;
            else rRounds += 1;

            if (pRounds >= 2) finishMatch(true);
            else if (rRounds >= 2) finishMatch(false);
            else {
              banner = pWonRound ? "ROUND WON!" : "ROUND LOST";
              bannerTimer = 1.6;
              roundResetTimer = 1.65;
              playSfx(pWonRound ? "score" : "lose", soundRef.current);
            }
          }
        }
      }

      // Decoys, sparks, rings
      for (let i = decoys.length - 1; i >= 0; i--) {
        const d = decoys[i];
        d.life -= dt;
        d.mesh.rotation.x += dt * 4;
        d.mesh.rotation.z += dt * 3;
        if (d.life <= 0) {
          scene.remove(d.mesh);
          decoys.splice(i, 1);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.vy -= 18 * dt;
        const m = s.mesh.material as THREE.MeshBasicMaterial;
        m.opacity = Math.max(0, s.life * 2.2);
        if (s.life <= 0) {
          scene.remove(s.mesh);
          m.dispose();
          sparks.splice(i, 1);
        }
      }
      for (let i = ringWaves.length - 1; i >= 0; i--) {
        const rw = ringWaves[i];
        rw.life -= dt;
        const tNorm = 1 - rw.life / rw.maxLife;
        rw.mesh.scale.setScalar(1 + tNorm * 3.8);
        const m = rw.mesh.material as THREE.MeshBasicMaterial;
        m.opacity = Math.max(0, (1 - tNorm) * 0.9);
        if (rw.life <= 0) {
          scene.remove(rw.mesh);
          m.dispose();
          ringWaves.splice(i, 1);
        }
      }

      if (phaseRef.current !== "select") {
        poseRig(playerRig, player, true, elapsed);
        poseRig(rivalRig, rival, false, elapsed);

        const midX = (player.x + rival.x) * 0.5;
        const midY = (player.y + rival.y) * 0.4 + 1.55;
        const midZ = (player.z + rival.z) * 0.5;
        const gap = Math.hypot(rival.x - player.x, rival.z - player.z);
        const zoom = cutInTimer > 0 ? 7.6 : Math.min(20, Math.max(10.8, 9.2 + gap * 0.85));

        _camTargetPos.set(midX, midY + (cutInTimer > 0 ? 2.1 : 4.1), midZ + zoom);
        _camLookTarget.set(midX, midY, midZ);
        shake = Math.max(0, shake - dt * 2.8);
        const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
        const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x + sx, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y + sy, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 5.5, dt);
        _lookAtNow.x = THREE.MathUtils.damp(_lookAtNow.x, _camLookTarget.x, 7, dt);
        _lookAtNow.y = THREE.MathUtils.damp(_lookAtNow.y, _camLookTarget.y, 7, dt);
        _lookAtNow.z = THREE.MathUtils.damp(_lookAtNow.z, _camLookTarget.z, 7, dt);
        camera.lookAt(_lookAtNow);
      }

      renderer.render(scene, camera);

      hudEmitTimer += dt;
      if (hudEmitTimer >= 0.065) {
        hudEmitTimer = 0;
        setHud({
          pHp: player.hp,
          pMaxHp: player.maxHp,
          pEnergy: player.energy,
          pSubs: player.subs,
          pAwakened: player.awakened,
          pRounds,
          rHp: rival.hp,
          rMaxHp: rival.maxHp,
          rEnergy: rival.energy,
          rSubs: rival.subs,
          rAwakened: rival.awakened,
          rRounds,
          roundNum,
          combo: comboCount,
          timeLeft: Math.ceil(roundTime),
          phase: phaseRef.current,
          banner,
          ultimateCutIn: cutInTimer > 0 ? cutInText : "",
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", onResize);
      toonGrad.dispose();
      envTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
    };
  }, [isSi]);

  const pDef = getNinjaDef(playerId);
  const rDef = getNinjaDef(rivalId);
  const rankInfo = getRankInfo(rankState.xp);
  const ultReady = hud.pEnergy >= 99.5;

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-cyan-500/35 bg-[#050914] shadow-[0_0_60px_rgba(6,182,212,0.22)]">
      {/* Isolated WebGL Viewport */}
      <div className="relative h-[510px] w-full sm:h-[600px]">
        <div ref={mountRef} className="h-full w-full" />

        {/* Pre-Battle Human Elemental Ninja & Arena Select Overlay */}
        {hud.phase === "select" && (
          <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#050914]/95 via-[#050914]/35 to-[#050914]/75 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                  100% Original 3D Elemental Ninja Fighter
                </p>
                <h2 className="text-xl font-black text-white italic sm:text-2xl">
                  {isSi ? "ඔබේ Ninja සහ Arena තෝරන්න" : "Select Fighter & Arena"}
                </h2>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${rankInfo.tier.badgeBg} ${rankInfo.tier.color}`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>
                  {rankInfo.tier.label} · {rankState.xp} XP
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {/* P1 / Rival Picker Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950/90 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPickSlot("p1")}
                    className={`rounded-md px-3 py-1 transition-colors ${
                      pickSlot === "p1"
                        ? "bg-cyan-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    P1: {getNinjaDef(playerId).name}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickSlot("rival")}
                    className={`rounded-md px-3 py-1 transition-colors ${
                      pickSlot === "rival"
                        ? "bg-rose-500 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Rival: {getNinjaDef(rivalId).name}
                  </button>
                </div>
                <span className="text-[11px] text-slate-300">
                  {pickSlot === "p1"
                    ? isSi
                      ? "ඔබේ චරිතය තෝරන්න (9 Fighters)"
                      : "Pick your fighter (9 Originals)"
                    : isSi
                      ? "හතුරු චරිතය තෝරන්න"
                      : "Pick your opponent"}
                </span>
              </div>

              {/* 9-Fighter Compact Grid */}
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-3 sm:gap-2">
                {NINJA_ROSTER.map((ninja) => {
                  const isP = playerId === ninja.id;
                  const isR = rivalId === ninja.id;
                  return (
                    <button
                      key={ninja.id}
                      type="button"
                      onClick={() => {
                        if (pickSlot === "p1") {
                          if (ninja.id === rivalId) setRivalId(playerId);
                          setPlayerId(ninja.id);
                        } else {
                          if (ninja.id === playerId) setPlayerId(rivalId);
                          setRivalId(ninja.id);
                        }
                        playSfx("click", soundRef.current);
                      }}
                      className={`rounded-xl border px-2.5 py-2 text-left transition-colors ${
                        isP
                          ? "border-cyan-300 bg-slate-900/95 ring-1 ring-cyan-300"
                          : isR
                            ? "border-rose-400 bg-slate-900/95 ring-1 ring-rose-400"
                            : "border-slate-700 bg-slate-950/90 hover:border-slate-500"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-black text-white sm:text-sm">
                          {ninja.name}
                        </span>
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: ninja.swatchHex }}
                        />
                      </div>
                      <div className="truncate text-[10px] text-slate-300">
                        {ninja.element}
                      </div>
                      {(isP || isR) && (
                        <div
                          className={`mt-0.5 text-[9px] font-bold ${
                            isP ? "text-cyan-300" : "text-rose-300"
                          }`}
                        >
                          {isP ? "PLAYER 1" : "RIVAL"}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Arena Picker + Start */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {ARENA_OPTIONS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setPreset(a.id);
                        playSfx("click", soundRef.current);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                        preset === a.id
                          ? "border-amber-300 bg-amber-500/20 text-amber-200"
                          : "border-slate-700 bg-slate-950/90 text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={startNewMatch}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-6 py-2.5 text-sm font-black text-slate-950 hover:from-cyan-300 hover:to-blue-400"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isSi ? "FIGHT!" : "START BATTLE"}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active Battle HUD */}
        {hud.phase !== "select" && (
          <div className="pointer-events-none absolute top-0 right-0 left-0 flex flex-col gap-2 p-3 sm:p-4">
            <div className="flex items-start justify-between gap-2 sm:gap-4">
              {/* Player HUD */}
              <div className="w-[42%] max-w-xs">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-cyan-200">
                  <span className="truncate">
                    {pDef.name} {hud.pAwakened ? "· AWAKENED" : ""}
                  </span>
                  <span className="tabular-nums">{Math.ceil(hud.pHp)}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-sm border border-cyan-400/50 bg-slate-950/90">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 transition-[width] duration-100"
                    style={{ width: `${(hud.pHp / hud.pMaxHp) * 100}%` }}
                  />
                </div>
                {/* Chakra / Energy + Substitution Pips + Round Wins */}
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-sm border border-blue-400/40 bg-slate-950/90">
                    <div
                      className={`h-full transition-[width] duration-100 ${
                        ultReady
                          ? "bg-gradient-to-r from-amber-300 via-cyan-300 to-white"
                          : "bg-gradient-to-r from-indigo-500 to-cyan-400"
                      }`}
                      style={{ width: `${Math.min(100, hud.pEnergy)}%` }}
                    />
                  </div>
                  <div className="flex gap-1" title="Substitution teleports">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className={`h-2 w-2 rounded-sm ${
                          i < hud.pSubs ? "bg-amber-300" : "bg-slate-800"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-amber-300">
                  {[0, 1].map((i) => (
                    <span
                      key={i}
                      className={`h-2.5 w-2.5 rounded-full border ${
                        i < hud.pRounds
                          ? "border-amber-200 bg-amber-400"
                          : "border-slate-600 bg-slate-900"
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-slate-300">SUB×{hud.pSubs}</span>
                </div>
              </div>

              {/* Center Timer + Round */}
              <div className="flex flex-col items-center">
                <div className="rounded-lg border border-white/25 bg-slate-950/92 px-3 py-1 text-xl font-black text-white tabular-nums sm:text-2xl">
                  {hud.timeLeft}
                </div>
                <div className="mt-0.5 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  RD {hud.roundNum}
                </div>
              </div>

              {/* Rival HUD */}
              <div className="w-[42%] max-w-xs text-right">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-rose-200">
                  <span className="tabular-nums">{Math.ceil(hud.rHp)}</span>
                  <span className="truncate">
                    {hud.rAwakened ? "AWAKENED · " : ""}
                    {rDef.name}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-sm border border-rose-400/50 bg-slate-950/90">
                  <div
                    className="ml-auto h-full bg-gradient-to-l from-rose-500 via-orange-500 to-amber-400 transition-[width] duration-100"
                    style={{ width: `${(hud.rHp / hud.rMaxHp) * 100}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-end gap-2">
                  <div className="flex gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className={`h-2 w-2 rounded-sm ${
                          i < hud.rSubs ? "bg-rose-300" : "bg-slate-800"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-sm border border-rose-400/40 bg-slate-950/90">
                    <div
                      className="ml-auto h-full bg-gradient-to-l from-rose-400 to-purple-500 transition-[width] duration-100"
                      style={{ width: `${Math.min(100, hud.rEnergy)}%` }}
                    />
                  </div>
                </div>
                <div className="mt-1 flex items-center justify-end gap-1 text-[10px] font-bold">
                  <span className="mr-1 text-slate-300">SUB×{hud.rSubs}</span>
                  {[0, 1].map((i) => (
                    <span
                      key={i}
                      className={`h-2.5 w-2.5 rounded-full border ${
                        i < hud.rRounds
                          ? "border-rose-200 bg-rose-400"
                          : "border-slate-600 bg-slate-900"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {hud.combo >= 2 && (
              <div className="mt-1 self-start rounded-lg border border-cyan-400/60 bg-slate-950/88 px-3 py-1">
                <div className="text-2xl font-black italic text-cyan-300 tabular-nums">
                  {hud.combo} HIT
                </div>
                <div className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  Storm Combo
                </div>
              </div>
            )}
          </div>
        )}

        {/* Ultimate Cut-in Flash Strip */}
        {hud.ultimateCutIn && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 flex items-center justify-center bg-gradient-to-r from-transparent via-sky-600/90 to-transparent py-4">
            <div className="text-center text-xl font-black tracking-widest text-white uppercase italic sm:text-3xl">
              {hud.ultimateCutIn}
            </div>
          </div>
        )}

        {/* Center Transient Banner */}
        {hud.banner && hud.phase === "fighting" && !hud.ultimateCutIn && (
          <div className="pointer-events-none absolute inset-x-0 top-24 flex justify-center">
            <div className="rounded-xl border border-amber-300/65 bg-slate-950/92 px-5 py-1.5 text-lg font-black tracking-wider text-amber-300 uppercase italic sm:text-xl">
              {hud.banner}
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {hud.phase === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/88 p-6 text-center">
            <h3 className="text-3xl font-black text-white">PAUSED</h3>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={returnToSelect}
                className="rounded-xl border border-slate-600 bg-slate-900 px-5 py-2.5 text-sm font-bold text-white"
              >
                Change Ninja
              </button>
            </div>
          </div>
        )}

        {/* Victory / Defeat Screen */}
        {(hud.phase === "victory" || hud.phase === "defeat") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/92 p-5 text-center">
            <Trophy
              className={`h-11 w-11 ${
                hud.phase === "victory" ? "text-amber-300" : "text-rose-400"
              }`}
            />
            <h3 className="mt-2 text-3xl font-black tracking-wide text-white uppercase italic">
              {hud.phase === "victory" ? "VICTORY!" : "K.O. — DEFEAT"}
            </h3>

            {reward && (
              <div className="mt-4 w-full max-w-sm rounded-2xl border border-cyan-500/35 bg-[#0b1328] p-4 text-left text-xs">
                {reward.rankedUp && (
                  <div className="mb-3 rounded-lg border border-amber-400/70 bg-amber-500/20 px-3 py-1.5 text-center text-sm font-black text-amber-200 uppercase">
                    ★ RANK UP: {reward.newTier.label} ★
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Local Rank</span>
                  <span className={`font-bold ${rankInfo.tier.color}`}>{rankInfo.tier.label}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between tabular-nums">
                  <span className="text-slate-400">XP Earned</span>
                  <span className="font-bold text-cyan-300">+{reward.xpGained} XP</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500"
                    style={{ width: `${Math.round(rankInfo.progress * 100)}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>{rankState.xp} total XP</span>
                  <span>
                    {rankInfo.nextTier
                      ? `${rankInfo.xpNeeded} to ${rankInfo.nextTier.label}`
                      : "MAX RANK"}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={startNewMatch}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-2.5 text-sm font-bold text-slate-950"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isSi ? "නැවත සටන් කරන්න" : "Rematch"}</span>
              </button>
              <button
                type="button"
                onClick={returnToSelect}
                className="rounded-xl border border-slate-600 bg-slate-900 px-5 py-2.5 text-sm font-bold text-white"
              >
                Fighter Select
              </button>
            </div>
          </div>
        )}

        {/* Collapsible Bottom Combat Control Dock */}
        {hud.phase !== "select" && (
          <div className="pointer-events-auto absolute right-2 bottom-2 left-2 mx-auto max-w-[960px]">
            <div className="mb-1 flex justify-center">
              <button
                type="button"
                onClick={() => setDockOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-cyan-500/35 bg-slate-950/92 px-3 py-0.5 text-[10px] font-semibold text-cyan-200"
              >
                {dockOpen ? (
                  <>
                    <ChevronDown className="h-3 w-3" />
                    <span>Hide Controls</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="h-3 w-3" />
                    <span>Show Controls</span>
                  </>
                )}
              </button>
            </div>

            {dockOpen && (
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-cyan-500/35 bg-slate-950/94 p-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={() => (holdRef.current.left = true)}
                    onPointerUp={() => (holdRef.current.left = false)}
                    onPointerLeave={() => (holdRef.current.left = false)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-200"
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => (holdRef.current.right = true)}
                    onPointerUp={() => (holdRef.current.right = false)}
                    onPointerLeave={() => (holdRef.current.right = false)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-200"
                  >
                    ▶
                  </button>
                  <button
                    type="button"
                    onClick={() => enqueueAction("jump")}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-slate-200"
                  >
                    Jump
                  </button>
                  <button
                    type="button"
                    onClick={() => enqueueAction("attack")}
                    className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Atk (J)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => enqueueAction("shuriken")}
                    className="rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-slate-100"
                  >
                    Stars (E)
                  </button>
                  <button
                    type="button"
                    onClick={() => enqueueAction("sub")}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-950 px-2.5 py-1.5 text-[11px] font-bold text-amber-200"
                  >
                    <Wind className="h-3.5 w-3.5" />
                    <span>Sub (Q)</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => (holdRef.current.charge = true)}
                    onPointerUp={() => (holdRef.current.charge = false)}
                    onPointerLeave={() => (holdRef.current.charge = false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/50 bg-indigo-950 px-2.5 py-1.5 text-[11px] font-bold text-indigo-200"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>Charge (K)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => enqueueAction("dash")}
                    className="rounded-lg border border-sky-400/50 bg-sky-950 px-2.5 py-1.5 text-[11px] font-bold text-sky-200"
                  >
                    Dash (L)
                  </button>
                  <button
                    type="button"
                    onClick={() => enqueueAction("blast")}
                    className="inline-flex items-center gap-1 rounded-lg border border-violet-400/50 bg-violet-950 px-2.5 py-1.5 text-[11px] font-bold text-violet-200"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Jutsu (U)</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => (holdRef.current.guard = true)}
                    onPointerUp={() => (holdRef.current.guard = false)}
                    onPointerLeave={() => (holdRef.current.guard = false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2 py-1.5 text-[11px] font-bold text-slate-200"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span>Guard (I)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!ultReady}
                    onClick={() => enqueueAction("ultimate")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-black uppercase ${
                      ultReady
                        ? "bg-gradient-to-r from-amber-300 via-cyan-300 to-sky-400 text-slate-950"
                        : "border border-slate-700 bg-slate-900 text-slate-500 opacity-60"
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>Ult (O)</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePause}
                    aria-label="Pause"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200"
                  >
                    {hud.phase === "paused" ? (
                      <Play className="h-3.5 w-3.5" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={returnToSelect}
                    aria-label="Fighter select"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Compact Rank Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-500/20 bg-[#080f20] px-4 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold ${rankInfo.tier.badgeBg} ${rankInfo.tier.color}`}
          >
            <Trophy className="h-3 w-3" />
            <span>{rankInfo.tier.label}</span>
          </span>
          <span className="text-slate-300 tabular-nums">
            {rankState.xp} XP · {rankState.wins}W / {rankState.matches}M
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          WASD/Arrows · Space Jump · J Atk · E Stars · Q Sub · K Charge · L Dash · U Jutsu · O Ult
        </span>
      </div>
    </div>
  );
}
