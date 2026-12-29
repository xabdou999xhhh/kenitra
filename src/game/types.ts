export type Role = 'ali' | 'blevarko';
export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type RenderQuality = 'auto' | 'low';

export type EndReason =
  | 'captured'
  | 'caught_ali'
  | 'escaped'
  | 'crashed'
  | 'ali_won';

export const ALI_WIN_SCORE = 10000;
export const ALI_MAX_HEALTH = 100;
export const GLASS_HIT_DAMAGE = 20;

export type GlassMode = 'none' | 'aiming' | 'flying';

export type AlleyPhase = 'none' | 'approach' | 'enter' | 'parkour' | 'exit';
export type ParkourAction = 'vault' | 'wallrun_left' | 'wallrun_right' | 'slide';

export type CoinDenomination = 1 | 2 | 5 | 10;

export type DeathCause =
  | 'bus_headon'
  | 'bus_moving'
  | 'car'
  | 'taxi'
  | 'triporteur'
  | 'dumpster'
  | 'concrete_barrier'
  | 'open_manhole'
  | 'market_stall'
  | 'handcart'
  | 'moto'
  | 'stop_sign'
  | 'traffic_sign'
  | 'barricade'
  | 'bollard'
  | 'overhead_arch'
  | 'caught_by_blevarko'
  | 'glass_ambush'
  | 'alley_lost'
  | 'time_out'
  | 'victory_catch'
  | 'ali_victory';

export const DEATH_CAUSE_LABELS: Record<DeathCause, string> = {
  bus_headon: 'اصطدام مباشر بحافلة فوغال 16 متوقفة',
  bus_moving: 'اصطدام بحافلة فوغال 16 قادمة',
  car: 'اصطدام بسيارة على الطريق',
  taxi: 'اصطدام بطاكسي',
  triporteur: 'اصطدام بدراجة تريبورتور',
  dumpster: 'اصطدام بحاوية نفايات',
  concrete_barrier: 'اصطدام بحاجز إسمنتي',
  open_manhole: 'سقوط في بالوعة مفتوحة',
  market_stall: 'اصطدام بكشك فراشة',
  handcart: 'اصطدام بعربة بائع (كروسة)',
  moto: 'اصطدام بدراجة نارية',
  stop_sign: 'اصطدام بلافتة قف',
  traffic_sign: 'اصطدام بلافتة مرور',
  barricade: 'اصطدام بحاجز الأشغال',
  bollard: 'اصطدام بأعمدة الطريق',
  overhead_arch: 'اصطدام باللافتة العلوية',
  caught_by_blevarko: 'أمسك بك Blevarko',
  glass_ambush: 'أصابك زجاج Blevarko',
  alley_lost: 'أضاع Blevarko أثر Ali داخل الزقاق',
  time_out: 'انتهى الوقت قبل القضاء على Ali',
  victory_catch: 'قضى Blevarko على Ali',
  ali_victory: 'وصل Ali إلى خط النهاية ونجا',
};

export interface HudSnapshot {
  phase: GamePhase;
  role: Role;
  score: number;
  runCoins: number;
  totalCoins: number;
  bestCoins: number;
  distance: number;
  speedKmh: number;
  gap: number;
  timeLeft: number;
  maxTime: number;
  aliHealth: number;
  aliMaxHealth: number;
  glassMode: GlassMode;
  glassTimer: number;
  glassMaxTimer: number;
  glassPower: number;
  glassAimX: number;
  glassAimY: number;
  glassDragging: boolean;
  glassLocked: boolean;
  bloodCollected: number;
  totalBlood: number;
  hitFlash: number;
  stumbled: boolean;
  holeCloseProgress: number;
  endReason: EndReason | null;
  deathCause: DeathCause | null;
  highScore: number;
  isNewBest: boolean;
  isNewBestCoins: boolean;
  muted: boolean;
  quality: RenderQuality;
  showFps: boolean;
  highScores: Record<Role, number>;
  alleyPhase: AlleyPhase;
  alleySide: -1 | 0 | 1;
  parkourAction: ParkourAction | null;
  parkourWindowPct: number;
  parkourResult: 'none' | 'hit' | 'miss';
  parkourStreak: number;
  alleyStrikes: number;
  alleyMaxStrikes: number;
  alleyBeatIndex: number;
  alleyBeatsTotal: number;
}

export const STORAGE_KEYS = {
  ali: 'casa_dash_best_ali_v3',
  blevarko: 'casa_dash_best_blevarko_v3',
  totalCoins: 'casa_dash_total_coins_v3',
  bestCoins: 'casa_dash_best_coins_v3',
  totalBlood: 'casa_dash_total_blood_v1',
  muted: 'casa_dash_muted_v3',
  quality: 'casa_dash_quality_v3',
  showFps: 'casa_dash_show_fps_v1',
} as const;

export function loadHighScores(): Record<Role, number> {
  try {
    return {
      ali: Math.max(0, Number.parseInt(localStorage.getItem(STORAGE_KEYS.ali) || '0', 10) || 0),
      blevarko: Math.max(0, Number.parseInt(localStorage.getItem(STORAGE_KEYS.blevarko) || '0', 10) || 0),
    };
  } catch {
    return { ali: 0, blevarko: 0 };
  }
}

