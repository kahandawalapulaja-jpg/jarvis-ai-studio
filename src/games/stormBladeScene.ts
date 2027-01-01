import * as THREE from "three";

export type NinjaId =
  | "kaze"
  | "gin"
  | "kohaku"
  | "aether"
  | "hayate"
  | "hana"
  | "kuro"
  | "enma"
  | "mizu";

export type ArenaPreset = "twilight" | "dawn" | "eclipse";

export type HairStyle =
  | "spiky"
  | "swept"
  | "ponytail"
  | "sage"
  | "flared"
  | "bob"
  | "rival"
  | "crown";

export type WeaponStyle = "katana" | "staff" | "twin" | "none";

export interface NinjaDef {
  id: NinjaId;
  name: string;
  element: string;
  ultimateName: string;
  hairStyle: HairStyle;
  weapon: WeaponStyle;
  hasMask?: boolean;
  hasCloak?: boolean;
  hasOrbs?: boolean;
  hasCollar?: boolean;
  skinHex: number;
  hairHex: number;
  tunicHex: number;
  pantsHex: number;
  scarfHex: number;
  energyHex: number;
  cloakHex?: number;
  swatchHex: string;
  speedBonus: number;
  powerBonus: number;
}

/**
 * 9 completely original elemental shinobi fighters with distinct
 * hairstyles, masks, cloaks, orbiting spirit orbs, collars, weapons, and Ultimates.
 */
