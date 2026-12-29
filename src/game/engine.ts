import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { loadAssetManifest, tryOverrideTextureOnMaterials } from './assets';
import {
  ALLEY_EXIT_ROAD_CENTER_OFFSET,
  ALLEY_LENGTH,
  alleyToLocal,
  createAlleyWorldRig,
  type AlleyWorldRig,
} from './alley';
import { SoundEngine } from './audio';
import {
  createBloodDrop,
  createCharacter,
  createCoin,
  createFoughalBus,
  createGlassPowerup,
  createGlassProjectile,
  createObstacle,
  createPedestrian,
  createRightEscapeIntersection,
  createRoadChunk,
  createSharedGeometries,
  createSharedMaterials,
  setCoinDenomination,
  setObstacleTrafficSign,
  type BloodDropInstance,
  type BusInstance,
  type CharacterInstance,
  type GlassPowerupInstance,
  type ObstacleType,
  type PedestrianInstance,
  type SharedGeometries,
  type SharedMaterials,
} from './models';
import { MOROCCO_TRAFFIC_SIGNS } from './signs';
import { createGameTextures, type GameTextures } from './textures';
import { CAR_SPECS, type CarModelSpec } from './vehicles';
import {
  ALI_MAX_HEALTH,
  ALI_WIN_SCORE,
  BUS_HEIGHT,
  BUS_HITBOX,
  BUS_LENGTH,
  BUS_WIDTH,
  CHUNK_COUNT,
  CHUNK_LENGTH,
  LANES,
  OBSTACLE_HITBOXES,
  PLAYER_HITBOX,
  RAMP_LENGTH,
  ROAD_WIDTH,
  SIDEWALK_HEIGHT,
  SIDEWALK_WIDTH,
  loadCoinStats,
  loadHighScores,
  loadMuted,
  loadQuality,
  loadShowFps,
  loadTotalBlood,
  saveHighScore,
  saveMuted,
  saveQuality,
  saveRunBlood,
  saveRunCoins,
  saveShowFps,
  type AlleyPhase,
  type CoinDenomination,
  type DeathCause,
  type EndReason,
  type GamePhase,
  type GlassMode,
  type HudSnapshot,
  type ParkourAction,
  type RenderQuality,
  type Role,
} from './types';

interface PooledBus {
  inst: BusInstance;
  active: boolean;
  lane: number;
  z: number;
  speed: number;
  hit: boolean;
  nearMissed: boolean;
  roofVisited: boolean;
  hornPlayed: boolean;
}

interface PooledObstacle {
  mesh: THREE.Group;
  type: ObstacleType;
  variant: number;
  active: boolean;
  lane: number;
  z: number;
  speed: number;
  hit: boolean;
  nearMissed: boolean;
  roofVisited: boolean;
  carSpec?: CarModelSpec;
  signIdx?: number;
  broken: boolean;
  breakVx: number;
  breakVy: number;
  breakVz: number;
  breakRx: number;
  breakRz: number;
}

interface PooledCoin {
  mesh: THREE.Mesh;
  active: boolean;
  lane: number;
  x: number;
  y: number;
  z: number;
  phase: number;
  value: CoinDenomination;
}

interface PooledPedestrian {
  inst: PedestrianInstance;
  side: -1 | 1;
  laneOffset: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
}

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface SpawnEntry {
  kind:
    | 'bus_parked'
    | 'bus_ramp'
    | 'bus_moving'
    | 'car_parked'
    | 'car_moving'
    | 'triporteur_parked'
    | 'triporteur_moving'
    | 'dumpster'
    | 'concrete_barrier'
    | 'open_manhole'
    | 'market_stall'
    | 'handcart'
    | 'moto'
    | 'barricade'
    | 'bollard'
    | 'stop_sign'
    | 'overhead_arch';
  lane: number;
  zOffset: number;
}

function isHardSpawnKind(kind: SpawnEntry['kind']): boolean {
  return (
    kind === 'bus_moving' ||
    kind === 'bus_parked' ||
    kind === 'car_moving' ||
    kind === 'car_parked' ||
    kind === 'triporteur_moving' ||
    kind === 'triporteur_parked' ||
    kind === 'dumpster' ||
    kind === 'market_stall'
  );
}

// Reusable scratch helpers (zero GC inside loop)
const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();
const _vec3c = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _skyWarm = new THREE.Color(0xcfa87e);
const _skyNoir = new THREE.Color(0x222429);
const _skyCurrent = new THREE.Color(0xcfa87e);
const _powerLowColor = new THREE.Color(0x4fe4ff);
const _powerMidColor = new THREE.Color(0xffc21a);
const _powerHighColor = new THREE.Color(0xff2e1a);
const _aimPowerColor = new THREE.Color(0xffc21a);

// Zero-GC reusable scratch arrays for pattern generation & lane pathfinding
const _shufLanes = [0, 1, 2];
const _worldHard = [false, false, false];
const _patternHard = [false, false, false];
const _aliLaneCost = [0, 0, 0];
const _aliMustJump = [false, false, false];
const _aliMustSlide = [false, false, false];
const _filteredEntries: SpawnEntry[] = [];
const _patternEntries: SpawnEntry[] = [];
// Factorio-style compact active-index lists (zero GC, kills wasted O(N^2) inactive checks)
const _activeBusIdx: number[] = [];
const _activeObsIdx: number[] = [];
// Reusable InstancedMesh transform/color helpers (zero GC)
const _instPos = new THREE.Vector3();
const _instQuat = new THREE.Quaternion();
const _instScale = new THREE.Vector3(1, 1, 1);
const _instMat4 = new THREE.Matrix4();
const _pColorDust = new THREE.Color(0xd8c3a2);
const _pColorGold = new THREE.Color(0xf5b818);
const _pColorRed = new THREE.Color(0xd9142b);
const _pColorGlass = new THREE.Color(0xcff8ff);

function shuffleLanes(arr: number[]): void {
  arr[0] = 0;
  arr[1] = 1;
  arr[2] = 2;
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

let _patternEntryCount = 0;
function resetPatternBuffers(): void {
  _patternEntryCount = 0;
}
function addEntry(kind: SpawnEntry['kind'], lane: number, zOffset: number): void {
  const existing = _patternEntries[_patternEntryCount];
  if (existing) {
    existing.kind = kind;
    existing.lane = lane;
    existing.zOffset = zOffset;
  } else {
    _patternEntries.push({ kind, lane, zOffset });
  }
  _patternEntryCount++;
}

// Ultra-lean single-tap pure B&W noir shader (zero CA, zero per-pixel noise!) used ONLY during slow-mo
const NOIR_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.42 },
    uContrast: { value: 1.16 },
    uGrayscale: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    uniform float uContrast;
    uniform float uGrayscale;
    varying vec2 vUv;

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      float noir = clamp((luma - 0.5) * uContrast + 0.47, 0.0, 1.0) * 0.94;
      col = mix(col, vec3(noir), uGrayscale);
      vec2 centered = vUv - 0.5;
      float vig = smoothstep(0.32, 0.95, length(centered));
      col *= 1.0 - vig * uVignette;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function aabbOverlap(
  aMinX: number, aMaxX: number, aMinY: number, aMaxY: number, aMinZ: number, aMaxZ: number,
  bMinX: number, bMaxX: number, bMinY: number, bMaxY: number, bMinZ: number, bMaxZ: number,
): boolean {
  return (
    aMinX < bMaxX && aMaxX > bMinX &&
    aMinY < bMaxY && aMaxY > bMinY &&
    aMinZ < bMaxZ && aMaxZ > bMinZ
  );
}

function pickCoinDenomination(isBonusSpot: boolean): CoinDenomination {
  const r = Math.random();
  if (isBonusSpot) {
    if (r < 0.45) return 10;
    if (r < 0.80) return 5;
    return 2;
  }
  if (r < 0.08) return 10;
  if (r < 0.25) return 5;
  if (r < 0.55) return 2;
  return 1;
}

