import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Role } from './types';

export interface CharacterAnimState {
  time: number;
  runSpeed: number;
  isGrounded: boolean;
  isSliding: boolean;
  isStumbled: boolean;
  vy: number;
  laneBank: number;
  squashY: number;
  isTitlePose?: boolean;
  throwProgress?: number;
  dt?: number;
  parkourMove?: 'none' | 'vault' | 'wallrun_left' | 'wallrun_right' | 'slide';
  panicLook?: boolean;
}

export interface CharacterInstance {
  root: THREE.Group;
  body: THREE.Group;
  shadow: THREE.Mesh;
  role: Role;
  animate: (state: CharacterAnimState) => void;
  setXrayMode: (enabled: boolean) => void;
  dispose?: () => void;
}

/* ============================================================================
 * 1. PS1 / EARLY-PS2 GRITTY PROCEDURAL TEXTURES (SRGBColorSpace, Zero 404s)
 * ============================================================================ */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic PRNG for gritty woven cloth noise */
function makeSeededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** Paint realistic low-poly PS1/PS2 gritty woven fabric grain + vertical creases */
function paintGrittyFabric(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseHex: string,
  darkHex: string,
  hiHex: string,
  seed: number,
  wear: number,
): void {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  const rand = makeSeededRand(seed);

  // Subtle vertical cloth tension folds (matches green/black/teal reference shirts!)
  for (let i = 0; i < 12; i++) {
    const fx = ((i + 0.5) / 12) * w + (rand() - 0.5) * 14;
    const fw = 12 + rand() * 20;
    const g = ctx.createLinearGradient(fx - fw, 0, fx + fw, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - fw, 0, fw * 2, h);
  }

  // Subtle PS1-era woven/dithered pixel grain
  ctx.fillStyle = hiHex;
  ctx.globalAlpha = 0.06;
  for (let y = 0; y < h; y += 4) {
    for (let x = (y % 8 === 0 ? 0 : 2); x < w; x += 4) {
      if (rand() > 0.4) ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.fillStyle = darkHex;
  ctx.globalAlpha = 0.08;
  for (let y = 2; y < h; y += 4) {
    for (let x = (y % 8 === 0 ? 2 : 0); x < w; x += 4) {
      if (rand() > 0.35) ctx.fillRect(x, y, 2, 2);
    }
  }

  // Baked upper collar & lower hem ambient occlusion
  ctx.globalAlpha = 1;
  const topAO = ctx.createLinearGradient(0, 0, 0, h * 0.22);
  topAO.addColorStop(0, 'rgba(0,0,0,0.36)');
  topAO.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, w, h * 0.22);

  const botAO = ctx.createLinearGradient(0, h * 0.72, 0, h);
  botAO.addColorStop(0, 'rgba(0,0,0,0)');
  botAO.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = botAO;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  // Gritty wear/scuff mottling
  for (let i = 0; i < Math.floor(28 * wear); i++) {
    const gx = rand() * w;
    const gy = rand() * h;
    const r = 10 + rand() * 30;
    const rg = ctx.createRadialGradient(gx, gy, 1, gx, gy, r);
    rg.addColorStop(0, `rgba(18, 12, 10, ${0.14 + rand() * 0.16})`);
    rg.addColorStop(1, 'rgba(18, 12, 10, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function createShirtTexture(isAli: boolean, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (isAli) {
    paintGrittyFabric(ctx, 256, 256, '#2d313a', '#101218', '#5e6576', 101, 0.45);
    // Subtle ribbed hoodie waist hem
    ctx.fillStyle = '#181a21';
    ctx.fillRect(0, 224, 256, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < 256; x += 6) ctx.fillRect(x, 224, 2, 32);
  } else {
    paintGrittyFabric(ctx, 256, 256, '#a92228', '#47090d', '#e46367', 202, 1.3);
    // Subtle ribbed oxblood hem
    ctx.fillStyle = '#6b1116';
    ctx.fillRect(0, 224, 256, 32);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let x = 0; x < 256; x += 6) ctx.fillRect(x, 224, 2, 32);
  }
  return finalizeTexture(c, anisotropy);
}

/** Crisp cream "MONEY" chest lettering for Ali's front (-Z) */
function createMoneyPatchTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 58px Georgia, "Times New Roman", serif';
  const lg = ctx.createLinearGradient(0, 32, 0, 96);
  lg.addColorStop(0, '#f2ead4');
  lg.addColorStop(1, '#c4b896');
  ctx.fillStyle = lg;
  ctx.fillText('MONEY', 128, 66);
  return finalizeTexture(c, anisotropy);
}

/** Authentic PS1/PS2 washed denim texture matching both reference images! */
function createJeansTexture(isAli: boolean, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (isAli) {
    paintGrittyFabric(ctx, 256, 256, '#3b6496', '#162d4a', '#8db8eb', 303, 0.55);
    // Strong realistic thigh/knee stonewash fades (just like reference blue jeans!)
    const f1 = ctx.createRadialGradient(128, 128, 8, 128, 128, 88);
    f1.addColorStop(0, 'rgba(176, 212, 248, 0.42)');
    f1.addColorStop(1, 'rgba(176, 212, 248, 0)');
    ctx.fillStyle = f1;
    ctx.fillRect(0, 0, 256, 256);
    // Side double-stitching
    ctx.strokeStyle = '#c89c59';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(14, 256);
    ctx.moveTo(242, 0);
    ctx.lineTo(242, 256);
    ctx.stroke();
    ctx.setLineDash([]);
    // Slight scuff lines on denim
    ctx.strokeStyle = 'rgba(208, 228, 250, 0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(50 + i * 24, 34 + (i % 2) * 14);
      ctx.quadraticCurveTo(128, 52 + (i % 3) * 8, 204 - i * 18, 38 + (i % 2) * 12);
      ctx.stroke();
    }
  } else {
    // Realistic dark washed charcoal-black jeans (matching right side of reference 1!)
    paintGrittyFabric(ctx, 256, 256, '#272930', '#0c0d11', '#696e7f', 404, 1.0);
    const f2 = ctx.createRadialGradient(128, 126, 8, 128, 126, 78);
    f2.addColorStop(0, 'rgba(130, 134, 150, 0.28)');
    f2.addColorStop(1, 'rgba(130, 134, 150, 0)');
    ctx.fillStyle = f2;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#4f5260';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(16, 256);
    ctx.moveTo(240, 0);
    ctx.lineTo(240, 256);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  return finalizeTexture(c, anisotropy);
}

/** Realistic denim waistband & pockets texture for the pelvis block */
function createWaistJeansTexture(isAli: boolean, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = isAli ? '#345c8a' : '#22242b';
  ctx.fillRect(0, 0, 256, 128);
  // Belt waistband band
  ctx.fillStyle = isAli ? '#2a4b72' : '#181a1f';
  ctx.fillRect(0, 0, 256, 26);
  // Belt loops
  ctx.fillStyle = isAli ? '#3e6da4' : '#323540';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(16 + i * 42, 0, 10, 28);
  }
  // Stitch seams (both rear pockets & front fly/pockets visible!)
  ctx.strokeStyle = isAli ? '#d4a662' : '#555866';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(20, 42, 62, 54);
  ctx.strokeRect(174, 42, 62, 54);
  ctx.beginPath();
  ctx.moveTo(128, 26);
  ctx.lineTo(128, 100);
  ctx.stroke();
  return finalizeTexture(c, anisotropy);
}

/* ============================================================================
 * 2. TRUE LOW-POLY ANGULAR LOFT BUILDER (Crisp PS1/PS2 Faceted Geometry!)
 * ============================================================================ */

interface LoftRing {
  y: number;
  /** Counter-clockwise vertices [x, z] viewed from +Y (same length across all rings) */
  pts: Array<[number, number]>;
}