export const NINJA_ROSTER: NinjaDef[] = [
  {
    id: "kaze",
    name: "KAZE",
    element: "Wind Striker",
    ultimateName: "TEMPEST GALE SPHERE",
    hairStyle: "spiky",
    weapon: "katana",
    skinHex: 0xf6d3b6,
    hairHex: 0xf59e0b,
    tunicHex: 0xeaf6ff,
    pantsHex: 0x1e3a5f,
    scarfHex: 0x06b6d4,
    energyHex: 0x38bdf8,
    swatchHex: "#38bdf8",
    speedBonus: 1.07,
    powerBonus: 1.02,
  },
  {
    id: "gin",
    name: "GIN",
    element: "Storm Tactician",
    ultimateName: "AZURE BOLT CUTTER",
    hairStyle: "swept",
    weapon: "katana",
    hasMask: true,
    skinHex: 0xf2cfb3,
    hairHex: 0xe2e8f0,
    tunicHex: 0x334155,
    pantsHex: 0x1e293b,
    scarfHex: 0x0f766e,
    energyHex: 0x60a5fa,
    swatchHex: "#60a5fa",
    speedBonus: 1.09,
    powerBonus: 1.0,
  },
  {
    id: "kohaku",
    name: "KOHAKU",
    element: "Golden Brawler",
    ultimateName: "EMPRESS TITAN SMASH",
    hairStyle: "ponytail",
    weapon: "none",
    hasCloak: true,
    skinHex: 0xf8dcc4,
    hairHex: 0xfde047,
    tunicHex: 0x94a3b8,
    pantsHex: 0x1e293b,
    scarfHex: 0x15803d,
    cloakHex: 0x166534,
    energyHex: 0xfbbf24,
    swatchHex: "#fbbf24",
    speedBonus: 0.99,
    powerBonus: 1.15,
  },
  {
    id: "aether",
    name: "AETHER",
    element: "Cosmic Sage",
    ultimateName: "CELESTIAL DAWN BEAM",
    hairStyle: "sage",
    weapon: "staff",
    hasCloak: true,
    hasOrbs: true,
    skinHex: 0xf4ece4,
    hairHex: 0xf8fafc,
    tunicHex: 0xf1f5f9,
    pantsHex: 0x334155,
    scarfHex: 0x6366f1,
    cloakHex: 0xf8fafc,
    energyHex: 0xc084fc,
    swatchHex: "#c084fc",
    speedBonus: 1.02,
    powerBonus: 1.12,
  },
  {
    id: "hayate",
    name: "HAYATE",
    element: "Gale Prodigy",
    ultimateName: "STARLIGHT CYCLONE",
    hairStyle: "flared",
    weapon: "twin",
    skinHex: 0xf7d6ba,
    hairHex: 0xfcd34d,
    tunicHex: 0x0f172a,
    pantsHex: 0x1e293b,
    scarfHex: 0xec4899,
    energyHex: 0x22d3ee,
    swatchHex: "#22d3ee",
    speedBonus: 1.13,
    powerBonus: 0.96,
  },
  {
    id: "hana",
    name: "HANA",
    element: "Blossom Fist",
    ultimateName: "SAKURA SHOCKWAVE",
    hairStyle: "bob",
    weapon: "none",
    skinHex: 0xfbe2d0,
    hairHex: 0xf472b6,
    tunicHex: 0xbe123c,
    pantsHex: 0x1e293b,
    scarfHex: 0xfbcfe8,
    energyHex: 0xf472b6,
    swatchHex: "#f472b6",
    speedBonus: 1.06,
    powerBonus: 1.06,
  },
  {
    id: "kuro",
    name: "KURO",
    element: "Shadow Blade",
    ultimateName: "ECLIPSE FLASH BLADE",
    hairStyle: "rival",
    weapon: "katana",
    hasCloak: true,
    skinHex: 0xf0d2be,
    hairHex: 0x0f172a,
    tunicHex: 0x1e1b4b,
    pantsHex: 0x0f172a,
    scarfHex: 0x7c3aed,
    cloakHex: 0x1e1b4b,
    energyHex: 0xa855f7,
    swatchHex: "#a855f7",
    speedBonus: 1.11,
    powerBonus: 1.05,
  },
  {
    id: "enma",
    name: "ENMA",
    element: "Elder Flame",
    ultimateName: "PHOENIX INFERNO",
    hairStyle: "crown",
    weapon: "staff",
    hasCloak: true,
    skinHex: 0xedc6a4,
    hairHex: 0x94a3b8,
    tunicHex: 0x292524,
    pantsHex: 0x44403c,
    scarfHex: 0xdc2626,
    cloakHex: 0x991b1b,
    energyHex: 0xf97316,
    swatchHex: "#f97316",
    speedBonus: 0.98,
    powerBonus: 1.13,
  },
  {
    id: "mizu",
    name: "MIZU",
    element: "Tide Commander",
    ultimateName: "ABYSSAL TIDAL FANG",
    hairStyle: "swept",
    weapon: "twin",
    hasCollar: true,
    skinHex: 0xf2d1b9,
    hairHex: 0xe0f2fe,
    tunicHex: 0x1d4ed8,
    pantsHex: 0x0f172a,
    scarfHex: 0x38bdf8,
    energyHex: 0x0ea5e9,
    swatchHex: "#0ea5e9",
    speedBonus: 1.1,
    powerBonus: 1.04,
  },
];

export function getNinjaDef(id: NinjaId): NinjaDef {
  return NINJA_ROSTER.find((n) => n.id === id) ?? NINJA_ROSTER[0];
}

export interface WarriorRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarfA: THREE.Mesh;
  scarfB: THREE.Mesh;
  cloak?: THREE.Mesh;
  sageOrbs?: THREE.Group;
  rightOrb: THREE.Mesh;
  auraDome: THREE.Mesh;
  shieldBubble: THREE.Mesh;
  awakeningHalo: THREE.Group;
  shadowDisc: THREE.Mesh;
  energyHex: number;
}

export const ARENA_RADIUS = 11.2;