export class CasaDashEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures!: GameTextures;
  private mats!: SharedMaterials;
  private geos!: SharedGeometries;
  private audio: SoundEngine;
  private isSoftwareGl: boolean;
  private isMobileDevice: boolean;
  private quality: RenderQuality = loadQuality();
  private showFps: boolean = loadShowFps();
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private grayComposer: EffectComposer | null = null;
  private grayGradePass: ShaderPass | null = null;
  private aliOverlayActive = false;
  private initialized = false;
  private skyGeo: THREE.BufferGeometry | null = null;
  private skyMat: THREE.MeshBasicMaterial | null = null;
  private skyMesh: THREE.Mesh | null = null;
  private sunDiscGeo: THREE.BufferGeometry | null = null;
  private sunDiscMat: THREE.MeshBasicMaterial | null = null;
  private sunDiscMesh: THREE.Mesh | null = null;
  private sunHaloGeo: THREE.BufferGeometry | null = null;
  private sunHaloMat: THREE.MeshBasicMaterial | null = null;
  private sunHaloMesh: THREE.Mesh | null = null;
  private dustMotes: THREE.Points | null = null;
  private dustMoteGeo: THREE.BufferGeometry | null = null;
  private dustMoteMat: THREE.PointsMaterial | null = null;

  // Strictly pooled world objects (zero runtime create/destroy!)
  private chunks: THREE.Group[] = [];
  private escapeChunk!: THREE.Group;
  private swappedChunk: THREE.Group | null = null;
  private busPool: PooledBus[] = [];
  private obstaclePool: PooledObstacle[] = [];
  private coinPool: PooledCoin[] = [];
  private pedPool: PooledPedestrian[] = [];
  private particlePool: PooledParticle[] = [];
  private particleCount = 32;
  private particleGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  private particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private particleInst!: THREE.InstancedMesh;
  private activeParticleCount = 0;

  // Blevarko glass slow-mo power-up, aiming arc, projectile & blood drops
  private glassPowerup!: GlassPowerupInstance;
  private glassPowerupActive = false;
  private glassPowerupLane = 1;
  private glassPowerupX = 0;
  private glassPowerupZ = 0;
  private glassSpawnDist = 80;
  private glassHandMesh!: THREE.Group;
  private glassProjMesh!: THREE.Group;
  private aimDotCount = 14;
  private aimDotGeo = new THREE.OctahedronGeometry(0.11, 0);
  private aimDotMat = new THREE.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: 0.92, depthTest: false, fog: false, toneMapped: false });
  private aimDotsInst!: THREE.InstancedMesh;
  private aimReticleGeo = new THREE.RingGeometry(0.36, 0.50, 24);
  private aimReticleMat = new THREE.MeshBasicMaterial({ color: 0xffc21a, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthTest: false, fog: false, toneMapped: false });
  private aimReticle!: THREE.Mesh;
  private coinSpinY = 0;
  private bloodPool: Array<{ inst: BloodDropInstance; active: boolean; x: number; z: number; phase: number }> = [];

  // Characters
  private aliChar!: CharacterInstance;
  private blevarkoChar!: CharacterInstance;

  // Game state
  private phase: GamePhase = 'title';
  private role: Role = 'ali';
  private highScores: Record<Role, number> = loadHighScores();
  private totalCoins = loadCoinStats().totalCoins;
  private bestCoins = loadCoinStats().bestCoins;
  private totalBlood = loadTotalBlood();
  private endReason: EndReason | null = null;
  private deathCause: DeathCause | null = null;
  private isNewBest = false;
  private isNewBestCoins = false;

  // Movement & physics
  private targetLane = 1;
  private bufferedLaneDelta = 0;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private groundY = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private slideTimer = 0;
  private squashY = 1;
  private laneBank = 0;
  private lastFootstepPhase = 0;

  // Flat Subway Surfers score, coins, speed curve & chase gap
  private score = 0;
  private flatBonusScore = 0;
  private runCoins = 0;
  private distance = 0;
  private baseStartSpeed = 15.8;
  private maxCruiseSpeed = 27.5;
  private currentSpeed = 15.8;
  private stumbleSpeedFactor = 1.0;
  private gap = 0.68;
  private stumbleTimer = 0;
  private invulnTimer = 0;
  private maxTime = 58;
  private timeLeft = 58;

  // Feel & pacing
  private elapsed = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private fallingHoleTimer = 0;
  private readonly fallingHoleDuration = 0.95;
  private fallingHoleX = 0;
  private fallingHoleZ = 0;
  private holeCloseProgress = 0;
  private escapePlaced = false;
  private winEscapeActive = false;
  private winEscapeTimer = 0;
  private readonly winEscapeDuration = 2.45;
  private winStartX = 0;
  private winStartLocalZ = 4.2;
  private winPrevYaw = 0;
  private winBlevStartX = 0;
  private winBlevStartZ = 5.0;
  private winDustAccum = 0;
  private camLook = new THREE.Vector3(0, 1.85, -12);
  private spawnZCursor = -42;
  private patternIndex = 0;
  private nextSignSeq = 0;
  private carPoolCursor = 0;
  private motoPoolCursor = 0;
  private triporteurPoolCursor = 0;
  private lastSafeLane = 1;

  // Loop & telemetry
  private frameId = 0;
  private resizeTimer = 0;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;
  private hudFxAccum = 0;
  private fpsEl: HTMLElement | null = null;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private tabHidden = false;
  private disposed = false;
  private contextLost = false;

  // Blevarko hunt / glass slow-mo state
  private aliHealth = ALI_MAX_HEALTH;
  private glassMode: GlassMode = 'none';
  private glassTimer = 0;
  private readonly glassMaxTimer = 6.8;
  private glassPower = 0.55;
  private thrownGlassPower = 0.55;
  private glassAimX = 0;
  private glassAimY = 0;
  private glassDragging = false;
  private glassLocked = false;
  private glassTrailAccum = 0;
  private dragPointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private projPos = new THREE.Vector3();
  private projPrevPos = new THREE.Vector3();
  private projVel = new THREE.Vector3();
  private grayscaleBlend = 0;
  private hitFlash = 0;
  private bloodCollected = 0;
  private blevKillTimer = 0;
  private readonly blevKillDuration = 0.85;
  private readonly glassGravity = 14.5;

  // Ali's 0.9s lane-indicator glass ambush state (guaranteed survivable escape lane)
  private ambushState: 'idle' | 'warning' | 'flying' = 'idle';
  private ambushCooldown = 3.2;
  private ambushLane = 1;
  private ambushTimer = 0;
  private readonly ambushWarningDuration = 0.9;
  private ambushFlightT = 0;
  private readonly ambushFlightDuration = 0.25;
  private ambushStartZ = 6.2;
  private ambushEndZ = -1.6;
  private ambushThrowAnimTimer = 0;
  private ambushGroup!: THREE.Group;
  private ambushStripMat!: THREE.MeshBasicMaterial;
  private ambushBorderMat!: THREE.MeshBasicMaterial;
  private ambushRingMat!: THREE.MeshBasicMaterial;
  private ambushChevMat!: THREE.MeshBasicMaterial;
  private ambushRing!: THREE.Mesh;
  private ambushChevrons: THREE.Mesh[] = [];
  private ambushGlassMesh!: THREE.Group;
  private ambushGeos: THREE.BufferGeometry[] = [];
  private ambushMats: THREE.Material[] = [];

  // Rival Ali AI pathfinding state when playing as Blevarko
  private aliAiLane = 1;
  private aliAiY = 0;
  private aliAiVy = 0;
  private aliAiSlideTimer = 0;
  private aliAiBank = 0;
  private aliAiEvalAccum = 0;

  // Blevarko REAL side-attached Medina Alley chase & punishing parkour state
  private alleyPhase: AlleyPhase = 'none';
  private alleySide: -1 | 0 | 1 = 0;
  private alleyRig!: AlleyWorldRig;
  private swappedAlleyChunk: THREE.Group | null = null;
  private alleyTimer = 0;
  private nextAlleyDist = 105;
  private alleyRunU = 0;
  private alleyAliU = 0;
  private alleyEnterStartX = 0;
  private alleyEnterStartZ = 0;
  private alleyEnterAliStartX = 0;
  private alleyEnterAliStartZ = 0;
  private alleyPrevAliYaw = 0;
  private alleyPrevBlevYaw = 0;
  private alleyExitAliStartU = 0;
  private alleyExitBlevStartU = 0;
  private alleyExitAliStartLat = 0;
  private alleyExitBlevStartLat = 0;
  private alleyActiveSlotIdx = -1;
  private alleyBeatsTotal = 5;
  private alleyBeatIndex = 0;
  private alleyStrikes = 0;
  private readonly alleyMaxStrikes = 3;
  private alleyMoveKind: ParkourAction | 'none' = 'none';
  private alleyMoveTimer = 0;
  private alleyMoveDur = 0.54;
  private aliAlleyMoveKind: ParkourAction | 'none' = 'none';
  private aliAlleyMoveTimer = 0;
  private alleyPlayerLat = 0;
  private alleyPlayerY = 0;
  private alleyAliLat = 0;
  private alleyAliY = 0;
  private alleyCuePlayed = false;
  private alleyAliTurnStarted = false;
  private alleyAliTurnT = 0;
  private alleyAliTurnStartX = 0;
  private alleyAliTurnStartZ = 0;
  private alleyAliTurnDur = 1.05;
  private parkourAction: ParkourAction | null = null;
  private parkourWindowPct = 0;
  private parkourResult: 'none' | 'hit' | 'miss' = 'none';
  private parkourResultTimer = 0;
  private parkourStreak = 0;
  private alleyMisses = 0;
  private winPrevBlevYaw = 0;
  private winThrowPulse = 0;

  // Touch inputs
  private touchStartX = 0;
  private touchStartY = 0;
  private touchStartTime = 0;
  private touchHandled = false;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth <= 820;
    this.audio = new SoundEngine(loadMuted());

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobileDevice,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.93;
    this.applyPixelRatio();
    this.renderer.shadowMap.enabled = false; // Grounded contact shadows only for 60 FPS mobile

    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
    container.appendChild(this.renderer.domElement);

    // Crisp golden-hour cinematic atmospheric haze
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcfa87e);
    this.scene.fog = new THREE.Fog(0xcfa87e, 38, 118);

    const portraitBoost = w / h < 0.65 ? 8 : w / h < 0.85 ? 4 : 0;
    this.camera = new THREE.PerspectiveCamera(60 + portraitBoost, w / h, 0.2, 185);
    this.camera.position.set(0, 4.4, 8.2);
  }

  /**
   * Staged async asset preloading & GPU warm-up so the loading screen animates
   * smoothly on mobile and gameplay has zero first-spawn shader/texture hitches.
   */
  public async initAsync(onProgress: (progress: number, label: string) => void): Promise<void> {
    if (this.disposed || this.initialized) return;
    const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);

    onProgress(8, 'تهيئة المحرك...');
    await nextFrame();
    if (this.disposed) return;

    // Stage 1: Procedural PBR textures, shared materials & geometries + optional manifest overrides
    onProgress(18, 'تحميل الخامات واللافتات...');
    await nextFrame();
    if (this.disposed) return;

    this.textures = createGameTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = createSharedMaterials(this.textures);
    this.geos = createSharedGeometries();

    // Non-blocking check for local texture overrides (short timeout so missing manifest never stalls)
    await Promise.race([
      this.applyAssetFolderOverrides(),
      new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
    ]);
    if (this.disposed) return;

    // Stage 2: IBL environment, sky dome, lighting rig, dust motes & post-processing composers
    onProgress(36, 'تجهيز الإضاءة والسماء...');
    await nextFrame();
    if (this.disposed) return;

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.78;
    this.pmremGenerator.dispose();
    this.pmremGenerator = null;

    this.skyGeo = new THREE.SphereGeometry(138, 16, 10);
    this.skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.skyGradient,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = -10;
    this.scene.add(this.skyMesh);

    this.sunDiscGeo = new THREE.CircleGeometry(5.2, 20);
    this.sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xf7e3b8, fog: false, depthWrite: false });
    this.sunDiscMesh = new THREE.Mesh(this.sunDiscGeo, this.sunDiscMat);
    this.sunDiscMesh.position.set(18, 26, -118);
    this.sunDiscMesh.frustumCulled = false;
    this.scene.add(this.sunDiscMesh);

    this.sunHaloGeo = new THREE.CircleGeometry(14.8, 20);
    this.sunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xe6ad63,
      transparent: true,
      opacity: 0.09,
      fog: false,
      depthWrite: false,
    });
    this.sunHaloMesh = new THREE.Mesh(this.sunHaloGeo, this.sunHaloMat);
    this.sunHaloMesh.position.set(18, 26, -119);
    this.sunHaloMesh.frustumCulled = false;
    this.scene.add(this.sunHaloMesh);

    const hemi = new THREE.HemisphereLight(0x6b93bd, 0x9c7148, 0.72);
    hemi.updateMatrix();
    hemi.matrixAutoUpdate = false;
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffdcb0, 1.66);
    sun.position.set(22, 18, -8);
    sun.updateMatrix();
    sun.matrixAutoUpdate = false;
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0x6e97c4, 0.44);
    rim.position.set(-16, 12, 18);
    rim.updateMatrix();
    rim.matrixAutoUpdate = false;
    this.scene.add(rim);

    const moteCount = 44;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 18;
      motePos[i * 3 + 1] = 0.6 + Math.random() * 8.5;
      motePos[i * 3 + 2] = 12 - Math.random() * 84;
    }
    this.dustMoteGeo = new THREE.BufferGeometry();
    this.dustMoteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    this.dustMoteMat = new THREE.PointsMaterial({
      color: 0xe8c98a,
      size: 0.09,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustMotes = new THREE.Points(this.dustMoteGeo, this.dustMoteMat);
    this.dustMotes.updateMatrix();
    this.dustMotes.matrixAutoUpdate = false;
    this.scene.add(this.dustMotes);

    // Normal gameplay renders DIRECTLY in 1 single hardware pass (Geometry Dash style — ZERO UnrealBloomPass!).
    // Lean grayComposer runs ONLY during Blevarko's slow-mo noir glass throw.
    if (!this.isSoftwareGl) {
      const pr = this.renderer.getPixelRatio();
      this.grayComposer = new EffectComposer(this.renderer);
      this.grayComposer.setPixelRatio(pr);
      this.grayComposer.setSize(w, h);
      this.grayComposer.addPass(new RenderPass(this.scene, this.camera));
      this.grayComposer.addPass(new OutputPass());
      this.grayGradePass = new ShaderPass(NOIR_GRADE_SHADER);
      this.grayComposer.addPass(this.grayGradePass);
    }

    // Stage 3: Build Kenitra road chunks & right-turn escape intersection
    onProgress(52, 'بناء شوارع القنيطرة...');
    await nextFrame();
    if (this.disposed) return;

    for (let i = 0; i < CHUNK_COUNT; i++) {
      const chunk = createRoadChunk(this.mats, this.geos, i);
      chunk.position.z = 22 - i * CHUNK_LENGTH;
      this.scene.add(chunk);
      this.chunks.push(chunk);
    }

    this.escapeChunk = createRightEscapeIntersection(this.mats, this.geos);
    this.escapeChunk.visible = false;
    this.scene.add(this.escapeChunk);

    // Stage 4: Pre-allocate buses, taxis, motos, signs & street obstacles
    onProgress(68, 'تجهيز الحافلات والسيارات...');
    await nextFrame();
    if (this.disposed) return;

    this.initVehicleAndObstaclePools();

    // Stage 5: Pre-allocate coins, pedestrians, particles, glass slow-mo props & blood drops
    onProgress(80, 'تجهيز المجسمات والمؤثرات...');
    await nextFrame();
    if (this.disposed) return;

    this.initPickupAndFxPools();
    this.initAlleyParkourRig();

    // Stage 6: Build Ali & Blevarko characters and pose title diorama
    onProgress(88, 'تجهيز الشخصيات...');
    await nextFrame();
    if (this.disposed) return;

    this.aliChar = createCharacter('ali', this.mats, this.geos);
    this.blevarkoChar = createCharacter('blevarko', this.mats, this.geos);
    this.scene.add(this.aliChar.root);
    this.scene.add(this.blevarkoChar.root);
    this.arrangeTitleDiorama();

    // Stage 7: Upload every texture to GPU VRAM & pre-compile normal + noir X-ray shaders
    onProgress(95, 'تسخين المعالج الرسومي...');
    await nextFrame();
    if (this.disposed) return;

    await this.prewarmScene(nextFrame);
    if (this.disposed) return;

    window.addEventListener('resize', this.handleResizeDebounced, { passive: true });
    window.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    const el = this.renderer.domElement;
    // Only touchmove calls preventDefault(); touchstart/touchend stay passive for instant compositor response!
    el.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    el.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    el.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    el.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', this.handlePointerUp, { passive: true });
    el.addEventListener('webglcontextlost', this.handleContextLost);
    el.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.initialized = true;
    onProgress(100, 'جاهز!');
    this.emitHud();
    this.lastTimestamp = performance.now();
    this.tick();
  }

  private applyPixelRatio(): void {
    const basePr = this.isSoftwareGl
      ? 1
      : this.isMobileDevice
        ? Math.min(window.devicePixelRatio || 1, 1.25)
        : Math.min(window.devicePixelRatio || 1, 1.5);
    // Low quality keeps identical visuals/effects and simply renders at 60% resolution
    this.renderer.setPixelRatio(this.quality === 'low' ? basePr * 0.6 : basePr);
  }

  /**
   * Checks /assets/manifest.json for user-supplied real textures and swaps them
   * seamlessly onto shared materials with automatic procedural fallback.
   */
  private applyAssetFolderOverrides(): Promise<void> {
    const aniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    return loadAssetManifest().then((manifest) => {
      if (!manifest || this.disposed) return;
      const roads = manifest.textures?.roads;
      if (roads?.asphalt) tryOverrideTextureOnMaterials(roads.asphalt, [this.mats.road], aniso, { repeatX: 1, repeatY: 3 });
      if (roads?.sidewalk) tryOverrideTextureOnMaterials(roads.sidewalk, [this.mats.sidewalk], aniso, { repeatX: 1, repeatY: 8 });
      if (roads?.curb) tryOverrideTextureOnMaterials(roads.curb, [this.mats.curb], aniso, { repeatX: 12, repeatY: 1 });

      const buses = manifest.textures?.buses;
      if (buses?.side) {
        tryOverrideTextureOnMaterials(buses.side, [this.mats.busSide], aniso, { clamp: true });
        tryOverrideTextureOnMaterials(buses.side, [this.mats.busSideMirrored], aniso, { repeatX: -1, repeatY: 1 });
      }
      if (buses?.front) tryOverrideTextureOnMaterials(buses.front, [this.mats.busFront], aniso, { clamp: true });
      if (buses?.back) tryOverrideTextureOnMaterials(buses.back, [this.mats.busBack], aniso, { clamp: true });
      if (buses?.roof) tryOverrideTextureOnMaterials(buses.roof, [this.mats.busRoof], aniso, { clamp: true });

      const signs = manifest.textures?.signs;
      if (signs?.stop) tryOverrideTextureOnMaterials(signs.stop, [this.mats.stopSignFace], aniso, { clamp: true });
      if (signs?.barricade) tryOverrideTextureOnMaterials(signs.barricade, [this.mats.barricade], aniso, { clamp: true });
      if (signs?.direction) tryOverrideTextureOnMaterials(signs.direction, [this.mats.directionSign], aniso, { clamp: true });
      if (signs?.overhead0) tryOverrideTextureOnMaterials(signs.overhead0, [this.mats.overheadBanners[0]], aniso, { clamp: true });
      if (signs?.overhead1 && this.mats.overheadBanners[1]) {
        tryOverrideTextureOnMaterials(signs.overhead1, [this.mats.overheadBanners[1]], aniso, { clamp: true });
      }

      const buildings = manifest.textures?.buildings;
      if (buildings) {
        this.mats.facades.forEach((mat, i) => {
          const url = buildings[`facade${i}`];
          if (url) tryOverrideTextureOnMaterials(url, [mat], aniso, { clamp: true });
        });
        this.mats.murals.forEach((mat, i) => {
          const url = buildings[`mural${i}`];
          if (url) tryOverrideTextureOnMaterials(url, [mat], aniso, { clamp: true });
        });
      }
    }).catch(() => {});
  }

  private initVehicleAndObstaclePools(): void {
    // 10 reusable Foughal buses
    for (let i = 0; i < 10; i++) {
      const inst = createFoughalBus(this.mats, this.geos);
      inst.group.visible = false;
      this.scene.add(inst.group);
      this.busPool.push({
        inst, active: false, lane: 0, z: 100, speed: 0,
        hit: false, nearMissed: false, roofVisited: false, hornPlayed: false,
      });
    }

    // Reusable obstacles pool by type (all 6 sculpted car models, 30 rotating signs, triporteurs, dumpsters, barriers, manholes, stalls, handcarts, C90 motos)
    const spec: Array<[ObstacleType, number]> = [
      ['stop_sign', 6],
      ['barricade', 5],
      ['bollard', 5],
      ['overhead_arch', 6],
      ['car', 14],
      ['triporteur', 6],
      ['dumpster', 5],
      ['concrete_barrier', 5],
      ['open_manhole', 5],
      ['market_stall', 5],
      ['handcart', 4],
      ['moto', 6],
    ];
    for (const [type, count] of spec) {
      for (let i = 0; i < count; i++) {
        const mesh = createObstacle(type, this.mats, this.geos, i);
        mesh.visible = false;
        this.scene.add(mesh);
        this.obstaclePool.push({
          mesh,
          type,
          variant: i,
          active: false,
          lane: 0,
          z: 100,
          speed: 0,
          hit: false,
          nearMissed: false,
          roofVisited: false,
          carSpec: type === 'car' ? CAR_SPECS[i % CAR_SPECS.length] : undefined,
          signIdx: type === 'stop_sign' ? (i === 0 ? 9 : i % MOROCCO_TRAFFIC_SIGNS.length) : undefined,
          broken: false,
          breakVx: 0,
          breakVy: 0,
          breakVz: 0,
          breakRx: 0,
          breakRz: 0,
        });
      }
    }
  }

  private initPickupAndFxPools(): void {

    // 48 reusable Moroccan dirham coins (10, 5, 2, 1 DH — NO 1/2 DH!)
    for (let i = 0; i < 48; i++) {
      const mesh = createCoin(this.mats, this.geos);
      mesh.visible = false;
      this.scene.add(mesh);
      this.coinPool.push({
        mesh, active: false, lane: 0, x: 0, y: 0, z: 100, phase: 0, value: 1,
      });
    }

    // 10 pooled walking Moroccan pedestrians along both sidewalks (tuned for 60fps mobile)
    for (let i = 0; i < 10; i++) {
      const inst = createPedestrian(i, this.mats, this.geos);
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      const laneOffset = 1.65 + (i % 3) * 0.45;
      const dir: 1 | -1 = i % 3 === 0 ? 1 : -1;
      const z = 14 - i * 8.5;
      inst.root.position.set(side * (ROAD_WIDTH / 2 + laneOffset), SIDEWALK_HEIGHT, z);
      inst.root.rotation.y = dir > 0 ? 0 : Math.PI;
      this.scene.add(inst.root);
      this.pedPool.push({
        inst, side, laneOffset, z, dir, speed: 1.5 + (i % 4) * 0.32, phase: i * 1.1,
      });
    }

    // 32 reusable particles collapsed into ONE GPU InstancedMesh (32 draw calls -> 1!)
    this.particleInst = new THREE.InstancedMesh(this.particleGeo, this.particleMat, this.particleCount);
    this.particleInst.frustumCulled = false;
    this.particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    _instScale.set(0, 0, 0);
    _instMat4.compose(_instPos.set(0, -50, 0), _instQuat, _instScale);
    for (let i = 0; i < this.particleCount; i++) {
      this.particleInst.setMatrixAt(i, _instMat4);
      this.particleInst.setColorAt(i, _pColorDust);
      this.particlePool.push({
        active: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.35, scale: 1,
      });
    }
    this.particleInst.instanceMatrix.needsUpdate = true;
    if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;
    this.particleInst.visible = false;
    this.scene.add(this.particleInst);

    // Blevarko glass power-up, first-person held glass, projectile, aim arc & blood puddles
    this.glassPowerup = createGlassPowerup();
    this.glassPowerup.group.visible = false;
    this.scene.add(this.glassPowerup.group);

    this.glassHandMesh = createGlassProjectile();
    this.glassHandMesh.visible = false;
    this.scene.add(this.glassHandMesh);

    this.glassProjMesh = createGlassProjectile();
    this.glassProjMesh.visible = false;
    this.scene.add(this.glassProjMesh);

    // 14 slow-mo trajectory dots collapsed into ONE InstancedMesh (14 draw calls -> 1!)
    this.aimDotsInst = new THREE.InstancedMesh(this.aimDotGeo, this.aimDotMat, this.aimDotCount);
    this.aimDotsInst.frustumCulled = false;
    this.aimDotsInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.aimDotsInst.layers.set(1);
    this.aimDotsInst.renderOrder = 1000;
    this.aimDotsInst.visible = false;
    for (let i = 0; i < this.aimDotCount; i++) {
      this.aimDotsInst.setMatrixAt(i, _instMat4);
    }
    this.aimDotsInst.instanceMatrix.needsUpdate = true;
    this.scene.add(this.aimDotsInst);

    this.aimReticle = new THREE.Mesh(this.aimReticleGeo, this.aimReticleMat);
    this.aimReticle.visible = false;
    this.aimReticle.layers.set(1);
    this.aimReticle.renderOrder = 1001;
    this.scene.add(this.aimReticle);

    for (let i = 0; i < 14; i++) {
      const inst = createBloodDrop(this.mats, i);
      inst.group.visible = false;
      this.scene.add(inst.group);
      this.bloodPool.push({ inst, active: false, x: 0, z: 100, phase: i * 0.7 });
    }

    // Ali's lane-indicator glass ambush visuals (ground strip + rails + countdown ring + chevrons + dedicated bottle)
    this.ambushGroup = new THREE.Group();
    this.ambushGroup.visible = false;

    const stripGeo = new THREE.PlaneGeometry(2.15, 8.2);
    this.ambushGeos.push(stripGeo);
    this.ambushStripMat = new THREE.MeshBasicMaterial({
      color: 0xff173b,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.ambushMats.push(this.ambushStripMat);
    const strip = new THREE.Mesh(stripGeo, this.ambushStripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(0, 0.045, -1.8);
    strip.renderOrder = 10;
    this.ambushGroup.add(strip);

    const railGeo = new THREE.PlaneGeometry(0.11, 8.2);
    this.ambushGeos.push(railGeo);
    this.ambushBorderMat = new THREE.MeshBasicMaterial({
      color: 0xffc21a,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    this.ambushMats.push(this.ambushBorderMat);
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, this.ambushBorderMat);
      rail.rotation.x = -Math.PI / 2;
      rail.position.set(sx * 1.07, 0.05, -1.8);
      rail.renderOrder = 11;
      this.ambushGroup.add(rail);
    }

    const ringGeo = new THREE.RingGeometry(0.72, 0.98, 28);
    this.ambushGeos.push(ringGeo);
    this.ambushRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    this.ambushMats.push(this.ambushRingMat);
    this.ambushRing = new THREE.Mesh(ringGeo, this.ambushRingMat);
    this.ambushRing.rotation.x = -Math.PI / 2;
    this.ambushRing.position.set(0, 0.06, 0);
    this.ambushRing.renderOrder = 12;
    this.ambushGroup.add(this.ambushRing);

    // 3 chevron arrows gliding toward Ali along the warned lane (from behind)
    const chevShape = new THREE.Shape();
    chevShape.moveTo(-0.58, 0.25);
    chevShape.lineTo(0, -0.32);
    chevShape.lineTo(0.58, 0.25);
    chevShape.lineTo(0.38, 0.42);
    chevShape.lineTo(0, 0.04);
    chevShape.lineTo(-0.38, 0.42);
    chevShape.closePath();
    const chevGeo = new THREE.ShapeGeometry(chevShape);
    this.ambushGeos.push(chevGeo);
    this.ambushChevMat = new THREE.MeshBasicMaterial({
      color: 0xffd23f,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    this.ambushMats.push(this.ambushChevMat);
    for (let i = 0; i < 3; i++) {
      const chev = new THREE.Mesh(chevGeo, this.ambushChevMat);
      chev.rotation.x = -Math.PI / 2;
      chev.position.set(0, 0.055, -2.5 + i * 1.45);
      chev.renderOrder = 12;
      this.ambushGroup.add(chev);
      this.ambushChevrons.push(chev);
    }
    this.scene.add(this.ambushGroup);

    this.ambushGlassMesh = createGlassProjectile();
    this.ambushGlassMesh.visible = false;
    this.scene.add(this.ambushGlassMesh);
  }

  /**
   * Builds the single reusable, realistic PBR side-attached Medina alley world rig
   * (side opening junction + 132m cobblestone corridor + 5 bolted parkour obstacles + exit boulevard).
   */
  private initAlleyParkourRig(): void {
    this.alleyRig = createAlleyWorldRig(this.mats, this.geos, this.textures.alley);
    this.scene.add(this.alleyRig.root);
  }

  /**
   * Forces GPU upload of all textures and compiles shaders for BOTH normal play
   * (bloom composer) and Blevarko slow-mo noir (grayComposer + layer-1 X-ray Ali).
   */
  private async prewarmScene(nextFrame: () => Promise<void>): Promise<void> {
    // Upload every unique texture attached to scene materials into VRAM up front
    const seen = new Set<THREE.Texture>();
    const toUpload: THREE.Texture[] = [];
    const texKeys = ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap'];
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i] as unknown as Record<string, unknown>;
        if (!m) continue;
        for (let k = 0; k < texKeys.length; k++) {
          const val = m[texKeys[k]];
          if (val && (val as THREE.Texture).isTexture && !seen.has(val as THREE.Texture)) {
            seen.add(val as THREE.Texture);
            toUpload.push(val as THREE.Texture);
          }
        }
      }
    });

    const half = Math.ceil(toUpload.length / 2);
    for (let i = 0; i < toUpload.length; i++) {
      if (i === half && half > 8) {
        await nextFrame();
        if (this.disposed) return;
      }
      this.renderer.initTexture(toUpload[i]);
    }

    // Temporarily reveal every pooled mesh & escape intersection so shaders compile cleanly
    for (let i = 0; i < this.busPool.length; i++) this.busPool[i].inst.group.visible = true;
    for (let i = 0; i < this.obstaclePool.length; i++) this.obstaclePool[i].mesh.visible = true;
    for (let i = 0; i < this.coinPool.length; i++) this.coinPool[i].mesh.visible = true;
    this.particleInst.visible = true;
    for (let i = 0; i < this.bloodPool.length; i++) this.bloodPool[i].inst.group.visible = true;
    this.escapeChunk.visible = true;
    this.glassPowerup.group.visible = true;
    this.glassHandMesh.visible = true;
    this.glassProjMesh.visible = true;
    this.aimReticle.visible = true;
    this.aimDotsInst.visible = true;
    this.ambushGroup.visible = true;
    this.ambushGlassMesh.visible = true;
    if (this.alleyRig) {
      this.alleyRig.root.visible = true;
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);

      // Warm up pure B&W slow-mo composer + layer-1 crimson X-ray Ali overlay pipeline
      if (this.grayComposer) {
        this.aliChar.setXrayMode(true);
        this.setAliOverlayLayer(true);
        this.camera.layers.set(0);
        this.grayComposer.render();
        const prevBg = this.scene.background;
        this.scene.background = null;
        this.renderer.autoClear = false;
        this.renderer.clearDepth();
        this.camera.layers.set(1);
        this.renderer.render(this.scene, this.camera);
        this.camera.layers.set(0);
        this.renderer.autoClear = true;
        this.scene.background = prevBg;
        this.aliChar.setXrayMode(false);
        this.setAliOverlayLayer(false);
      }
    }

    // Restore clean title state
    this.escapeChunk.visible = false;
    this.deactivateAllPooled();
    this.arrangeTitleDiorama();

    // Paint the clean first title frame directly to the hardware backbuffer
    this.camera.layers.set(0);
    this.renderer.render(this.scene, this.camera);
  }

  private deactivateAllPooled(): void {
    for (let i = 0; i < this.busPool.length; i++) {
      this.busPool[i].active = false;
      this.busPool[i].inst.group.visible = false;
    }
    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      o.active = false;
      o.mesh.visible = false;
      this.resetObstacleBreakState(o);
    }
    for (let i = 0; i < this.coinPool.length; i++) {
      this.coinPool[i].active = false;
      this.coinPool[i].mesh.visible = false;
    }
    this.activeParticleCount = 0;
    if (this.particleInst) {
      this.particleInst.visible = false;
      _instScale.set(0, 0, 0);
      _instMat4.compose(_instPos.set(0, -50, 0), _instQuat, _instScale);
      for (let i = 0; i < this.particlePool.length; i++) {
        this.particlePool[i].active = false;
        this.particleInst.setMatrixAt(i, _instMat4);
      }
      this.particleInst.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < this.bloodPool.length; i++) {
      this.bloodPool[i].active = false;
      this.bloodPool[i].inst.group.visible = false;
    }
    if (this.glassPowerup) {
      this.glassPowerupActive = false;
      this.glassPowerup.group.visible = false;
    }
    this.hideGlassVisuals();
    this.resetAmbushState();
    this.resetAlleyState();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    this.contextLost = false;
  };

  private handleVisibilityChange = () => {
    this.tabHidden = document.hidden;
    if (document.hidden) {
      this.audio.suspend();
    } else {
      this.lastTimestamp = performance.now();
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      if (this.phase === 'playing') this.audio.resume();
    }
  };

  private handleResizeDebounced = () => {
    if (this.disposed) return;
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(this.handleResize, 120);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    const portraitBoost = w / h < 0.65 ? 8 : w / h < 0.85 ? 4 : 0;
    this.camera.fov = 60 + portraitBoost;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.applyPixelRatio();
    const pr = this.renderer.getPixelRatio();
    if (this.grayComposer) {
      this.grayComposer.setPixelRatio(pr);
      this.grayComposer.setSize(w, h);
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.audio.unlock();
    const key = e.key.toLowerCase();
    if (key === 'm') { this.toggleMute(); return; }
    if (key === 'p' || key === 'escape') {
      if (this.phase === 'playing') this.pause();
      else if (this.phase === 'paused') this.resume();
      return;
    }
    if (this.phase !== 'playing') {
      if (key === 'enter' || key === ' ') {
        if (this.phase === 'title') this.startGame(this.role);
        else if (this.phase === 'gameover') this.restart();
      }
      return;
    }
    if (this.glassMode === 'aiming') {
      if (key === 'arrowleft' || key === 'a') { e.preventDefault(); this.glassAimX = THREE.MathUtils.clamp(this.glassAimX - 0.14, -1, 1); }
      else if (key === 'arrowright' || key === 'd') { e.preventDefault(); this.glassAimX = THREE.MathUtils.clamp(this.glassAimX + 0.14, -1, 1); }
      else if (key === 'arrowup' || key === 'w') { e.preventDefault(); this.glassPower = THREE.MathUtils.clamp(this.glassPower + 0.1, 0.2, 1); }
      else if (key === 'arrowdown' || key === 's') { e.preventDefault(); this.glassPower = THREE.MathUtils.clamp(this.glassPower - 0.1, 0.2, 1); }
      else if (key === 'enter' || key === ' ') { e.preventDefault(); this.throwGlassProjectile(); }
      return;
    }
    if (this.glassMode !== 'none' || this.blevKillTimer > 0) return;

    if (this.alleyPhase !== 'none' && this.alleyPhase !== 'approach') {
      if (this.alleyPhase === 'parkour') {
        if (key === 'arrowleft' || key === 'a') { e.preventDefault(); this.triggerParkourGesture('wallrun_left'); }
        else if (key === 'arrowright' || key === 'd') { e.preventDefault(); this.triggerParkourGesture('wallrun_right'); }
        else if (key === 'arrowup' || key === 'w' || key === ' ') { e.preventDefault(); this.triggerParkourGesture('vault'); }
        else if (key === 'arrowdown' || key === 's') { e.preventDefault(); this.triggerParkourGesture('slide'); }
      }
      return;
    }

    if (key === 'arrowleft' || key === 'a') { e.preventDefault(); this.queueLaneChange(-1); }
    else if (key === 'arrowright' || key === 'd') { e.preventDefault(); this.queueLaneChange(1); }
    else if (key === 'arrowup' || key === 'w' || key === ' ') { e.preventDefault(); this.queueJump(); }
    else if (key === 'arrowdown' || key === 's') { e.preventDefault(); this.triggerSlide(); }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (this.phase !== 'playing' || this.glassMode !== 'aiming') return;
    e.preventDefault();
    this.dragPointerId = e.pointerId;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.glassDragging = true;
    this.glassPower = 0.62;
    this.glassAimX = 0;
    this.glassAimY = 0.14;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.phase !== 'playing' || this.glassMode !== 'aiming' || !this.glassDragging) return;
    if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    // Direct first-person mobile aiming: drag RIGHT -> aim RIGHT, drag LEFT -> aim LEFT, drag UP -> stronger/further throw
    this.glassAimX = THREE.MathUtils.clamp(dx / 108, -1.0, 1.0);
    this.glassPower = THREE.MathUtils.clamp(0.62 - dy / 185, 0.25, 1.0);
    this.glassAimY = THREE.MathUtils.clamp(0.14 - dy / 230, -0.15, 0.65);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.phase !== 'playing' || !this.glassDragging) return;
    if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
    this.glassDragging = false;
    this.dragPointerId = null;
    if (this.glassMode === 'aiming') {
      this.throwGlassProjectile();
    }
  };

  private handleTouchStart = (e: TouchEvent) => {
    this.audio.unlock();
    if (this.phase !== 'playing' || this.glassMode !== 'none' || this.blevKillTimer > 0 || e.touches.length === 0) return;
    const t = e.touches[0];
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;
    this.touchStartTime = performance.now();
    this.touchHandled = false;
  };

  private handleTouchMove = (e: TouchEvent) => {
    if (this.phase !== 'playing') return;
    if (this.glassMode !== 'none' || this.blevKillTimer > 0) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    if (this.touchHandled || e.touches.length === 0) return;
    const t = e.touches[0];
    const dx = t.clientX - this.touchStartX;
    const dy = t.clientY - this.touchStartY;
    if (Math.hypot(dx, dy) < 26) return;
    this.touchHandled = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (this.alleyPhase === 'parkour') this.triggerParkourGesture(dx > 0 ? 'wallrun_right' : 'wallrun_left');
      else if (this.alleyPhase === 'none' || this.alleyPhase === 'approach') this.queueLaneChange(dx > 0 ? 1 : -1);
    } else if (dy < 0) {
      if (this.alleyPhase === 'parkour') this.triggerParkourGesture('vault');
      else if (this.alleyPhase === 'none' || this.alleyPhase === 'approach') this.queueJump();
    } else {
      if (this.alleyPhase === 'parkour') this.triggerParkourGesture('slide');
      else if (this.alleyPhase === 'none' || this.alleyPhase === 'approach') this.triggerSlide();
    }
  };

  private handleTouchEnd = (e: TouchEvent) => {
    if (this.phase !== 'playing' || this.glassMode !== 'none' || this.blevKillTimer > 0 || this.touchHandled) return;
    const dt = performance.now() - this.touchStartTime;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;
    if (dt < 260 && Math.hypot(dx, dy) >= 20) {
      if (Math.abs(dx) > Math.abs(dy)) {
        if (this.alleyPhase === 'parkour') this.triggerParkourGesture(dx > 0 ? 'wallrun_right' : 'wallrun_left');
        else if (this.alleyPhase === 'none' || this.alleyPhase === 'approach') this.queueLaneChange(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        if (this.alleyPhase === 'parkour') this.triggerParkourGesture('vault');
        else if (this.alleyPhase === 'none' || this.alleyPhase === 'approach') this.queueJump();
      } else {
        if (this.alleyPhase === 'parkour') this.triggerParkourGesture('slide');
        else if (this.alleyPhase === 'none' || this.alleyPhase === 'approach') this.triggerSlide();
      }
    }
  };

  public queueLaneChange(delta: -1 | 1): void {
    if (this.phase !== 'playing') return;
    const desired = this.targetLane + delta;
    if (desired >= 0 && desired <= 2) {
      this.targetLane = desired;
      this.bufferedLaneDelta = 0;
      this.audio.playSwipe();
      this.laneBank = THREE.MathUtils.clamp(this.laneBank + delta * 0.9, -1.2, 1.2);
    } else {
      this.bufferedLaneDelta = delta;
    }
  }

  public queueJump(): void {
    if (this.phase !== 'playing') return;
    this.jumpBufferTimer = 0.16;
    if (this.isGrounded || this.coyoteTimer > 0) this.executeJump();
  }

  private executeJump(): void {
    this.playerVy = 15.8;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.squashY = 1.22;
    this.audio.playJump();
    this.spawnBurst(this.playerX, this.playerY + 0.1, 0, 'dust', 5, 3.0);
  }

  public triggerSlide(): void {
    if (this.phase !== 'playing') return;
    if (!this.isGrounded) this.playerVy = Math.min(this.playerVy, -27);
    this.slideTimer = 0.72;
    this.squashY = 0.78;
    this.audio.playSlide();
    this.spawnBurst(this.playerX, this.groundY + 0.1, 0.25, 'dust', 4, 2.5);
  }

  public selectRole(role: Role): void {
    this.audio.unlock();
    this.role = role;
    this.audio.playMenuClick();
    this.emitHud();
  }

  public playPaperSlide(): void {
    this.audio.unlock();
    this.audio.playPaperSlide();
  }

  public playPaperSelect(): void {
    this.audio.unlock();
    this.audio.playPaperSelect();
  }

  public toggleMute(): boolean {
    const m = this.audio.toggleMute();
    saveMuted(m);
    this.emitHud();
    return m;
  }

  public toggleQuality(): RenderQuality {
    this.quality = this.quality === 'auto' ? 'low' : 'auto';
    saveQuality(this.quality);
    this.applyPixelRatio();
    const pr = this.renderer.getPixelRatio();
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    if (this.grayComposer) {
      this.grayComposer.setPixelRatio(pr);
      this.grayComposer.setSize(w, h);
    }
    this.emitHud();
    return this.quality;
  }

  public toggleFps(): boolean {
    this.showFps = !this.showFps;
    saveShowFps(this.showFps);
    this.fpsFrames = 0;
    this.fpsAccum = 0;
    this.emitHud();
    return this.showFps;
  }

  public setFpsElement(el: HTMLElement | null): void {
    this.fpsEl = el;
    if (el) el.textContent = '-- FPS';
  }

  public startGame(role: Role): void {
    this.audio.unlock();
    this.audio.playSlash();
    this.role = role;
    this.phase = 'playing';
    this.endReason = null;
    this.deathCause = null;
    this.isNewBest = false;
    this.isNewBestCoins = false;

    this.deactivateAllPooled();

    this.targetLane = 1;
    this.bufferedLaneDelta = 0;
    this.playerX = LANES[1];
    this.playerY = 0;
    this.playerVy = 0;
    this.groundY = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.squashY = 1;
    this.laneBank = 0;

    this.baseStartSpeed = role === 'ali' ? 18.8 : 15.8;
    this.maxCruiseSpeed = role === 'ali' ? 33.2 : 27.5;
    this.currentSpeed = this.baseStartSpeed;
    this.stumbleSpeedFactor = 1.0;

    this.score = 0;
    this.flatBonusScore = 0;
    this.runCoins = 0;
    this.distance = 0;
    this.gap = role === 'ali' ? 0.68 : 0.62;
    this.stumbleTimer = 0;
    this.invulnTimer = 0.6;
    this.maxTime = 75;
    this.timeLeft = this.maxTime;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.fallingHoleTimer = 0;
    this.holeCloseProgress = 0;
    this.resetWinEscape();
    this.resetBlevarkoGlassState();
    this.resetAlleyState();

    this.spawnZCursor = -42;
    this.patternIndex = 0;
    this.nextSignSeq = 0;
    this.carPoolCursor = 0;
    this.motoPoolCursor = 0;
    this.triporteurPoolCursor = 0;
    this.lastSafeLane = 1;
    if (role === 'ali') {
      this.spawnCoinLine(1, -18, 5, 2.3, 0.9);
    }
    for (let i = 0; i < 4; i++) this.spawnNextPattern();

    this.aliChar.root.rotation.set(0, 0, 0);
    this.blevarkoChar.root.rotation.set(0, 0, 0);
    this.camLook.set(0, 1.85, -12);
    this.emitHud();
  }

  public restart(): void {
    this.startGame(this.role);
  }

  public pause(): void {
    if (this.phase !== 'playing') return;
    this.audio.playMenuClick();
    this.phase = 'paused';
    this.emitHud();
  }

  public resume(): void {
    if (this.phase !== 'paused') return;
    this.audio.playSlash();
    this.phase = 'playing';
    this.lastTimestamp = performance.now();
    this.emitHud();
  }

  public returnToTitle(): void {
    this.audio.playSlash();
    this.deactivateAllPooled();
    this.phase = 'title';
    this.endReason = null;
    this.deathCause = null;
    this.fallingHoleTimer = 0;
    this.holeCloseProgress = 0;
    this.resetWinEscape();
    this.resetBlevarkoGlassState();
    this.resetAlleyState();
    this.arrangeTitleDiorama();
    this.emitHud();
  }

  private hideGlassVisuals(): void {
    if (this.glassHandMesh) this.glassHandMesh.visible = false;
    if (this.glassProjMesh) this.glassProjMesh.visible = false;
    if (this.aimReticle) this.aimReticle.visible = false;
    if (this.aimDotsInst) this.aimDotsInst.visible = false;
  }

  private setAliOverlayLayer(enabled: boolean): void {
    if (this.aliOverlayActive === enabled || !this.aliChar) return;
    this.aliOverlayActive = enabled;
    const targetLayer = enabled ? 1 : 0;
    this.aliChar.body.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.layers.set(targetLayer);
      }
    });
  }

  private resetBlevarkoGlassState(): void {
    this.aliHealth = ALI_MAX_HEALTH;
    this.glassMode = 'none';
    this.glassTimer = 0;
    this.glassPower = 0.62;
    this.thrownGlassPower = 0.62;
    this.glassAimX = 0;
    this.glassAimY = 0.14;
    this.glassDragging = false;
    this.glassLocked = false;
    this.dragPointerId = null;
    this.glassSpawnDist = 66;
    this.glassPowerupActive = false;
    if (this.glassPowerup) this.glassPowerup.group.visible = false;
    this.grayscaleBlend = 0;
    this.hitFlash = 0;
    this.bloodCollected = 0;
    this.blevKillTimer = 0;
    this.aliAiLane = 1;
    this.aliAiY = 0;
    this.aliAiVy = 0;
    this.aliAiSlideTimer = 0;
    this.aliAiBank = 0;
    this.aliAiEvalAccum = 0;
    this.aliChar?.setXrayMode(false);
    this.setAliOverlayLayer(false);
    if (this.blevarkoChar) this.blevarkoChar.root.visible = true;
    _skyCurrent.copy(_skyWarm);
    this.scene.background = _skyCurrent;
    if (this.scene.fog) (this.scene.fog as THREE.Fog).color.copy(_skyCurrent);
    if (this.grayGradePass) this.grayGradePass.uniforms.uGrayscale.value = 0;
    this.hideGlassVisuals();
  }

  private resetAmbushState(): void {
    this.ambushState = 'idle';
    this.ambushCooldown = 3.0 + Math.random() * 1.4;
    this.ambushTimer = 0;
    this.ambushFlightT = 0;
    this.ambushThrowAnimTimer = 0;
    if (this.ambushGroup) this.ambushGroup.visible = false;
    if (this.ambushGlassMesh) this.ambushGlassMesh.visible = false;
  }

  /**
   * Returns true if `lane` has NO hard tall blocker or open manhole across the
   * imminent 1.5s arrival window so Ali can safely dodge into it.
   */
  private isLaneSafeForAmbush(lane: number): boolean {
    const reachZ = -Math.max(22, this.currentSpeed * 1.45);
    for (let i = 0; i < this.busPool.length; i++) {
      const b = this.busPool[i];
      if (!b.active || b.lane !== lane || b.inst.hasRamp) continue;
      if (b.z <= 5.5 && b.z >= reachZ - BUS_LENGTH * 0.5) return false;
      if (b.speed > 0 && b.z < 0 && -b.z < (this.currentSpeed + b.speed) * 1.5) return false;
    }
    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      if (!o.active || o.broken || o.lane !== lane) continue;
      const isBlocking =
        o.type === 'car' ||
        o.type === 'triporteur' ||
        o.type === 'dumpster' ||
        o.type === 'market_stall' ||
        o.type === 'open_manhole';
      if (!isBlocking) continue;
      if (o.z <= 3.0 && o.z >= reachZ) return false;
      if (o.speed > 0 && o.z < 0 && -o.z < (this.currentSpeed + o.speed) * 1.4) return false;
    }
    return true;
  }

  /**
   * Picks a lane to warn with the 0.9s glass ambush while strictly guaranteeing
   * an adjacent safe escape lane for Ali. Returns -1 to wait if traffic is tight.
   */
  private pickAmbushLane(): number {
    const safe0 = this.isLaneSafeForAmbush(0);
    const safe1 = this.isLaneSafeForAmbush(1);
    const safe2 = this.isLaneSafeForAmbush(2);
    const safe = [safe0, safe1, safe2];
    const safeCount = (safe0 ? 1 : 0) + (safe1 ? 1 : 0) + (safe2 ? 1 : 0);
    // Need at least 1 completely safe escape lane besides the warned one
    if (safeCount === 0) return -1;

    const pLane = this.getLogicalLane();
    const hasAdjacentSafeFromPlayer = (warned: number): boolean => {
      if (warned !== pLane && safe[pLane]) return true;
      for (let d = -1; d <= 1; d += 2) {
        const adj = pLane + d;
        if (adj >= 0 && adj <= 2 && adj !== warned && safe[adj]) return true;
      }
      return false;
    };

    // First choice: target Ali's current lane when an adjacent escape lane is completely clear
    if (hasAdjacentSafeFromPlayer(pLane)) return pLane;

    // Fallback: pick another lane that leaves Ali with a clear adjacent lane
    shuffleLanes(_shufLanes);
    for (let i = 0; i < 3; i++) {
      const candidate = _shufLanes[i];
      if (hasAdjacentSafeFromPlayer(candidate)) return candidate;
    }
    return -1;
  }

  private updateAliGlassAmbush(dt: number): void {
    if (this.ambushThrowAnimTimer > 0) {
      this.ambushThrowAnimTimer = Math.max(0, this.ambushThrowAnimTimer - dt);
    }

    if (this.role !== 'ali' || this.escapePlaced || this.fallingHoleTimer > 0 || this.winEscapeActive) {
      if (this.ambushState !== 'idle') this.resetAmbushState();
      return;
    }

    if (this.ambushState === 'idle') {
      this.ambushCooldown -= dt;
      if (this.ambushCooldown <= 0) {
        const lane = this.pickAmbushLane();
        if (lane >= 0) {
          this.ambushLane = lane;
          this.ambushState = 'warning';
          this.ambushTimer = this.ambushWarningDuration;
          this.ambushGroup.position.set(LANES[lane], 0, 0);
          this.ambushGroup.visible = true;
          this.ambushGlassMesh.visible = false;
          this.audio.playAmbushWarn();
        } else {
          // Traffic too tight right now — retry quickly so gameplay stays 100% fair
          this.ambushCooldown = 0.5;
        }
      }
      return;
    }

    if (this.ambushState === 'warning') {
      this.ambushTimer -= dt;
      const p = THREE.MathUtils.clamp(1 - this.ambushTimer / this.ambushWarningDuration, 0, 1);
      const laneX = LANES[this.ambushLane];
      this.ambushGroup.position.set(laneX, 0, 0);

      // Escalating high-contrast flash + shrinking countdown ring
      const flashRate = THREE.MathUtils.lerp(12, 34, p);
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * flashRate);
      this.ambushStripMat.opacity = THREE.MathUtils.lerp(0.24, 0.56, p) * (0.72 + 0.28 * pulse);
      this.ambushBorderMat.opacity = 0.65 + 0.35 * pulse;
      this.ambushBorderMat.color.setHex(p > 0.65 && pulse > 0.5 ? 0xffffff : 0xffc21a);

      const ringScale = THREE.MathUtils.lerp(1.75, 0.55, p);
      this.ambushRing.scale.setScalar(ringScale);
      this.ambushRingMat.opacity = THREE.MathUtils.lerp(0.55, 1.0, p);
      this.ambushRingMat.color.setHex(p > 0.72 ? 0xff2e4d : 0xffffff);

      // Chevrons stream forward from behind toward Ali's position
      for (let i = 0; i < this.ambushChevrons.length; i++) {
        const phase = (this.elapsed * (3.2 + p * 3.5) + i / 3) % 1;
        const cz = THREE.MathUtils.lerp(1.9, -4.4, phase);
        this.ambushChevrons[i].position.z = cz;
        const fade = Math.sin(phase * Math.PI);
        this.ambushChevrons[i].scale.setScalar(0.85 + fade * 0.25);
      }

      if (this.ambushTimer <= 0) {
        this.ambushState = 'flying';
        this.ambushFlightT = 0;
        this.ambushStartZ = Math.max(4.8, this.blevarkoChar.root.position.z - 0.2);
        this.ambushEndZ = -1.6;
        this.ambushThrowAnimTimer = 0.32;
        this.ambushGlassMesh.visible = true;
        this.ambushGlassMesh.position.set(laneX, 1.45, this.ambushStartZ);
        this.ambushGlassMesh.rotation.set(0.3, 0, 0.2);
        this.audio.playGlassThrow();
      }
      return;
    }

    // flying state: spinning bottle hurtles straight down the warned lane from behind
    const prevT = this.ambushFlightT;
    this.ambushFlightT += dt;
    const u = Math.min(1, this.ambushFlightT / this.ambushFlightDuration);
    const laneX = LANES[this.ambushLane];
    const gz = THREE.MathUtils.lerp(this.ambushStartZ, this.ambushEndZ, u);
    const gy = 1.42 + Math.sin(u * Math.PI) * 0.52 - u * 0.32;
    this.ambushGlassMesh.position.set(laneX, gy, gz);
    this.ambushGlassMesh.rotation.x -= dt * 18;
    this.ambushGlassMesh.rotation.z += dt * 11;

    // Fade warning strip smoothly during flight
    this.ambushStripMat.opacity = Math.max(0, 0.5 * (1 - u));
    this.ambushBorderMat.opacity = Math.max(0, 0.85 * (1 - u));
    this.ambushRingMat.opacity = Math.max(0, 0.9 * (1 - u));

    // Check swept crossing at Ali's z=0 plane (avoid by switching lanes OR jumping very high!)
    const prevZ = THREE.MathUtils.lerp(
      this.ambushStartZ,
      this.ambushEndZ,
      Math.min(1, prevT / this.ambushFlightDuration),
    );
    if (
      prevZ >= -0.55 &&
      gz <= 0.7 &&
      Math.abs(this.playerX - laneX) < 1.02 &&
      this.playerY < 2.15 &&
      this.invulnTimer <= 0
    ) {
      this.audio.playGlassShatter();
      this.spawnBurst(this.playerX, this.playerY + 1.15, 0, 'glass', 14, 5.6);
      this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 'red', 14, 5.4);
      this.hitFlash = 1.0;
      this.shakeIntensity = 0.85;
      this.resetAmbushState();
      this.triggerGameOver('captured', 'glass_ambush');
      return;
    }

    if (u >= 1) {
      // Missed Ali — shatter dramatically on the asphalt ahead!
      this.audio.playGlassShatter();
      this.spawnBurst(laneX, 0.35, this.ambushEndZ, 'glass', 10, 4.4);
      this.ambushGroup.visible = false;
      this.ambushGlassMesh.visible = false;
      this.ambushState = 'idle';
      const difficulty = Math.min(1, this.distance / 1100);
      this.ambushCooldown = THREE.MathUtils.lerp(3.5, 2.35, difficulty) + Math.random() * 1.4;
    }
  }

  private demolishActiveGlass(withShatterEffect: boolean): void {
    const hadGlass = this.glassMode !== 'none' || this.glassPowerupActive;
    const burstPos = this.glassMode === 'flying'
      ? this.projPos
      : this.blevarkoChar.root.position;
    if (withShatterEffect && hadGlass) {
      this.audio.playGlassShatter();
      this.spawnBurst(burstPos.x, Math.max(1.0, burstPos.y + 1.1), burstPos.z - 0.5, 'glass', 16, 5.4);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
    }
    this.glassPowerupActive = false;
    this.glassPowerup.group.visible = false;
    this.glassMode = 'none';
    this.glassTimer = 0;
    this.glassDragging = false;
    this.glassLocked = false;
    this.dragPointerId = null;
    this.grayscaleBlend = 0;
    if (this.grayGradePass) {
      this.grayGradePass.uniforms.uGrayscale.value = 0;
    }
    this.aliChar.setXrayMode(false);
    this.setAliOverlayLayer(false);
    this.blevarkoChar.root.visible = true;
    this.hideGlassVisuals();
    this.glassSpawnDist = Math.max(this.glassSpawnDist, this.distance + 95);
    this.emitHud();
  }

  private enterGlassAimMode(): void {
    // Never enter slow-mo aiming inside or right at the entrance of an alley transition — shatter cleanly instead!
    if (
      this.alleyPhase === 'enter' ||
      this.alleyPhase === 'parkour' ||
      this.alleyPhase === 'exit' ||
      (this.alleyPhase === 'approach' && this.alleyRig.root.position.z > -16)
    ) {
      this.demolishActiveGlass(true);
      return;
    }
    this.glassPowerupActive = false;
    this.glassPowerup.group.visible = false;
    this.glassMode = 'aiming';
    this.glassTimer = this.glassMaxTimer;
    this.glassPower = 0.62;
    this.glassAimX = 0;
    this.glassAimY = 0.14;
    this.glassDragging = false;
    this.glassLocked = false;
    this.dragPointerId = null;
    this.slideTimer = 0;
    this.invulnTimer = 1.5;
    this.audio.playGlassPickup();
    this.spawnBurst(this.glassPowerupX, 1.15, this.glassPowerupZ, 'glass', 10, 4.8);
    // Guarantee Ali stays at a thrilling readable distance straight ahead!
    this.gap = THREE.MathUtils.clamp(this.gap, 0.34, 0.68);
    this.aliChar.setXrayMode(true);
    this.setAliOverlayLayer(true);
    this.blevarkoChar.root.visible = false;
    this.glassHandMesh.visible = true;
    this.glassProjMesh.visible = false;
    this.emitHud();
  }

  private exitGlassMode(): void {
    this.glassMode = 'none';
    this.glassTimer = 0;
    this.glassDragging = false;
    this.glassLocked = false;
    this.dragPointerId = null;
    this.aliChar.setXrayMode(false);
    this.setAliOverlayLayer(false);
    this.blevarkoChar.root.visible = true;
    this.hideGlassVisuals();
    this.glassSpawnDist = this.distance + 115 + Math.random() * 50;
    this.invulnTimer = Math.max(this.invulnTimer, 0.9);
    this.emitHud();
  }

  private computeGlassLaunch(outOrigin: THREE.Vector3, outVel: THREE.Vector3): void {
    outOrigin.set(this.playerX + 0.34, this.playerY + 1.44, -0.65);
    const aliZ = this.aliChar.root.position.z;
    const distZ = Math.max(5.0, -aliZ);
    const p = THREE.MathUtils.clamp(this.glassPower, 0.25, 1.0);
    const speed = THREE.MathUtils.lerp(15.0, 35.5, p);
    const horizSpread = Math.max(3.8, distZ * 0.48);

    // Pure manual aiming — ZERO magnetic aim assist or auto-snapping!
    const targetX = this.playerX + this.glassAimX * horizSpread;
    const targetY = 0.96 + this.glassAimY * 1.35;

    const flightT = THREE.MathUtils.clamp(distZ / speed, 0.22, 1.15);
    outVel.set(
      (targetX - outOrigin.x) / flightT,
      (targetY - outOrigin.y + 0.5 * this.glassGravity * flightT * flightT) / flightT,
      -speed,
    );
  }

  private updateAimPowerColor(): void {
    const pNorm = THREE.MathUtils.clamp((this.glassPower - 0.25) / 0.75, 0, 1);
    if (pNorm < 0.5) {
      _aimPowerColor.copy(_powerLowColor).lerp(_powerMidColor, pNorm * 2);
    } else {
      _aimPowerColor.copy(_powerMidColor).lerp(_powerHighColor, (pNorm - 0.5) * 2);
    }
    this.aimDotMat.color.copy(_aimPowerColor);
    this.aimReticleMat.color.copy(_aimPowerColor);
  }

  private throwGlassProjectile(): void {
    if (this.glassMode !== 'aiming') return;
    this.thrownGlassPower = THREE.MathUtils.clamp(this.glassPower, 0.25, 1.0);
    this.computeGlassLaunch(this.projPos, this.projVel);
    this.projPrevPos.copy(this.projPos);
    this.glassMode = 'flying';
    this.glassDragging = false;
    this.dragPointerId = null;
    this.glassTrailAccum = 0;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.14 + this.thrownGlassPower * 0.16);
    this.glassHandMesh.visible = false;
    this.aimReticle.visible = false;
    this.aimDotsInst.visible = false;
    this.glassProjMesh.position.copy(this.projPos);
    this.glassProjMesh.visible = true;
    this.audio.playGlassThrow();
    this.emitHud();
  }

  private spawnBloodDropsFromAli(aliX: number, aliZ: number, powerNorm: number): void {
    // Stronger throws knock more blood puddles onto the road strictly behind Ali's path
    const dropCount = 3 + Math.round(powerNorm * 3); // 3 to 6 puddles
    const startLane = aliX < -1.35 ? 0 : aliX > 1.35 ? 2 : 1;
    let spawned = 0;
    for (let i = 0; i < this.bloodPool.length && spawned < dropCount; i++) {
      const b = this.bloodPool[i];
      if (!b.active) {
        const laneShift = spawned === 0 ? 0 : spawned % 2 === 1 ? (startLane === 2 ? -1 : 1) : 0;
        const laneIdx = THREE.MathUtils.clamp(startLane + laneShift, 0, 2);
        const bx = spawned === 0 ? aliX : LANES[laneIdx];
        const bz = aliZ - spawned * 5.2;
        b.active = true;
        b.x = bx;
        b.z = bz;
        b.inst.group.position.set(bx, 0, bz);
        b.inst.group.visible = true;
        spawned++;
      }
    }
  }

  private trySpawnGlassPowerup(): void {
    if (this.role !== 'blevarko' || this.glassPowerupActive || this.glassMode !== 'none') return;
    if (this.alleyPhase !== 'none') return;
    if (this.distance < this.glassSpawnDist) return;

    const targetZ = -78;
    shuffleLanes(_shufLanes);
    for (let k = 0; k < 3; k++) {
      const lane = _shufLanes[k];
      if (this.resolveCoinY(lane, 1.0, targetZ) !== null && !this.isLaneBlockedInWorld(lane, targetZ)) {
        this.glassPowerupActive = true;
        this.glassPowerupLane = lane;
        this.glassPowerupX = LANES[lane];
        this.glassPowerupZ = targetZ;
        this.glassPowerup.group.position.set(this.glassPowerupX, 0, targetZ);
        this.glassPowerup.group.visible = true;
        return;
      }
    }
    // Retry shortly if all lanes were busy
    this.glassSpawnDist = this.distance + 18;
  }

  /**
   * Obstacle-aware Ali pathfinding when playing as Blevarko:
   * reads buses, cars, triporteurs, dumpsters, stalls, low hurdles, holes,
   * off-center bikes & overhead arches ahead, smoothly weaves lanes, jumps low props,
   * and slides under arches!
   */
  private updateRivalAliAI(dt: number, leadZ: number, isGlassActive: boolean): void {
    const aliRoot = this.aliChar.root;
    const aliX = aliRoot.position.x;
    const aliZ = THREE.MathUtils.damp(aliRoot.position.z, leadZ, 4.5, dt);
    aliRoot.position.z = aliZ;

    this.aliAiEvalAccum += dt;
    if (this.aliAiEvalAccum >= 0.06) {
      this.aliAiEvalAccum = 0;
      _aliLaneCost[0] = 0;
      _aliLaneCost[1] = 0;
      _aliLaneCost[2] = 0;
      _aliMustJump[0] = false;
      _aliMustJump[1] = false;
      _aliMustJump[2] = false;
      _aliMustSlide[0] = false;
      _aliMustSlide[1] = false;
      _aliMustSlide[2] = false;

      // Subtle dynamic sway preference so Ali feels alive even on open straightaways
      const wander = Math.sin(this.elapsed * 0.55) * 1.1;
      _aliLaneCost[0] += Math.max(0, wander) * 3.5;
      _aliLaneCost[2] += Math.max(0, -wander) * 3.5;
      // Small stickiness bonus to avoid twitchy rapid zig-zags
      _aliLaneCost[this.aliAiLane] -= 5.5;

      // Scan active buses (hard tall blockers — always switch lanes around them)
      for (let i = 0; i < this.busPool.length; i++) {
        const b = this.busPool[i];
        if (!b.active) continue;
        const frontZ = b.z + BUS_LENGTH * 0.5 + (b.inst.hasRamp ? RAMP_LENGTH : 0);
        const backZ = b.z - BUS_LENGTH * 0.5;
        if (backZ > aliZ + 1.4 || frontZ < aliZ - 26) continue;
        const distAhead = Math.max(0, aliZ - frontZ);
        if (distAhead < 24) {
          const penalty = distAhead < 8.5 ? 1200 : 120 + (24 - distAhead) * 18;
          _aliLaneCost[b.lane] += penalty;
        }
      }

      // Scan active street obstacles (using exact mesh X for off-center bikes!)
      for (let i = 0; i < this.obstaclePool.length; i++) {
        const o = this.obstaclePool[i];
        if (!o.active || o.broken) continue;
        const hb = OBSTACLE_HITBOXES[o.type];
        const frontZ = o.z + hb.halfD;
        const backZ = o.z - hb.halfD;
        if (backZ > aliZ + 1.0 || frontZ < aliZ - 24) continue;
        const distAhead = Math.max(0, aliZ - frontZ);

        // Determine nearest lane(s) overlapped by this prop
        const ox = o.mesh.position.x;
        const lane = o.lane;

        if (
          o.type === 'car' ||
          o.type === 'triporteur' ||
          o.type === 'dumpster' ||
          o.type === 'market_stall'
        ) {
          const penalty = distAhead < 7.5 ? 950 : 95 + (24 - distAhead) * 14;
          _aliLaneCost[lane] += penalty;
        } else if (o.type === 'overhead_arch' || o.type === 'stop_sign') {
          _aliLaneCost[lane] += 14 + (24 - distAhead) * 0.6;
          if (distAhead < 5.6 && Math.abs(ox - aliX) < hb.halfW + 0.65) {
            _aliMustSlide[lane] = true;
          }
        } else {
          // Jumpable low obstacles & holes: open_manhole, barricade, bollard, concrete_barrier, handcart, moto
          _aliLaneCost[lane] += 24 + (24 - distAhead) * 1.4;
          if (distAhead < 6.4 && Math.abs(ox - aliX) < hb.halfW + 0.72) {
            _aliMustJump[lane] = true;
          }
        }
      }

      // Pick lowest-cost reachable lane (if switching 2 lanes away, step cleanly through middle)
      let bestLane = this.aliAiLane;
      let bestCost = _aliLaneCost[bestLane];
      for (let l = 0; l < 3; l++) {
        if (_aliLaneCost[l] < bestCost) {
          bestCost = _aliLaneCost[l];
          bestLane = l;
        }
      }
      this.aliAiLane = bestLane;

      // Athletic jump / slide reaction if facing a hazard inside Ali's current X corridor
      const curLane = aliX < -1.35 ? 0 : aliX > 1.35 ? 2 : 1;
      if (_aliMustJump[curLane] && this.aliAiY <= 0.05 && this.aliAiSlideTimer <= 0 && !isGlassActive) {
        this.aliAiVy = 11.4;
      } else if (_aliMustSlide[curLane] && this.aliAiY <= 0.05 && !isGlassActive) {
        this.aliAiSlideTimer = 0.58;
      }
    }

    // Early Ali alley turn! When Ali reaches the approaching side opening ahead of Blevarko,
    // Ali curves physically into the alley FIRST so Blevarko visibly chases him around the corner!
    if (this.alleyPhase === 'approach' && this.alleySide !== 0) {
      const side = this.alleySide as -1 | 1;
      const intZ = this.alleyRig.root.position.z;
      if (!this.alleyAliTurnStarted && intZ >= aliRoot.position.z - 2.4) {
        this.alleyAliTurnStarted = true;
        this.alleyAliTurnT = 0;
        this.alleyAliTurnStartX = aliRoot.position.x;
        this.alleyAliTurnStartZ = aliRoot.position.z;
        this.alleyPrevAliYaw = 0;
      }
      if (this.alleyAliTurnStarted) {
        this.alleyAliTurnT += dt;
        const u = Math.min(1, this.alleyAliTurnT / this.alleyAliTurnDur);
        const ease = u * u * (3 - 2 * u);
        const extraU = Math.max(0, this.alleyAliTurnT - this.alleyAliTurnDur) * this.currentSpeed * 0.95;
        const aliEnd = alleyToLocal(side, 16.5, 0);
        const a0x = this.alleyAliTurnStartX;
        const a0z = this.alleyAliTurnStartZ;
        const a1x = side * Math.max(Math.abs(a0x) + 1.2, ROAD_WIDTH / 2 + 1.2);
        const a1z = intZ;
        const omt = 1 - ease;
        let ax: number;
        let az: number;
        let aTargetYaw: number;
        if (u < 1) {
          ax = omt * omt * a0x + 2 * omt * ease * a1x + ease * ease * aliEnd.x;
          az = omt * omt * a0z + 2 * omt * ease * a1z + ease * ease * (intZ + aliEnd.z);
          const atx = 2 * omt * (a1x - a0x) + 2 * ease * (aliEnd.x - a1x);
          const atz = 2 * omt * (a1z - a0z) + 2 * ease * (intZ + aliEnd.z - a1z);
          aTargetYaw = Math.atan2(-atx, -atz);
          this.alleyAliU = 16.5 * ease;
        } else {
          this.alleyAliU = 16.5 + extraU;
          const ap = alleyToLocal(side, this.alleyAliU, 0);
          ax = ap.x;
          az = intZ + ap.z;
          aTargetYaw = -side * (Math.PI / 2);
        }
        const aYaw = THREE.MathUtils.damp(this.alleyPrevAliYaw, aTargetYaw, 10.5, dt);
        const aBank = THREE.MathUtils.clamp(((aYaw - this.alleyPrevAliYaw) / Math.max(0.001, dt)) * 0.14, -0.36, 0.36);
        this.alleyPrevAliYaw = aYaw;
        aliRoot.position.set(ax, 0, az);
        aliRoot.rotation.set(0, aYaw, aBank);
        this.aliChar.shadow.position.y = 0.025;
        this.aliChar.shadow.scale.set(1.25, 1, 1.35);
        this.aliChar.animate({
          time: this.elapsed + 0.35,
          dt,
          runSpeed: 1.24,
          isGrounded: true,
          isSliding: false,
          isStumbled: false,
          vy: 0,
          laneBank: THREE.MathUtils.clamp(-aBank * 2.4, -1, 1),
          squashY: 1,
          panicLook: true,
        });
        return;
      }
    }

    // Smooth lateral steering & lean banking (bias toward approaching alley mouth so Ali visibly ducks in!)
    const alleyBias =
      this.alleyPhase === 'approach' && this.alleyRig.root.position.z > -46
        ? (this.alleySide || 1) * 2.2
        : null;
    const targetX = alleyBias ?? LANES[this.aliAiLane];
    const nextX = THREE.MathUtils.damp(aliX, targetX, isGlassActive ? 1.8 : alleyBias !== null ? 5.2 : 7.5, dt);
    const vx = (nextX - aliX) / Math.max(0.0001, dt);
    this.aliAiBank = THREE.MathUtils.damp(this.aliAiBank, THREE.MathUtils.clamp(-vx * 0.055, -0.42, 0.42), 11, dt);
    aliRoot.position.x = nextX;

    // Jump gravity & slide timer
    if (this.aliAiSlideTimer > 0) this.aliAiSlideTimer = Math.max(0, this.aliAiSlideTimer - dt);
    if (this.aliAiY > 0 || this.aliAiVy > 0) {
      this.aliAiVy -= 29.5 * dt;
      this.aliAiY += this.aliAiVy * dt;
      if (this.aliAiY <= 0) {
        this.aliAiY = 0;
        this.aliAiVy = 0;
      }
    }
    aliRoot.position.y = this.aliAiY;

    // Grounded contact shadow scaled with Ali's jump height
    const shScale = THREE.MathUtils.clamp(1 - this.aliAiY * 0.14, 0.42, 1);
    this.aliChar.shadow.position.y = 0.025 - this.aliAiY;
    this.aliChar.shadow.scale.set(1.25 * shScale, 1, 1.35 * shScale);

    this.aliChar.animate({
      time: this.elapsed + 0.35,
      dt,
      runSpeed: isGlassActive ? 0.38 : 1.12,
      isGrounded: this.aliAiY <= 0.05,
      isSliding: this.aliAiSlideTimer > 0,
      isStumbled: false,
      vy: this.aliAiVy,
      laneBank: this.aliAiBank,
      squashY: 1,
      panicLook: !isGlassActive,
    });
  }

  private resetAlleyState(): void {
    this.alleyPhase = 'none';
    this.alleySide = 0;
    this.alleyTimer = 0;
    this.nextAlleyDist = 105;
    this.alleyRunU = 0;
    this.alleyAliU = 0;
    this.alleyActiveSlotIdx = -1;
    this.alleyBeatIndex = 0;
    this.alleyStrikes = 0;
    this.alleyMisses = 0;
    this.alleyMoveKind = 'none';
    this.alleyMoveTimer = 0;
    this.aliAlleyMoveKind = 'none';
    this.aliAlleyMoveTimer = 0;
    this.alleyPlayerLat = 0;
    this.alleyPlayerY = 0;
    this.alleyAliLat = 0;
    this.alleyAliY = 0;
    this.alleyCuePlayed = false;
    this.alleyAliTurnStarted = false;
    this.alleyAliTurnT = 0;
    this.parkourAction = null;
    this.parkourWindowPct = 0;
    this.parkourResult = 'none';
    this.parkourResultTimer = 0;
    this.parkourStreak = 0;
    if (this.swappedAlleyChunk) {
      this.swappedAlleyChunk.visible = true;
      this.swappedAlleyChunk = null;
    }
    if (this.alleyRig) {
      this.alleyRig.root.visible = false;
      this.alleyRig.root.position.set(0, 0, -200);
    }
    for (let i = 0; i < this.chunks.length; i++) {
      if (this.chunks[i] !== this.swappedChunk) this.chunks[i].visible = true;
    }
    if (this.aliChar) this.aliChar.root.rotation.set(0, 0, 0);
    if (this.blevarkoChar) this.blevarkoChar.root.rotation.set(0, 0, 0);
  }

  /**
   * Physically attaches the realistic Medina alley corridor to the LEFT (-1) or RIGHT (+1)
   * side of the main road on the horizon, with all 5 parkour obstacles bolted in place.
   */
  private placeAlleyOnHorizon(): void {
    let furthestChunk: THREE.Group | null = null;
    let furthestZ = Infinity;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      if (c === this.swappedChunk) continue;
      if (c.position.z < furthestZ) {
        furthestZ = c.position.z;
        furthestChunk = c;
      }
    }
    if (!furthestChunk) return;

    const nextSide: -1 | 1 = this.alleySide === 1 ? -1 : this.alleySide === -1 ? 1 : Math.random() < 0.5 ? -1 : 1;
    this.alleySide = nextSide;
    this.alleyPhase = 'approach';
    this.alleyCuePlayed = false;
    this.alleyAliTurnStarted = false;
    this.alleyAliTurnT = 0;
    this.alleyStrikes = 0;
    this.alleyMisses = 0;
    this.alleyBeatIndex = 0;
    this.parkourStreak = 0;
    this.parkourAction = null;
    this.parkourWindowPct = 0;
    this.parkourResult = 'none';
    this.parkourResultTimer = 0;

    // Build a punishing 5-obstacle parkour sequence with forced quick transitions!
    const comboTemplates: ParkourAction[][] = [
      ['vault', 'slide', 'wallrun_left', 'wallrun_right', 'vault'],
      ['wallrun_right', 'slide', 'vault', 'wallrun_left', 'slide'],
      ['slide', 'vault', 'wallrun_right', 'slide', 'wallrun_left'],
      ['wallrun_left', 'vault', 'slide', 'wallrun_right', 'vault'],
    ];
    const seq = comboTemplates[Math.floor(Math.random() * comboTemplates.length)];
    this.alleyBeatsTotal = seq.length;
    this.alleyRig.setSide(nextSide);
    this.alleyRig.configureObstacles(seq);

    if (this.swappedAlleyChunk) this.swappedAlleyChunk.visible = true;
    this.swappedAlleyChunk = furthestChunk;
    furthestChunk.visible = false;
    this.alleyRig.root.position.set(0, 0, furthestChunk.position.z);
    this.alleyRig.root.visible = true;

    // Clear only vehicles/obstacles overlapping PAST the alley junction mouth so main-road play stays live right up to the turn!
    const clearFrontZ = this.alleyRig.root.position.z + 18;
    for (let i = 0; i < this.busPool.length; i++) {
      const b = this.busPool[i];
      if (b.active && b.z < clearFrontZ) {
        b.active = false;
        b.inst.group.visible = false;
      }
    }
    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      if (o.active && o.z < clearFrontZ) {
        o.active = false;
        o.mesh.visible = false;
        this.resetObstacleBreakState(o);
      }
    }
    if (this.glassPowerupActive && this.glassPowerup.group.position.z < clearFrontZ) {
      this.glassPowerupActive = false;
      this.glassPowerup.group.visible = false;
    }
    this.emitHud();
  }

  private beginAlleyTurn(): void {
    // Demolish any active glass slow-mo / aim / flying bottle cleanly so zero noir/X-ray glitches persist!
    if (this.glassMode !== 'none' || this.glassPowerupActive) {
      this.demolishActiveGlass(this.glassMode !== 'none');
    }

    this.alleyPhase = 'enter';
    this.alleyTimer = 0;
    this.alleyEnterStartX = this.playerX;
    this.alleyEnterStartZ = 0;
    if (!this.alleyAliTurnStarted) {
      this.alleyAliTurnStarted = true;
      this.alleyAliTurnT = 0;
      this.alleyAliTurnStartX = this.aliChar.root.position.x;
      this.alleyAliTurnStartZ = this.aliChar.root.position.z;
      this.alleyPrevAliYaw = 0;
    }
    this.alleyEnterAliStartX = this.alleyAliTurnStartX;
    this.alleyEnterAliStartZ = this.alleyAliTurnStartZ;
    this.alleyPrevBlevYaw = 0;
    this.alleyMoveKind = 'none';
    this.alleyMoveTimer = 0;
    this.aliAlleyMoveKind = 'none';
    this.aliAlleyMoveTimer = 0;
    this.alleyPlayerLat = 0;
    this.alleyPlayerY = 0;
    this.alleyAliLat = 0;
    this.alleyAliY = 0;
    this.slideTimer = 0;
    this.isGrounded = true;
    this.playerVy = 0;
    this.playerY = 0;
    this.invulnTimer = 999;
    this.stumbleTimer = 0;

    // Safely hide any stray road traffic behind the alley mouth before curving into the side street
    for (let i = 0; i < this.busPool.length; i++) {
      this.busPool[i].active = false;
      this.busPool[i].inst.group.visible = false;
    }
    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      o.active = false;
      o.mesh.visible = false;
      this.resetObstacleBreakState(o);
    }
    for (let i = 0; i < this.coinPool.length; i++) {
      this.coinPool[i].active = false;
      this.coinPool[i].mesh.visible = false;
    }
    for (let i = 0; i < this.bloodPool.length; i++) {
      this.bloodPool[i].active = false;
      this.bloodPool[i].inst.group.visible = false;
    }

    if (!this.alleyCuePlayed) {
      this.alleyCuePlayed = true;
      this.audio.playAlleyCue();
    }
    this.emitHud();
  }

  public triggerParkourGesture(action: ParkourAction): void {
    if (this.phase !== 'playing' || this.alleyPhase !== 'parkour') return;
    if (this.alleyActiveSlotIdx < 0) return;
    const slot = this.alleyRig.obsSlots[this.alleyActiveSlotIdx];
    if (!slot || slot.resolved) return;

    const dist = slot.u - this.alleyRunU;
    if (dist > 19.5 || dist < 0.2) return;

    slot.resolved = true;
    this.parkourAction = null;
    this.parkourWindowPct = 0;
    this.alleyBeatIndex += 1;

    if (action === slot.activeKind) {
      this.parkourStreak += 1;
      this.parkourResult = 'hit';
      this.parkourResultTimer = 0.65;
      this.alleyMoveKind = action;
      this.alleyMoveDur = 0.52;
      this.alleyMoveTimer = this.alleyMoveDur;
      this.flatBonusScore += 250 + this.parkourStreak * 60;
      this.gap = Math.max(0.18, this.gap - 0.035);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
      this.audio.playParkourMove(this.parkourStreak);
      const bp = this.blevarkoChar.root.position;
      this.spawnBurst(bp.x, bp.y + 1.1, bp.z, 'gold', 12, 4.8);
    } else {
      this.failCurrentParkourBeat();
    }
    this.emitHud();
  }

  private failCurrentParkourBeat(): void {
    this.parkourStreak = 0;
    this.alleyStrikes += 1;
    this.alleyMisses += 1;
    this.parkourResult = 'miss';
    this.parkourResultTimer = 0.72;
    this.stumbleTimer = 0.68;
    this.hitstopTimer = 0.08;
    this.hitFlash = Math.max(this.hitFlash, 0.72);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.85);
    this.timeLeft = Math.max(0, this.timeLeft - 8.0);
    this.gap = Math.min(0.92, this.gap + 0.11);
    this.audio.playParkourMiss();
    const bp = this.blevarkoChar.root.position;
    this.spawnBurst(bp.x, bp.y + 0.75, bp.z, 'dust', 14, 4.6);

    if (this.alleyStrikes >= this.alleyMaxStrikes || this.timeLeft <= 0) {
      this.triggerGameOver('escaped', this.timeLeft <= 0 ? 'time_out' : 'alley_lost');
    }
  }

  private updateAlleyWorldSequence(dt: number, realDt: number): void {
    const side = (this.alleySide || 1) as -1 | 1;
    this.alleyTimer += dt;
    if (this.parkourResultTimer > 0) {
      this.parkourResultTimer = Math.max(0, this.parkourResultTimer - realDt);
      if (this.parkourResultTimer <= 0) this.parkourResult = 'none';
    }
    if (this.alleyMoveTimer > 0) {
      this.alleyMoveTimer = Math.max(0, this.alleyMoveTimer - dt);
      if (this.alleyMoveTimer <= 0) this.alleyMoveKind = 'none';
    }
    if (this.aliAlleyMoveTimer > 0) {
      this.aliAlleyMoveTimer = Math.max(0, this.aliAlleyMoveTimer - dt);
      if (this.aliAlleyMoveTimer <= 0) this.aliAlleyMoveKind = 'none';
    }

    // Subtle warm pulse on integrated alley painted safety strips
    const pulse = 0.35 + Math.sin(this.elapsed * 11) * 0.25;
    for (let i = 0; i < this.alleyRig.markerMats.length; i++) {
      this.alleyRig.markerMats[i].emissiveIntensity = 0.38 + pulse;
    }

    const intZ = this.alleyRig.root.position.z;
    let camTargetX = 0;
    let camTargetY = 3.8;
    let camTargetZ = 7.4;
    let camRoll = 0;
    let lookX = 0;
    let lookY = 1.65;
    let lookZ = -10;
    let targetFov = 64;

    if (this.alleyPhase === 'enter') {
      // Smoothly bring the side junction z to 0 so the intersection locks right underneath the runners!
      const prevZ = this.alleyRig.root.position.z;
      const nextZ = THREE.MathUtils.damp(prevZ, 0, 5.2, dt);
      const stepZ = nextZ - prevZ;
      if (stepZ > 0) {
        this.scrollChunks(stepZ);
        this.updatePedestrians(dt, stepZ);
      }

      const dur = 1.18;
      const u = Math.min(1, this.alleyTimer / dur);
      const ease = u * u * (3 - 2 * u);

      // Continue Ali seamlessly down the alley from wherever his early head-start turn already is!
      this.alleyAliTurnT += dt;
      const uA = Math.min(1, this.alleyAliTurnT / this.alleyAliTurnDur);
      const easeA = uA * uA * (3 - 2 * uA);
      const extraU = Math.max(0, this.alleyAliTurnT - this.alleyAliTurnDur) * this.currentSpeed * 0.9;
      const aliEnd = alleyToLocal(side, 16.5, 0);
      const a0x = this.alleyEnterAliStartX;
      const a0z = this.alleyEnterAliStartZ;
      const a1x = side * Math.max(Math.abs(a0x) + 1.2, ROAD_WIDTH / 2 + 1.2);
      const a1z = intZ;
      const omtA = 1 - easeA;
      let ax: number;
      let az: number;
      let aTargetYaw: number;
      if (uA < 1) {
        ax = omtA * omtA * a0x + 2 * omtA * easeA * a1x + easeA * easeA * aliEnd.x;
        az = omtA * omtA * a0z + 2 * omtA * easeA * a1z + easeA * easeA * (intZ + aliEnd.z);
        const atx = 2 * omtA * (a1x - a0x) + 2 * easeA * (aliEnd.x - a1x);
        const atz = 2 * omtA * (a1z - a0z) + 2 * easeA * (intZ + aliEnd.z - a1z);
        aTargetYaw = Math.atan2(-atx, -atz);
        this.alleyAliU = 16.5 * easeA;
      } else {
        this.alleyAliU = Math.min(24.5, 16.5 + extraU);
        const ap = alleyToLocal(side, this.alleyAliU, 0);
        ax = ap.x;
        az = intZ + ap.z;
        aTargetYaw = -side * (Math.PI / 2);
      }
      const aYaw = THREE.MathUtils.damp(this.alleyPrevAliYaw, aTargetYaw, 10.5, dt);
      const aBank = THREE.MathUtils.clamp(((aYaw - this.alleyPrevAliYaw) / Math.max(0.001, dt)) * 0.14, -0.36, 0.36);
      this.alleyPrevAliYaw = aYaw;
      this.aliChar.root.position.set(ax, 0, az);
      this.aliChar.root.rotation.set(0, aYaw, aBank);
      this.aliChar.shadow.position.y = 0.025;
      this.aliChar.animate({
        time: this.elapsed + 0.35, dt, runSpeed: 1.24, isGrounded: true, isSliding: false,
        isStumbled: false, vy: 0, laneBank: THREE.MathUtils.clamp(-aBank * 2.4, -1, 1), squashY: 1,
        panicLook: true,
      });

      // Blevarko curves physically right behind Ali from his EXACT live position into the alley mouth (u = 5.5)
      const omtB = 1 - ease;
      const blevEnd = alleyToLocal(side, 5.5, 0);
      const b0x = this.alleyEnterStartX;
      const b0z = this.alleyEnterStartZ;
      const b1x = side * Math.max(Math.abs(b0x) + 0.6, 3.2);
      const b1z = intZ + 0.6;
      const bx = omtB * omtB * b0x + 2 * omtB * ease * b1x + ease * ease * blevEnd.x;
      const bz = omtB * omtB * b0z + 2 * omtB * ease * b1z + ease * ease * (intZ + blevEnd.z);
      const btx = 2 * omtB * (b1x - b0x) + 2 * ease * (blevEnd.x - b1x);
      const btz = 2 * omtB * (b1z - b0z) + 2 * ease * (intZ + blevEnd.z - b1z);
      const bTargetYaw = Math.atan2(-btx, -btz);
      const bYaw = THREE.MathUtils.damp(this.alleyPrevBlevYaw, bTargetYaw, 10.5, dt);
      const bBank = THREE.MathUtils.clamp(((bYaw - this.alleyPrevBlevYaw) / Math.max(0.001, dt)) * 0.12, -0.32, 0.32);
      this.alleyPrevBlevYaw = bYaw;
      this.blevarkoChar.root.position.set(bx, 0, bz);
      this.blevarkoChar.root.rotation.set(0, bYaw, bBank);
      this.blevarkoChar.shadow.position.y = 0.025;
      this.blevarkoChar.animate({
        time: this.elapsed, dt, runSpeed: 1.18, isGrounded: true, isSliding: false,
        isStumbled: false, vy: 0, laneBank: THREE.MathUtils.clamp(-bBank * 2.2, -1, 1), squashY: 1,
      });

      // Smooth continuous camera orbit pivoting around the street corner looking down the real alley!
      const rearBehindBlev = alleyToLocal(side, 5.5 - 7.8, 0);
      const lookDownAlley = alleyToLocal(side, 22, 0);
      camTargetX = THREE.MathUtils.lerp(b0x * 0.72, rearBehindBlev.x, ease);
      camTargetY = THREE.MathUtils.lerp(4.25, 3.35, ease);
      camTargetZ = THREE.MathUtils.lerp(7.8, intZ + rearBehindBlev.z + side * -0.15, ease);
      camRoll = -side * Math.sin(u * Math.PI) * 0.11;
      lookX = THREE.MathUtils.lerp(b0x * 0.5, lookDownAlley.x, ease);
      lookY = 1.65;
      lookZ = THREE.MathUtils.lerp(-10, intZ + lookDownAlley.z, ease);
      targetFov = 62 + Math.sin(u * Math.PI) * 5 + ease * 4;

      if (u >= 1) {
        this.alleyPhase = 'parkour';
        this.alleyTimer = 0;
        this.alleyRunU = 5.5;
        this.alleyAliU = Math.max(16.5, this.alleyAliU);
        this.alleyPrevAliYaw = -side * (Math.PI / 2);
        this.alleyPrevBlevYaw = -side * (Math.PI / 2);
        this.alleyActiveSlotIdx = 0;
        this.emitHud();
      }
    } else if (this.alleyPhase === 'parkour') {
      // Escalating high-stakes sprint speed through the real alley corridor!
      const progressFrac = THREE.MathUtils.clamp((this.alleyRunU - 5.5) / 112, 0, 1);
      const alleySpeedMult = THREE.MathUtils.lerp(1.02, 1.36, progressFrac) * (this.stumbleTimer > 0 ? 0.62 : 1.0);
      const du = this.currentSpeed * alleySpeedMult * dt;
      this.alleyRunU += du;
      this.distance += du;
      this.score = this.distance * 10 + this.runCoins * 25 + this.flatBonusScore;

      const targetAliU = this.alleyRunU + THREE.MathUtils.lerp(7.8, 16.0, this.gap);
      this.alleyAliU = THREE.MathUtils.damp(this.alleyAliU, targetAliU, 7.5, dt);

      // Update active bolted parkour obstacle slot (ZERO spawning/popping!)
      const slots = this.alleyRig.obsSlots;
      let nextIdx = -1;
      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        // Ali physically performs each obstacle's parkour move cleanly ahead of Blevarko!
        const aliDist = slot.u - this.alleyAliU;
        if (aliDist < 3.4 && aliDist > -0.5 && this.aliAlleyMoveKind === 'none') {
          this.aliAlleyMoveKind = slot.activeKind;
          this.aliAlleyMoveTimer = 0.54;
        }
        if (!slot.resolved && nextIdx === -1) nextIdx = i;
      }
      this.alleyActiveSlotIdx = nextIdx;

      if (nextIdx >= 0) {
        const slot = slots[nextIdx];
        const dist = slot.u - this.alleyRunU;
        const winStart = 17.5;
        const winEnd = 0.8;
        if (dist <= winStart && dist >= winEnd) {
          this.parkourAction = slot.activeKind;
          this.parkourWindowPct = THREE.MathUtils.clamp((dist - winEnd) / (winStart - winEnd), 0, 1);
        } else if (dist < winEnd) {
          slot.resolved = true;
          this.parkourAction = null;
          this.parkourWindowPct = 0;
          this.alleyBeatIndex += 1;
          this.failCurrentParkourBeat();
          this.emitHud();
        } else {
          this.parkourAction = null;
          this.parkourWindowPct = 0;
        }
      } else {
        this.parkourAction = null;
        this.parkourWindowPct = 0;
      }

      // Compute fluid physical runner positions & parkour offsets down the real corridor
      let tPLat = 0;
      let tPY = 0;
      if (this.alleyMoveKind === 'vault') {
        const m = 1 - this.alleyMoveTimer / this.alleyMoveDur;
        tPY = Math.sin(m * Math.PI) * 1.9;
      } else if (this.alleyMoveKind === 'wallrun_left') {
        const m = 1 - this.alleyMoveTimer / this.alleyMoveDur;
        tPLat = -Math.sin(m * Math.PI) * 2.05;
        tPY = Math.sin(m * Math.PI) * 1.38;
        camRoll = -Math.sin(m * Math.PI) * 0.16;
      } else if (this.alleyMoveKind === 'wallrun_right') {
        const m = 1 - this.alleyMoveTimer / this.alleyMoveDur;
        tPLat = Math.sin(m * Math.PI) * 2.05;
        tPY = Math.sin(m * Math.PI) * 1.38;
        camRoll = Math.sin(m * Math.PI) * 0.16;
      }
      this.alleyPlayerLat = THREE.MathUtils.damp(this.alleyPlayerLat, tPLat, 13, dt);
      this.alleyPlayerY = THREE.MathUtils.damp(this.alleyPlayerY, tPY, 15, dt);

      let tALat = 0;
      let tAY = 0;
      if (this.aliAlleyMoveKind === 'vault') {
        const m = 1 - this.aliAlleyMoveTimer / 0.54;
        tAY = Math.sin(m * Math.PI) * 1.8;
      } else if (this.aliAlleyMoveKind === 'wallrun_left') {
        const m = 1 - this.aliAlleyMoveTimer / 0.54;
        tALat = -Math.sin(m * Math.PI) * 1.95;
        tAY = Math.sin(m * Math.PI) * 1.28;
      } else if (this.aliAlleyMoveKind === 'wallrun_right') {
        const m = 1 - this.aliAlleyMoveTimer / 0.54;
        tALat = Math.sin(m * Math.PI) * 1.95;
        tAY = Math.sin(m * Math.PI) * 1.28;
      }
      this.alleyAliLat = THREE.MathUtils.damp(this.alleyAliLat, tALat, 13, dt);
      this.alleyAliY = THREE.MathUtils.damp(this.alleyAliY, tAY, 15, dt);

      const bp = alleyToLocal(side, this.alleyRunU, this.alleyPlayerLat);
      const ap = alleyToLocal(side, this.alleyAliU, this.alleyAliLat);
      const faceYaw = -side * (Math.PI / 2);

      this.blevarkoChar.root.position.set(bp.x, this.alleyPlayerY, intZ + bp.z);
      this.blevarkoChar.root.rotation.set(0, faceYaw, 0);
      this.blevarkoChar.shadow.position.y = 0.025 - this.alleyPlayerY;
      this.blevarkoChar.animate({
        time: this.elapsed, dt, runSpeed: THREE.MathUtils.lerp(1.05, 1.38, progressFrac),
        isGrounded: this.alleyMoveKind !== 'vault' && this.alleyMoveKind !== 'wallrun_left' && this.alleyMoveKind !== 'wallrun_right',
        isSliding: this.alleyMoveKind === 'slide',
        isStumbled: this.stumbleTimer > 0,
        vy: 0, laneBank: this.alleyPlayerLat * 0.28, squashY: 1, parkourMove: this.alleyMoveKind,
      });

      this.aliChar.root.position.set(ap.x, this.alleyAliY, intZ + ap.z);
      this.aliChar.root.rotation.set(0, faceYaw, 0);
      this.aliChar.shadow.position.y = 0.025 - this.alleyAliY;
      this.aliChar.animate({
        time: this.elapsed + 0.35, dt, runSpeed: THREE.MathUtils.lerp(1.12, 1.44, progressFrac),
        isGrounded: this.aliAlleyMoveKind !== 'vault' && this.aliAlleyMoveKind !== 'wallrun_left' && this.aliAlleyMoveKind !== 'wallrun_right',
        isSliding: this.aliAlleyMoveKind === 'slide',
        isStumbled: false, vy: 0, laneBank: this.alleyAliLat * 0.32, squashY: 1, parkourMove: this.aliAlleyMoveKind,
        panicLook: true,
      });

      // Trailing camera inside the real narrow Medina corridor looking straight ahead toward the exit archway!
      const camBack = alleyToLocal(side, this.alleyRunU - 6.8, this.alleyPlayerLat * 0.55);
      const camAhead = alleyToLocal(side, this.alleyRunU + 14.5, this.alleyPlayerLat * 0.35);
      camTargetX = camBack.x;
      camTargetY = 3.18 + this.alleyPlayerY * 0.42;
      camTargetZ = intZ + camBack.z;
      lookX = camAhead.x;
      lookY = 1.65 + this.alleyPlayerY * 0.25;
      lookZ = intZ + camAhead.z;
      targetFov = 65 + progressFrac * 6;

      if (this.alleyRunU >= ALLEY_LENGTH - 11.5) {
        // Flawless 5/5 clear reward!
        if (this.alleyMisses === 0) {
          this.flatBonusScore += 1200;
          this.timeLeft = Math.min(this.maxTime + 15, this.timeLeft + 5.0);
          this.gap = Math.max(0.16, this.gap - 0.14);
          this.audio.playVictory();
          this.spawnBurst(bp.x, 1.5, intZ + bp.z, 'gold', 18, 5.5);
        }
        this.alleyPhase = 'exit';
        this.alleyTimer = 0;
        this.alleyExitBlevStartU = this.alleyRunU;
        this.alleyExitAliStartU = this.alleyAliU;
        this.alleyExitBlevStartLat = this.alleyPlayerLat;
        this.alleyExitAliStartLat = this.alleyAliLat;
        this.alleyPrevAliYaw = faceYaw;
        this.alleyPrevBlevYaw = faceYaw;
        this.parkourAction = null;
        this.parkourWindowPct = 0;
        this.emitHud();
      }
    } else if (this.alleyPhase === 'exit') {
      const dur = 1.45;
      const u = Math.min(1, this.alleyTimer / dur);
      const ease = u * u * (3 - 2 * u);

      const exitX = side * ALLEY_EXIT_ROAD_CENTER_OFFSET;
      const omt = 1 - ease;

      // Ali curves seamlessly through the zellige exit arch straight onto the new boulevard (-Z)
      const a0 = alleyToLocal(side, this.alleyExitAliStartU, this.alleyExitAliStartLat);
      const a1x = exitX - side * 0.8;
      const a1z = intZ - 1.2;
      const a2x = exitX;
      const a2z = intZ - 26;
      const ax = omt * omt * a0.x + 2 * omt * ease * a1x + ease * ease * a2x;
      const az = omt * omt * (intZ + a0.z) + 2 * omt * ease * a1z + ease * ease * a2z;
      const atx = 2 * omt * (a1x - a0.x) + 2 * ease * (a2x - a1x);
      const atz = 2 * omt * (a1z - (intZ + a0.z)) + 2 * ease * (a2z - a1z);
      const aTargetYaw = Math.atan2(-atx, -atz);
      const aYaw = THREE.MathUtils.damp(this.alleyPrevAliYaw, aTargetYaw, 10, dt);
      const aBank = THREE.MathUtils.clamp(((aYaw - this.alleyPrevAliYaw) / Math.max(0.001, dt)) * 0.12, -0.3, 0.3);
      this.alleyPrevAliYaw = aYaw;
      this.aliChar.root.position.set(ax, 0, az);
      this.aliChar.root.rotation.set(0, aYaw, aBank);
      this.aliChar.shadow.position.y = 0.025;
      this.aliChar.animate({
        time: this.elapsed + 0.35, dt, runSpeed: 1.22, isGrounded: true, isSliding: false,
        isStumbled: false, vy: 0, laneBank: THREE.MathUtils.clamp(-aBank * 2.3, -1, 1), squashY: 1,
        panicLook: true,
      });

      // Blevarko curves right behind Ali onto the new boulevard (-Z)
      const b0 = alleyToLocal(side, this.alleyExitBlevStartU, this.alleyExitBlevStartLat);
      const b1x = exitX - side * 1.4;
      const b1z = intZ + 0.2;
      const b2x = exitX;
      const b2z = intZ - 14.5;
      const bx = omt * omt * b0.x + 2 * omt * ease * b1x + ease * ease * b2x;
      const bz = omt * omt * (intZ + b0.z) + 2 * omt * ease * b1z + ease * ease * b2z;
      const btx = 2 * omt * (b1x - b0.x) + 2 * ease * (b2x - b1x);
      const btz = 2 * omt * (b1z - (intZ + b0.z)) + 2 * ease * (b2z - b1z);
      const bTargetYaw = u > 0.72 ? THREE.MathUtils.lerp(Math.atan2(-btx, -btz), 0, (u - 0.72) / 0.28) : Math.atan2(-btx, -btz);
      const bYaw = THREE.MathUtils.damp(this.alleyPrevBlevYaw, bTargetYaw, 11, dt);
      const bBank = THREE.MathUtils.clamp(((bYaw - this.alleyPrevBlevYaw) / Math.max(0.001, dt)) * 0.12, -0.3, 0.3);
      this.alleyPrevBlevYaw = bYaw;
      this.blevarkoChar.root.position.set(bx, 0, bz);
      this.blevarkoChar.root.rotation.set(0, bYaw, bBank * (1 - Math.max(0, (u - 0.7) / 0.3)));
      this.blevarkoChar.shadow.position.y = 0.025;
      this.blevarkoChar.animate({
        time: this.elapsed, dt, runSpeed: 1.15, isGrounded: true, isSliding: false,
        isStumbled: false, vy: 0, laneBank: THREE.MathUtils.clamp(-bBank * 2.1, -1, 1), squashY: 1,
      });

      // Camera arcs gracefully around the exit corner right back to EXACT normal boulevard chase framing!
      const speedRatio = THREE.MathUtils.clamp((this.currentSpeed - this.baseStartSpeed) / Math.max(1, this.maxCruiseSpeed - this.baseStartSpeed), 0, 1);
      const camStart = alleyToLocal(side, this.alleyExitBlevStartU - 6.8, 0);
      camTargetX = THREE.MathUtils.lerp(camStart.x, exitX, ease);
      camTargetY = THREE.MathUtils.lerp(3.25, 4.35, ease);
      camTargetZ = THREE.MathUtils.lerp(intZ + camStart.z, b2z + 7.6 + speedRatio * 1.1, ease);
      camRoll = side * Math.sin(u * Math.PI) * 0.09;
      lookX = exitX;
      lookY = THREE.MathUtils.lerp(1.65, 1.85, ease);
      lookZ = THREE.MathUtils.lerp(intZ, b2z - 12, ease);
      targetFov = THREE.MathUtils.lerp(66, 60 + speedRatio * 7.0, ease);

      if (u >= 1) {
        // EXACT INVISIBLE WORLD REBASE: shift camera, runners & main road chunks cleanly back to (0,0,0)!
        const dxShift = bx;
        const dzShift = bz;
        this.camera.position.x -= dxShift;
        this.camera.position.z -= dzShift;
        this.camLook.x -= dxShift;
        this.camLook.z -= dzShift;
        this.aliChar.root.position.x -= dxShift;
        this.aliChar.root.position.z -= dzShift;
        this.aliChar.root.rotation.set(0, 0, 0);
        this.blevarkoChar.root.position.set(0, 0, 0);
        this.blevarkoChar.root.rotation.set(0, 0, 0);
        this.playerX = 0;
        this.playerY = 0;
        this.targetLane = 1;
        this.invulnTimer = 0.65;
        this.alleyPhase = 'none';
        this.alleyRig.root.visible = false;
        if (this.swappedAlleyChunk) {
          this.swappedAlleyChunk.visible = true;
          this.swappedAlleyChunk = null;
        }
        // Align chunk z-positions seamlessly with the exit boulevard's 22 - k * 16 rhythm
        for (let i = 0; i < this.chunks.length; i++) {
          this.chunks[i].position.z = 22 - i * CHUNK_LENGTH;
          this.chunks[i].visible = true;
        }
        if (this.skyMesh) this.skyMesh.position.set(this.camera.position.x, 0, this.camera.position.z);
        if (this.sunDiscMesh) this.sunDiscMesh.position.set(this.camera.position.x + 18, 26, this.camera.position.z - 118);
        if (this.sunHaloMesh) this.sunHaloMesh.position.set(this.camera.position.x + 18, 26, this.camera.position.z - 119);
        if (this.dustMotes) this.dustMotes.position.x = this.camera.position.x;
        this.spawnZCursor = -58;
        for (let i = 0; i < 4; i++) this.spawnNextPattern();
        this.nextAlleyDist = this.distance + 215 + Math.random() * 45;
        this.emitHud();
        return;
      }
    }

    // Apply continuous damped camera choreography + impact shake
    const shakeX = (Math.random() - 0.5) * this.shakeIntensity * 0.28;
    const shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.22;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - realDt * 2.2);

    const w = this.renderer.domElement.clientWidth || window.innerWidth;
    const h = this.renderer.domElement.clientHeight || window.innerHeight;
    const portraitExtraFov = w / h < 0.65 ? 7 : w / h < 0.85 ? 4 : 0;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov + portraitExtraFov, 5.5, realDt);
    if (Math.abs(nextFov - this.camera.fov) > 0.05) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camTargetX + shakeX, 7.2, realDt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY + shakeY, 7.2, realDt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camTargetZ, 7.2, realDt);
    this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, camRoll, 7.5, realDt);
    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, lookX, 8.0, realDt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, lookY, 8.0, realDt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, lookZ, 8.0, realDt);
    this.camera.lookAt(this.camLook);

    this.hudEmitAccum += realDt;
    if (this.hudEmitAccum >= 0.066) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private resetWinEscape(): void {
    this.escapePlaced = false;
    this.winEscapeActive = false;
    this.winEscapeTimer = 0;
    this.winPrevYaw = 0;
    this.winDustAccum = 0;
    this.escapeChunk.visible = false;
    if (this.swappedChunk) {
      this.swappedChunk.visible = true;
      this.swappedChunk = null;
    }
    this.aliChar.root.rotation.set(0, 0, 0);
    this.blevarkoChar.root.rotation.set(0, 0, 0);
    this.camLook.set(0, 1.85, -12);
  }

  /**
   * Swaps the furthest chunk near the fog horizon with the right-turn Medina
   * escape intersection so the player sees it approaching during active play.
   */
  private placeEscapeRouteOnHorizon(): void {
    let furthestChunk: THREE.Group | null = null;
    let furthestZ = Infinity;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      if (c.position.z < furthestZ) {
        furthestZ = c.position.z;
        furthestChunk = c;
      }
    }
    if (!furthestChunk) return;

    if (this.swappedChunk) this.swappedChunk.visible = true;
    this.swappedChunk = furthestChunk;
    furthestChunk.visible = false;
    this.escapeChunk.position.z = furthestChunk.position.z;
    this.escapeChunk.visible = true;
    this.escapePlaced = true;

    // Clear anything overlapping or behind the right-turn intersection mouth while keeping traffic ahead playable
    const clearFrontZ = this.escapeChunk.position.z + 18;
    for (let i = 0; i < this.busPool.length; i++) {
      const b = this.busPool[i];
      if (b.active && b.z < clearFrontZ) {
        b.active = false;
        b.inst.group.visible = false;
      }
    }
    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      if (o.active && o.z < clearFrontZ) {
        o.active = false;
        o.mesh.visible = false;
        this.resetObstacleBreakState(o);
      }
    }
    for (let i = 0; i < this.coinPool.length; i++) {
      const c = this.coinPool[i];
      if (c.active && c.z < this.escapeChunk.position.z + 8) {
        c.active = false;
        c.mesh.visible = false;
      }
    }
  }

  private beginAliWinTurn(): void {
    this.winEscapeActive = true;
    this.winEscapeTimer = 0;
    this.winDustAccum = 0;
    this.winStartX = this.playerX;
    this.winStartLocalZ = Math.max(0.5, -this.escapeChunk.position.z);
    this.winPrevYaw = 0;
    this.winPrevBlevYaw = 0;
    this.winThrowPulse = 0;
    this.winBlevStartX = this.blevarkoChar.root.position.x;
    this.winBlevStartZ = this.blevarkoChar.root.position.z;
    this.invulnTimer = 999;
    this.stumbleTimer = 0;
    this.slideTimer = 0;
    this.score = ALI_WIN_SCORE;

    this.audio.playVictory();
    this.spawnBurst(ROAD_WIDTH / 2 + 2.5, 2.2, this.escapeChunk.position.z, 'gold', 16, 6.2);
    this.emitHud();
  }

  private arrangeTitleDiorama(): void {
    this.aliChar.root.position.set(-1.35, 0, 1.8);
    this.aliChar.root.rotation.set(0, Math.PI - 0.25, 0);
    this.blevarkoChar.root.position.set(1.35, 0, 1.6);
    this.blevarkoChar.root.rotation.set(0, Math.PI + 0.25, 0);
  }

  private resetObstacleBreakState(o: PooledObstacle): void {
    o.broken = false;
    o.breakVx = 0;
    o.breakVy = 0;
    o.breakVz = 0;
    o.breakRx = 0;
    o.breakRz = 0;
    const upper = o.mesh.userData.upperGroup as THREE.Group | undefined;
    if (upper) {
      upper.position.set(0, 0, 0);
      upper.rotation.set(0, 0, 0);
    }
  }

  private getObstacleHalfL(o: PooledObstacle): number {
    if (o.type === 'car' && o.carSpec) return o.carSpec.halfL;
    return OBSTACLE_HITBOXES[o.type].halfD;
  }

  /**
   * Checks whether an already-spawned bus or hard obstacle blocks `lane`
   * around the target pattern window `z` (including approaching moving traffic).
   */
  private isLaneBlockedInWorld(lane: number, z: number): boolean {
    for (let i = 0; i < this.busPool.length; i++) {
      const b = this.busPool[i];
      if (!b.active || b.lane !== lane || b.inst.hasRamp) continue;
      if (b.z >= z - 24 && b.z <= z + 26) return true;
      if (b.speed > 0 && b.z < z && z - b.z < 52) return true;
    }
    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      if (!o.active || o.lane !== lane) continue;
      const isHard =
        o.type === 'car' ||
        o.type === 'triporteur' ||
        o.type === 'dumpster' ||
        o.type === 'market_stall';
      if (!isHard) continue;
      if (o.z >= z - 18 && o.z <= z + 22) return true;
      if (o.speed > 0 && o.z < z && z - o.z < 46) return true;
    }
    return false;
  }

  /**
   * Cross-pattern guaranteed-survival pathfinder:
   * Picks a lane reachable from `this.lastSafeLane` (`|safe - lastSafe| <= 1` when possible),
   * avoiding already-spawned moving/static walls, removes hard blockers from that lane,
   * and prevents unfair back-to-back multi-action traps inside the safe corridor.
   */
  private ensureSurvivablePath(entries: SpawnEntry[], entryCount: number, z: number): number {
    _worldHard[0] = this.isLaneBlockedInWorld(0, z);
    _worldHard[1] = this.isLaneBlockedInWorld(1, z);
    _worldHard[2] = this.isLaneBlockedInWorld(2, z);
    _patternHard[0] = false;
    _patternHard[1] = false;
    _patternHard[2] = false;

    for (let i = 0; i < entryCount; i++) {
      if (isHardSpawnKind(entries[i].kind)) {
        _patternHard[entries[i].lane] = true;
      }
    }

    // Zero-allocation best-lane scoring (replaces Array.sort closure)
    let safeLane = this.lastSafeLane;
    let bestScore = 99999;
    for (let lane = 0; lane < 3; lane++) {
      const dist = Math.abs(lane - this.lastSafeLane);
      const score =
        (dist <= 1 ? 0 : 100) +
        (_worldHard[lane] ? 20 : 0) +
        (_patternHard[lane] ? 6 : 0) +
        dist;
      if (score < bestScore) {
        bestScore = score;
        safeLane = lane;
      }
    }
    // Never force a 2-lane leap across a blocked middle lane
    if (Math.abs(safeLane - this.lastSafeLane) === 2 && (_worldHard[1] || _patternHard[1])) {
      safeLane = 1;
    }

    const maxPassableInSafe = this.role === 'ali' ? 2 : 1;
    let keptPassableInSafe = 0;
    let outCount = 0;
    for (let i = 0; i < entryCount; i++) {
      const e = entries[i];
      if (e.lane === safeLane) {
        if (isHardSpawnKind(e.kind)) continue;
        if (e.kind !== 'bus_ramp') {
          if (keptPassableInSafe >= maxPassableInSafe) continue;
          keptPassableInSafe++;
        }
      }
      _filteredEntries[outCount++] = e;
    }

    this.lastSafeLane = safeLane;
    return outCount;
  }

  private hasLaneClearance(
    lane: number,
    z: number,
    halfL: number,
    hasRamp: boolean,
    isMoving: boolean,
  ): boolean {
    const myMinZ = z - halfL;
    const myMaxZ = z + halfL + (hasRamp ? RAMP_LENGTH : 0);
    const pad = 3.0;

    for (let i = 0; i < this.busPool.length; i++) {
      const b = this.busPool[i];
      if (!b.active || b.lane !== lane) continue;
      const bMinZ = b.z - BUS_LENGTH / 2;
      const bMaxZ = b.z + BUS_LENGTH / 2 + (b.inst.hasRamp ? RAMP_LENGTH : 0);
      if (myMinZ - pad < bMaxZ && myMaxZ + pad > bMinZ) return false;
      // Do not spawn moving bus/car close behind another object, nor static ahead of a moving bus
      if (isMoving && b.z > z && b.z - z < 28) return false;
      if (!isMoving && b.speed > 0 && z > b.z && z - b.z < 28) return false;
    }

    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      if (!o.active || o.lane !== lane) continue;
      const oHalfL = this.getObstacleHalfL(o);
      const oMinZ = o.z - oHalfL;
      const oMaxZ = o.z + oHalfL;
      if (myMinZ - pad < oMaxZ && myMaxZ + pad > oMinZ) return false;
      if (isMoving && o.z > z && o.z - z < 26) return false;
      if (!isMoving && o.speed > 0 && z > o.z && z - o.z < 26) return false;
    }
    return true;
  }

  private resolveCoinY(lane: number, desiredY: number, z: number): number | null {
    // Prevent duplicate stacked coins
    for (let i = 0; i < this.coinPool.length; i++) {
      const c = this.coinPool[i];
      if (c.active && c.lane === lane && Math.abs(c.z - z) < 1.25) return null;
    }

    // Check active buses in this lane (roof coins on ramped parked buses only!)
    for (let i = 0; i < this.busPool.length; i++) {
      const b = this.busPool[i];
      if (!b.active || b.lane !== lane) continue;
      const bBack = b.z - BUS_LENGTH / 2 - 1.1;
      const bFront = b.z + BUS_LENGTH / 2 + (b.inst.hasRamp ? RAMP_LENGTH + 1.0 : 1.1);
      if (z >= bBack && z <= bFront) {
        if (!b.inst.hasRamp) return null;
        if (z >= b.z + BUS_LENGTH / 2) {
          const t = THREE.MathUtils.clamp((bFront - 1.0 - z) / RAMP_LENGTH, 0, 1);
          return t * BUS_HEIGHT + 0.9;
        }
        return BUS_HEIGHT + 0.95;
      }
    }

    // Check active obstacles in this lane so coins never bury inside stalls/cars/signs
    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      if (!o.active || o.lane !== lane) continue;
      const halfL = this.getObstacleHalfL(o);
      if (z >= o.z - halfL - 0.95 && z <= o.z + halfL + 0.95) {
        if (o.type === 'car' && o.carSpec) {
          // Parked cars have walkable roofs — float coins right along the car roof!
          if (o.speed > 0) return null;
          return o.carSpec.roofY + 0.88;
        }
        if (o.type === 'market_stall' || o.type === 'stop_sign' || o.type === 'dumpster') return null;
        if (o.type === 'triporteur' && o.speed > 0) return null;
        if (o.type === 'overhead_arch') return 0.52;
        const hb = OBSTACLE_HITBOXES[o.type];
        if (desiredY < hb.maxY + 0.5) return hb.maxY + 0.95;
      }
    }

    return desiredY;
  }

  private acquireCoin(lane: number, y: number, z: number, phase: number, value: CoinDenomination): void {
    // Blevarko collects blood drops only — no dirham coins!
    if (this.role === 'blevarko') return;
    const safeY = this.resolveCoinY(lane, y, z);
    if (safeY === null) return;
    for (let i = 0; i < this.coinPool.length; i++) {
      const c = this.coinPool[i];
      if (!c.active) {
        c.active = true;
        c.lane = lane;
        c.x = LANES[lane];
        c.y = safeY;
        c.z = z;
        c.phase = phase;
        c.value = value;
        setCoinDenomination(c.mesh, value, this.mats, this.geos);
        c.mesh.position.set(c.x, safeY, z);
        c.mesh.visible = true;
        return;
      }
    }
  }

  private spawnCoinLine(
    lane: number,
    startZ: number,
    count: number,
    spacing: number,
    y: number,
    bonus = false,
  ): void {
    for (let i = 0; i < count; i++) {
      this.acquireCoin(lane, y, startZ - i * spacing, i * 0.45, pickCoinDenomination(bonus));
    }
  }

  private spawnCoinArc(lane: number, centerZ: number, height: number): void {
    const offsets = [-3.2, -1.6, 0, 1.6, 3.2];
    for (let i = 0; i < 5; i++) {
      const t = (i - 2) / 2;
      const isPeak = i === 2;
      const denom: CoinDenomination = isPeak ? 10 : pickCoinDenomination(i === 1 || i === 3);
      this.acquireCoin(lane, 0.9 + (1 - t * t) * height, centerZ + offsets[i], i * 0.4, denom);
    }
  }

  private acquireBus(lane: number, z: number, hasRamp: boolean, isMoving: boolean): boolean {
    const effectiveRamp = hasRamp && !isMoving;
    if (!this.hasLaneClearance(lane, z, BUS_LENGTH / 2, effectiveRamp, isMoving)) return false;

    for (let i = 0; i < this.busPool.length; i++) {
      const b = this.busPool[i];
      if (!b.active) {
        b.active = true;
        b.lane = lane;
        b.z = z;
        b.speed = isMoving ? 9.6 + Math.min(4.2, this.distance * 0.0025) : 0;
        b.hit = false;
        b.nearMissed = false;
        b.roofVisited = false;
        b.hornPlayed = false;

        b.inst.hasRamp = effectiveRamp;
        b.inst.isMoving = isMoving;
        b.inst.rampGroup.visible = b.inst.hasRamp;
        b.inst.headlightGroup.visible = isMoving;
        b.inst.parkedMirrorGroup.visible = !isMoving;
        b.inst.bodyMesh.material = isMoving ? b.inst.movingMats : b.inst.parkedMats;
        b.inst.shadow.position.z = b.inst.hasRamp ? RAMP_LENGTH / 2 : 0;
        b.inst.shadow.scale.set(BUS_WIDTH + 1.0, 1, BUS_LENGTH + (b.inst.hasRamp ? RAMP_LENGTH + 1.2 : 1.8));
        b.inst.group.position.set(LANES[lane], 0, z);
        b.inst.group.visible = true;

        if (b.inst.hasRamp) {
          this.spawnCoinLine(lane, z + BUS_LENGTH / 2 - 1.2, 4, 2.5, BUS_HEIGHT + 0.95, true);
        }
        return true;
      }
    }
    return false;
  }

  private acquireObstacle(lane: number, z: number, type: ObstacleType, speed = 0): boolean {
    const poolLen = this.obstaclePool.length;
    const startIdx =
      type === 'car'
        ? this.carPoolCursor % poolLen
        : type === 'moto'
          ? this.motoPoolCursor % poolLen
          : type === 'triporteur'
            ? this.triporteurPoolCursor % poolLen
            : 0;

    for (let step = 0; step < poolLen; step++) {
      const idx = (startIdx + step) % poolLen;
      const o = this.obstaclePool[idx];
      if (!o.active && o.type === type) {
        // Enforce bikes strictly on left (0) or right (2) curb lanes — never center (1)
        const finalLane = type === 'moto' && lane === 1 ? (Math.random() < 0.5 ? 0 : 2) : lane;
        const halfL = this.getObstacleHalfL(o);
        if (!this.hasLaneClearance(finalLane, z, halfL, false, speed > 0)) return false;

        if (type === 'car') this.carPoolCursor = (idx + 1) % poolLen;
        else if (type === 'moto') this.motoPoolCursor = (idx + 1) % poolLen;
        else if (type === 'triporteur') this.triporteurPoolCursor = (idx + 1) % poolLen;

        this.resetObstacleBreakState(o);

        if (type === 'stop_sign') {
          // Cycle cleanly through ALL 30 Morocco traffic signs, starting on #10 STOP (index 9)
          const signIdx = (9 + this.nextSignSeq) % MOROCCO_TRAFFIC_SIGNS.length;
          this.nextSignSeq = (this.nextSignSeq + 1) % MOROCCO_TRAFFIC_SIGNS.length;
          setObstacleTrafficSign(o.mesh, signIdx, this.mats, this.geos);
          o.signIdx = signIdx;
        }

        o.active = true;
        o.lane = finalLane;
        o.z = z;
        o.speed = speed;
        o.hit = false;
        o.nearMissed = false;
        o.roofVisited = false;

        if (type === 'moto') {
          // Park motorcycles slightly sideways near the outer curb edge leaning on their kickstand
          const isLeft = finalLane === 0;
          const xOffset = isLeft ? -0.24 : 0.24;
          const yaw = (isLeft ? 1 : -1) * (0.52 + (o.variant % 3) * 0.08);
          const leanZ = isLeft ? -0.09 : 0.09;
          o.mesh.position.set(LANES[finalLane] + xOffset, 0, z);
          o.mesh.rotation.set(0, yaw, leanZ);
        } else {
          o.mesh.position.set(LANES[finalLane], 0, z);
          o.mesh.rotation.set(0, (type === 'car' || type === 'triporteur') && speed === 0 ? Math.PI : 0, 0);
        }
        o.mesh.visible = true;
        return true;
      }
    }
    return false;
  }

  private updatePedestrians(dt: number, scrollDz: number): void {
    for (let i = 0; i < this.pedPool.length; i++) {
      const p = this.pedPool[i];
      p.z += scrollDz + p.dir * p.speed * dt;
      if (p.z > 22) p.z -= 118;
      if (p.z < -96) p.z += 118;
      const inView = p.z > -78 && p.z < 12;
      p.inst.root.visible = inView;
      if (!inView) continue;
      p.inst.root.position.set(
        p.side * (ROAD_WIDTH / 2 + p.laneOffset),
        SIDEWALK_HEIGHT,
        p.z,
      );
      const sw = Math.sin(this.elapsed * 6.5 + p.phase) * 0.45;
      p.inst.leftLeg.rotation.x = sw;
      p.inst.rightLeg.rotation.x = -sw;
      p.inst.leftArm.rotation.x = -sw * 0.7;
      p.inst.rightArm.rotation.x = sw * 0.7;
    }
  }

  private spawnNextPattern(): void {
    const z = this.spawnZCursor;
    const p = this.patternIndex % 12;
    this.patternIndex += 1;
    shuffleLanes(_shufLanes);
    const l0 = _shufLanes[0];
    const l1 = _shufLanes[1];
    const l2 = _shufLanes[2];
    resetPatternBuffers();

    let coin0Lane = -1;
    let coin0IsArc = false;
    let coin0Z = 0;
    let coin0Count = 0;
    let coin0Spacing = 0;
    let coin0Y = 0.9;
    let coin0Bonus = false;
    let coin1Lane = -1;
    let coin1IsArc = false;
    let coin1Z = 0;
    let coin1Count = 0;
    let coin1Spacing = 0;
    let coin1Y = 0.9;
    let coin1Bonus = false;

    if (p === 0) {
      addEntry('bus_ramp', l0, 0);
      addEntry('concrete_barrier', l1, 1.5);
      coin0IsArc = true; coin0Lane = l1; coin0Z = z + 1.5; coin0Y = 1.95;
      coin1Lane = l2; coin1Z = z + 5; coin1Count = 5; coin1Spacing = 2.4; coin1Y = 0.9;
      this.spawnZCursor -= 32;
    } else if (p === 1) {
      addEntry('car_moving', l0, -4);
      addEntry('dumpster', l1, 2);
      addEntry('overhead_arch', l2, 2);
      coin0Lane = l2; coin0Z = z + 6; coin0Count = 4; coin0Spacing = 2.2; coin0Y = 0.52;
      this.spawnZCursor -= 31;
    } else if (p === 2) {
      const motoLane = Math.random() < 0.5 ? 0 : 2;
      const otherEdge = motoLane === 0 ? 2 : 0;
      addEntry('open_manhole', 1, 0);
      addEntry('stop_sign', otherEdge, 1);
      addEntry('moto', motoLane, -6);
      coin0IsArc = true; coin0Lane = 1; coin0Z = z; coin0Y = 1.85;
      coin1Lane = motoLane; coin1Z = z + 4; coin1Count = 4; coin1Spacing = 2.2; coin1Y = 0.9;
      this.spawnZCursor -= 28;
    } else if (p === 3) {
      addEntry('bus_moving', l0, -10);
      addEntry('stop_sign', l1, 2);
      addEntry('overhead_arch', l2, 2);
      coin0Lane = l2; coin0Z = z + 6; coin0Count = 4; coin0Spacing = 2.2; coin0Y = 0.52;
      this.spawnZCursor -= 33;
    } else if (p === 4) {
      addEntry('car_parked', l0, 0);
      addEntry('triporteur_moving', l1, -12);
      addEntry('market_stall', l2, -6);
      coin0Lane = l0; coin0Z = z + 6; coin0Count = 4; coin0Spacing = 2.2; coin0Y = 0.9;
      this.spawnZCursor -= 31;
    } else if (p === 5) {
      addEntry('bus_ramp', l0, 0);
      addEntry('car_parked', l1, -2);
      addEntry('stop_sign', l2, -8);
      coin0Lane = l1; coin0Z = z + 3; coin0Count = 4; coin0Spacing = 2.0; coin0Y = 0.9; coin0Bonus = true;
      coin1Lane = l2; coin1Z = z + 7; coin1Count = 4; coin1Spacing = 2.2; coin1Y = 0.9;
      this.spawnZCursor -= 34;
    } else if (p === 6) {
      addEntry('overhead_arch', l0, 0);
      addEntry('market_stall', l1, 2);
      addEntry('barricade', l2, 1);
      coin0Lane = l0; coin0Z = z + 4; coin0Count = 4; coin0Spacing = 2.1; coin0Y = 0.52;
      this.spawnZCursor -= 29;
    } else if (p === 7) {
      const motoLane = Math.random() < 0.5 ? 0 : 2;
      const otherEdge = motoLane === 0 ? 2 : 0;
      addEntry('bus_moving', otherEdge, -4);
      addEntry('car_moving', 1, -18);
      addEntry('moto', motoLane, 2);
      coin0Lane = motoLane; coin0Z = z + 9; coin0Count = 4; coin0Spacing = 2.2; coin0Y = 0.9;
      this.spawnZCursor -= 36;
    } else if (p === 8) {
      addEntry('handcart', l0, 0);
      addEntry('bollard', l1, 0);
      addEntry('car_parked', l2, -8);
      coin0IsArc = true; coin0Lane = l1; coin0Z = z; coin0Y = 1.85;
      coin1Lane = l2; coin1Z = z - 4; coin1Count = 3; coin1Spacing = 1.9; coin1Y = 0.9; coin1Bonus = true;
      this.spawnZCursor -= 30;
    } else if (p === 9) {
      addEntry('triporteur_parked', l0, 0);
      addEntry('concrete_barrier', l1, 1);
      addEntry('stop_sign', l2, -4);
      coin0IsArc = true; coin0Lane = l1; coin0Z = z + 1; coin0Y = 1.95;
      coin1Lane = l2; coin1Z = z + 4; coin1Count = 3; coin1Spacing = 2.2; coin1Y = 0.9;
      this.spawnZCursor -= 30;
    } else if (p === 10) {
      addEntry('dumpster', l0, 0);
      addEntry('open_manhole', l1, -1);
      addEntry('triporteur_moving', l2, -14);
      coin0IsArc = true; coin0Lane = l1; coin0Z = z - 1; coin0Y = 1.85;
      this.spawnZCursor -= 32;
    } else {
      addEntry('stop_sign', 0, 2);
      addEntry('dumpster', 2, -5);
      addEntry('bus_ramp', 1, -12);
      coin0Lane = 0; coin0Z = z + 10; coin0Count = 3; coin0Spacing = 2.2; coin0Y = 0.9;
      this.spawnZCursor -= 35;
    }

    const isHardMode = this.role === 'ali';
    const spacingBefore = this.spawnZCursor;
    let stepLen = z - spacingBefore;
    if (isHardMode) {
      // Compress pattern spacing for relentless high-intensity Ali escape terrain
      stepLen = Math.max(21, Math.round((z - spacingBefore) * 0.78));
      this.spawnZCursor = z - stepLen;

      // Ensure ALL 3 lanes carry action on Ali's hard run (no empty relaxed lanes)
      let has0 = false;
      let has1 = false;
      let has2 = false;
      for (let i = 0; i < _patternEntryCount; i++) {
        const ln = _patternEntries[i].lane;
        if (ln === 0) has0 = true;
        else if (ln === 1) has1 = true;
        else has2 = true;
      }
      const fillerPool: SpawnEntry['kind'][] = ['open_manhole', 'concrete_barrier', 'overhead_arch', 'barricade', 'bollard'];
      const fillerPick = fillerPool[this.patternIndex % fillerPool.length];
      if (!has0) addEntry(fillerPick, 0, -2);
      if (!has1) addEntry(fillerPick, 1, 1);
      if (!has2) addEntry(fillerPick, 2, -1);

      // Inject staggered follow-up jump/slide hazard wave mid-gap (stays survivable!)
      const extraLane = (this.patternIndex + 1) % 3;
      const extraKind: SpawnEntry['kind'] =
        this.patternIndex % 3 === 0 ? 'open_manhole' : this.patternIndex % 3 === 1 ? 'overhead_arch' : 'concrete_barrier';
      addEntry(extraKind, extraLane, -11.5);
    }

    // Spawn buses and obstacles FIRST using zero-GC guaranteed-survival pathfinder
    const safeCount = this.ensureSurvivablePath(_patternEntries, _patternEntryCount, z);
    for (let i = 0; i < safeCount; i++) {
      const e = _filteredEntries[i];
      if (e.kind === 'bus_parked') this.acquireBus(e.lane, z + e.zOffset, false, false);
      else if (e.kind === 'bus_ramp') this.acquireBus(e.lane, z + e.zOffset, true, false);
      else if (e.kind === 'bus_moving') this.acquireBus(e.lane, z + e.zOffset, false, true);
      else if (e.kind === 'car_parked') this.acquireObstacle(e.lane, z + e.zOffset, 'car', 0);
      else if (e.kind === 'car_moving') this.acquireObstacle(e.lane, z + e.zOffset, 'car', (isHardMode ? 12.6 : 9.0) + Math.min(isHardMode ? 6.5 : 4.8, this.distance * 0.003));
      else if (e.kind === 'triporteur_parked') this.acquireObstacle(e.lane, z + e.zOffset, 'triporteur', 0);
      else if (e.kind === 'triporteur_moving') this.acquireObstacle(e.lane, z + e.zOffset, 'triporteur', (isHardMode ? 10.2 : 7.5) + Math.min(isHardMode ? 5.0 : 3.8, this.distance * 0.0025));
      else this.acquireObstacle(e.lane, z + e.zOffset, e.kind, 0);
    }

    // NOW spawn coins safely (only when playing as Ali; acquireCoin early-returns for Blevarko)
    if (this.role === 'ali') {
      if (coin0Lane >= 0) {
        if (coin0IsArc) this.spawnCoinArc(coin0Lane, coin0Z, coin0Y);
        else this.spawnCoinLine(coin0Lane, coin0Z, coin0Count, coin0Spacing, coin0Y, coin0Bonus);
      }
      if (coin1Lane >= 0) {
        if (coin1IsArc) this.spawnCoinArc(coin1Lane, coin1Z, coin1Y);
        else this.spawnCoinLine(coin1Lane, coin1Z, coin1Count, coin1Spacing, coin1Y, coin1Bonus);
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, kind: 'dust' | 'gold' | 'red' | 'glass', count: number, spread: number): void {
    const color =
      kind === 'gold'
        ? _pColorGold
        : kind === 'red'
          ? _pColorRed
          : kind === 'glass'
            ? _pColorGlass
            : _pColorDust;
    let spawned = 0;
    let colorDirty = false;
    for (let i = 0; i < this.particlePool.length && spawned < count; i++) {
      const p = this.particlePool[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.scale = (kind === 'glass' ? 0.65 : 0.55) + Math.random() * 0.7;
        p.vx = (Math.random() - 0.5) * spread * 1.4;
        p.vy = 1.6 + Math.random() * spread;
        p.vz = (Math.random() - 0.5) * spread + (kind === 'glass' ? 0.8 : 2.4);
        p.life = 0;
        p.maxLife = (kind === 'glass' ? 0.45 : 0.3) + Math.random() * 0.25;
        this.particleInst.setColorAt(i, color);
        _instScale.setScalar(p.scale);
        _instMat4.compose(_instPos.set(x, y, z), _instQuat, _instScale);
        this.particleInst.setMatrixAt(i, _instMat4);
        this.activeParticleCount++;
        colorDirty = true;
        spawned++;
      }
    }
    if (colorDirty) {
      this.particleInst.visible = true;
      this.particleInst.instanceMatrix.needsUpdate = true;
      if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;
    }
  }

  private getLogicalLane(): number {
    if (this.playerX < -1.35) return 0;
    if (this.playerX > 1.35) return 2;
    return 1;
  }

  private triggerStumble(cause: DeathCause): void {
    if (this.invulnTimer > 0) return;

    if (this.stumbleTimer > 0) {
      const finalCause: DeathCause =
        cause === 'open_manhole'
          ? 'open_manhole'
          : this.role === 'ali'
            ? 'caught_by_blevarko'
            : cause;
      this.triggerGameOver(this.role === 'ali' ? 'captured' : 'crashed', finalCause);
      return;
    }

    this.stumbleTimer = 5.0;
    this.invulnTimer = 1.25;
    this.stumbleSpeedFactor = 0.72;
    this.hitstopTimer = 0.085;
    this.shakeIntensity = 0.48;
    this.audio.playStumble();
    this.spawnBurst(this.playerX, this.playerY + 1.1, 0, 'red', 9, 5.5);

    if (this.role === 'ali') this.gap = Math.max(0.12, this.gap - 0.42);
    else this.gap = Math.min(0.96, this.gap + 0.2);

    this.emitHud();
  }

  private triggerGameOver(reason: EndReason, cause: DeathCause): void {
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    this.endReason = reason;
    this.deathCause = cause;
    this.hitstopTimer = 0.1;
    this.shakeIntensity = 0.8;
    this.resetAmbushState();
    this.aliChar?.setXrayMode(false);
    this.setAliOverlayLayer(false);
    this.hideGlassVisuals();

    if (reason === 'caught_ali' || reason === 'ali_won') {
      this.audio.playVictory();
      if (reason === 'caught_ali') {
        this.flatBonusScore += Math.round(this.timeLeft * 25) + 500;
        this.score = this.distance * 10 + this.runCoins * 25 + this.flatBonusScore;
      }
      this.spawnBurst(this.playerX, this.playerY + 1.2, -1.0, 'gold', 14, 6.5);
    } else {
      this.audio.playCrash();
      this.spawnBurst(this.playerX, this.playerY + 1.0, 0, 'red', 14, 7.0);
    }

    const coinPersist = saveRunCoins(this.runCoins);
    this.totalCoins = coinPersist.totalCoins;
    this.totalBlood = saveRunBlood(this.bloodCollected);
    this.bestCoins = coinPersist.bestCoins;
    this.isNewBestCoins = coinPersist.isNewBestCoins;
    this.isNewBest = saveHighScore(this.role, Math.floor(this.score));
    this.highScores = loadHighScores();
    this.emitHud();
  }

  private emitHud(): void {
    this.onHudUpdate({
      phase: this.phase,
      role: this.role,
      score: Math.floor(this.score),
      runCoins: this.runCoins,
      totalCoins: this.totalCoins,
      bestCoins: this.bestCoins,
      distance: Math.floor(this.distance),
      speedKmh: Math.round(this.currentSpeed * 2.2),
      gap: THREE.MathUtils.clamp(this.gap, 0, 1),
      timeLeft: Math.max(0, this.timeLeft),
      maxTime: this.maxTime,
      aliHealth: Math.max(0, this.aliHealth),
      aliMaxHealth: ALI_MAX_HEALTH,
      glassMode: this.glassMode,
      glassTimer: Math.max(0, this.glassTimer),
      glassMaxTimer: this.glassMaxTimer,
      glassPower: THREE.MathUtils.clamp(this.glassPower, 0, 1),
      glassAimX: this.glassAimX,
      glassAimY: this.glassAimY,
      glassDragging: this.glassDragging,
      glassLocked: this.glassLocked,
      bloodCollected: this.bloodCollected,
      totalBlood: this.totalBlood,
      hitFlash: THREE.MathUtils.clamp(this.hitFlash, 0, 1),
      stumbled: this.stumbleTimer > 0,
      holeCloseProgress: THREE.MathUtils.clamp(this.holeCloseProgress, 0, 1),
      endReason: this.endReason,
      deathCause: this.deathCause,
      highScore: this.highScores[this.role],
      isNewBest: this.isNewBest,
      isNewBestCoins: this.isNewBestCoins,
      muted: this.audio.isMuted(),
      quality: this.quality,
      showFps: this.showFps,
      highScores: this.highScores,
      alleyPhase: this.alleyPhase,
      alleySide: this.alleySide,
      parkourAction: this.parkourAction,
      parkourWindowPct: THREE.MathUtils.clamp(this.parkourWindowPct, 0, 1),
      parkourResult: this.parkourResult,
      parkourStreak: this.parkourStreak,
      alleyStrikes: this.alleyStrikes,
      alleyMaxStrikes: this.alleyMaxStrikes,
      alleyBeatIndex: this.alleyBeatIndex,
      alleyBeatsTotal: this.alleyBeatsTotal,
    });
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    // Clamp dt to prevent physics spikes on tab switch / lag
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.tabHidden) {
      this.scheduleNextFrame();
      return;
    }

    // Zero-GC direct DOM FPS readout updated at 2Hz (zero React re-renders!)
    if (this.showFps && this.fpsEl) {
      this.fpsFrames++;
      this.fpsAccum += rawDt;
      if (this.fpsAccum >= 0.5) {
        const fps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsEl.textContent = `${fps} FPS`;
        this.fpsFrames = 0;
        this.fpsAccum = 0;
      }
    }

    if (!this.contextLost) {
      this.update(dt);
      // Keep sky dome, sun & atmospheric dust perfectly centered on camera so running deep down side alleys never clips or shifts the sky!
      if (this.skyMesh) {
        this.skyMesh.position.set(this.camera.position.x, 0, this.camera.position.z);
      }
      if (this.sunDiscMesh) {
        this.sunDiscMesh.position.set(this.camera.position.x + 18, 26, this.camera.position.z - 118);
      }
      if (this.sunHaloMesh) {
        this.sunHaloMesh.position.set(this.camera.position.x + 18, 26, this.camera.position.z - 119);
      }
      if (this.dustMotes) {
        this.dustMotes.position.x = this.camera.position.x;
      }
      const useAliXrayOverlay = this.role === 'blevarko' && (this.glassMode !== 'none' || this.blevKillTimer > 0);
      const useNoir = this.role === 'blevarko' && (this.grayscaleBlend > 0.005 || useAliXrayOverlay);
      if (useNoir && this.grayComposer) {
        if (!useAliXrayOverlay) this.aliChar.setXrayMode(false);
        this.setAliOverlayLayer(useAliXrayOverlay);
        // Pass 1: pure 100% black & white world (layer 0 only — zero red leaks anywhere!)
        this.camera.layers.set(0);
        this.grayComposer.render();
        if (useAliXrayOverlay) {
          // Pass 2: composite ONLY Ali's blazing red body (+ crisp aim arc/reticle) on top!
          const prevBg = this.scene.background;
          this.scene.background = null;
          this.renderer.autoClear = false;
          this.renderer.clearDepth();
          this.camera.layers.set(1);
          this.renderer.render(this.scene, this.camera);
          this.camera.layers.set(0);
          this.renderer.autoClear = true;
          this.scene.background = prevBg;
        }
      } else {
        this.aliChar.setXrayMode(false);
        this.setAliOverlayLayer(false);
        this.camera.layers.set(0);
        this.renderer.render(this.scene, this.camera);
      }
    }
    this.scheduleNextFrame();
  };

  private update(dt: number): void {
    this.elapsed += dt;

    if (this.phase === 'title') {
      this.scrollChunks(8.0 * dt);
      this.updatePedestrians(dt, 8.0 * dt);
      this.aliChar.animate({
        time: this.elapsed, dt, runSpeed: 0.4, isGrounded: true, isSliding: false,
        isStumbled: false, vy: 0, laneBank: 0, squashY: 1, isTitlePose: true,
      });
      this.blevarkoChar.animate({
        time: this.elapsed + 1.1, dt, runSpeed: 0.4, isGrounded: true, isSliding: false,
        isStumbled: false, vy: 0, laneBank: 0, squashY: 1, isTitlePose: true,
      });
      const focusX = this.role === 'ali' ? -0.95 : 0.95;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, focusX * 0.78 + Math.sin(this.elapsed * 0.5) * 0.25, 3.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 2.55, 3.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 6.25, 3.5, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, focusX * 0.3, 5, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.45, 5, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, -1.5, 5, dt);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (this.phase === 'paused') return;

    if (this.phase === 'gameover') {
      this.updateParticles(dt);
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.2);
      const angle = this.elapsed * 0.48;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, Math.sin(angle) * 4.4, 2.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 3.0, 2.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 5.2, 2.2, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this.playerX, 3.5, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.15, 3.5, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, -0.4, 3.5, dt);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (this.fallingHoleTimer > 0) {
      this.fallingHoleTimer = Math.max(0, this.fallingHoleTimer - dt);
      const t = 1 - this.fallingHoleTimer / this.fallingHoleDuration;
      const playerChar = this.role === 'ali' ? this.aliChar : this.blevarkoChar;

      // Drop straight into the dark open manhole while tumbling forward
      this.playerX = THREE.MathUtils.damp(this.playerX, this.fallingHoleX, 16, dt);
      this.playerVy -= 28 * dt;
      this.playerY += this.playerVy * dt;
      const fallZ = THREE.MathUtils.lerp(0, this.fallingHoleZ, Math.min(1, t * 4));
      playerChar.root.position.set(this.playerX, this.playerY, fallZ);
      playerChar.root.rotation.x = t * 1.9;
      playerChar.root.rotation.z = Math.sin(t * 14) * 0.35;
      playerChar.shadow.visible = false;
      playerChar.animate({
        time: this.elapsed * 2.1, dt, runSpeed: 1.2, isGrounded: false, isSliding: false,
        isStumbled: true, vy: this.playerVy, laneBank: 0, squashY: 1.05,
      });

      // Pitch camera over the rim looking down into the abyss
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.5);
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 0.25;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.fallingHoleX + sx, 6, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 2.75, 5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.fallingHoleZ + 3.4, 5, dt);
      _vec3.set(this.fallingHoleX, Math.max(-2.8, this.playerY * 0.8), this.fallingHoleZ);
      this.camera.lookAt(_vec3);

      // Iris closes smoothly to pure black during the second half of the fall (throttled ~15Hz HUD emit)
      this.holeCloseProgress = THREE.MathUtils.clamp((t - 0.36) / 0.58, 0, 1);
      this.updateParticles(dt);
      this.hudFxAccum += dt;
      if (this.hudFxAccum >= 0.066) {
        this.hudFxAccum = 0;
        this.emitHud();
      }

      if (this.fallingHoleTimer <= 0) {
        playerChar.shadow.visible = true;
        playerChar.root.rotation.set(0, 0, 0);
        this.holeCloseProgress = 1;
        this.triggerGameOver(this.role === 'ali' ? 'captured' : 'crashed', 'open_manhole');
      }
      return;
    }

    if (this.winEscapeActive) {
      this.updateWinEscape(dt);
      return;
    }

    if (this.blevKillTimer > 0) {
      this.blevKillTimer = Math.max(0, this.blevKillTimer - dt);
      const t = 1 - this.blevKillTimer / this.blevKillDuration;
      this.aliChar.root.rotation.x = t * 1.35;
      this.aliChar.root.position.y = Math.max(0, Math.sin(t * Math.PI) * 0.65 - t * 0.45);
      this.aliChar.setXrayMode(true);
      this.setAliOverlayLayer(true);
      this.grayscaleBlend = THREE.MathUtils.damp(this.grayscaleBlend, 1.0, 8, dt);
      this.hitFlash = THREE.MathUtils.damp(this.hitFlash, 0.0, 2.5, dt);
      this.holeCloseProgress = THREE.MathUtils.clamp((t - 0.38) / 0.62, 0, 1);
      this.updateParticles(dt * 0.45);
      if (this.grayGradePass) {
        this.grayGradePass.uniforms.uGrayscale.value = this.grayscaleBlend;
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.aliChar.root.position.x * 0.55, 4, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 2.35, 4, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.aliChar.root.position.z + 5.8, 4, dt);
      _vec3.set(this.aliChar.root.position.x, 1.0, this.aliChar.root.position.z);
      this.camera.lookAt(_vec3);
      this.hudFxAccum += dt;
      if (this.hudFxAccum >= 0.066) {
        this.hudFxAccum = 0;
        this.emitHud();
      }

      if (this.blevKillTimer <= 0) {
        this.aliChar.setXrayMode(false);
        this.setAliOverlayLayer(false);
        this.aliChar.root.rotation.set(0, 0, 0);
        this.blevarkoChar.root.visible = true;
        this.holeCloseProgress = 1;
        this.triggerGameOver('caught_ali', 'victory_catch');
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
      return;
    }

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 2.4);

    // Slow-motion bullet time during Blevarko's glass first-person aim & throw!
    const realDt = dt;
    const isGlassActive = this.role === 'blevarko' && this.glassMode !== 'none';
    const timeScale = this.glassMode === 'aiming' ? 0.14 : this.glassMode === 'flying' ? 0.22 : 1.0;
    dt = realDt * timeScale;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);

    // Gentle asymptotic speed curve: slower max speed and gradual acceleration
    const progress = 1 - Math.exp(-this.distance / 2200);
    const cruiseSpeed = THREE.MathUtils.lerp(this.baseStartSpeed, this.maxCruiseSpeed, progress);
    this.stumbleSpeedFactor = THREE.MathUtils.damp(this.stumbleSpeedFactor, 1.0, 2.0, dt);
    this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, cruiseSpeed * this.stumbleSpeedFactor, 4.5, dt);

    const dz = this.currentSpeed * dt;
    this.distance += dz;
    // Flat Subway Surfers score: distance + flat coin bonus (zero multiplier!)
    this.score = this.distance * 10 + this.runCoins * 25 + this.flatBonusScore;

    if (this.role === 'ali') {
      if (!this.escapePlaced && this.score >= 8400) {
        this.placeEscapeRouteOnHorizon();
      }
      if (this.score >= ALI_WIN_SCORE) {
        this.score = ALI_WIN_SCORE - 1;
      }
      if (this.stumbleTimer <= 0) this.gap = Math.min(0.88, this.gap + dt * 0.03);
    } else {
      // Blevarko wins when Ali's health hits 0 via glass throws!
      if (!isGlassActive) {
        this.timeLeft -= realDt;
        if (this.stumbleTimer <= 0) {
          this.gap = Math.max(0.24, this.gap - dt * 0.015);
        }
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this.triggerGameOver('escaped', 'time_out');
          return;
        }
      }
      if (this.alleyPhase === 'none' && !isGlassActive && this.distance >= this.nextAlleyDist - 58) {
        this.placeAlleyOnHorizon();
      }
      if (this.alleyPhase === 'approach' && this.alleyRig.root.position.z > -16 && this.glassMode !== 'none') {
        this.demolishActiveGlass(true);
      }
      if (this.alleyPhase === 'enter' || this.alleyPhase === 'parkour' || this.alleyPhase === 'exit') {
        if (this.glassMode !== 'none' || this.glassPowerupActive) {
          this.demolishActiveGlass(false);
        }
        this.updateAlleyWorldSequence(dt, realDt);
        this.updateParticles(dt);
        return;
      }
      this.trySpawnGlassPowerup();
    }

    this.scrollChunks(dz);
    this.updatePedestrians(dt, dz);
    if (this.role === 'ali' && this.escapePlaced && this.escapeChunk.position.z >= -4.2) {
      this.beginAliWinTurn();
      return;
    }
    if (this.role === 'blevarko' && this.alleyPhase === 'approach') {
      if (!this.alleyCuePlayed && this.alleyRig.root.position.z > -38) {
        this.alleyCuePlayed = true;
        this.audio.playAlleyCue();
      }
      if (this.alleyRig.root.position.z >= -4.2) {
        this.beginAlleyTurn();
        return;
      }
    }
    this.spawnZCursor += dz;
    while (
      this.spawnZCursor > -96 &&
      !(this.escapePlaced && this.spawnZCursor <= this.escapeChunk.position.z + 20) &&
      !(this.alleyPhase === 'approach' && this.spawnZCursor <= this.alleyRig.root.position.z + 20)
    ) {
      this.spawnNextPattern();
    }

    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.clamp(
      THREE.MathUtils.damp(this.playerX, LANES[this.targetLane], 19.5, dt),
      LANES[0],
      LANES[2],
    );
    this.laneBank = THREE.MathUtils.damp(this.laneBank, THREE.MathUtils.clamp(((this.playerX - prevX) / dt) * 0.085, -1, 1), 14, dt);

    if (this.bufferedLaneDelta !== 0 && Math.abs(this.playerX - LANES[this.targetLane]) < 0.25) {
      const next = this.targetLane + this.bufferedLaneDelta;
      if (next >= 0 && next <= 2) {
        this.targetLane = next;
        this.audio.playSwipe();
      }
      this.bufferedLaneDelta = 0;
    }

    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    const isSlidingNow = this.slideTimer > 0;
    const pMinX = this.playerX - PLAYER_HITBOX.halfW;
    const pMaxX = this.playerX + PLAYER_HITBOX.halfW;
    const pMinZ = -PLAYER_HITBOX.halfD;
    const pMaxZ = PLAYER_HITBOX.halfD;
    const pHeight = isSlidingNow ? PLAYER_HITBOX.slideH : PLAYER_HITBOX.standH;
    const logicalLane = this.getLogicalLane();

    // 1. Build compact Factorio-style active-index lists & advance pooled buses/obstacles in ONE pass
    _activeBusIdx.length = 0;
    for (let i = 0; i < this.busPool.length; i++) {
      const b = this.busPool[i];
      if (!b.active) continue;
      b.z += dz + b.speed * dt;
      _activeBusIdx.push(i);
    }
    _activeObsIdx.length = 0;
    for (let i = 0; i < this.obstaclePool.length; i++) {
      const o = this.obstaclePool[i];
      if (!o.active) continue;
      o.z += dz + o.speed * dt;
      _activeObsIdx.push(i);
    }

    // Clamp moving buses using compact active lists + 22m Z fast-reject
    for (let ai = 0; ai < _activeBusIdx.length; ai++) {
      const bi = _activeBusIdx[ai];
      const b = this.busPool[bi];
      if (b.speed <= 0) continue;
      const myHalfL = BUS_LENGTH / 2;
      const minGap = 2.2;
      for (let aj = 0; aj < _activeBusIdx.length; aj++) {
        const bj = _activeBusIdx[aj];
        if (bi === bj) continue;
        const other = this.busPool[bj];
        if (other.lane !== b.lane || other.z <= b.z || other.z - b.z > 22) continue;
        const maxAllowedZ = other.z - BUS_LENGTH / 2 - myHalfL - minGap;
        if (b.z > maxAllowedZ) {
          b.z = maxAllowedZ;
          b.speed = Math.min(b.speed, other.speed);
        }
      }
      for (let aj = 0; aj < _activeObsIdx.length; aj++) {
        const other = this.obstaclePool[_activeObsIdx[aj]];
        if (other.lane !== b.lane || other.z <= b.z || other.z - b.z > 22) continue;
        const oHalfL = this.getObstacleHalfL(other);
        const maxAllowedZ = other.z - oHalfL - myHalfL - minGap;
        if (b.z > maxAllowedZ) {
          b.z = maxAllowedZ;
          b.speed = Math.min(b.speed, other.speed);
        }
      }
    }

    // Clamp moving cars & triporteurs using compact active lists + 22m Z fast-reject
    for (let ai = 0; ai < _activeObsIdx.length; ai++) {
      const oi = _activeObsIdx[ai];
      const o = this.obstaclePool[oi];
      if ((o.type !== 'car' && o.type !== 'triporteur') || o.speed <= 0) continue;
      const myHalfL = this.getObstacleHalfL(o);
      const minGap = 1.8;
      for (let aj = 0; aj < _activeBusIdx.length; aj++) {
        const other = this.busPool[_activeBusIdx[aj]];
        if (other.lane !== o.lane || other.z <= o.z || other.z - o.z > 22) continue;
        const maxAllowedZ = other.z - BUS_LENGTH / 2 - myHalfL - minGap;
        if (o.z > maxAllowedZ) {
          o.z = maxAllowedZ;
          o.speed = Math.min(o.speed, other.speed);
        }
      }
      for (let aj = 0; aj < _activeObsIdx.length; aj++) {
        const oj = _activeObsIdx[aj];
        if (oi === oj) continue;
        const other = this.obstaclePool[oj];
        if (other.lane !== o.lane || other.z <= o.z || other.z - o.z > 18) continue;
        const oHalfL = this.getObstacleHalfL(other);
        const maxAllowedZ = other.z - oHalfL - myHalfL - minGap;
        if (o.z > maxAllowedZ) {
          o.z = maxAllowedZ;
          o.speed = Math.min(o.speed, other.speed);
        }
      }
    }

    // 2. Sync mesh Z positions & compute supporting ground from active bus ramps/roofs
    let supportingGround = 0;
    for (let ai = 0; ai < _activeBusIdx.length; ai++) {
      const b = this.busPool[_activeBusIdx[ai]];
      b.inst.group.position.z = b.z;

      if (b.inst.isMoving && b.speed > 0 && b.z > -95 && b.z < 14) {
        const wheelMove = dz + b.speed * dt;
        for (let w = 0; w < b.inst.wheels.length; w++) b.inst.wheels[w].rotation.x += wheelMove * 0.85;
        if (!b.hornPlayed && b.z > -44 && b.z < -24) {
          b.hornPlayed = true;
          this.audio.playBusHorn();
        }
      }

      const busX = LANES[b.lane];
      const distX = Math.abs(this.playerX - busX);
      const busMinZ = b.z - BUS_HITBOX.halfL;
      const busMaxZ = b.z + BUS_HITBOX.halfL;

      if (b.inst.hasRamp && distX < BUS_HITBOX.roofSnapHalfW) {
        const rampStartZ = b.z + BUS_LENGTH / 2 + RAMP_LENGTH;
        const rampEndZ = b.z + BUS_LENGTH / 2;
        if (0 <= rampStartZ + BUS_HITBOX.rampEntryGraceZ && 0 >= rampEndZ - 0.55) {
          const t = THREE.MathUtils.clamp(rampStartZ / RAMP_LENGTH, 0, 1);
          const rH = t * BUS_HEIGHT;
          if (rH > supportingGround) supportingGround = rH;
        }
      }

      if (
        distX < BUS_HITBOX.roofSnapHalfW &&
        0 <= busMaxZ + 0.55 &&
        0 >= busMinZ - 0.55 &&
        this.playerY >= BUS_HITBOX.roofSnapMinY
      ) {
        if (BUS_HEIGHT > supportingGround) supportingGround = BUS_HEIGHT;
        if (!b.roofVisited && this.playerY >= BUS_HEIGHT - 0.25) {
          b.roofVisited = true;
          this.flatBonusScore += 50;
        }
      }
    }

    // Walkable car roofs: support player on top of Petit Taxis, Grand Taxis, sedans, SUVs & vans!
    for (let ai = 0; ai < _activeObsIdx.length; ai++) {
      const o = this.obstaclePool[_activeObsIdx[ai]];
      o.mesh.position.z = o.z;
      if (o.type !== 'car' || !o.carSpec) continue;

      const spec = o.carSpec;
      const ox = LANES[o.lane];
      const distX = Math.abs(this.playerX - ox);
      const roofSnapMinY = spec.roofY - 0.72;
      if (
        distX < spec.halfW + 0.34 &&
        0 <= o.z + spec.halfL + 0.42 &&
        0 >= o.z - spec.halfL - 0.42 &&
        this.playerY >= roofSnapMinY
      ) {
        if (spec.roofY > supportingGround) supportingGround = spec.roofY;
        if (!o.roofVisited && this.playerY >= spec.roofY - 0.25) {
          o.roofVisited = true;
          this.flatBonusScore += 50;
        }
      }
    }

    // 3. Vertical physics (now seamlessly supports both bus roofs/ramps AND car roofs!)
    const wasGrounded = this.isGrounded;
    this.groundY = supportingGround;

    if (!this.isGrounded) {
      this.playerVy -= 42.0 * dt;
      this.playerY += this.playerVy * dt;
    } else if (this.playerY > this.groundY + 0.16) {
      this.isGrounded = false;
      this.coyoteTimer = 0.14;
      this.playerVy = Math.min(this.playerVy, 0);
    } else {
      this.playerY = THREE.MathUtils.damp(this.playerY, this.groundY, 26, dt);
    }

    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.playerY <= this.groundY) {
      this.playerY = this.groundY;
      if (!wasGrounded && this.playerVy < -4) {
        this.squashY = 0.78;
        this.spawnBurst(this.playerX, this.groundY + 0.08, 0, 'dust', 4, 2.5);
        this.audio.playFootstep(this.groundY > 1.2);
      }
      this.playerVy = 0;
      this.isGrounded = true;
      this.coyoteTimer = 0.14;
      if (this.jumpBufferTimer > 0) this.executeJump();
    }

    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    if (this.isGrounded && !isSlidingNow) {
      const sp = Math.floor((this.elapsed * 14.5) / Math.PI);
      if (sp !== this.lastFootstepPhase) {
        this.lastFootstepPhase = sp;
        this.audio.playFootstep(this.groundY > 1.2);
      }
    }

    // 4. Bus collisions, near-misses & despawn (active list only)
    for (let ai = 0; ai < _activeBusIdx.length; ai++) {
      const b = this.busPool[_activeBusIdx[ai]];

      const busX = LANES[b.lane];
      const distX = Math.abs(this.playerX - busX);
      const busMinX = busX - BUS_HITBOX.halfW;
      const busMaxX = busX + BUS_HITBOX.halfW;
      const busMinZ = b.z - BUS_HITBOX.halfL;
      const busMaxZ = b.z + BUS_HITBOX.halfL;

      if (!b.hit && this.invulnTimer <= 0) {
        const overlap = aabbOverlap(
          pMinX, pMaxX, this.playerY, this.playerY + pHeight, pMinZ, pMaxZ,
          busMinX, busMaxX, 0, BUS_HEIGHT - 0.2, busMinZ, busMaxZ,
        );
        const onRampSafe = b.inst.hasRamp && 0 >= b.z + BUS_LENGTH / 2 - 0.55;
        const onRoofSafe = this.playerY >= BUS_HITBOX.roofSnapMinY;

        if (overlap && !onRampSafe && !onRoofSafe) {
          b.hit = true;
          this.triggerGameOver(
            this.role === 'ali' ? 'captured' : 'crashed',
            b.inst.isMoving ? 'bus_moving' : 'bus_headon',
          );
          return;
        }
      }

      if (!b.nearMissed && !b.hit && Math.abs(b.z) < BUS_HITBOX.halfL * 0.5) {
        if (distX > BUS_WIDTH / 2 + 0.05 && distX < 3.0 && this.playerY < BUS_HEIGHT) {
          b.nearMissed = true;
          this.flatBonusScore += 50;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.18);
          this.audio.playNearMiss();
        }
      }

      if (b.z > 24) {
        b.active = false;
        b.inst.group.visible = false;
      }
    }

    // 5. Obstacle collisions (active list only)
    for (let ai = 0; ai < _activeObsIdx.length; ai++) {
      const o = this.obstaclePool[_activeObsIdx[ai]];

      if (o.broken) {
        const upper = o.mesh.userData.upperGroup as THREE.Group | undefined;
        if (upper) {
          upper.position.x += o.breakVx * dt;
          upper.position.y += o.breakVy * dt;
          upper.position.z += o.breakVz * dt;
          o.breakVy -= 28 * dt;
          upper.rotation.x += o.breakRx * dt;
          upper.rotation.z += o.breakRz * dt;
        }
        if (o.z > 20) {
          o.active = false;
          o.mesh.visible = false;
          this.resetObstacleBreakState(o);
        }
        continue;
      }

      const ox = o.mesh.position.x;
      const distX = Math.abs(this.playerX - ox);
      const isCar = o.type === 'car' && o.carSpec != null;
      const hbHalfW = isCar ? o.carSpec!.halfW * 0.9 : OBSTACLE_HITBOXES[o.type].halfW;
      const hbHalfD = isCar ? o.carSpec!.halfL * 0.92 : OBSTACLE_HITBOXES[o.type].halfD;
      const hbMinY = isCar ? 0 : OBSTACLE_HITBOXES[o.type].minY;
      const hbMaxY = isCar ? o.carSpec!.roofY - 0.18 : OBSTACLE_HITBOXES[o.type].maxY;

      // Sliding straight into a traffic sign breaks the pole cleanly off its base for bonus points!
      if (!o.hit && o.type === 'stop_sign' && isSlidingNow && logicalLane === o.lane) {
        if (
          aabbOverlap(
            pMinX, pMaxX, this.playerY, this.playerY + pHeight, pMinZ, pMaxZ,
            ox - hbHalfW, ox + hbHalfW, hbMinY, hbMaxY, o.z - hbHalfD, o.z + hbHalfD,
          )
        ) {
          o.hit = true;
          o.broken = true;
          o.breakVx = (this.playerX >= ox ? -1 : 1) * (4.5 + Math.random() * 2.5);
          o.breakVy = 9.5;
          o.breakVz = -8.0;
          o.breakRx = 9.0;
          o.breakRz = (o.breakVx > 0 ? -1 : 1) * 11.0;
          this.audio.playSignBreak();
          this.spawnBurst(ox, 1.0, o.z, 'gold', 7, 4.5);
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.18);
          this.flatBonusScore += 75;
          continue;
        }
      }

      if (!o.hit && this.invulnTimer <= 0 && logicalLane === o.lane) {
        const onCarRoofSafe = isCar && this.playerY >= o.carSpec!.roofY - 0.72;
        const jumpedOverManhole = o.type === 'open_manhole' && this.playerY > 0.28;
        if (
          !onCarRoofSafe &&
          !jumpedOverManhole &&
          aabbOverlap(
            pMinX, pMaxX, this.playerY, this.playerY + pHeight, pMinZ, pMaxZ,
            ox - hbHalfW, ox + hbHalfW, hbMinY, hbMaxY, o.z - hbHalfD, o.z + hbHalfD,
          )
        ) {
          o.hit = true;
          let cause: DeathCause;
          if (isCar) {
            cause = o.carSpec!.isTaxi ? 'taxi' : 'car';
          } else if (o.type === 'stop_sign') {
            cause = o.signIdx === 9 ? 'stop_sign' : 'traffic_sign';
          } else {
            cause = o.type;
          }

          if (o.type === 'open_manhole') {
            this.fallingHoleTimer = this.fallingHoleDuration;
            this.fallingHoleX = ox;
            this.fallingHoleZ = o.z;
            this.holeCloseProgress = 0;
            this.playerVy = -4.5;
            this.invulnTimer = 2.0;
            this.hitstopTimer = 0;
            this.shakeIntensity = 0.52;
            this.audio.playCrash();
            this.spawnBurst(ox, 0.15, o.z, 'dust', 12, 5.2);
            return;
          }

          // Direct head-on hits with vehicles, dumpsters, or concrete barriers can end the run directly!
          const isDirectFatal =
            (isCar && distX < hbHalfW * 0.74) ||
            ((o.type === 'dumpster' || o.type === 'triporteur') && distX < hbHalfW * 0.78) ||
            (o.type === 'concrete_barrier' && distX < hbHalfW * 0.74 && this.playerY < hbMaxY * 0.65) ||
            ((o.type === 'market_stall' || o.type === 'handcart') && distX < hbHalfW * 0.5 && o.speed === 0 && this.stumbleTimer > 0);
          if (isDirectFatal) {
            this.triggerGameOver(this.role === 'ali' ? 'captured' : 'crashed', cause);
            return;
          }
          this.triggerStumble(cause);
        }
      }

      if (!o.nearMissed && !o.hit && o.z > 0.7 && o.z < 2.2 && logicalLane === o.lane) {
        if (o.type === 'overhead_arch' && isSlidingNow) {
          o.nearMissed = true;
          this.flatBonusScore += 50;
          this.audio.playNearMiss();
        } else if (
          (o.type === 'barricade' ||
            o.type === 'bollard' ||
            o.type === 'concrete_barrier' ||
            o.type === 'open_manhole' ||
            o.type === 'handcart' ||
            o.type === 'moto' ||
            o.type === 'triporteur') &&
          this.playerY >= hbMaxY
        ) {
          o.nearMissed = true;
          this.flatBonusScore += 50;
        }
      }

      if (o.z > 20) {
        o.active = false;
        o.mesh.visible = false;
        this.resetObstacleBreakState(o);
      }
    }

    // Update pooled Moroccan dirham coins (Terraria-style distance culling + shared spin angle)
    this.coinSpinY += dt * 3.4;
    for (let i = 0; i < this.coinPool.length; i++) {
      const c = this.coinPool[i];
      if (!c.active) continue;
      c.z += dz;
      c.mesh.position.z = c.z;
      if (c.z > -68 && c.z < 6) {
        c.mesh.position.y = c.y + Math.sin(this.elapsed * 4.5 + c.phase) * 0.14;
        c.mesh.rotation.y = this.coinSpinY + c.phase;
      }

      if (
        c.z > -1.35 &&
        c.z < 1.35 &&
        Math.abs(this.playerX - c.x) < 1.15 &&
        Math.abs(this.playerY + 0.9 - c.y) < 1.55
      ) {
        c.active = false;
        c.mesh.visible = false;
        this.runCoins += c.value;
        if (this.role === 'blevarko') {
          this.gap = Math.max(0.01, this.gap - 0.014 - Math.min(0.036, c.value * 0.004));
        }
        this.audio.playCoin(c.value >= 10 ? 8 : c.value >= 5 ? 6 : c.value >= 2 ? 3 : 1);
        this.spawnBurst(c.x, c.y, c.z, 'gold', c.value >= 5 ? 6 : 4, 3.2);
        continue;
      }

      if (c.z > 18) {
        c.active = false;
        c.mesh.visible = false;
      }
    }

    // Update glass power-up pickup (Blevarko only)
    if (this.glassPowerupActive) {
      this.glassPowerupZ += dz;
      this.glassPowerup.group.position.set(this.glassPowerupX, 0, this.glassPowerupZ);
      this.glassPowerup.core.position.y = 1.15 + Math.sin(this.elapsed * 4.5) * 0.16;
      this.glassPowerup.core.rotation.y += realDt * 2.1;
      const ringPulse = 1 + Math.sin(this.elapsed * 6.0) * 0.12;
      this.glassPowerup.ring.scale.setScalar(ringPulse);

      if (
        this.role === 'blevarko' &&
        this.glassMode === 'none' &&
        Math.abs(this.glassPowerupZ) < 1.55 &&
        Math.abs(this.playerX - this.glassPowerupX) < 1.35 &&
        this.playerY < 2.2
      ) {
        this.enterGlassAimMode();
      } else if (this.glassPowerupZ > 18) {
        this.glassPowerupActive = false;
        this.glassPowerup.group.visible = false;
        this.glassSpawnDist = this.distance + 45;
      }
    }

    // Update collectible crimson blood drops (distance-culled trig!)
    for (let i = 0; i < this.bloodPool.length; i++) {
      const b = this.bloodPool[i];
      if (!b.active) continue;
      b.z += dz;
      b.inst.group.position.set(b.x, 0, b.z);
      if (b.z > -72 && b.z < 12) {
        b.inst.orb.position.y = 0.62 + Math.sin(this.elapsed * 5.2 + b.phase) * 0.13;
        b.inst.orb.rotation.y += realDt * 2.8;
        const rp = 0.94 + Math.sin(this.elapsed * 6.4 + b.phase) * 0.14;
        b.inst.ring.scale.setScalar(rp);
      }

      if (
        this.role === 'blevarko' &&
        b.z > -1.6 &&
        b.z < 1.6 &&
        Math.abs(this.playerX - b.x) < 1.45 &&
        this.playerY < 1.75
      ) {
        b.active = false;
        b.inst.group.visible = false;
        this.bloodCollected += 1;
        this.flatBonusScore += 200;
        this.timeLeft = Math.min(this.maxTime + 15, this.timeLeft + 2.8);
        this.gap = Math.max(0.24, this.gap - 0.05);
        this.hitFlash = Math.max(this.hitFlash, 0.25);
        this.audio.playBloodCollect();
        this.spawnBurst(b.x, 0.65, b.z, 'red', 9, 4.2);
        continue;
      }
      if (b.z > 20) {
        b.active = false;
        b.inst.group.visible = false;
      }
    }

    // Characters
    const playerChar = this.role === 'ali' ? this.aliChar : this.blevarkoChar;
    const rivalChar = this.role === 'ali' ? this.blevarkoChar : this.aliChar;

    playerChar.root.position.set(this.playerX, this.playerY, 0);
    playerChar.shadow.position.y = this.groundY - this.playerY + 0.025;
    const sc = THREE.MathUtils.clamp(1 - (this.playerY - this.groundY) * 0.14, 0.42, 1);
    playerChar.shadow.scale.set(
      (this.role === 'ali' ? 1.25 : 1.5) * sc,
      1,
      (this.role === 'ali' ? 1.35 : 1.55) * sc,
    );

    playerChar.animate({
      time: this.elapsed,
      dt,
      runSpeed: THREE.MathUtils.clamp((this.currentSpeed - 13) / 22, 0.3, 1.35),
      isGrounded: this.isGrounded,
      isSliding: isSlidingNow,
      isStumbled: this.stumbleTimer > 0,
      vy: this.playerVy,
      laneBank: this.laneBank,
      squashY: this.squashY,
    });

    if (this.role === 'ali') {
      this.updateAliGlassAmbush(dt);
      const chaseZ = THREE.MathUtils.lerp(1.5, 7.6, this.gap);
      const targetRivalX = this.ambushState !== 'idle' ? LANES[this.ambushLane] : this.playerX;
      rivalChar.root.position.x = THREE.MathUtils.damp(rivalChar.root.position.x, targetRivalX, 5.2, dt);
      rivalChar.root.position.y = THREE.MathUtils.damp(rivalChar.root.position.y, this.playerY * 0.65, 7, dt);
      rivalChar.root.position.z = THREE.MathUtils.damp(rivalChar.root.position.z, chaseZ, 4.5, dt);
      rivalChar.shadow.position.y = 0.025;
      // Drive Blevarko's wind-up -> whip throw pose during the ambush warning & launch!
      let throwProgress = 0;
      if (this.ambushState === 'warning' && this.ambushTimer < 0.34) {
        throwProgress = THREE.MathUtils.clamp(((0.34 - this.ambushTimer) / 0.34) * 0.48, 0, 0.48);
      } else if (this.ambushThrowAnimTimer > 0) {
        throwProgress = THREE.MathUtils.clamp(0.48 + (1 - this.ambushThrowAnimTimer / 0.32) * 0.52, 0.48, 1);
      }
      rivalChar.animate({
        time: this.elapsed + 0.35, dt, runSpeed: isGlassActive ? 0.35 : 1.0, isGrounded: true, isSliding: false,
        isStumbled: false, vy: 0, laneBank: 0, squashY: 1, throwProgress,
      });
    } else {
      const leadZ = -THREE.MathUtils.lerp(6.8, 16.5, this.gap);
      this.updateRivalAliAI(dt, leadZ, isGlassActive);
    }

    // Update Blevarko glass aiming / flight logic & live 3D trajectory arc
    if (this.role === 'blevarko' && this.glassMode === 'aiming') {
      this.glassTimer -= realDt;
      if (this.glassTimer <= 0) {
        this.exitGlassMode();
      } else {
        this.computeGlassLaunch(_vec3, _vec3b);
        this.updateAimPowerColor();
        const aliX = this.aliChar.root.position.x;
        const aliY = this.aliChar.root.position.y;
        const aliZ = this.aliChar.root.position.z;
        const speedZ = Math.max(1, -_vec3b.z);
        const maxArcT = THREE.MathUtils.clamp((_vec3.z - aliZ) / speedZ + 0.06, 0.25, 1.35);

        let onTarget = false;
        let retX = _vec3.x;
        let retY = _vec3.y;
        let retZ = aliZ;
        for (let i = 0; i < this.aimDotCount; i++) {
          const frac = (i + 1) / this.aimDotCount;
          const t = frac * maxArcT;
          const px = _vec3.x + _vec3b.x * t;
          const py = _vec3.y + _vec3b.y * t - 0.5 * this.glassGravity * t * t;
          const pz = _vec3.z + _vec3b.z * t;
          if (py >= 0.08) {
            _instScale.setScalar(THREE.MathUtils.lerp(0.65, 1.2, frac));
            _instMat4.compose(_instPos.set(px, py, pz), _instQuat, _instScale);
          } else {
            _instScale.set(0, 0, 0);
            _instMat4.compose(_instPos.set(0, -50, 0), _instQuat, _instScale);
          }
          this.aimDotsInst.setMatrixAt(i, _instMat4);
          if (Math.abs(pz - aliZ) < 1.05 && Math.abs(px - aliX) < 0.95 && py >= aliY && py <= aliY + 2.2) {
            onTarget = true;
          }
          if (i === this.aimDotCount - 1) {
            retX = px;
            retY = Math.max(0.25, py);
            retZ = pz;
          }
        }
        this.aimDotsInst.visible = true;
        this.aimDotsInst.instanceMatrix.needsUpdate = true;
        // Zero snapping: reticle strictly tracks the player's exact manual arc endpoint
        this.glassLocked = onTarget;
        this.aimReticle.visible = true;
        this.aimReticle.position.set(retX, retY, retZ + 0.15);
        const rPulse = onTarget ? 1.18 + Math.sin(this.elapsed * 16) * 0.12 : 0.88;
        this.aimReticle.scale.setScalar(rPulse);
        this.aimReticleMat.opacity = onTarget ? 1.0 : 0.78;

        // Position held glass bottle in first-person bottom-right hand pulling back with charge!
        const pull = this.glassDragging ? this.glassPower : 0.25;
        const jitter = this.glassDragging && pull > 0.72 ? (Math.random() - 0.5) * 0.015 : 0;
        this.glassHandMesh.visible = true;
        this.glassHandMesh.position.set(
          this.playerX + 0.42 - this.glassAimX * 0.14 + jitter,
          this.playerY + 1.34 - pull * 0.14 + Math.sin(this.elapsed * 3.5) * 0.018,
          -0.68 + pull * 0.22,
        );
        this.glassHandMesh.rotation.set(0.35 + pull * 0.45, -this.glassAimX * 0.5, -0.35);
      }
    } else if (this.role === 'blevarko' && this.glassMode === 'flying') {
      const projDt = realDt * 0.68;
      this.projPrevPos.copy(this.projPos);
      this.projVel.y -= this.glassGravity * projDt;
      this.projPos.addScaledVector(this.projVel, projDt);
      this.glassProjMesh.position.copy(this.projPos);
      this.glassProjMesh.rotation.x += realDt * 15;
      this.glassProjMesh.rotation.z += realDt * 10;

      this.glassTrailAccum += realDt;
      if (this.glassTrailAccum >= 0.03) {
        this.glassTrailAccum = 0;
        this.spawnBurst(this.projPos.x, this.projPos.y, this.projPos.z, 'glass', 1, 0.8);
      }

      // Swept segment-vs-box hit check against Ali (including Ali's live jump height!)
      const aliX = this.aliChar.root.position.x;
      const aliY = this.aliChar.root.position.y;
      const aliZ = this.aliChar.root.position.z;
      let hitAli = false;
      for (let step = 0; step <= 4; step++) {
        _vec3c.lerpVectors(this.projPrevPos, this.projPos, step / 4);
        if (
          Math.abs(_vec3c.x - aliX) < 1.02 &&
          Math.abs(_vec3c.z - aliZ) < 1.1 &&
          _vec3c.y >= aliY - 0.1 &&
          _vec3c.y <= aliY + 2.3
        ) {
          hitAli = true;
          break;
        }
      }

      if (hitAli) {
        const powerNorm = THREE.MathUtils.clamp((this.thrownGlassPower - 0.25) / 0.75, 0, 1);
        const damage = Math.round(THREE.MathUtils.lerp(10, 38, powerNorm));
        this.audio.playGlassShatter();
        this.spawnBurst(aliX, aliY + 1.15, aliZ, 'glass', 10 + Math.round(powerNorm * 8), 5.2 + powerNorm * 2.0);
        this.spawnBurst(aliX, aliY + 1.1, aliZ, 'red', 10 + Math.round(powerNorm * 10), 4.8 + powerNorm * 2.2);
        this.hitFlash = 0.65 + powerNorm * 0.35;
        this.shakeIntensity = 0.42 + powerNorm * 0.45;
        this.hitstopTimer = 0.06 + powerNorm * 0.06;
        this.aliHealth = Math.max(0, this.aliHealth - damage);
        this.flatBonusScore += 200 + damage * 10;
        this.spawnBloodDropsFromAli(aliX, aliZ, powerNorm);
        this.hideGlassVisuals();

        if (this.aliHealth <= 0) {
          this.glassMode = 'none';
          this.glassTimer = 0;
          this.blevKillTimer = this.blevKillDuration;
          this.holeCloseProgress = 0;
          this.audio.playVictory();
          this.emitHud();
          return;
        }
        this.exitGlassMode();
      } else if (this.projPos.y <= 0.1 || this.projPos.z < aliZ - 14) {
        this.audio.playGlassShatter();
        this.spawnBurst(this.projPos.x, Math.max(0.25, this.projPos.y), this.projPos.z, 'glass', 12, 4.8);
        this.shakeIntensity = 0.25;
        this.exitGlassMode();
      }
    }

    this.updateParticles(realDt * (isGlassActive ? 0.55 : 1.0));

    // Smooth grayscale noir sky/fog blend during slow-mo first-person throw (zero allocation!)
    const targetGray = isGlassActive ? 1.0 : 0.0;
    this.grayscaleBlend = THREE.MathUtils.damp(this.grayscaleBlend, targetGray, 9, realDt);
    _skyCurrent.copy(_skyWarm).lerp(_skyNoir, this.grayscaleBlend);
    this.scene.background = _skyCurrent;
    if (this.scene.fog) (this.scene.fog as THREE.Fog).color.copy(_skyCurrent);

    // Camera follow (glides smoothly into TRUE FIRST-PERSON POV during glass mode!)
    this.shakeIntensity = Math.max(0, this.shakeIntensity - realDt * 2.8);
    const shakeX = (Math.random() - 0.5) * this.shakeIntensity * 0.44;
    const shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.36;
    const portraitExtraFov = this.camera.aspect < 0.65 ? 8 : this.camera.aspect < 0.85 ? 4 : 0;
    const speedRatio = THREE.MathUtils.clamp((this.currentSpeed - this.baseStartSpeed) / (this.maxCruiseSpeed - this.baseStartSpeed), 0, 1.2);

    if (this.glassMode === 'aiming') {
      const targetFov = 64 + portraitExtraFov - (this.glassDragging ? this.glassPower * 10 : 0);
      const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, realDt);
      if (Math.abs(nextFov - this.camera.fov) > 0.05) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.playerX + shakeX * 0.35, 11, realDt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.playerY + 1.66 + Math.sin(this.elapsed * 3.5) * 0.015, 11, realDt) + shakeY * 0.35;
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 0.05, 11, realDt);
      this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, -this.glassAimX * 0.035, 8, realDt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this.playerX + this.glassAimX * 3.0, 9, realDt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.25 + this.glassAimY * 0.65, 9, realDt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, Math.min(-10, this.aliChar.root.position.z), 8, realDt);
      this.camera.lookAt(this.camLook);
    } else if (this.glassMode === 'flying') {
      const nextFov = THREE.MathUtils.damp(this.camera.fov, 60 + portraitExtraFov, 6, realDt);
      if (Math.abs(nextFov - this.camera.fov) > 0.05) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, THREE.MathUtils.lerp(this.playerX, this.projPos.x, 0.32), 7, realDt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 1.85, 7, realDt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 0.25, 7, realDt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this.projPos.x, 12, realDt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, Math.max(0.8, this.projPos.y), 12, realDt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, this.projPos.z - 2.0, 12, realDt);
      this.camera.lookAt(this.camLook);
    } else {
      const nextFov = THREE.MathUtils.damp(this.camera.fov, 60 + portraitExtraFov + speedRatio * 7.0, 7, realDt);
      if (Math.abs(nextFov - this.camera.fov) > 0.05) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.playerX * 0.72 + shakeX, 9, realDt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 4.35 + this.playerY * 0.65, 8, realDt) + shakeY;
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 7.6 + speedRatio * 1.1, 5, realDt);
      this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, -this.laneBank * 0.045, 9, realDt);

      const escapeReveal =
        this.escapePlaced && this.escapeChunk.position.z > -52
          ? THREE.MathUtils.clamp((this.escapeChunk.position.z + 52) / 52, 0, 1)
          : 0;
      const alleyReveal =
        this.alleyPhase === 'approach' && this.alleyRig.root.position.z > -54
          ? THREE.MathUtils.clamp((this.alleyRig.root.position.z + 54) / 54, 0, 1) * (this.alleySide || 1)
          : 0;
      const lookBiasX = escapeReveal * 1.45 + alleyReveal * 1.35;
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this.playerX * 0.48 + lookBiasX, 6.2, realDt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.85 + this.playerY * 0.55, 6.2, realDt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, -12, 6.2, realDt);
      this.camera.lookAt(this.camLook);
    }

    // Update sunlit floating dust motes identically in both quality modes
    if (this.dustMoteGeo) {
      const posAttr = this.dustMoteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let mz = posAttr.getZ(i) + dz * 0.9;
        if (mz > 14) mz -= 84;
        posAttr.setZ(i, mz);
      }
      posAttr.needsUpdate = true;
    }

    // Update ultra-lean noir slow-mo shader uniforms only when used
    if (this.grayGradePass) {
      this.grayGradePass.uniforms.uVignette.value = 0.30 + speedRatio * 0.14 + this.grayscaleBlend * 0.22;
      this.grayGradePass.uniforms.uGrayscale.value = this.grayscaleBlend;
    }

    // Throttled HUD updates (~12.5Hz) instead of every frame to avoid React reconciliation spikes on mobile
    this.hudEmitAccum += realDt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateWinEscape(dt: number): void {
    this.winEscapeTimer += dt;
    const u = Math.min(1, this.winEscapeTimer / this.winEscapeDuration);
    // Ease-out curve so initial entry speed matches live sprint momentum and glides gently into the alley
    const s = 1 - Math.pow(1 - u, 1.3);

    // Smoothly bleed off straight-road Z scroll so the intersection glides cleanly under Ali's feet
    const prevChunkZ = this.escapeChunk.position.z;
    const nextChunkZ = THREE.MathUtils.damp(prevChunkZ, 0, 5.2, dt);
    const stepZ = nextChunkZ - prevChunkZ;
    if (stepZ > 0) {
      this.scrollChunks(stepZ);
      this.updatePedestrians(dt, stepZ);
    }

    // Quadratic Bezier curve anchored directly to Ali's live gameplay position & forward heading
    const intZ = this.escapeChunk.position.z;
    const p0x = this.winStartX;
    const p0z = this.winStartLocalZ;
    const p1x = Math.min(this.winStartX + 0.45, 3.6);
    const p1z = -0.35;
    const p2x = 34;
    const p2z = 0;

    const omt = 1 - s;
    const localX = omt * omt * p0x + 2 * omt * s * p1x + s * s * p2x;
    const localZ = omt * omt * p0z + 2 * omt * s * p1z + s * s * p2z;
    const ax = localX;
    const az = intZ + localZ;
    this.playerX = ax;
    this.playerY = THREE.MathUtils.damp(this.playerY, 0, 10, dt);

    // Derive heading & banking lean straight from the curve tangent (-Z rotated by yaw -> +X at -PI/2)
    const tx = 2 * omt * (p1x - p0x) + 2 * s * (p2x - p1x);
    const tz = 2 * omt * (p1z - p0z) + 2 * s * (p2z - p1z);
    const targetYaw = Math.atan2(-tx, -tz);
    const prevYaw = this.winPrevYaw;
    const yaw = THREE.MathUtils.damp(prevYaw, targetYaw, 10.5, dt);
    const bank = THREE.MathUtils.clamp(((yaw - prevYaw) / dt) * 0.11, -0.26, 0.26);
    this.winPrevYaw = yaw;

    this.aliChar.root.position.set(ax, this.playerY, az);
    this.aliChar.root.rotation.set(0, yaw, bank);
    this.aliChar.shadow.position.y = 0.025 - this.playerY;
    this.aliChar.animate({
      time: this.elapsed * (1.24 - u * 0.08),
      dt,
      runSpeed: 1.24 - u * 0.14,
      isGrounded: true,
      isSliding: false,
      isStumbled: false,
      vy: 0,
      laneBank: THREE.MathUtils.clamp(-bank * 2.4, -1, 1),
      squashY: 1,
    });

    this.winDustAccum += dt;
    if (this.winDustAccum >= 0.065 && u < 0.9) {
      this.winDustAccum = 0;
      this.spawnBurst(ax - 0.3, 0.14, az, u < 0.32 ? 'gold' : 'dust', 3, 2.5);
    }

    // Polished dual-runner chase: Blevarko sprints hard around the SAME right curve right behind Ali!
    const sb = THREE.MathUtils.clamp(s * 0.94 - 0.24, 0, 1);
    const bStartX = this.winBlevStartX;
    const bStartZ = this.winBlevStartZ - intZ;
    const bp1x = Math.min(bStartX + 0.75, 2.9);
    const bp1z = 0.85;
    const bp2x = 31.5;
    const bp2z = 0.75;
    const omb = 1 - sb;
    const blevLocalX = sb <= 0
      ? THREE.MathUtils.lerp(bStartX, bp1x, Math.min(1, u * 3.1) * 0.45)
      : omb * omb * bStartX + 2 * omb * sb * bp1x + sb * sb * bp2x;
    const blevLocalZ = sb <= 0
      ? THREE.MathUtils.lerp(bStartZ, bp1z, Math.min(1, u * 3.1) * 0.45)
      : omb * omb * bStartZ + 2 * omb * sb * bp1z + sb * sb * bp2z;
    const bx = blevLocalX;
    const bz = intZ + blevLocalZ;

    // Curve tangent for Blevarko so he banks aggressively chasing Ali into the right route
    const btx = 2 * omb * (bp1x - bStartX) + 2 * sb * (bp2x - bp1x);
    const btz = 2 * omb * (bp1z - bStartZ) + 2 * sb * (bp2z - bp1z);
    const bTargetYaw = Math.atan2(-btx, -btz);
    const prevBYaw = this.winPrevBlevYaw;
    const blevYaw = THREE.MathUtils.damp(prevBYaw, bTargetYaw, 9.5, dt);
    const blevBank = THREE.MathUtils.clamp(((blevYaw - prevBYaw) / Math.max(0.001, dt)) * 0.13, -0.32, 0.32);
    this.winPrevBlevYaw = blevYaw;

    // Desperate overhand bottle-throw reach as Blevarko rounds the corner behind Ali
    this.winThrowPulse = u > 0.34 && u < 0.78 ? (u - 0.34) / 0.44 : 0;

    this.blevarkoChar.root.position.set(bx, 0, bz);
    this.blevarkoChar.root.rotation.set(0, blevYaw, blevBank);
    this.blevarkoChar.shadow.position.y = 0.025;
    this.blevarkoChar.animate({
      time: this.elapsed * 1.18,
      dt,
      runSpeed: 1.28 - u * 0.08,
      isGrounded: true,
      isSliding: false,
      isStumbled: false,
      vy: 0,
      laneBank: THREE.MathUtils.clamp(-blevBank * 2.2, -1, 1),
      squashY: 1,
      throwProgress: this.winThrowPulse,
    });
    if (this.winDustAccum === 0 && u > 0.12 && u < 0.88) {
      this.spawnBurst(bx - 0.25, 0.12, bz, 'dust', 2, 2.2);
    }

    // Dynamic cinematic sweep framing BOTH Ali tearing right & Blevarko lunging after him
    const w = this.renderer.domElement.clientWidth || window.innerWidth;
    const h = this.renderer.domElement.clientHeight || window.innerHeight;
    const portraitExtraFov = w / h < 0.65 ? 7 : w / h < 0.85 ? 4 : 0;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, 61 + portraitExtraFov + u * 6.5, 4.0, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.05) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, -2.6 + u * 9.8, 3.1, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 3.85 - Math.sin(u * Math.PI) * 0.55, 3.1, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 9.8 - u * 2.1, 3.1, dt);
    this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, -Math.sin(u * Math.PI) * 0.085, 3.5, dt);
    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, Math.min(18.5, (ax * 0.68 + bx * 0.32) + 1.4), 3.8, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.55, 3.8, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, (az + bz) * 0.35, 3.8, dt);
    this.camera.lookAt(this.camLook);

    // Smoothly close screen iris into win.mp4 right as Ali escapes down the alley (throttled ~15Hz HUD emit)
    this.holeCloseProgress = THREE.MathUtils.clamp((u - 0.78) / 0.22, 0, 1);
    this.updateParticles(dt);
    this.hudFxAccum += dt;
    if (this.hudFxAccum >= 0.066) {
      this.hudFxAccum = 0;
      this.emitHud();
    }

    if (u >= 1) {
      this.holeCloseProgress = 1;
      this.triggerGameOver('ali_won', 'ali_victory');
      this.winEscapeActive = false;
    }
  }

  private scrollChunks(dz: number): void {
    const minBackZ = CHUNK_LENGTH * 1.4;
    for (let i = 0; i < this.chunks.length; i++) this.chunks[i].position.z += dz;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      if (
        c.position.z > minBackZ &&
        !(this.escapePlaced && c === this.swappedChunk) &&
        !(this.alleyPhase !== 'none' && c === this.swappedAlleyChunk)
      ) {
        let furthestZ = 0;
        for (let j = 0; j < this.chunks.length; j++) {
          if (this.chunks[j].position.z < furthestZ) furthestZ = this.chunks[j].position.z;
        }
        c.position.z = furthestZ - CHUNK_LENGTH;
      }
    }
    if (this.escapePlaced && this.swappedChunk) {
      this.escapeChunk.position.z = this.swappedChunk.position.z;
    }
    if (this.alleyPhase !== 'none' && this.swappedAlleyChunk) {
      this.alleyRig.root.position.z = this.swappedAlleyChunk.position.z;
    }
  }

  private updateParticles(dt: number): void {
    if (this.activeParticleCount <= 0) return;
    let dirty = false;
    for (let i = 0; i < this.particlePool.length; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.activeParticleCount--;
        _instScale.set(0, 0, 0);
        _instMat4.compose(_instPos.set(0, -50, 0), _instQuat, _instScale);
        this.particleInst.setMatrixAt(i, _instMat4);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      _instScale.setScalar(p.scale * (1 - p.life / p.maxLife));
      _instMat4.compose(_instPos.set(p.x, p.y, p.z), _instQuat, _instScale);
      this.particleInst.setMatrixAt(i, _instMat4);
    }
    if (dirty) {
      this.particleInst.instanceMatrix.needsUpdate = true;
      if (this.activeParticleCount <= 0) {
        this.activeParticleCount = 0;
        this.particleInst.visible = false;
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.clearTimeout(this.resizeTimer);
    this.fpsEl = null;

    window.removeEventListener('resize', this.handleResizeDebounced);
    window.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    const el = this.renderer.domElement;
    el.removeEventListener('touchstart', this.handleTouchStart);
    el.removeEventListener('touchmove', this.handleTouchMove);
    el.removeEventListener('touchend', this.handleTouchEnd);
    el.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    el.removeEventListener('webglcontextlost', this.handleContextLost);
    el.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.skyGeo?.dispose();
    this.skyMat?.dispose();
    this.sunDiscGeo?.dispose();
    this.sunDiscMat?.dispose();
    this.sunHaloGeo?.dispose();
    this.sunHaloMat?.dispose();
    this.dustMoteGeo?.dispose();
    this.dustMoteMat?.dispose();
    this.grayComposer?.dispose();
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.particleInst?.dispose();
    this.aimDotGeo.dispose();
    this.aimDotMat.dispose();
    this.aimDotsInst?.dispose();
    this.aimReticleGeo.dispose();
    this.aimReticleMat.dispose();
    for (let i = 0; i < this.ambushGeos.length; i++) this.ambushGeos[i].dispose();
    for (let i = 0; i < this.ambushMats.length; i++) this.ambushMats[i].dispose();
    this.alleyRig?.dispose();
    this.aliChar?.dispose?.();
    this.blevarkoChar?.dispose?.();
    this.geos?.dispose();
    this.mats?.dispose();
    this.textures?.dispose();
    this.pmremGenerator?.dispose();
    this.envRenderTarget?.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
  }
}