/** Build a crisp angular multi-ring BufferGeometry with proper cylindrical UVs */
function makeLoftGeo(rings: LoftRing[], capBottom = false, capTop = false): THREE.BufferGeometry {
  const segs = rings[0].pts.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const v = 1 - r / Math.max(1, rings.length - 1);
    for (let s = 0; s <= segs; s++) {
      const [x, z] = ring.pts[s % segs];
      positions.push(x, ring.y, z);
      uvs.push(s / segs, v);
    }
  }

  const rowStride = segs + 1;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * rowStride + s;
      const b = r * rowStride + s + 1;
      const c = (r + 1) * rowStride + s + 1;
      const d = (r + 1) * rowStride + s;
      // Outward winding for counter-clockwise [x, z] rings going upward in Y
      indices.push(a, c, b);
      indices.push(a, d, c);
    }
  }

  if (capBottom) {
    const cIdx = positions.length / 3;
    positions.push(0, rings[0].y, 0);
    uvs.push(0.5, 1);
    for (let s = 0; s < segs; s++) {
      indices.push(cIdx, s, s + 1);
    }
  }

  if (capTop) {
    const topR = rings.length - 1;
    const base = topR * rowStride;
    const cIdx = positions.length / 3;
    positions.push(0, rings[topR].y, 0);
    uvs.push(0.5, 0);
    for (let s = 0; s < segs; s++) {
      indices.push(cIdx, base + s + 1, base + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Generate an octagonal ring [x, z] (front=-Z, right=+X, back=+Z, left=-X) */
function octRing(rx: number, rzFront: number, rzBack: number, sq = 0.72): Array<[number, number]> {
  return [
    [0, -rzFront],               // 0 front center (-Z)
    [rx * sq, -rzFront * sq],    // 1 front-right
    [rx, 0],                     // 2 right (+X)
    [rx * sq, rzBack * sq],      // 3 back-right
    [0, rzBack],                 // 4 back center (+Z)
    [-rx * sq, rzBack * sq],     // 5 back-left
    [-rx, 0],                    // 6 left (-X)
    [-rx * sq, -rzFront * sq],   // 7 front-left
  ];
}

/** Generate a 6-sided faceted angular limb ring [x, z] */
function hexRing(rx: number, rz: number, offZ = 0): Array<[number, number]> {
  return [
    [0, -rz + offZ],
    [rx * 0.88, -rz * 0.5 + offZ],
    [rx * 0.88, rz * 0.5 + offZ],
    [0, rz + offZ],
    [-rx * 0.88, rz * 0.5 + offZ],
    [-rx * 0.88, -rz * 0.5 + offZ],
  ];
}

/** True low-poly realistic adult male torso loft (exact shape of both references!) */
function makeLowPolyTorsoGeo(isAli: boolean): THREE.BufferGeometry {
  const w = isAli ? 1.0 : 1.06;
  return makeLoftGeo(
    [
      { y: 0.0, pts: octRing(0.146 * w, 0.098, 0.102, 0.8) },     // trim waist hem
      { y: 0.10, pts: octRing(0.142 * w, 0.095, 0.098, 0.78) },   // cinched lower waist
      { y: 0.24, pts: octRing(0.168 * w, 0.108, 0.108, 0.78) },   // ribcage flare
      { y: 0.37, pts: octRing(0.205 * w, 0.122, 0.118, 0.82) },   // broad athletic chest & lats
      { y: 0.455, pts: octRing(0.236 * w, 0.108, 0.112, 0.88) },  // CRISP WIDE SQUARED SHOULDERS!
      { y: 0.495, pts: octRing(0.138 * w, 0.088, 0.092, 0.76) },  // sloped trapezius to collar
      { y: 0.51, pts: octRing(0.072, 0.07, 0.072, 0.72) },        // neck socket ring
    ],
    true,
    true,
  );
}

/** Crisp low-poly hips/pelvis jeans block matching both reference photos */
function makeLowPolyPelvisGeo(isAli: boolean): THREE.BufferGeometry {
  const w = isAli ? 1.0 : 1.05;
  return makeLoftGeo(
    [
      { y: -0.09, pts: octRing(0.138 * w, 0.082, 0.088, 0.72) }, // crotch taper
      { y: -0.02, pts: octRing(0.166 * w, 0.106, 0.112, 0.82) }, // glute / hip width
      { y: 0.075, pts: octRing(0.156 * w, 0.104, 0.108, 0.82) }, // jeans waistband
    ],
    true,
    true,
  );
}

/** Angular low-poly realistic head loft (1/7.3 adult proportion — flat jaw, cheekbones, brow!) */
function makeLowPolyHeadGeo(): THREE.BufferGeometry {
  return makeLoftGeo(
    [
      {
        y: 0.0, // crisp chin point
        pts: [
          [0, -0.082], [0.036, -0.056], [0.048, -0.015], [0.04, 0.038],
          [0, 0.052], [-0.04, 0.038], [-0.048, -0.015], [-0.036, -0.056],
        ],
      },
      {
        y: 0.048, // chiseled jawline
        pts: [
          [0, -0.094], [0.056, -0.068], [0.072, -0.008], [0.064, 0.068],
          [0, 0.082], [-0.064, 0.068], [-0.072, -0.008], [-0.056, -0.068],
        ],
      },
      {
        y: 0.105, // sculpted cheekbone plane
        pts: [
          [0, -0.102], [0.068, -0.076], [0.086, -0.006], [0.078, 0.084],
          [0, 0.102], [-0.078, 0.084], [-0.086, -0.006], [-0.068, -0.076],
        ],
      },
      {
        y: 0.155, // angular brow ridge / flat temples (exact shape of reference 1!)
        pts: [
          [0, -0.106], [0.068, -0.084], [0.088, -0.004], [0.082, 0.088],
          [0, 0.106], [-0.082, 0.088], [-0.088, -0.004], [-0.068, -0.084],
        ],
      },
      {
        y: 0.205, // upper forehead / angular skull bevel
        pts: [
          [0, -0.088], [0.058, -0.068], [0.078, 0.004], [0.072, 0.076],
          [0, 0.09], [-0.072, 0.076], [-0.078, 0.004], [-0.058, -0.068],
        ],
      },
      {
        y: 0.236, // flat angular PS1 cranium crown
        pts: [
          [0, -0.05], [0.036, -0.038], [0.048, 0.0], [0.042, 0.044],
          [0, 0.054], [-0.042, 0.044], [-0.048, 0.0], [-0.036, -0.038],
        ],
      },
    ],
    true,
    true,
  );
}

/** Lean angular low-poly arm/leg limb loft (exact faceted polygonal silhouette!) */
function makeFacetedUpperArmGeo(isAli: boolean): THREE.BufferGeometry {
  const s = isAli ? 1.0 : 1.08;
  return makeLoftGeo(
    [
      { y: -0.29, pts: hexRing(0.038 * s, 0.042 * s, 0.005) },   // crisp angular elbow
      { y: -0.17, pts: hexRing(0.048 * s, 0.05 * s, -0.004) },   // lean bicep taper
      { y: -0.05, pts: hexRing(0.056 * s, 0.054 * s, 0) },       // deltoid/sleeve mid
      { y: 0.025, pts: hexRing(0.062 * s, 0.058 * s, 0) },       // squared shoulder cap
    ],
    true,
    true,
  );
}

function makeFacetedForearmGeo(isAli: boolean): THREE.BufferGeometry {
  const s = isAli ? 1.0 : 1.08;
  return makeLoftGeo(
    [
      { y: -0.265, pts: hexRing(0.028 * s, 0.034 * s, 0) },      // slim angular wrist
      { y: -0.13, pts: hexRing(0.038 * s, 0.042 * s, -0.004) },  // forearm taper
      { y: -0.045, pts: hexRing(0.046 * s, 0.048 * s, -0.006) }, // muscular upper forearm (matches ref!)
      { y: 0.015, pts: hexRing(0.038 * s, 0.041 * s, 0.004) },   // crisp elbow joint
    ],
    true,
    true,
  );
}

/** Flat sculpted low-poly palm block (wrist -> knuckles) */
function makeFacetedPalmGeo(): THREE.BufferGeometry {
  return makeLoftGeo(
    [
      { y: -0.068, pts: [[0, -0.036], [0.02, -0.027], [0.021, 0.027], [0, 0.035], [-0.021, 0.027], [-0.02, -0.027]] }, // knuckles
      { y: -0.018, pts: [[0, -0.033], [0.022, -0.025], [0.022, 0.024], [0, 0.031], [-0.022, 0.024], [-0.022, -0.025]] }, // palm base
      { y: 0.008, pts: [[0, -0.024], [0.018, -0.017], [0.018, 0.017], [0, 0.023], [-0.018, 0.017], [-0.018, -0.017]] },  // wrist join
    ],
    true,
    true,
  );
}

/** Articulated low-poly 4-finger hinged block (knuckles -> fingertips) */
function makeFacetedFingersGeo(): THREE.BufferGeometry {
  return makeLoftGeo(
    [
      { y: -0.068, pts: [[0, -0.024], [0.014, -0.018], [0.015, 0.018], [0, 0.025], [-0.015, 0.018], [-0.014, -0.018]] }, // fingertips
      { y: -0.032, pts: [[0, -0.032], [0.018, -0.024], [0.019, 0.024], [0, 0.031], [-0.019, 0.024], [-0.018, -0.024]] }, // mid-phalanx
      { y: 0.006, pts: [[0, -0.034], [0.019, -0.025], [0.019, 0.025], [0, 0.032], [-0.019, 0.025], [-0.019, -0.025]] },  // knuckle hinge
    ],
    true,
    true,
  );
}

/** Slim straight-cut low-poly jeans thigh & calf lofts (matching both references!) */
function makeFacetedThighGeo(isAli: boolean): THREE.BufferGeometry {
  const s = isAli ? 1.0 : 1.05;
  return makeLoftGeo(
    [
      { y: -0.435, pts: hexRing(0.062 * s, 0.064 * s, 0) },      // angular knee
      { y: -0.26, pts: hexRing(0.074 * s, 0.078 * s, -0.006) },  // quad slope
      { y: -0.09, pts: hexRing(0.084 * s, 0.088 * s, 0) },       // upper thigh
      { y: 0.02, pts: hexRing(0.086 * s, 0.086 * s, 0) },        // hip join
    ],
    true,
    true,
  );
}

function makeFacetedCalfGeo(isAli: boolean): THREE.BufferGeometry {
  const s = isAli ? 1.0 : 1.05;
  return makeLoftGeo(
    [
      { y: -0.405, pts: hexRing(0.052 * s, 0.056 * s, 0.006) },  // clean jeans hem above shoe
      { y: -0.26, pts: hexRing(0.056 * s, 0.062 * s, 0.01) },    // lower calf
      { y: -0.11, pts: hexRing(0.066 * s, 0.07 * s, 0.008) },    // calf muscle curve
      { y: 0.02, pts: hexRing(0.062 * s, 0.064 * s, 0) },        // knee join
    ],
    true,
    true,
  );
}

/** Sleek angular PS1/PS2 wedge sneaker/boot (matching exact shoes in reference 2!) */
function makeWedgeShoeGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Side profile (X = Z forward/back, Y = height)
  shape.moveTo(-0.072, -0.045); // heel bottom
  shape.lineTo(0.175, -0.045);  // toe bottom tip
  shape.lineTo(0.188, -0.012);  // beveled front bumper
  shape.lineTo(0.105, 0.018);   // flat low-poly instep wedge slope
  shape.lineTo(0.022, 0.052);   // tongue collar peak
  shape.lineTo(-0.068, 0.048);  // heel collar back
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.102,
    bevelEnabled: false,
  });
  // Center width on X and rotate so toe points toward -Z (character forward)
  geo.translate(0, 0, -0.051);
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** Faceted low-poly contour glass bottle for Blevarko */
function makeLowPolyBottleGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.048, 0.08),
    new THREE.Vector2(0.036, 0.14),
    new THREE.Vector2(0.046, 0.2),
    new THREE.Vector2(0.02, 0.29),
    new THREE.Vector2(0.017, 0.35),
    new THREE.Vector2(0.021, 0.36),
    new THREE.Vector2(0.001, 0.36),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