export function createToonGradientMap(): THREE.DataTexture {
  const bytes = new Uint8Array([95, 175, 255]);
  const tex = new THREE.DataTexture(bytes, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createArenaFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  bg.addColorStop(0, "#2f3649");
  bg.addColorStop(0.58, "#22293b");
  bg.addColorStop(0.88, "#171d2c");
  bg.addColorStop(1, "#0f1422");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(226, 232, 240, 0.14)";
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 105, cy + Math.sin(a) * 105);
    ctx.lineTo(cx + Math.cos(a) * 495, cy + Math.sin(a) * 495);
    ctx.stroke();
  }

  const ringSpecs: Array<{ r: number; w: number; col: string }> = [
    { r: 484, w: 16, col: "rgba(56, 189, 248, 0.48)" },
    { r: 446, w: 5, col: "rgba(226, 232, 240, 0.25)" },
    { r: 342, w: 7, col: "rgba(249, 115, 22, 0.34)" },
    { r: 222, w: 4, col: "rgba(56, 189, 248, 0.32)" },
    { r: 108, w: 10, col: "rgba(250, 204, 21, 0.58)" },
  ];
  for (const ring of ringSpecs) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.strokeStyle = ring.col;
    ctx.lineWidth = ring.w;
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(250, 204, 21, 0.48)";
  ctx.lineWidth = 4;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + (k * Math.PI) / 4;
      const x = Math.cos(a) * 86;
      const y = Math.sin(a) * 86;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 2.2;
    const alpha = 0.03 + Math.random() * 0.05;
    ctx.fillStyle = i % 2 === 0 ? `rgba(241,245,249,${alpha})` : `rgba(15,23,42,${alpha})`;
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDecoyLog(): THREE.Group {
  const g = new THREE.Group();
  const bark = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.3, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.92 })
  );
  const topCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 10),
    new THREE.MeshStandardMaterial({ color: 0xd6b08a, roughness: 0.85 })
  );
  topCap.position.y = 0.58;
  const wrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.29, 0.05, 6, 12),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  );
  wrap.rotation.x = Math.PI / 2;
  g.add(bark, topCap, wrap);
  return g;
}

export function createShurikenMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: colorHex,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.2,
  });
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 4), bladeMat);
    const a = (i / 4) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18);
    blade.rotation.z = -Math.PI / 2;
    blade.rotation.y = -a;
    g.add(blade);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), bladeMat);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  return g;
}

function createToriiGate(accentHex: number): THREE.Group {
  const gate = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.55,
    metalness: 0.15,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.4,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.4,
    roughness: 0.28,
  });

  const pillarGeo = new THREE.CylinderGeometry(0.28, 0.34, 6.8, 12);
  const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
  leftPillar.position.set(-2.35, 3.4, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
  rightPillar.position.set(2.35, 3.4, 0);

  const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.42, 0.46), pillarMat);
  lowerBeam.position.set(0, 5.25, 0);

  const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.56, 0.72), capMat);
  upperBeam.position.set(0, 6.75, 0);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.3, 0.5), trimMat);
  plaque.position.set(0, 6.0, 0);

  gate.add(leftPillar, rightPillar, lowerBeam, upperBeam, plaque);
  return gate;
}