export function saveHighScore(role: Role, score: number): boolean {
  const rounded = Math.floor(score);
  try {
    const key = role === 'ali' ? STORAGE_KEYS.ali : STORAGE_KEYS.blevarko;
    const prev = Number.parseInt(localStorage.getItem(key) || '0', 10) || 0;
    if (rounded > prev) {
      localStorage.setItem(key, String(rounded));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function loadCoinStats(): { totalCoins: number; bestCoins: number } {
  try {
    return {
      totalCoins: Math.max(0, Number.parseInt(localStorage.getItem(STORAGE_KEYS.totalCoins) || '0', 10) || 0),
      bestCoins: Math.max(0, Number.parseInt(localStorage.getItem(STORAGE_KEYS.bestCoins) || '0', 10) || 0),
    };
  } catch {
    return { totalCoins: 0, bestCoins: 0 };
  }
}

export function saveRunCoins(runCoins: number): { totalCoins: number; bestCoins: number; isNewBestCoins: boolean } {
  const added = Math.max(0, Math.floor(runCoins));
  try {
    const prevTotal = Number.parseInt(localStorage.getItem(STORAGE_KEYS.totalCoins) || '0', 10) || 0;
    const prevBest = Number.parseInt(localStorage.getItem(STORAGE_KEYS.bestCoins) || '0', 10) || 0;
    const totalCoins = prevTotal + added;
    const isNewBestCoins = added > prevBest && added > 0;
    const bestCoins = isNewBestCoins ? added : prevBest;
    localStorage.setItem(STORAGE_KEYS.totalCoins, String(totalCoins));
    localStorage.setItem(STORAGE_KEYS.bestCoins, String(bestCoins));
    return { totalCoins, bestCoins, isNewBestCoins };
  } catch {
    return { totalCoins: added, bestCoins: added, isNewBestCoins: false };
  }
}

export function loadTotalBlood(): number {
  try {
    return Math.max(0, Number.parseInt(localStorage.getItem(STORAGE_KEYS.totalBlood) || '0', 10) || 0);
  } catch {
    return 0;
  }
}

export function saveRunBlood(runBlood: number): number {
  const added = Math.max(0, Math.floor(runBlood));
  try {
    const prev = Number.parseInt(localStorage.getItem(STORAGE_KEYS.totalBlood) || '0', 10) || 0;
    const total = prev + added;
    localStorage.setItem(STORAGE_KEYS.totalBlood, String(total));
    return total;
  } catch {
    return added;
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.muted) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.muted, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadQuality(): RenderQuality {
  try {
    return localStorage.getItem(STORAGE_KEYS.quality) === 'low' ? 'low' : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveQuality(q: RenderQuality): void {
  try {
    localStorage.setItem(STORAGE_KEYS.quality, q);
  } catch {
    // ignore storage errors
  }
}

export function loadShowFps(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.showFps) === '1';
  } catch {
    return false;
  }
}

export function saveShowFps(show: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.showFps, show ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

// World layout constants (tightened draw distance for mobile 60 FPS)
export const LANE_WIDTH = 2.7;
export const LANES: readonly number[] = [-LANE_WIDTH, 0, LANE_WIDTH];
export const ROAD_WIDTH = LANE_WIDTH * 3 + 1.2; // 9.3m
export const SIDEWALK_WIDTH = 3.6;
export const SIDEWALK_HEIGHT = 0.28;
export const CHUNK_LENGTH = 32;
export const CHUNK_COUNT = 5;
export const BUS_LENGTH = 10.6;
export const BUS_WIDTH = 2.38;
export const BUS_HEIGHT = 3.05;
export const RAMP_LENGTH = 3.9;

// Forgiving inset AABB hitboxes
export const PLAYER_HITBOX = {
  halfW: 0.30,
  halfD: 0.26,
  standH: 1.66,
  slideH: 0.84,
} as const;

export const BUS_HITBOX = {
  halfW: BUS_WIDTH * 0.405,
  halfL: BUS_LENGTH * 0.468,
  roofSnapHalfW: BUS_WIDTH * 0.56,
  roofSnapMinY: BUS_HEIGHT - 1.12,
  rampEntryGraceZ: 0.65,
} as const;

export const CAR_LENGTH = 4.2;
export const CAR_WIDTH = 1.84;
export const CAR_HEIGHT = 1.48;

export const OBSTACLE_HITBOXES = {
  barricade: { halfW: 0.86, halfD: 0.28, minY: 0, maxY: 0.86 },
  bollard: { halfW: 0.68, halfD: 0.25, minY: 0, maxY: 0.82 },
  stop_sign: { halfW: 0.44, halfD: 0.26, minY: 0, maxY: 2.32 },
  overhead_arch: { halfW: 0.96, halfD: 0.28, minY: 1.34, maxY: 2.50 },
  car: { halfW: CAR_WIDTH * 0.42, halfD: CAR_LENGTH * 0.44, minY: 0, maxY: CAR_HEIGHT * 0.94 },
  triporteur: { halfW: 0.72, halfD: 1.62, minY: 0, maxY: 1.62 },
  dumpster: { halfW: 0.86, halfD: 0.72, minY: 0, maxY: 1.48 },
  concrete_barrier: { halfW: 1.05, halfD: 0.36, minY: 0, maxY: 1.08 },
  open_manhole: { halfW: 0.78, halfD: 0.78, minY: 0, maxY: 0.62 },
  market_stall: { halfW: 0.92, halfD: 0.96, minY: 0, maxY: 2.35 },
  handcart: { halfW: 0.72, halfD: 1.05, minY: 0, maxY: 1.05 },
  moto: { halfW: 0.56, halfD: 0.72, minY: 0, maxY: 1.18 },
} as const;