/** Merge static sibling meshes sharing the same material inside an articulated bone group */
function batchBoneGroup(bone: THREE.Group): void {
  bone.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(bone.matrixWorld).invert();
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const toRemove: THREE.Mesh[] = [];

  for (let i = 0; i < bone.children.length; i++) {
    const child = bone.children[i];
    if (!(child as THREE.Mesh).isMesh) continue;
    const mesh = child as THREE.Mesh;
    if (Array.isArray(mesh.material) || !mesh.geometry) continue;
    if (mesh.userData.noBatch) continue;

    let g = mesh.geometry.clone();
    if (g.index) {
      const nonIdx = g.toNonIndexed();
      g.dispose();
      g = nonIdx;
    }
    const relMat = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
    g.applyMatrix4(relMat);
    g.computeVertexNormals();
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        g.deleteAttribute(key);
      }
    }

    let list = buckets.get(mesh.material);
    if (!list) {
      list = [];
      buckets.set(mesh.material, list);
    }
    list.push(g);
    toRemove.push(mesh);
  }

  for (const [mat, list] of buckets.entries()) {
    if (list.length <= 1) {
      list[0].dispose();
      continue;
    }
    const merged = mergeGeometries(list, false);
    for (let i = 0; i < list.length; i++) list[i].dispose();
    if (merged) {
      const mergedMesh = new THREE.Mesh(merged, mat);
      bone.add(mergedMesh);
      for (let i = 0; i < toRemove.length; i++) {
        if (toRemove[i].material === mat) {
          bone.remove(toRemove[i]);
          toRemove[i].geometry.dispose();
        }
      }
    }
  }
}

/* ============================================================================
 * 3. AUTHENTIC PS1 / EARLY-PS2 LOW-POLY HUMAN BUILDER (ALI & BLEVARKO)
 * ============================================================================ */