export function buildStormArena(
  scene: THREE.Scene,
  maxAnisotropy: number,
  shadowsEnabled: boolean
): {
  petals: THREE.InstancedMesh;
  petalData: Array<{
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rot: number;
    speed: number;
  }>;
  floatingRocks: THREE.Group[];
  rimRing: THREE.Mesh;
} {
  const floorTex = createArenaFloorTexture(maxAnisotropy);
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(ARENA_RADIUS + 0.55, ARENA_RADIUS - 0.6, 1.6, 64),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.14,
    })
  );
  disc.position.y = -0.8;
  disc.receiveShadow = shadowsEnabled;
  scene.add(disc);

  const underCone = new THREE.Mesh(
    new THREE.CylinderGeometry(ARENA_RADIUS - 0.6, 3.2, 6.8, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e2538, roughness: 0.9 })
  );
  underCone.position.y = -5.0;
  scene.add(underCone);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(ARENA_RADIUS + 0.35, 0.11, 10, 96),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    })
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.05;
  scene.add(rimRing);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pillar = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), stoneMat);
    base.position.y = 0.22;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.45, 6), stoneMat);
    shaft.position.y = 1.1;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), flameMat);
    core.position.y = 2.02;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.48, 4), stoneMat);
    roof.position.y = 2.52;
    roof.rotation.y = Math.PI / 4;
    pillar.add(base, shaft, core, roof);
    pillar.position.set(
      Math.cos(a) * (ARENA_RADIUS + 0.25),
      0,
      Math.sin(a) * (ARENA_RADIUS + 0.25)
    );
    scene.add(pillar);
  }

  const toriiList = [
    { x: 0, z: -15.8, rot: 0, color: 0xfbbf24 },
    { x: -15.5, z: -8.6, rot: 0.9, color: 0x38bdf8 },
    { x: 15.5, z: -8.6, rot: -0.9, color: 0xf97316 },
  ];
  for (const tp of toriiList) {
    const gate = createToriiGate(tp.color);
    gate.position.set(tp.x, -1.7, tp.z);
    gate.rotation.y = tp.rot;
    gate.scale.setScalar(1.38);
    scene.add(gate);
  }

  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.96 });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const dist = 38 + (i % 3) * 14;
    const h = 15 + (i % 5) * 6;
    const r = 10 + (i % 4) * 4.5;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mountainMat);
    peak.position.set(Math.cos(a) * dist, -12 + h * 0.35, Math.sin(a) * dist);
    peak.rotation.y = i * 0.7;
    scene.add(peak);
  }

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const floatingRocks: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dist = 16 + (i % 2) * 4.2;
    const rg = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 + (i % 2) * 0.35, 0), rockMat);
    const tree = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 1.5, 6),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 })
    );
    tree.position.y = 1.45;
    rg.add(rock, tree);
    rg.position.set(Math.cos(a) * dist, 1.6 + (i % 3) * 1.3, Math.sin(a) * dist);
    scene.add(rg);
    floatingRocks.push(rg);
  }

  const petalCount = 150;
  const petalGeo = new THREE.OctahedronGeometry(0.11, 0);
  petalGeo.scale(1.65, 0.2, 1.0);
  const petals = new THREE.InstancedMesh(
    petalGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 }),
    petalCount
  );
  petals.frustumCulled = false;

  const palette = [
    new THREE.Color(0xf9a8d4),
    new THREE.Color(0x7dd3fc),
    new THREE.Color(0xfde68a),
    new THREE.Color(0xc4b5fd),
  ];
  const petalData: Array<{
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rot: number;
    speed: number;
  }> = [];
  for (let i = 0; i < petalCount; i++) {
    petals.setColorAt(i, palette[i % palette.length]);
    petalData.push({
      x: (Math.random() - 0.5) * 34,
      y: Math.random() * 14,
      z: (Math.random() - 0.5) * 34,
      vx: 0.65 + Math.random() * 1.15,
      vy: -(0.38 + Math.random() * 0.62),
      vz: (Math.random() - 0.5) * 0.55,
      rot: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 2.1,
    });
  }
  if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
  scene.add(petals);

  return { petals, petalData, floatingRocks, rimRing };
}

