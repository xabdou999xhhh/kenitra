import * as THREE from 'three';

/**
 * Folder-Based Asset Paths & Fallback Loader
 *
 * Drop real images/models/videos into /public/assets/... and register overrides
 * in /public/assets/manifest.json. If a file is missing or fails to load, the
 * engine keeps the procedural texture/mesh seamlessly with zero crashes.
 */

export const ASSET_PATHS = {
  textures: {
    roads: {
      asphalt: '/assets/textures/roads/asphalt.jpg',
      sidewalk: '/assets/textures/roads/sidewalk.jpg',
      curb: '/assets/textures/roads/curb.jpg',
    },
    buses: {
      side: '/assets/textures/buses/foughal_side.png',
      front: '/assets/textures/buses/foughal_front.png',
      back: '/assets/textures/buses/foughal_back.png',
      roof: '/assets/textures/buses/foughal_roof.png',
    },
    signs: {
      stop: '/assets/textures/signs/stop_sign.png',
      overhead0: '/assets/textures/signs/overhead_0.png',
      overhead1: '/assets/textures/signs/overhead_1.png',
      barricade: '/assets/textures/signs/barricade.png',
      direction: '/assets/textures/signs/direction_sign.png',
    },
    buildings: {
      facade0: '/assets/textures/buildings/facade_0.jpg',
      facade1: '/assets/textures/buildings/facade_1.jpg',
      facade2: '/assets/textures/buildings/facade_2.jpg',
      facade3: '/assets/textures/buildings/facade_3.jpg',
      mural0: '/assets/textures/buildings/mural_0.png',
      mural1: '/assets/textures/buildings/mural_1.png',
      mural2: '/assets/textures/buildings/mural_2.png',
    },
    ui: {
      aliPortrait: '/assets/textures/ui/ali_portrait.png',
      blevarkoPortrait: '/assets/textures/ui/blevarko_portrait.png',
      coinIcon: '/assets/textures/ui/coin_icon.png',
    },
  },
  models: {
    ali: '/assets/models/ali.glb',
    blevarko: '/assets/models/blevarko.glb',
    foughalBus: '/assets/models/foughal_bus.glb',
  },
  cutscenes: {
    intro: '/assets/cutscenes/intro.mp4',
    capture: '/assets/cutscenes/capture.mp4',
  },
} as const;

export interface AssetManifest {
  textures?: {
    roads?: Record<string, string>;
    buses?: Record<string, string>;
    signs?: Record<string, string>;
    buildings?: Record<string, string>;
    ui?: Record<string, string>;
  };
  models?: Record<string, string>;
  cutscenes?: Record<string, string>;
}

const textureLoader = new THREE.TextureLoader();

/**
 * Attempts to load a real image file from /assets/textures/... and applies it
 * directly onto an existing fallback material map on success. If missing/404,
 * the procedural fallback texture stays active cleanly.
 */
export function tryOverrideTextureOnMaterials(
  url: string,
  targetMaterials: THREE.MeshStandardMaterial[],
  anisotropy: number,
  options?: { repeatX?: number; repeatY?: number; clamp?: boolean },
): void {
  if (!url) return;
  textureLoader.load(
    url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = anisotropy;
      if (options?.clamp) {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
      } else {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
      }
      if (options?.repeatX || options?.repeatY) {
        tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
      }
      tex.needsUpdate = true;
      for (const mat of targetMaterials) {
        mat.map = tex;
        mat.needsUpdate = true;
      }
    },
    undefined,
    () => {
      // Missing/404 file: silently keep procedural fallback texture
    },
  );
}

/**
 * Loads /assets/manifest.json once at startup so custom files placed inside
 * public/assets/ swap in without touching game code and without triggering
 * console 404 errors for unprovided assets.
 */
export async function loadAssetManifest(): Promise<AssetManifest | null> {
  try {
    const res = await fetch('/assets/manifest.json', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as AssetManifest;
  } catch {
    return null;
  }
}