export function createDetailedCharacter(
  role: Role,
  contactShadowMat: THREE.Material,
  shadowPlaneGeo: THREE.BufferGeometry,
  anisotropy = 4,
): CharacterInstance {
  const isAli = role === 'ali';
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Realistic adult heights matching the game's camera & hitbox framing
  const scale = isAli ? 0.99 : 1.04;
  body.scale.setScalar(scale);

  const ownedTextures: THREE.Texture[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const trackTex = <T extends THREE.Texture>(t: T) => {
    ownedTextures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T) => {
    ownedMaterials.push(m);
    return m;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    ownedGeometries.push(g);
    return g;
  };

  // --- Faceted PS1/PS2 Flat-Shaded PBR Materials ---
  const shirtTex = trackTex(createShirtTexture(isAli, anisotropy));
  const jeansTex = trackTex(createJeansTexture(isAli, anisotropy));
  const waistTex = trackTex(createWaistJeansTexture(isAli, anisotropy));

  const hoodieMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: shirtTex,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const hoodieSolidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0x2d313a : 0xa92228,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const hoodieTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0x181a21 : 0x6b1116,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
    }),
  );
  const jeansMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: jeansTex,
      roughness: 0.9,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const waistJeansMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: waistTex,
      roughness: 0.9,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0xdca37a : 0xcf946b,
      roughness: 0.68,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const skinDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0xb87e58 : 0xa56c49,
      roughness: 0.72,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0x3b2619 : 0x16181e,
      roughness: 0.8,
      metalness: 0.06,
      flatShading: true,
    }),
  );
  const hairHiMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0x5c3c28 : 0x323747,
      roughness: 0.72,
      metalness: 0.08,
      flatShading: true,
    }),
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf2eee6,
    }),
  );
  const eyeDarkMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x14100d,
    }),
  );
  const teethMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeee9df,
      roughness: 0.4,
      flatShading: true,
    }),
  );
  const mouthDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b1214,
      roughness: 0.9,
      flatShading: true,
    }),
  );
  const bloodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa20919,
      roughness: 0.22,
      metalness: 0.08,
      flatShading: true,
    }),
  );
  const packMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0x3e4859 : 0x23242b,
      roughness: 0.82,
      metalness: 0.06,
      flatShading: true,
    }),
  );
  const packStrapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0x1e222b : 0x15161b,
      roughness: 0.8,
      metalness: 0.1,
      flatShading: true,
    }),
  );
  const buckleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0xb4bfd1 : 0xc99c4a,
      roughness: 0.35,
      metalness: 0.7,
      flatShading: true,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0x232730 : 0x1c1d22,
      roughness: 0.7,
      metalness: 0.04,
      flatShading: true,
    }),
  );
  const shoeSoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAli ? 0xd8dce3 : 0xc9c3b8,
      roughness: 0.82,
      metalness: 0.0,
      flatShading: true,
    }),
  );
  const bottleGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd8f8ee,
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.82,
      clearcoat: 1.0,
      flatShading: true,
    }),
  );

  // --- Skeleton Hierarchy (Realistic Adult Male Human Proportions!) ---
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  body.add(hips);

  // Realistic low-poly faceted jeans pelvis block
  const pelvis = new THREE.Mesh(trackGeo(makeLowPolyPelvisGeo(isAli)), waistJeansMat);
  hips.add(pelvis);

  // Torso group
  const torso = new THREE.Group();
  torso.position.y = 0.04;
  hips.add(torso);

  // Exact PS1/PS2 athletic V-taper squared-shoulder torso loft
  const torsoMesh = new THREE.Mesh(trackGeo(makeLowPolyTorsoGeo(isAli)), hoodieMat);
  torso.add(torsoMesh);

  // Crisp "MONEY" chest graphic on front (-Z) for Ali
  if (isAli) {
    const moneyTex = trackTex(createMoneyPatchTexture(anisotropy));
    const moneyMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: moneyTex,
        transparent: true,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    const chestLogo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.27, 0.135)), moneyMat);
    chestLogo.position.set(0, 0.315, -0.128);
    chestLogo.rotation.y = Math.PI;
    chestLogo.userData.noBatch = true;
    torso.add(chestLogo);
  }

  // Flat angular folded low-poly hood hugging the upper back (keeps squared shoulders crisp!)
  const hoodGeo = trackGeo(
    new THREE.ExtrudeGeometry(
      (() => {
        const s = new THREE.Shape();
        s.moveTo(-0.125, 0.04);
        s.lineTo(0, 0.085);
        s.lineTo(0.125, 0.04);
        s.lineTo(0.085, -0.095);
        s.lineTo(0, isAli ? -0.125 : -0.155);
        s.lineTo(-0.085, -0.095);
        s.closePath();
        return s;
      })(),
      { depth: 0.036, bevelEnabled: false },
    ),
  );
  const backHood = new THREE.Mesh(hoodGeo, hoodieSolidMat);
  backHood.position.set(0, 0.42, 0.102);
  backHood.rotation.x = 0.22;
  torso.add(backHood);

  // Thin crisp angular hood collar rim around neck base
  const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.092, 0.106, 0.042, 8)), hoodieTrimMat);
  collar.position.set(0, 0.495, 0.0);
  torso.add(collar);

  // Front angular hoodie drawstrings
  for (const sx of [-1, 1]) {
    const cord = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.145, 0.008)), hoodieTrimMat);
    cord.position.set(sx * 0.046, 0.415, -0.12);
    cord.rotation.z = sx * 0.04;
    torso.add(cord);
  }

  // Compact angular low-poly backpack (preserves wide squared PS1/PS2 shoulder & V-waist silhouette!)
  const bpShape = new THREE.Shape();
  const bw = isAli ? 0.115 : 0.128;
  const bh = 0.165;
  bpShape.moveTo(-bw + 0.025, -bh);
  bpShape.lineTo(bw - 0.025, -bh);
  bpShape.lineTo(bw, -bh + 0.03);
  bpShape.lineTo(bw * 0.88, bh - 0.04);
  bpShape.lineTo(bw * 0.5, bh);
  bpShape.lineTo(-bw * 0.5, bh);
  bpShape.lineTo(-bw * 0.88, bh - 0.04);
  bpShape.lineTo(-bw, -bh + 0.03);
  bpShape.closePath();

  const bpGeo = trackGeo(
    new THREE.ExtrudeGeometry(bpShape, {
      depth: 0.088,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 1,
    }),
  );
  const backpack = new THREE.Mesh(bpGeo, packMat);
  backpack.position.set(0, 0.255, 0.118);
  torso.add(backpack);

  // Crisp flat rear pocket panel & metallic zipper strip on backpack
  const bpPocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isAli ? 0.17 : 0.195, 0.11, 0.026)),
    packStrapMat,
  );
  bpPocket.position.set(0, 0.18, 0.215);
  torso.add(bpPocket);

  const bpZip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isAli ? 0.17 : 0.19, 0.012, 0.016)),
    buckleMat,
  );
  bpZip.position.set(0, 0.34, 0.218);
  torso.add(bpZip);

  // Sharp angular backpack straps hugging shoulders tightly
  for (const sx of [-1, 1]) {
    const strapFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.32, 0.018)), packStrapMat);
    strapFront.position.set(sx * 0.118, 0.31, -0.118);
    strapFront.rotation.x = 0.08;
    torso.add(strapFront);

    const strapTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.018, 0.24)), packStrapMat);
    strapTop.position.set(sx * 0.118, 0.478, 0.0);
    torso.add(strapTop);

    const strapSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.018, 0.23)), packStrapMat);
    strapSide.position.set(sx * 0.142, 0.14, 0.0);
    strapSide.rotation.z = sx * 0.12;
    torso.add(strapSide);

    const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.038, 0.022, 0.024)), buckleMat);
    buckle.position.set(sx * 0.118, 0.24, -0.126);
    torso.add(buckle);
  }

  // Lean angular 6-sided human neck
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.115, 6)), skinMat);
  neck.position.set(0, 0.535, 0.0);
  torso.add(neck);

  batchBoneGroup(torso);

  // --- Head Bone (Realistic 1/7.3 Adult Proportion, Crisp Low-Poly Faceted Skull!) ---
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.0);
  torso.add(head);

  const cranium = new THREE.Mesh(trackGeo(makeLowPolyHeadGeo()), skinMat);
  head.add(cranium);

  // Crisp polygonal angular ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.046, 0.028)), skinDarkMat);
    ear.position.set(sx * 0.088, 0.12, 0.004);
    ear.rotation.z = -sx * 0.12;
    head.add(ear);
  }

  // Sculpted angular low-poly nose wedge
  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.016, 0.052, 4)), skinMat);
  nose.rotation.x = -Math.PI * 0.5 - 0.3;
  nose.position.set(0, 0.115, -0.106);
  head.add(nose);

  // Recessed angular low-poly eyes + fierce brow planes (real 3D geometry!)
  for (const sx of [-1, 1]) {
    const ex = sx * 0.036;
    const eyeSocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.015, 0.012)), skinDarkMat);
    eyeSocket.position.set(ex, 0.136, -0.098);
    eyeSocket.rotation.y = sx * 0.22;
    head.add(eyeSocket);

    const sclera = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.01, 0.012)), eyeWhiteMat);
    sclera.position.set(ex, 0.136, -0.101);
    sclera.rotation.y = sx * 0.22;
    head.add(sclera);

    const pupil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.01, 0.013)), eyeDarkMat);
    pupil.position.set(ex - sx * 0.002, 0.136, -0.103);
    head.add(pupil);

    const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.01, 0.016)), hairMat);
    brow.position.set(ex, 0.153, -0.103);
    brow.rotation.set(0, sx * 0.22, -sx * 0.2);
    head.add(brow);
  }

  // Faceted clenched mouth + teeth strip
  const mouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.018, 0.014)), mouthDarkMat);
  mouth.position.set(0, 0.068, -0.092);
  head.add(mouth);

  const teeth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.044, 0.01, 0.015)), teethMat);
  teeth.position.set(0, 0.069, -0.095);
  head.add(teeth);

  // Iconic minimal 3D character details
  if (isAli) {
    const lipBlood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.024, 0.008)), bloodMat);
    lipBlood.position.set(-0.026, 0.058, -0.096);
    head.add(lipBlood);
  } else {
    // Blevarko's thin angular mustache
    const stache = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.007, 0.012)), hairMat);
    stache.position.set(0, 0.084, -0.098);
    head.add(stache);

    // Crisp angular blood streak down left forehead
    const streak = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.011, 0.095, 0.012)), bloodMat);
    streak.position.set(0.044, 0.165, -0.098);
    streak.rotation.z = -0.14;
    head.add(streak);
  }

  // --- AUTHENTIC LOW-POLY FACETED HAIRSTYLES (Zero Round Bouncy Balls!) ---
  if (isAli) {
    // Ali: Faceted angular curly-top mass (classic PS1/PS2 sculpted hair cap + fringe!)
    const crown = new THREE.Mesh(
      trackGeo(
        makeLoftGeo(
          [
            { y: 0.135, pts: octRing(0.096, 0.06, 0.118, 0.8) },
            { y: 0.185, pts: octRing(0.114, 0.116, 0.128, 0.84) },
            { y: 0.242, pts: octRing(0.104, 0.108, 0.114, 0.82) },
            { y: 0.278, pts: octRing(0.066, 0.068, 0.072, 0.78) },
          ],
          true,
          true,
        ),
      ),
      hairMat,
    );
    head.add(crown);

    // Crisp angular sculpted side & crown tufts so silhouette reads unmistakably curly-textured
    const tuftData: Array<[number, number, number, number, number, number, boolean]> = [
      [0.0, 0.265, -0.06, 0.085, 0.055, 0.065, true],
      [-0.065, 0.245, -0.04, 0.068, 0.065, 0.068, false],
      [0.065, 0.245, -0.04, 0.068, 0.065, 0.068, true],
      [-0.07, 0.225, 0.06, 0.078, 0.072, 0.08, false],
      [0.07, 0.225, 0.06, 0.078, 0.072, 0.08, true],
      [0.0, 0.26, 0.075, 0.088, 0.06, 0.085, false],
    ];
    for (const [tx, ty, tz, sx, sy, sz, hi] of tuftData) {
      const tuft = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.65, 0)),
        hi ? hairHiMat : hairMat,
      );
      tuft.scale.set(sx, sy, sz);
      tuft.position.set(tx, ty, tz);
      head.add(tuft);
    }
  } else {
    // Blevarko: Sharp angular low-poly shaggy mullet (flaring side wedges + cascading rear tail!)
    const crown = new THREE.Mesh(
      trackGeo(
        makeLoftGeo(
          [
            { y: 0.145, pts: octRing(0.102, 0.06, 0.125, 0.8) },
            { y: 0.195, pts: octRing(0.118, 0.12, 0.132, 0.82) },
            { y: 0.252, pts: octRing(0.106, 0.106, 0.116, 0.78) },
            { y: 0.285, pts: octRing(0.056, 0.056, 0.064, 0.72) },
          ],
          true,
          true,
        ),
      ),
      hairMat,
    );
    head.add(crown);

    // Sharp faceted side wing spikes flaring past ears
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.048, 0.16, 4)), hairHiMat);
      wing.position.set(sx * 0.122, 0.16, 0.035);
      wing.rotation.set(0.32, 0, -sx * 1.15);
      head.add(wing);

      const frontBang = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.034, 0.115, 4)), hairMat);
      frontBang.position.set(sx * 0.056, 0.185, -0.106);
      frontBang.rotation.set(-2.65, 0, sx * 0.25);
      head.add(frontBang);
    }

    // Long spiked angular mullet tail planes fanning behind neck down over red collar!
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.044, 0.21 + (2 - Math.abs(i)) * 0.03, 4)),
        Math.abs(i) === 1 ? hairHiMat : hairMat,
      );
      spike.position.set(i * 0.044, 0.075, 0.115 + (2 - Math.abs(i)) * 0.01);
      spike.rotation.set(Math.PI + 0.34, 0, i * 0.22);
      head.add(spike);
    }
  }

  batchBoneGroup(head);

  // --- Long Lean Angular PS1/PS2 Articulated Arms ---
  const makeArmRig = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isAli ? 0.228 : 0.242), 0.442, 0.0);
    torso.add(shoulder);

    const upperArm = new THREE.Mesh(trackGeo(makeFacetedUpperArmGeo(isAli)), hoodieSolidMat);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.285, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(trackGeo(makeFacetedForearmGeo(isAli)), hoodieSolidMat);
    elbow.add(forearm);

    const cuff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.033, 0.03, 0.032, 6)), hoodieTrimMat);
    cuff.position.y = -0.25;
    elbow.add(cuff);

    // Articulated WRIST joint inside elbow -> palm -> hinged FINGERS + opposing THUMB!
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.266, 0.0);
    elbow.add(wrist);

    const palm = new THREE.Mesh(trackGeo(makeFacetedPalmGeo()), skinMat);
    wrist.add(palm);

    const fingers = new THREE.Group();
    fingers.position.set(0, -0.064, 0.0);
    wrist.add(fingers);

    const fingerMesh = new THREE.Mesh(trackGeo(makeFacetedFingersGeo()), skinMat);
    fingers.add(fingerMesh);

    const thumb = new THREE.Group();
    thumb.position.set(-side * 0.018, -0.032, -0.024);
    wrist.add(thumb);

    const thumbMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.017, 0.044, 0.018)), skinMat);
    thumbMesh.position.y = -0.018;
    thumb.add(thumbMesh);

    // Blevarko holds a crisp faceted low-poly glass bottle attached to his right WRIST so it moves fluidly with hand flex!
    if (!isAli && side === 1) {
      const bottle = new THREE.Mesh(trackGeo(makeLowPolyBottleGeo()), bottleGlassMat);
      bottle.scale.setScalar(1.06);
      bottle.position.set(0.0, -0.075, -0.155);
      bottle.rotation.set(-Math.PI * 0.43, 0, -0.08);
      bottle.userData.noBatch = true;
      wrist.add(bottle);
    }

    batchBoneGroup(shoulder);
    batchBoneGroup(elbow);
    batchBoneGroup(wrist);
    batchBoneGroup(fingers);
    batchBoneGroup(thumb);

    return { shoulder, elbow, wrist, fingers, thumb };
  };

  const leftArm = makeArmRig(-1);
  const rightArm = makeArmRig(1);

  // --- Long Slim Angular PS1/PS2 Articulated Legs ---
  const makeLegRig = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * (isAli ? 0.095 : 0.1), -0.02, 0.0);
    hips.add(hip);

    const thigh = new THREE.Mesh(trackGeo(makeFacetedThighGeo(isAli)), jeansMat);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0.0);
    hip.add(knee);

    const calf = new THREE.Mesh(trackGeo(makeFacetedCalfGeo(isAli)), jeansMat);
    knee.add(calf);

    // Sleek angular wedge shoe (exact shape from reference 2!)
    const foot = new THREE.Group();
    foot.position.set(0, -0.445, -0.02);
    knee.add(foot);

    const shoe = new THREE.Mesh(trackGeo(makeWedgeShoeGeo()), shoeMat);
    foot.add(shoe);

    // Crisp thin low-poly outsole strip
    const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.104, 0.016, 0.258)), shoeSoleMat);
    sole.position.set(0, -0.04, -0.052);
    foot.add(sole);

    batchBoneGroup(hip);
    batchBoneGroup(foot);
    batchBoneGroup(knee);

    return { hip, knee, foot };
  };

  const leftLeg = makeLegRig(-1);
  const rightLeg = makeLegRig(1);
  batchBoneGroup(hips);

  // Ground contact shadow plane
  const shadow = new THREE.Mesh(shadowPlaneGeo, contactShadowMat);
  shadow.scale.set(isAli ? 1.15 : 1.32, 1, isAli ? 1.25 : 1.4);
  shadow.position.y = 0.025;
  root.add(shadow);

  // --- Smooth Physics-Based Pose & Secondary Spring Inertia State (Zero Snapping!) ---
  let prevAnimTime = -1;
  let initialized = false;
  let hipsYVel = 0;
  let wasGrounded = true;
  let sprintPhase = 0;

  // Current smoothed joint values (zero-GC plain numbers)
  const p = {
    bodyRz: 0, bodyRy: 0,
    hipsY: 0.94, hipsRx: 0, hipsRy: 0, hipsRz: 0,
    torsoRx: 0, torsoRy: 0, torsoRz: 0,
    headRx: 0, headRy: 0, headRz: 0,
    lShX: 0, lShY: 0, lShZ: 0.14, lElX: -0.35,
    lWrX: 0, lWrZ: 0, lFinX: -0.3, lThZ: 0.22,
    rShX: 0, rShY: 0, rShZ: -0.14, rElX: -0.35,
    rWrX: 0, rWrZ: 0, rFinX: -0.3, rThZ: -0.22,
    lHipX: 0, lHipZ: 0, lKneeX: 0.1, lFootX: 0,
    rHipX: 0, rHipZ: 0, rKneeX: 0.1, rFootX: 0,
  };

  const applyPose = () => {
    hips.position.y = p.hipsY;
    hips.rotation.set(p.hipsRx, p.hipsRy, p.hipsRz);
    torso.rotation.set(p.torsoRx, p.torsoRy, p.torsoRz);
    head.rotation.set(p.headRx, p.headRy, p.headRz);

    leftArm.shoulder.rotation.set(p.lShX, p.lShY, p.lShZ);
    leftArm.elbow.rotation.set(p.lElX, 0, 0);
    leftArm.wrist.rotation.set(p.lWrX, 0, p.lWrZ);
    leftArm.fingers.rotation.set(p.lFinX, 0, 0);
    leftArm.thumb.rotation.set(0.35, 0, p.lThZ);

    rightArm.shoulder.rotation.set(p.rShX, p.rShY, p.rShZ);
    rightArm.elbow.rotation.set(p.rElX, 0, 0);
    rightArm.wrist.rotation.set(p.rWrX, 0, p.rWrZ);
    rightArm.fingers.rotation.set(p.rFinX, 0, 0);
    rightArm.thumb.rotation.set(0.35, 0, p.rThZ);

    leftLeg.hip.rotation.set(p.lHipX, 0, p.lHipZ);
    leftLeg.knee.rotation.set(p.lKneeX, 0, 0);
    leftLeg.foot.rotation.set(p.lFootX, 0, 0);

    rightLeg.hip.rotation.set(p.rHipX, 0, p.rHipZ);
    rightLeg.knee.rotation.set(p.rKneeX, 0, 0);
    rightLeg.foot.rotation.set(p.rFootX, 0, 0);
  };

  // --- Fluid Spring-Damped Articulated Biomechanics Controller ---
  const animate = (s: CharacterAnimState) => {
    const rawDt = s.dt !== undefined ? s.dt : prevAnimTime >= 0 ? s.time - prevAnimTime : 1 / 60;
    prevAnimTime = s.time;
    const dt = THREE.MathUtils.clamp(rawDt, 0.001, 0.05);

    const sy = THREE.MathUtils.clamp(s.squashY, 0.74, 1.24);
    const sxz = 1 / Math.sqrt(sy);
    body.scale.set(scale * sxz, scale * sy, scale * sxz);

    const throwP = s.throwProgress ?? 0;
    const parkour = s.parkourMove ?? 'none';

    // Target pose variables
    let tBodyRz = -s.laneBank * 0.24;
    let tBodyRy = s.laneBank * 0.14;
    let tHipsY = 0.94, tHipsRx = 0, tHipsRy = 0, tHipsRz = 0;
    let tTorsoRx = 0.12, tTorsoRy = 0, tTorsoRz = 0;
    let tHeadRx = -0.06, tHeadRy = 0, tHeadRz = 0;
    let tlShX = 0, tlShY = 0, tlShZ = 0.14, tlElX = -0.45, tlWrX = 0, tlWrZ = 0, tlFinX = -0.5, tlThZ = 0.22;
    let trShX = 0, trShY = 0, trShZ = -0.14, trElX = -0.45, trWrX = 0, trWrZ = 0, trFinX = -0.5, trThZ = -0.22;
    let tlHipX = 0, tlHipZ = 0, tlKneeX = 0.1, tlFootX = 0;
    let trHipX = 0, trHipZ = 0, trKneeX = 0.1, trFootX = 0;

    // Default responsive blend speeds (fluid & physical, never robotic!)
    let blendFast = 15.0;
    let blendBody = 11.5;

    // Detect soft landing impulse for spring hip compression
    if (s.isGrounded && !wasGrounded) {
      hipsYVel -= 1.35;
    }
    wasGrounded = s.isGrounded;

    if (s.isTitlePose) {
      const breath = Math.sin(s.time * 2.2);
      const sway = Math.sin(s.time * 1.1);
      tHipsY = 0.94 + breath * 0.014;
      tHipsRy = sway * 0.045;
      tHipsRz = sway * 0.016;
      tTorsoRx = (isAli ? 0.06 : 0.025) + breath * 0.016;
      tTorsoRy = sway * 0.085;
      tTorsoRz = -sway * 0.022;
      tHeadRx = -0.04 - breath * 0.014;
      tHeadRy = -sway * 0.07;
      tHeadRz = sway * 0.015;
      tBodyRz = 0;
      tBodyRy = 0;

      if (isAli) {
        tlShX = -0.14 + breath * 0.03; tlShY = 0.08; tlShZ = 0.19; tlElX = -0.34;
        tlWrX = 0.08 * breath; tlFinX = -0.48;
        trShX = 0.12 - breath * 0.03; trShY = -0.06; trShZ = -0.19; trElX = -0.3;
        trWrX = -0.08 * breath; trFinX = -0.52;
        tlHipX = -0.1; tlHipZ = 0.04; tlKneeX = 0.12; tlFootX = -0.02;
        trHipX = 0.1; trHipZ = -0.04; trKneeX = 0.14; trFootX = 0.03;
      } else {
        tlShX = -0.12 + breath * 0.025; tlShY = 0.06; tlShZ = 0.21; tlElX = -0.28;
        tlFinX = -0.45;
        trShX = -0.42 - breath * 0.03; trShY = -0.06; trShZ = -0.17;
        trElX = -1.08 + Math.sin(s.time * 1.8) * 0.05;
        trWrX = 0.12 + Math.sin(s.time * 1.8) * 0.08; trFinX = -1.15; // gripping bottle!
        tlHipX = -0.08; tlHipZ = 0.04; tlKneeX = 0.1; tlFootX = -0.02;
        trHipX = 0.1; trHipZ = -0.04; trKneeX = 0.14; trFootX = 0.03;
      }
      blendBody = 8;
      blendFast = 10;
    } else if (parkour === 'vault') {
      // Athletic kong-vault tuck: chest low forward, both palms pushing off plank, knees tucked high!
      const vivid = s.panicLook ? 1.18 : 1.0;
      tHipsY = 0.99;
      tHipsRx = 0.36 * vivid;
      tTorsoRx = 0.72 * vivid;
      tTorsoRy = s.panicLook ? Math.sin(s.time * 7.2) * 0.22 : 0;
      tHeadRx = -0.78;
      tHeadRy = s.panicLook ? Math.sin(s.time * 5.2) * 0.55 : -s.laneBank * 0.15;
      tlShX = 1.02; tlShZ = 0.22; tlElX = -0.32; tlWrX = 0.95; tlFinX = -0.1;
      trShX = 1.02; trShZ = -0.22; trElX = -0.32; trWrX = 0.95; trFinX = -0.1;
      tlHipX = 1.42; tlKneeX = 1.54; tlFootX = 0.52;
      trHipX = 1.2; trKneeX = 1.62; trFootX = 0.56;
      blendBody = 17;
      blendFast = 19;
    } else if (parkour === 'wallrun_left' || parkour === 'wallrun_right') {
      const ws = parkour === 'wallrun_left' ? -1 : 1;
      sprintPhase += dt * (s.panicLook ? 18.2 : 15.5);
      const wSin = Math.sin(sprintPhase);
      const wOpp = Math.sin(sprintPhase + Math.PI);
      const vivid = s.panicLook ? 1.2 : 1.0;
      tBodyRz = -ws * 0.44 * vivid;
      tBodyRy = ws * 0.16;
      tHipsY = 0.94 + Math.abs(wSin) * 0.065;
      tHipsRy = wSin * 0.18;
      tTorsoRx = 0.34;
      tTorsoRy = -wSin * 0.2;
      tTorsoRz = ws * 0.16;
      tHeadRx = -0.24;
      tHeadRy = s.panicLook ? -ws * 0.35 : 0;
      tHeadRz = ws * 0.24;
      // Wall-side arm reaches & plants slightly for balance; outer arm opens wide!
      if (ws < 0) {
        tlShX = -0.95 + wOpp * 0.24; tlShZ = 0.72; tlElX = -0.5; tlWrX = 0.55; tlFinX = -0.08;
        trShX = wSin * 0.78; trShZ = -0.78; trElX = -0.64; trFinX = -0.14;
      } else {
        trShX = -0.95 + wSin * 0.24; trShZ = -0.72; trElX = -0.5; trWrX = 0.55; trFinX = -0.08;
        tlShX = wOpp * 0.78; tlShZ = 0.78; tlElX = -0.64; tlFinX = -0.14;
      }
      tlHipX = wSin * 0.95; tlKneeX = wSin > 0 ? 0.36 : 1.15; tlFootX = wSin > 0 ? -0.22 : 0.42;
      trHipX = wOpp * 0.95; trKneeX = wOpp > 0 ? 0.36 : 1.15; trFootX = wOpp > 0 ? -0.22 : 0.42;
      blendBody = 15;
      blendFast = 17;
    } else if (s.isSliding || parkour === 'slide') {
      // Slick athletic baseball slide with trailing palm skimming pavement & spread fingers
      tHipsY = 0.42;
      tHipsRx = -0.32;
      tHipsRy = s.panicLook ? 0.22 : 0.12;
      tTorsoRx = -0.82;
      tTorsoRy = s.panicLook ? -0.28 : -0.16;
      tTorsoRz = 0.08;
      tHeadRx = 0.58;
      tHeadRy = s.panicLook ? -0.42 : -s.laneBank * 0.18;
      tlShX = -0.86; tlShY = 0.15; tlShZ = 0.58; tlElX = -0.42; tlWrX = 0.45; tlFinX = -0.08;
      trShX = 0.56; trShY = -0.1; trShZ = -0.54; trElX = -0.5; trWrX = 0.3; trFinX = !isAli ? -1.1 : -0.12;
      tlHipX = 1.22; tlHipZ = 0.08; tlKneeX = 0.16; tlFootX = 0.32;
      trHipX = 0.45; trHipZ = -0.1; trKneeX = 1.28; trFootX = 0.42;
      blendBody = 15;
      blendFast = 17;
    } else if (!s.isGrounded) {
      // Fluid airborne jump arc with soft wrist lag & open balancing fingers
      const riseT = THREE.MathUtils.clamp(s.vy / 12, -1, 1);
      tHipsY = 0.97 + (1 - Math.abs(riseT)) * 0.04;
      tHipsRx = riseT * 0.12;
      tTorsoRx = 0.16 + riseT * 0.14;
      tHeadRx = -0.1 - riseT * 0.1;
      tHeadRy = -s.laneBank * 0.2;
      tlShX = THREE.MathUtils.lerp(-0.55, -1.12, (riseT + 1) * 0.5);
      tlShZ = 0.26;
      tlElX = THREE.MathUtils.lerp(-0.68, -1.18, (riseT + 1) * 0.5);
      tlWrX = -0.22 * riseT;
      tlFinX = -0.18; // splayed open hand for mid-air balance!
      trShX = THREE.MathUtils.lerp(-0.28, 0.52, (riseT + 1) * 0.5);
      trShZ = -0.26;
      trElX = THREE.MathUtils.lerp(-0.68, -1.05, (riseT + 1) * 0.5);
      trWrX = 0.18 * riseT;
      trFinX = !isAli ? -1.12 : -0.22;
      tlHipX = THREE.MathUtils.lerp(0.28, 0.88, (riseT + 1) * 0.5);
      tlKneeX = THREE.MathUtils.lerp(0.45, 1.18, (riseT + 1) * 0.5);
      tlFootX = THREE.MathUtils.lerp(-0.18, 0.42, (riseT + 1) * 0.5);
      trHipX = THREE.MathUtils.lerp(-0.22, -0.45, (riseT + 1) * 0.5);
      trKneeX = THREE.MathUtils.lerp(0.88, 0.52, (riseT + 1) * 0.5);
      trFootX = 0.34;
      blendBody = 10;
      blendFast = 12;
    } else {
      // Natural fluid physics-driven running cycle (vivid frantic escape mode when Ali flees Blevarko!)
      const vivid = s.panicLook ? 1.0 : 0.0;
      const speedFactor = THREE.MathUtils.clamp(s.runSpeed, 0.25, 1.5);
      const strideFreq = (8.4 + speedFactor * 4.4) * (1 + vivid * 0.16);
      sprintPhase += dt * strideFreq;

      const s1 = Math.sin(sprintPhase);
      const c1 = Math.cos(sprintPhase);
      const s2 = Math.sin(sprintPhase + Math.PI);
      const c2 = Math.cos(sprintPhase + Math.PI);
      const dbl = Math.cos(sprintPhase * 2 - 0.35);

      // Periodic expressive over-the-shoulder glance back at Blevarko!
      const gWave = vivid > 0 ? Math.sin(s.time * 1.45) : 0;
      const glanceAmt = vivid > 0 ? Math.max(0, gWave - 0.35) / 0.65 : 0;
      const glanceDir = Math.sin(s.time * 0.72) >= 0 ? 1 : -1;
      const glance = glanceAmt * glanceAmt * (3 - 2 * glanceAmt) * glanceDir;

      // Subtle asymmetric gait: forward drive vs springy heel kick recovery
      const lDrive = Math.sin(sprintPhase) * (0.72 + vivid * 0.12) + Math.sin(sprintPhase * 2) * 0.08;
      const rDrive = Math.sin(sprintPhase + Math.PI) * (0.72 + vivid * 0.12) + Math.sin(sprintPhase * 2 + Math.PI) * 0.08;
      const lKnee = 0.26 + Math.pow(Math.max(0, -c1 + 0.15) * 0.88, 1.25) * (1.12 + vivid * 0.24);
      const rKnee = 0.26 + Math.pow(Math.max(0, -c2 + 0.15) * 0.88, 1.25) * (1.12 + vivid * 0.24);

      tHipsY = 0.895 + (1 - dbl) * (0.048 + vivid * 0.022) * Math.min(1, speedFactor * 0.9);
      tHipsRx = (0.07 + vivid * 0.04) * speedFactor + dbl * (0.02 + vivid * 0.014);
      tHipsRy = s1 * (0.15 + vivid * 0.07);
      tHipsRz = s1 * (0.042 + vivid * 0.024);

      tTorsoRx = 0.16 + speedFactor * (0.14 + vivid * 0.08) + (s.isStumbled ? -0.22 : 0) + dbl * 0.028;
      tTorsoRy = -s1 * (0.18 + vivid * 0.1) + glance * 0.36;
      tTorsoRz = s.isStumbled ? Math.sin(s.time * 18) * 0.18 : -s1 * (0.032 + vivid * 0.026) - glance * 0.08;

      tHeadRx = -(0.1 + speedFactor * 0.08) + (s.isStumbled ? 0.14 : 0) - dbl * 0.022 + Math.abs(glance) * 0.06;
      tHeadRy = s1 * 0.065 - s.laneBank * (0.22 + vivid * 0.18) + glance * 1.12;
      tHeadRz = s.isStumbled ? Math.cos(s.time * 15) * 0.1 : s1 * 0.022 + glance * 0.14;
      tBodyRz -= s.laneBank * vivid * 0.14;

      tlHipX = lDrive * (0.95 + speedFactor * (0.15 + vivid * 0.08));
      tlHipZ = 0.025 + vivid * 0.015;
      tlKneeX = lKnee;
      tlFootX = THREE.MathUtils.clamp(-lDrive * 0.36 + Math.max(0, -c1) * 0.3, -0.38, 0.48);

      trHipX = rDrive * (0.95 + speedFactor * (0.15 + vivid * 0.08));
      trHipZ = -0.025 - vivid * 0.015;
      trKneeX = rKnee;
      trFootX = THREE.MathUtils.clamp(-rDrive * 0.36 + Math.max(0, -c2) * 0.3, -0.38, 0.48);

      // Soft natural arm swing with vivid fleeing pump when Ali runs from Blevarko!
      const swingAmp = 0.68 + speedFactor * 0.16 + vivid * 0.28;
      const stumbleWave = s.isStumbled ? Math.sin(s.time * 19) * 0.34 : 0;
      tlShX = s2 * swingAmp + stumbleWave;
      tlShY = Math.max(0, s2) * (0.16 + vivid * 0.12);
      tlShZ = 0.14 + vivid * 0.1 + (s.isStumbled ? 0.24 : 0);
      tlElX = -(1.16 - vivid * 0.08) - Math.max(0, Math.sin(sprintPhase + Math.PI - 0.35)) * (0.38 + vivid * 0.14);
      tlWrX = Math.sin(sprintPhase + Math.PI - 0.65) * (0.22 + vivid * 0.12); // wrist inertia lag!
      tlWrZ = 0.06 * s2;
      tlFinX = vivid > 0 ? -0.22 - Math.max(0, s2) * 0.2 : -0.92 - Math.max(0, s2) * 0.25; // open frantic running hand

      trShX = s1 * swingAmp - stumbleWave;
      trShY = -Math.max(0, s1) * (0.16 + vivid * 0.12);
      trShZ = -0.14 - vivid * 0.1 - (s.isStumbled ? 0.24 : 0);
      trElX = -(1.16 - vivid * 0.08) - Math.max(0, Math.sin(sprintPhase - 0.35)) * (0.38 + vivid * 0.14);
      trWrX = Math.sin(sprintPhase - 0.65) * (0.22 + vivid * 0.12);
      trWrZ = -0.06 * s1;
      trFinX = !isAli ? -1.18 : vivid > 0 ? -0.22 - Math.max(0, s1) * 0.2 : -0.92 - Math.max(0, s1) * 0.25;

      blendBody = 12 + vivid * 3;
      blendFast = 15 + vivid * 3;
    }

    // Overhand glass throw overlay (wind-up -> whip -> wrist snap follow-through)
    if (throwP > 0.001) {
      if (throwP < 0.48) {
        const w = throwP / 0.48;
        const ease = w * w * (3 - 2 * w);
        trShX = THREE.MathUtils.lerp(trShX, -2.52, ease);
        trShZ = THREE.MathUtils.lerp(trShZ, -0.45, ease);
        trElX = THREE.MathUtils.lerp(trElX, -0.9, ease);
        trWrX = THREE.MathUtils.lerp(trWrX, -0.48, ease);
        trFinX = -1.25;
        tTorsoRy += THREE.MathUtils.lerp(0, -0.5, ease);
      } else {
        const f = Math.min(1, (throwP - 0.48) / 0.52);
        const snap = 1 - Math.pow(1 - f, 2.3);
        trShX = THREE.MathUtils.lerp(-2.52, 0.72, snap);
        trShZ = THREE.MathUtils.lerp(-0.45, -0.06, snap);
        trElX = THREE.MathUtils.lerp(-0.9, -0.28, snap);
        trWrX = THREE.MathUtils.lerp(-0.48, 0.58, snap); // crisp wrist whip!
        trFinX = THREE.MathUtils.lerp(-1.25, -0.22, snap); // fingers release bottle!
        tTorsoRy += THREE.MathUtils.lerp(-0.5, 0.42, snap);
      }
      blendFast = 22;
    }

    if (!initialized) {
      initialized = true;
      p.bodyRz = tBodyRz; p.bodyRy = tBodyRy;
      p.hipsY = tHipsY; p.hipsRx = tHipsRx; p.hipsRy = tHipsRy; p.hipsRz = tHipsRz;
      p.torsoRx = tTorsoRx; p.torsoRy = tTorsoRy; p.torsoRz = tTorsoRz;
      p.headRx = tHeadRx; p.headRy = tHeadRy; p.headRz = tHeadRz;
      p.lShX = tlShX; p.lShY = tlShY; p.lShZ = tlShZ; p.lElX = tlElX;
      p.lWrX = tlWrX; p.lWrZ = tlWrZ; p.lFinX = tlFinX; p.lThZ = tlThZ;
      p.rShX = trShX; p.rShY = trShY; p.rShZ = trShZ; p.rElX = trElX;
      p.rWrX = trWrX; p.rWrZ = trWrZ; p.rFinX = trFinX; p.rThZ = trThZ;
      p.lHipX = tlHipX; p.lHipZ = tlHipZ; p.lKneeX = tlKneeX; p.lFootX = tlFootX;
      p.rHipX = trHipX; p.rHipZ = trHipZ; p.rKneeX = trKneeX; p.rFootX = trFootX;
    } else {
      // Spring damper on vertical hip bounce for physical weight on landings & strides
      const stiffness = 140;
      const damping = 16;
      const force = (tHipsY - p.hipsY) * stiffness - hipsYVel * damping;
      hipsYVel += force * dt;
      p.hipsY = THREE.MathUtils.clamp(p.hipsY + hipsYVel * dt, 0.34, 1.18);

      p.bodyRz = THREE.MathUtils.damp(p.bodyRz, tBodyRz, blendBody, dt);
      p.bodyRy = THREE.MathUtils.damp(p.bodyRy, tBodyRy, blendBody, dt);
      p.hipsRx = THREE.MathUtils.damp(p.hipsRx, tHipsRx, blendBody, dt);
      p.hipsRy = THREE.MathUtils.damp(p.hipsRy, tHipsRy, blendBody, dt);
      p.hipsRz = THREE.MathUtils.damp(p.hipsRz, tHipsRz, blendBody, dt);
      p.torsoRx = THREE.MathUtils.damp(p.torsoRx, tTorsoRx, blendBody, dt);
      p.torsoRy = THREE.MathUtils.damp(p.torsoRy, tTorsoRy, blendBody, dt);
      p.torsoRz = THREE.MathUtils.damp(p.torsoRz, tTorsoRz, blendBody, dt);
      p.headRx = THREE.MathUtils.damp(p.headRx, tHeadRx, blendBody * 0.9, dt);
      p.headRy = THREE.MathUtils.damp(p.headRy, tHeadRy, blendBody * 0.9, dt);
      p.headRz = THREE.MathUtils.damp(p.headRz, tHeadRz, blendBody * 0.9, dt);

      p.lShX = THREE.MathUtils.damp(p.lShX, tlShX, blendFast, dt);
      p.lShY = THREE.MathUtils.damp(p.lShY, tlShY, blendFast, dt);
      p.lShZ = THREE.MathUtils.damp(p.lShZ, tlShZ, blendFast, dt);
      p.lElX = THREE.MathUtils.damp(p.lElX, tlElX, blendFast * 0.92, dt);
      p.lWrX = THREE.MathUtils.damp(p.lWrX, tlWrX, blendFast * 0.8, dt);
      p.lWrZ = THREE.MathUtils.damp(p.lWrZ, tlWrZ, blendFast * 0.8, dt);
      p.lFinX = THREE.MathUtils.damp(p.lFinX, tlFinX, blendFast * 0.85, dt);
      p.lThZ = THREE.MathUtils.damp(p.lThZ, tlThZ, blendFast * 0.85, dt);

      p.rShX = THREE.MathUtils.damp(p.rShX, trShX, blendFast, dt);
      p.rShY = THREE.MathUtils.damp(p.rShY, trShY, blendFast, dt);
      p.rShZ = THREE.MathUtils.damp(p.rShZ, trShZ, blendFast, dt);
      p.rElX = THREE.MathUtils.damp(p.rElX, trElX, blendFast * 0.92, dt);
      p.rWrX = THREE.MathUtils.damp(p.rWrX, trWrX, blendFast * 0.8, dt);
      p.rWrZ = THREE.MathUtils.damp(p.rWrZ, trWrZ, blendFast * 0.8, dt);
      p.rFinX = THREE.MathUtils.damp(p.rFinX, trFinX, blendFast * 0.85, dt);
      p.rThZ = THREE.MathUtils.damp(p.rThZ, trThZ, blendFast * 0.85, dt);

      p.lHipX = THREE.MathUtils.damp(p.lHipX, tlHipX, blendFast, dt);
      p.lHipZ = THREE.MathUtils.damp(p.lHipZ, tlHipZ, blendFast, dt);
      p.lKneeX = THREE.MathUtils.damp(p.lKneeX, tlKneeX, blendFast * 0.95, dt);
      p.lFootX = THREE.MathUtils.damp(p.lFootX, tlFootX, blendFast * 0.88, dt);

      p.rHipX = THREE.MathUtils.damp(p.rHipX, trHipX, blendFast, dt);
      p.rHipZ = THREE.MathUtils.damp(p.rHipZ, trHipZ, blendFast, dt);
      p.rKneeX = THREE.MathUtils.damp(p.rKneeX, trKneeX, blendFast * 0.95, dt);
      p.rFootX = THREE.MathUtils.damp(p.rFootX, trFootX, blendFast * 0.88, dt);
    }

    body.rotation.z = p.bodyRz;
    body.rotation.y = p.bodyRy;
    applyPose();
  };

  // --- X-Ray Red Silhouette Support (Blevarko Slow-Mo Mode) ---
  const originalMeshes: Array<{ mesh: THREE.Mesh; mat: THREE.Material | THREE.Material[]; order: number }> = [];
  body.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      originalMeshes.push({ mesh: m, mat: m.material, order: m.renderOrder });
    }
  });

  const xrayMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff0d2b,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      opacity: 0.96,
      fog: false,
    }),
  );

  let xrayOn = false;
  const setXrayMode = (enabled: boolean) => {
    if (xrayOn === enabled) return;
    xrayOn = enabled;
    for (let i = 0; i < originalMeshes.length; i++) {
      const entry = originalMeshes[i];
      if (enabled) {
        entry.mesh.material = xrayMat;
        entry.mesh.renderOrder = 999;
      } else {
        entry.mesh.material = entry.mat;
        entry.mesh.renderOrder = entry.order;
      }
    }
  };

  const dispose = () => {
    const freed = new Set<THREE.BufferGeometry>();
    body.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry && !freed.has(m.geometry)) {
        freed.add(m.geometry);
        m.geometry.dispose();
      }
    });
    for (let i = 0; i < ownedGeometries.length; i++) {
      if (!freed.has(ownedGeometries[i])) {
        freed.add(ownedGeometries[i]);
        ownedGeometries[i].dispose();
      }
    }
    for (let i = 0; i < ownedMaterials.length; i++) ownedMaterials[i].dispose();
    for (let i = 0; i < ownedTextures.length; i++) ownedTextures[i].dispose();
  };

  return { root, body, shadow, role, animate, setXrayMode, dispose };
}