function buildHairGroup(
  style: HairStyle,
  hairMat: THREE.MeshToonMaterial,
  glowMat: THREE.MeshBasicMaterial
): THREE.Group {
  const g = new THREE.Group();
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.305, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  cap.position.y = 0.04;
  g.add(cap);

  const spikeGeo = new THREE.ConeGeometry(0.115, 0.36, 5);
  const addSpike = (x: number, y: number, z: number, rx: number, ry: number, rz: number, sx = 1, sy = 1) => {
    const sp = new THREE.Mesh(spikeGeo, hairMat);
    sp.position.set(x, y, z);
    sp.rotation.set(rx, ry, rz);
    sp.scale.set(sx, sy, sx);
    g.add(sp);
  };

  switch (style) {
    case "swept":
      addSpike(0.12, 0.34, -0.02, -0.25, 0, -0.68, 1.15, 1.25);
      addSpike(0.24, 0.28, -0.08, -0.45, 0, -0.95, 1.05, 1.18);
      addSpike(0.0, 0.36, -0.1, -0.4, 0, -0.45, 1.1, 1.2);
      addSpike(-0.18, 0.24, -0.16, -0.6, 0, 0.2, 0.95, 1.05);
      addSpike(-0.12, 0.16, 0.22, 0.9, 0, 0.3, 0.85, 0.95);
      break;
    case "ponytail": {
      addSpike(-0.18, 0.22, 0.2, 0.8, 0, 0.4, 0.9, 0.9);
      addSpike(0.18, 0.22, 0.2, 0.8, 0, -0.4, 0.9, 0.9);
      const tailL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.04, 0.9, 8), hairMat);
      tailL.position.set(-0.22, -0.12, -0.22);
      tailL.rotation.set(0.35, 0, 0.22);
      const tailR = tailL.clone();
      tailR.position.x = 0.22;
      tailR.rotation.z = -0.22;
      g.add(tailL, tailR);
      break;
    }
    case "sage": {
      addSpike(-0.18, 0.36, 0.04, 0.1, 0, 0.42, 0.9, 1.28);
      addSpike(0.18, 0.36, 0.04, 0.1, 0, -0.42, 0.9, 1.28);
      const backMane = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.22), hairMat);
      backMane.position.set(0, -0.08, -0.24);
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 18), glowMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 0.16;
      g.add(backMane, crown);
      break;
    }
    case "flared":
      addSpike(-0.14, 0.32, 0.12, 0.4, 0, 0.55, 1.0, 0.9);
      addSpike(0.14, 0.32, 0.12, 0.4, 0, -0.55, 1.0, 0.9);
      addSpike(0, 0.35, -0.08, -0.35, 0, 0, 1.05, 0.95);
      addSpike(-0.24, 0.22, -0.05, -0.2, 0, 0.8, 0.9, 0.85);
      addSpike(0.24, 0.22, -0.05, -0.2, 0, -0.8, 0.9, 0.85);
      break;
    case "bob": {
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.34), hairMat);
      sideL.position.set(-0.27, -0.06, -0.02);
      const sideR = sideL.clone();
      sideR.position.x = 0.27;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.4, 0.2), hairMat);
      back.position.set(0, -0.06, -0.22);
      g.add(sideL, sideR, back);
      break;
    }
    case "rival":
      addSpike(-0.2, 0.22, -0.18, -0.8, 0, 0.85, 1.15, 1.25);
      addSpike(0.2, 0.22, -0.18, -0.8, 0, -0.85, 1.15, 1.25);
      addSpike(0, 0.26, -0.28, -1.15, 0, 0, 1.2, 1.25);
      addSpike(-0.16, 0.14, 0.22, 1.05, 0, 0.28, 0.88, 1.1);
      addSpike(0.16, 0.14, 0.22, 1.05, 0, -0.28, 0.88, 1.1);
      break;
    case "crown": {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 5), hairMat);
      beard.position.set(0, -0.34, 0.2);
      beard.rotation.x = Math.PI;
      g.add(beard);
      addSpike(-0.2, 0.28, -0.1, -0.4, 0, 0.65, 1.0, 0.85);
      addSpike(0.2, 0.28, -0.1, -0.4, 0, -0.65, 1.0, 0.85);
      addSpike(0, 0.28, -0.22, -0.9, 0, 0, 1.1, 0.8);
      break;
    }
    default: // spiky
      addSpike(0, 0.36, -0.02, -0.2, 0, 0);
      addSpike(-0.18, 0.32, -0.05, -0.35, 0, 0.55);
      addSpike(0.18, 0.32, -0.05, -0.35, 0, -0.55);
      addSpike(-0.24, 0.2, -0.1, -0.6, 0, 0.85);
      addSpike(0.24, 0.2, -0.1, -0.6, 0, -0.85);
      addSpike(0, 0.28, -0.24, -1.05, 0, 0);
      addSpike(0, 0.26, 0.18, 0.72, 0, 0);
      break;
  }
  return g;
}

export function createHumanNinjaRig(
  def: NinjaDef,
  toonGrad: THREE.DataTexture,
  shadowTex: THREE.CanvasTexture,
  shadowsEnabled: boolean
): WarriorRig {
  const skinMat = new THREE.MeshToonMaterial({ color: def.skinHex, gradientMap: toonGrad });
  const hairMat = new THREE.MeshToonMaterial({ color: def.hairHex, gradientMap: toonGrad });
  const tunicMat = new THREE.MeshToonMaterial({ color: def.tunicHex, gradientMap: toonGrad });
  const pantsMat = new THREE.MeshToonMaterial({ color: def.pantsHex, gradientMap: toonGrad });
  const scarfMat = new THREE.MeshToonMaterial({
    color: def.scarfHex,
    gradientMap: toonGrad,
    side: THREE.DoubleSide,
  });
  const wrapMat = new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: toonGrad });
  const ropeMat = new THREE.MeshToonMaterial({ color: 0xd9c2a3, gradientMap: toonGrad });
  const glowMat = new THREE.MeshBasicMaterial({ color: def.energyHex });

  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.16;
  root.add(body);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.86, 0.4), tunicMat);
  torso.position.y = 0.24;
  torso.castShadow = shadowsEnabled;
  body.add(torso);

  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.52, 0.43), scarfMat);
  collarL.position.set(-0.14, 0.36, 0);
  collarL.rotation.z = -0.34;
  const collarR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.52, 0.43), scarfMat);
  collarR.position.set(0.14, 0.36, 0);
  collarR.rotation.z = 0.34;
  body.add(collarL, collarR);

  // Optional fur-trimmed commander collar (e.g. MIZU)
  if (def.hasCollar) {
    const furCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.13, 8, 20),
      new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: toonGrad })
    );
    furCollar.rotation.x = Math.PI / 2;
    furCollar.position.set(0, 0.65, -0.02);
    body.add(furCollar);
  }

  // Optional flowing long cloak (KOHAKU, AETHER, KURO, ENMA)
  let cloak: THREE.Mesh | undefined;
  if (def.hasCloak) {
    cloak = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 1.48, 0.08),
      new THREE.MeshToonMaterial({
        color: def.cloakHex ?? def.scarfHex,
        gradientMap: toonGrad,
        side: THREE.DoubleSide,
      })
    );
    cloak.position.set(0, -0.02, -0.32);
    cloak.rotation.x = 0.18;
    body.add(cloak);
  }

  // Optional cosmic orbiting spirit orbs (AETHER)
  let sageOrbs: THREE.Group | undefined;
  if (def.hasOrbs) {
    sageOrbs = new THREE.Group();
    sageOrbs.position.set(0, 0.6, -0.46);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: def.energyHex,
      emissiveIntensity: 0.45,
      metalness: 0.7,
      roughness: 0.2,
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), orbMat);
      orb.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0);
      sageOrbs.add(orb);
    }
    body.add(sageOrbs);
  }

  const obi = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.44), ropeMat);
  obi.position.y = -0.2;
  body.add(obi);

  const flapGeo = new THREE.BoxGeometry(0.22, 0.42, 0.38);
  const flapL = new THREE.Mesh(flapGeo, pantsMat);
  flapL.position.set(-0.34, -0.38, 0);
  flapL.rotation.z = 0.16;
  const flapR = new THREE.Mesh(flapGeo, pantsMat);
  flapR.position.set(0.34, -0.38, 0);
  flapR.rotation.z = -0.16;
  body.add(flapL, flapR);

  // Back weapons by archetype
  if (def.weapon === "katana") {
    const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1.55, 8), wrapMat);
    sheath.position.set(-0.08, 0.32, -0.26);
    sheath.rotation.z = -0.68;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.32, 8), glowMat);
    hilt.position.set(0.45, 0.82, -0.26);
    hilt.rotation.z = -0.68;
    body.add(sheath, hilt);
  } else if (def.weapon === "twin") {
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 1.28, 6), wrapMat);
      b.position.set(s * 0.14, 0.3, -0.27);
      b.rotation.z = s * -0.52;
      body.add(b);
    }
  } else if (def.weapon === "staff") {
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.25, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 })
    );
    staff.position.set(0.04, 0.38, -0.28);
    staff.rotation.z = -0.45;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 14), glowMat);
    ring.position.set(0.55, 1.32, -0.28);
    body.add(staff, ring);
  }

  const neckScarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 8, 16), scarfMat);
  neckScarf.rotation.x = Math.PI / 2;
  neckScarf.position.y = 0.68;
  body.add(neckScarf);

  const scarfA = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.38, 0.035), scarfMat);
  scarfA.position.set(-0.14, 0.2, -0.44);
  scarfA.rotation.x = 0.48;
  const scarfB = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.035), scarfMat);
  scarfB.position.set(0.14, 0.26, -0.42);
  scarfB.rotation.x = 0.56;
  body.add(scarfA, scarfB);

  // Human head + eyes + optional lower-face cloth mask + custom hairstyle
  const head = new THREE.Group();
  head.position.set(0, 0.98, 0);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 16), skinMat);
  face.scale.set(0.96, 1.04, 0.94);
  face.castShadow = shadowsEnabled;
  head.add(face);

  if (def.hasMask) {
    const mask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.285, 0.265, 0.22, 14),
      new THREE.MeshToonMaterial({ color: 0x0f172a, gradientMap: toonGrad })
    );
    mask.position.set(0, -0.1, 0.03);
    head.add(mask);
  }

  const eyeGeo = new THREE.BoxGeometry(0.085, 0.055, 0.05);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.1, 0.02, 0.26);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(0.1, 0.02, 0.26);
  const irisGeo = new THREE.BoxGeometry(0.04, 0.038, 0.055);
  const lIris = new THREE.Mesh(irisGeo, glowMat);
  lIris.position.set(-0.1, 0.02, 0.265);
  const rIris = new THREE.Mesh(irisGeo, glowMat);
  rIris.position.set(0.1, 0.02, 0.265);
  head.add(lEye, rEye, lIris, rIris);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.048, 8, 22), scarfMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.14;
  head.add(band);

  head.add(buildHairGroup(def.hairStyle, hairMat, glowMat));
  body.add(head);

  const makeArm = (side: -1 | 1): { group: THREE.Group; orb: THREE.Mesh } => {
    const g = new THREE.Group();
    g.position.set(side * 0.45, 0.52, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.3, 4, 8), skinMat);
    upper.position.y = -0.22;
    upper.castShadow = shadowsEnabled;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.38, 10), wrapMat);
    bracer.position.y = -0.58;
    bracer.castShadow = shadowsEnabled;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.098, 10, 10), skinMat);
    hand.position.y = -0.84;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 14),
      new THREE.MeshBasicMaterial({
        color: def.energyHex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    orb.position.set(0, -0.92, 0.14);
    g.add(upper, bracer, hand, orb);
    return { group: g, orb };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);
  body.add(lArm.group, rArm.group);

  const makeLeg = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 0.2, -0.32, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.34, 4, 8), pantsMat);
    thigh.position.y = -0.26;
    thigh.castShadow = shadowsEnabled;
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.38, 10), wrapMat);
    wrap.position.y = -0.62;
    wrap.castShadow = shadowsEnabled;
    const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.32), scarfMat);
    sandal.position.set(0, -0.82, 0.06);
    g.add(thigh, wrap, sandal);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  const auraDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.58, 18, 14),
    new THREE.MeshBasicMaterial({
      color: def.energyHex,
      transparent: true,
      opacity: 0,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraDome.position.y = 1.2;
  root.add(auraDome);

  const shieldBubble = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.48, 1),
    new THREE.MeshBasicMaterial({
      color: def.energyHex,
      transparent: true,
      opacity: 0,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shieldBubble.position.y = 1.22;
  root.add(shieldBubble);

  const awakeningHalo = new THREE.Group();
  awakeningHalo.position.set(0, 1.62, -0.38);
  awakeningHalo.visible = false;
  awakeningHalo.add(new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.055, 8, 32), glowMat));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), glowMat);
    orb.position.set(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0);
    awakeningHalo.add(orb);
  }
  root.add(awakeningHalo);

  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 2.3),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;

  return {
    root,
    body,
    head,
    leftArm: lArm.group,
    rightArm: rArm.group,
    leftLeg,
    rightLeg,
    scarfA,
    scarfB,
    cloak,
    sageOrbs,
    rightOrb: rArm.orb,
    auraDome,
    shieldBubble,
    awakeningHalo,
    shadowDisc,
    energyHex: def.energyHex,
  };
}
