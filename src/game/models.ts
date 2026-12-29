import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BUS_HEIGHT,
  BUS_LENGTH,
  BUS_WIDTH,
  CHUNK_LENGTH,
  RAMP_LENGTH,
  ROAD_WIDTH,
  SIDEWALK_HEIGHT,
  SIDEWALK_WIDTH,
  type CoinDenomination,
  type Role,
} from './types';
import { createSignShapeGeometries, MOROCCO_TRAFFIC_SIGNS, type SignShapeGeometries } from './signs';
import type { GameTextures } from './textures';
import { createPropTextures, type PropTextures } from './propTextures';
import {
  createDetailedCar,
  createDetailedMoto,
  createTriporteur,
  createVehicleSharedMats,
  type VehicleSharedMats,
} from './vehicles';
import {
  createRealisticStorefront,
  createStoreSharedMats,
  type StoreKind,
  type StoreSharedMats,
} from './stores';
import {
  createDetailedCharacter,
  type CharacterAnimState,
  type CharacterInstance,
} from './characters';

export type { CharacterAnimState, CharacterInstance };

/**
 * Shared-Material, Merged-Geometry 3D Factory Library
 * Optimized for locked 60 FPS on mid/low-end mobile phones while keeping
 * clean swapWithGLB() hooks for /assets/models/*.glb upgrades.
 */

const gltfLoader = new GLTFLoader();

export async function swapWithGLB(
  targetGroup: THREE.Group,
  glbUrl: string,
  options?: { scale?: number; rotationY?: number; offsetY?: number },
): Promise<THREE.AnimationMixer | null> {
  if (!glbUrl) return null;
  const gltf = await gltfLoader.loadAsync(glbUrl);
  while (targetGroup.children.length > 0) {
    targetGroup.remove(targetGroup.children[0]);
  }
  const model = gltf.scene;
  if (options?.scale) model.scale.setScalar(options.scale);
  if (options?.rotationY) model.rotation.y = options.rotationY;
  if (options?.offsetY) model.position.y = options.offsetY;
  targetGroup.add(model);

  if (gltf.animations && gltf.animations.length > 0) {
    const mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(gltf.animations[0]).play();
    return mixer;
  }
  return null;
}

export interface SharedMaterials {
  road: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  curb: THREE.MeshStandardMaterial;
  apron: THREE.MeshStandardMaterial;
  parapet: THREE.MeshStandardMaterial;
  pole: THREE.MeshStandardMaterial;
  palmTrunk: THREE.MeshStandardMaterial;
  palmFrond: THREE.MeshStandardMaterial;
  lantern: THREE.MeshStandardMaterial;
  facades: THREE.MeshStandardMaterial[];
  sideWalls: THREE.MeshStandardMaterial[];
  shopSigns: THREE.MeshStandardMaterial[];
  shopInteriors: THREE.MeshStandardMaterial[];
  shopFloor: THREE.MeshStandardMaterial;
  shopCounter: THREE.MeshStandardMaterial;
  shopWarmLight: THREE.MeshBasicMaterial;
  awningMats: THREE.MeshStandardMaterial[];
  murals: THREE.MeshStandardMaterial[];
  directionSign: THREE.MeshStandardMaterial;
  pharmacyCross: THREE.MeshStandardMaterial;
  busSide: THREE.MeshStandardMaterial;
  busSideMirrored: THREE.MeshStandardMaterial;
  busFront: THREE.MeshStandardMaterial;
  busBack: THREE.MeshStandardMaterial;
  busRoof: THREE.MeshStandardMaterial;
  busYellowCap: THREE.MeshStandardMaterial;
  busNumber16: THREE.MeshStandardMaterial;
  busUnder: THREE.MeshStandardMaterial;
  rampDeck: THREE.MeshStandardMaterial;
  rampSide: THREE.MeshStandardMaterial;
  tire: THREE.MeshStandardMaterial;
  hub: THREE.MeshStandardMaterial;
  headlight: THREE.MeshBasicMaterial;
  taillight: THREE.MeshBasicMaterial;
  carGlass: THREE.MeshStandardMaterial;
  carColors: THREE.MeshStandardMaterial[];
  woodCrate: THREE.MeshStandardMaterial;
  produceMats: THREE.MeshStandardMaterial[];
  galvanizedSteel: THREE.MeshStandardMaterial;
  concreteBase: THREE.MeshStandardMaterial;
  stopSignFace: THREE.MeshStandardMaterial;
  trafficSigns: THREE.MeshStandardMaterial[];
  barricade: THREE.MeshStandardMaterial;
  overheadBanners: THREE.MeshStandardMaterial[];
  coinFaces: Record<CoinDenomination, THREE.MeshStandardMaterial>;
  coinRimBrass: THREE.MeshStandardMaterial;
  coinRimSilver: THREE.MeshStandardMaterial;
  contactShadowBus: THREE.MeshBasicMaterial;
  contactShadowObs: THREE.MeshBasicMaterial;
  contactShadowChar: THREE.MeshBasicMaterial;
  vehicles: VehicleSharedMats;
  stores: StoreSharedMats;
  dumpsterGreen: THREE.MeshStandardMaterial;
  dumpsterLid: THREE.MeshStandardMaterial;
  trashBag: THREE.MeshStandardMaterial;
  cardboard: THREE.MeshStandardMaterial;
  concreteJersey: THREE.MeshStandardMaterial;
  bollardMetal: THREE.MeshStandardMaterial;
  bollardReflector: THREE.MeshStandardMaterial;
  manholeLid: THREE.MeshStandardMaterial;
  manholeShaft: THREE.MeshStandardMaterial;
  manholeAbyss: THREE.MeshBasicMaterial;
  castIron: THREE.MeshStandardMaterial;
  coneOrange: THREE.MeshStandardMaterial;
  coneStripe: THREE.MeshStandardMaterial;
  amberBeacon: THREE.MeshBasicMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  burlap: THREE.MeshStandardMaterial;
  brassScale: THREE.MeshStandardMaterial;
  roadPuddle: THREE.MeshStandardMaterial;
  bloodPuddle: THREE.MeshStandardMaterial;
  bloodOrb: THREE.MeshStandardMaterial;
  bloodRing: THREE.MeshBasicMaterial;
  propTextures: PropTextures;
  dispose: () => void;
}

export function createSharedMaterials(t: GameTextures): SharedMaterials {
  const propTextures = createPropTextures(t.asphalt.anisotropy || 2);
  const busSideMirroredTex = t.busSide.clone();
  busSideMirroredTex.wrapS = THREE.RepeatWrapping;
  busSideMirroredTex.repeat.set(-1, 1);
  busSideMirroredTex.offset.set(1, 0);
  busSideMirroredTex.needsUpdate = true;

  const coinFaceMat = (tex: THREE.CanvasTexture) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      metalness: 0.85,
      roughness: 0.24,
      emissive: 0x1a1204,
      emissiveIntensity: 0.08,
      envMapIntensity: 1.05,
    });

  const m: SharedMaterials = {
    road: new THREE.MeshStandardMaterial({ map: t.asphalt, roughness: 0.72, metalness: 0.08, envMapIntensity: 0.85 }),
    sidewalk: new THREE.MeshStandardMaterial({ map: t.sidewalkTile, roughness: 0.76, metalness: 0.04, envMapIntensity: 0.7 }),
    curb: new THREE.MeshStandardMaterial({ map: t.curb, roughness: 0.78 }),
    apron: new THREE.MeshStandardMaterial({ color: 0xcab493, roughness: 0.96 }),
    parapet: new THREE.MeshStandardMaterial({ color: 0xe3dac9, roughness: 0.85 }),
    pole: new THREE.MeshStandardMaterial({ color: 0x2c3035, metalness: 0.65, roughness: 0.42 }),
    palmTrunk: new THREE.MeshStandardMaterial({ color: 0x6f4d35, roughness: 0.94 }),
    palmFrond: new THREE.MeshStandardMaterial({ color: 0x2c6a33, roughness: 0.82 }),
    lantern: new THREE.MeshStandardMaterial({
      color: 0xf4e4b8,
      emissive: 0xcf9b3a,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
    facades: t.stuccoPalettes.map((tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.02 })),
    sideWalls: [0xb97c60, 0xc3a06c, 0xc8b79e, 0xab6c55].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })),
    shopSigns: t.shopSigns.map((tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52 })),
    shopInteriors: t.shopInteriors.map((tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: 0x2c2014, emissiveIntensity: 0.3 })),
    shopFloor: new THREE.MeshStandardMaterial({ color: 0xd8cdb9, roughness: 0.8 }),
    shopCounter: new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.75 }),
    shopWarmLight: new THREE.MeshBasicMaterial({ color: 0xfff5d6 }),
    awningMats: propTextures.awningStripedMaps.map(
      (tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, side: THREE.DoubleSide }),
    ),
    murals: t.murals.map((tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68 })),
    directionSign: new THREE.MeshStandardMaterial({ map: t.directionSign, roughness: 0.45, metalness: 0.12 }),
    pharmacyCross: new THREE.MeshStandardMaterial({ map: t.pharmacyCross, roughness: 0.4 }),
    busSide: new THREE.MeshStandardMaterial({ map: t.busSide, roughness: 0.24, metalness: 0.22, envMapIntensity: 0.95 }),
    busSideMirrored: new THREE.MeshStandardMaterial({ map: busSideMirroredTex, roughness: 0.24, metalness: 0.22, envMapIntensity: 0.95 }),
    busFront: new THREE.MeshStandardMaterial({ map: t.busFront, roughness: 0.22, metalness: 0.24, envMapIntensity: 1.0 }),
    busBack: new THREE.MeshStandardMaterial({ map: t.busBack, roughness: 0.26, metalness: 0.2, envMapIntensity: 0.95 }),
    busRoof: new THREE.MeshStandardMaterial({ map: t.busRoof, roughness: 0.45, metalness: 0.1 }),
    busYellowCap: new THREE.MeshStandardMaterial({ color: 0xebb017, roughness: 0.28, metalness: 0.15, envMapIntensity: 0.85 }),
    busNumber16: new THREE.MeshStandardMaterial({ map: t.busNumber16, roughness: 0.35, metalness: 0.1 }),
    busUnder: new THREE.MeshStandardMaterial({ color: 0x131722, roughness: 0.95 }),
    rampDeck: new THREE.MeshStandardMaterial({
      map: t.rampChevron,
      roughness: 0.68,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    rampSide: new THREE.MeshStandardMaterial({ color: 0x34353a, roughness: 0.82 }),
    tire: new THREE.MeshStandardMaterial({
      color: 0x17181b,
      roughness: 0.94,
      bumpMap: propTextures.tireTreadBump,
      bumpScale: 0.025,
    }),
    hub: new THREE.MeshStandardMaterial({ color: 0xdce2ea, metalness: 0.78, roughness: 0.28 }),
    headlight: new THREE.MeshBasicMaterial({ color: 0xfffdf2 }),
    taillight: new THREE.MeshBasicMaterial({ color: 0xff2222 }),
    carGlass: new THREE.MeshStandardMaterial({ color: 0x102038, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.75 }),
    carColors: [
      new THREE.MeshStandardMaterial({ color: 0x20798c, roughness: 0.32, metalness: 0.22 }), // Kenitra Petit Taxi teal-blue
      new THREE.MeshStandardMaterial({ color: 0xefe9db, roughness: 0.34, metalness: 0.18 }), // Grand Taxi cream-white
      new THREE.MeshStandardMaterial({ color: 0x8d1f26, roughness: 0.34, metalness: 0.24 }), // Local burgundy sedan
      new THREE.MeshStandardMaterial({ color: 0xb4bcc6, roughness: 0.3, metalness: 0.38 }),  // Silver hatchback
    ],
    woodCrate: new THREE.MeshStandardMaterial({
      map: propTextures.crateWoodMap,
      bumpMap: propTextures.crateWoodBump,
      bumpScale: 0.028,
      roughness: 0.88,
    }),
    produceMats: [
      new THREE.MeshStandardMaterial({ map: propTextures.fruitOrangeMap, roughness: 0.62 }),
      new THREE.MeshStandardMaterial({ map: propTextures.fruitTomatoMap, roughness: 0.42 }),
      new THREE.MeshStandardMaterial({ map: propTextures.fruitLemonMap, roughness: 0.58 }),
      new THREE.MeshStandardMaterial({ map: propTextures.fruitMintMap, roughness: 0.82 }),
    ],
    galvanizedSteel: new THREE.MeshStandardMaterial({ color: 0xaab2bd, metalness: 0.76, roughness: 0.34 }),
    concreteBase: new THREE.MeshStandardMaterial({
      map: propTextures.concreteJerseyMap,
      bumpMap: propTextures.concreteJerseyBump,
      bumpScale: 0.032,
      roughness: 0.94,
    }),
    stopSignFace: new THREE.MeshStandardMaterial({ map: t.stopSign, roughness: 0.32, metalness: 0.08 }),
    trafficSigns: t.trafficSigns.map((tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.08 })),
    barricade: new THREE.MeshStandardMaterial({
      map: propTextures.barricadeBoardMap,
      bumpMap: propTextures.barricadeBoardBump,
      bumpScale: 0.025,
      roughness: 0.58,
      metalness: 0.08,
    }),
    overheadBanners: t.overheadBanners.map((tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48 })),
    coinFaces: {
      1: coinFaceMat(t.coinFaces[1]),
      2: coinFaceMat(t.coinFaces[2]),
      5: coinFaceMat(t.coinFaces[5]),
      10: coinFaceMat(t.coinFaces[10]),
    },
    coinRimBrass: new THREE.MeshStandardMaterial({ color: 0xc9a959, metalness: 0.85, roughness: 0.26 }),
    coinRimSilver: new THREE.MeshStandardMaterial({ color: 0xb2b8c0, metalness: 0.86, roughness: 0.24 }),
    contactShadowBus: new THREE.MeshBasicMaterial({ map: t.contactShadow, transparent: true, opacity: 0.64, depthWrite: false }),
    contactShadowObs: new THREE.MeshBasicMaterial({ map: t.contactShadow, transparent: true, opacity: 0.5, depthWrite: false }),
    contactShadowChar: new THREE.MeshBasicMaterial({ map: t.contactShadow, transparent: true, opacity: 0.58, depthWrite: false }),
    vehicles: createVehicleSharedMats(t.contactShadow, propTextures),
    stores: createStoreSharedMats(t.pharmacyCross),
    dumpsterGreen: new THREE.MeshStandardMaterial({
      map: propTextures.dumpsterBodyMap,
      bumpMap: propTextures.dumpsterBodyBump,
      bumpScale: 0.045,
      roughnessMap: propTextures.dumpsterBodyRough,
      roughness: 0.72,
      metalness: 0.42,
    }),
    dumpsterLid: new THREE.MeshStandardMaterial({
      map: propTextures.dumpsterLidMap,
      bumpMap: propTextures.dumpsterLidBump,
      bumpScale: 0.032,
      roughness: 0.68,
      metalness: 0.08,
    }),
    trashBag: new THREE.MeshStandardMaterial({
      map: propTextures.trashBagMap,
      bumpMap: propTextures.trashBagBump,
      bumpScale: 0.04,
      roughness: 0.28,
      metalness: 0.14,
    }),
    cardboard: new THREE.MeshStandardMaterial({
      map: propTextures.cardboardMap,
      roughness: 0.92,
    }),
    concreteJersey: new THREE.MeshStandardMaterial({
      map: propTextures.concreteJerseyMap,
      bumpMap: propTextures.concreteJerseyBump,
      bumpScale: 0.04,
      roughnessMap: propTextures.concreteJerseyRough,
      roughness: 0.95,
      metalness: 0.04,
    }),
    bollardMetal: new THREE.MeshStandardMaterial({
      map: propTextures.bollardMetalMap,
      bumpMap: propTextures.bollardMetalBump,
      bumpScale: 0.035,
      metalness: 0.68,
      roughness: 0.46,
    }),
    bollardReflector: new THREE.MeshStandardMaterial({
      map: propTextures.bollardReflectorMap,
      roughness: 0.26,
      metalness: 0.18,
      emissive: 0x3b2c04,
      emissiveIntensity: 0.18,
    }),
    manholeLid: new THREE.MeshStandardMaterial({
      map: propTextures.manholeLidMap,
      bumpMap: propTextures.manholeLidBump,
      bumpScale: 0.055,
      metalness: 0.74,
      roughness: 0.64,
    }),
    manholeShaft: new THREE.MeshStandardMaterial({
      map: propTextures.manholeShaftMap,
      bumpMap: propTextures.manholeShaftBump,
      bumpScale: 0.04,
      roughness: 0.92,
      metalness: 0.05,
    }),
    manholeAbyss: new THREE.MeshBasicMaterial({ color: 0x050507 }),
    castIron: new THREE.MeshStandardMaterial({
      map: propTextures.bollardMetalMap,
      bumpMap: propTextures.bollardMetalBump,
      bumpScale: 0.03,
      roughness: 0.72,
      metalness: 0.68,
    }),
    coneOrange: new THREE.MeshStandardMaterial({
      map: propTextures.coneMap,
      roughness: 0.44,
      metalness: 0.06,
    }),
    coneStripe: new THREE.MeshStandardMaterial({ color: 0xf4f4f5, roughness: 0.34, metalness: 0.18 }),
    amberBeacon: new THREE.MeshBasicMaterial({ color: 0xffbe2e }),
    woodPlank: new THREE.MeshStandardMaterial({
      map: propTextures.woodPlankMap,
      bumpMap: propTextures.woodPlankBump,
      bumpScale: 0.035,
      roughness: 0.9,
    }),
    burlap: new THREE.MeshStandardMaterial({
      map: propTextures.burlapMap,
      roughness: 0.96,
    }),
    brassScale: new THREE.MeshStandardMaterial({
      color: 0xd4a843,
      metalness: 0.86,
      roughness: 0.28,
    }),
    roadPuddle: new THREE.MeshStandardMaterial({
      color: 0x2d3a4b,
      roughness: 0.08,
      metalness: 0.58,
      envMapIntensity: 1.15,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    bloodPuddle: new THREE.MeshStandardMaterial({
      map: propTextures.bloodPuddleMap,
      bumpMap: propTextures.bloodPuddleBump,
      bumpScale: 0.035,
      roughnessMap: propTextures.bloodPuddleRough,
      roughness: 0.22,
      metalness: 0.14,
      emissive: 0x3b0006,
      emissiveIntensity: 0.28,
      transparent: true,
      alphaTest: 0.06,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    bloodOrb: new THREE.MeshStandardMaterial({
      color: 0xc20822,
      emissive: 0x7d0214,
      emissiveIntensity: 0.72,
      roughness: 0.08,
      metalness: 0.22,
    }),
    bloodRing: new THREE.MeshBasicMaterial({
      color: 0xc8102a,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    propTextures,
    dispose() {
      busSideMirroredTex.dispose();
      this.propTextures.dispose();
      this.vehicles.dispose();
      this.stores.dispose();
      const list: THREE.Material[] = [
        this.road, this.sidewalk, this.curb, this.apron, this.parapet, this.pole,
        this.palmTrunk, this.palmFrond, this.lantern, this.shopFloor, this.shopCounter,
        this.shopWarmLight, this.directionSign, this.pharmacyCross,
        this.busSide, this.busSideMirrored, this.busFront, this.busBack, this.busRoof,
        this.busYellowCap, this.busNumber16, this.busUnder,
        this.rampDeck, this.rampSide, this.tire, this.hub, this.headlight, this.taillight,
        this.carGlass, this.woodCrate,
        this.galvanizedSteel, this.concreteBase, this.stopSignFace, this.barricade,
        this.coinFaces[1], this.coinFaces[2], this.coinFaces[5], this.coinFaces[10],
        this.coinRimBrass, this.coinRimSilver,
        this.contactShadowBus, this.contactShadowObs, this.contactShadowChar,
        this.dumpsterGreen, this.dumpsterLid, this.trashBag, this.cardboard,
        this.concreteJersey, this.bollardMetal, this.bollardReflector,
        this.manholeLid, this.manholeShaft, this.manholeAbyss, this.castIron,
        this.coneOrange, this.coneStripe, this.amberBeacon,
        this.woodPlank, this.burlap, this.brassScale, this.roadPuddle,
        this.bloodPuddle, this.bloodOrb, this.bloodRing,
        ...this.facades, ...this.sideWalls, ...this.shopSigns, ...this.shopInteriors,
        ...this.awningMats, ...this.murals, ...this.overheadBanners, ...this.carColors,
        ...this.produceMats, ...this.trafficSigns,
      ];
      for (const mat of list) mat.dispose();
    },
  };
  return m;
}

/** Shared reusable geometries for pooled buses, cars, obstacles, signs & coins */
export interface SharedGeometries {
  busBody: THREE.BoxGeometry;
  busRoofPod: THREE.ExtrudeGeometry;
  busMirrorArm: THREE.BoxGeometry;
  busMirrorHead: THREE.BoxGeometry;
  busBadge16: THREE.PlaneGeometry;
  busWheel: THREE.CylinderGeometry;
  busHub: THREE.CylinderGeometry;
  busHeadlight: THREE.BoxGeometry;
  rampWedge: THREE.ExtrudeGeometry;
  rampDeck: THREE.PlaneGeometry;
  coinGeos: Record<CoinDenomination, THREE.CylinderGeometry>;
  stopBase: THREE.CylinderGeometry;
  stopPole: THREE.CylinderGeometry;
  stopFace: THREE.ShapeGeometry;
  stopPlate: THREE.ExtrudeGeometry;
  stopBracket: THREE.BoxGeometry;
  signShapes: SignShapeGeometries;
  shadowPlane: THREE.PlaneGeometry;
  dispose: () => void;
}

export function createSharedGeometries(): SharedGeometries {
  const wheel = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 12);
  wheel.rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.27, 0.27, 0.37, 10);
  hub.rotateZ(Math.PI / 2);

  // Sculpted aerodynamic golden-yellow roof fairing pod (matches real Foughal bus silhouette)
  const podLen = BUS_LENGTH - 1.2;
  const podHeight = 0.22;
  const podShape = new THREE.Shape();
  podShape.moveTo(-podLen / 2, 0);
  podShape.lineTo(-podLen / 2 + 0.85, podHeight);
  podShape.lineTo(podLen / 2 - 0.85, podHeight);
  podShape.lineTo(podLen / 2, 0);
  podShape.closePath();
  const busRoofPod = new THREE.ExtrudeGeometry(podShape, {
    depth: BUS_WIDTH - 0.28,
    bevelEnabled: false,
  });
  busRoofPod.center();
  busRoofPod.rotateY(Math.PI / 2);

  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(RAMP_LENGTH, 0);
  rampShape.lineTo(RAMP_LENGTH, BUS_HEIGHT);
  rampShape.closePath();
  const rampWedge = new THREE.ExtrudeGeometry(rampShape, { depth: BUS_WIDTH - 0.1, bevelEnabled: false });
  rampWedge.center();
  rampWedge.rotateY(Math.PI / 2);

  const slopeLen = Math.hypot(RAMP_LENGTH, BUS_HEIGHT);
  const rampDeck = new THREE.PlaneGeometry(BUS_WIDTH - 0.14, slopeLen);

  // Authentic real Moroccan coin sizes/shapes (NO 1/2 DH!)
  const makeCoinGeo = (r: number, segs: number, thick: number) => {
    const cg = new THREE.CylinderGeometry(r, r, thick, segs);
    cg.rotateX(Math.PI / 2);
    return cg;
  };
  const coinGeos: Record<CoinDenomination, THREE.CylinderGeometry> = {
    1: makeCoinGeo(0.35, 16, 0.08),
    2: makeCoinGeo(0.41, 10, 0.09), // distinctive polygonal 2 DH coin
    5: makeCoinGeo(0.44, 18, 0.09),
    10: makeCoinGeo(0.49, 20, 0.10), // largest bimetallic 10 DH coin
  };

  const signShapes = createSignShapeGeometries();
  const shadowPlane = new THREE.PlaneGeometry(1, 1);
  shadowPlane.rotateX(-Math.PI / 2);

  const g: SharedGeometries = {
    busBody: new THREE.BoxGeometry(BUS_WIDTH, BUS_HEIGHT - 0.32, BUS_LENGTH),
    busRoofPod,
    busMirrorArm: new THREE.BoxGeometry(0.32, 0.06, 0.06),
    busMirrorHead: new THREE.BoxGeometry(0.14, 0.48, 0.16),
    busBadge16: new THREE.PlaneGeometry(0.84, 0.42),
    busWheel: wheel,
    busHub: hub,
    busHeadlight: new THREE.BoxGeometry(0.42, 0.18, 0.07),
    rampWedge,
    rampDeck,
    coinGeos,
    stopBase: new THREE.CylinderGeometry(0.18, 0.23, 0.18, 10),
    stopPole: new THREE.CylinderGeometry(0.052, 0.058, 2.38, 10),
    stopFace: signShapes.octagon.face,
    stopPlate: signShapes.octagon.plate,
    stopBracket: new THREE.BoxGeometry(0.34, 0.07, 0.06),
    signShapes,
    shadowPlane,
    dispose() {
      this.busBody.dispose();
      this.busRoofPod.dispose();
      this.busMirrorArm.dispose();
      this.busMirrorHead.dispose();
      this.busBadge16.dispose();
      this.busWheel.dispose();
      this.busHub.dispose();
      this.busHeadlight.dispose();
      this.rampWedge.dispose();
      this.rampDeck.dispose();
      this.coinGeos[1].dispose();
      this.coinGeos[2].dispose();
      this.coinGeos[5].dispose();
      this.coinGeos[10].dispose();
      this.stopBase.dispose();
      this.stopPole.dispose();
      this.stopBracket.dispose();
      this.signShapes.dispose();
      this.shadowPlane.dispose();
    },
  };
  return g;
}

/** High-craft sculpted 3D anime character rig matching the user's Ali & Blevarko portraits */
export function createCharacter(role: Role, mats: SharedMaterials, geos: SharedGeometries): CharacterInstance {
  const aniso = mats.road.map?.anisotropy || 4;
  return createDetailedCharacter(role, mats.contactShadowChar, geos.shadowPlane, aniso);
}

export interface BusInstance {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  rampGroup: THREE.Group;
  headlightGroup: THREE.Group;
  parkedMirrorGroup: THREE.Group;
  bodyMesh: THREE.Mesh;
  shadow: THREE.Mesh;
  hasRamp: boolean;
  isMoving: boolean;
  parkedMats: THREE.Material[];
  movingMats: THREE.Material[];
}

function addMirrorPair(parent: THREE.Group, zFront: number, dirZ: number, mats: SharedMaterials, geos: SharedGeometries): void {
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(geos.busMirrorArm, mats.busUnder);
    arm.position.set(sx * (BUS_WIDTH / 2 + 0.14), BUS_HEIGHT - 0.56, zFront + dirZ * 0.22);
    const head = new THREE.Mesh(geos.busMirrorHead, mats.busUnder);
    head.position.set(sx * (BUS_WIDTH / 2 + 0.28), BUS_HEIGHT - 0.82, zFront + dirZ * 0.28);
    parent.add(arm, head);
  }
}

export function createFoughalBus(mats: SharedMaterials, geos: SharedGeometries): BusInstance {
  const group = new THREE.Group();

  // Parked bus faces away (-Z); oncoming moving bus faces player (+Z).
  // Use mirrored side texture on the opposite flank so front door & rear speed stripes ALWAYS align!
  const parkedMats = [mats.busSide, mats.busSideMirrored, mats.busRoof, mats.busUnder, mats.busBack, mats.busFront];
  const movingMats = [mats.busSideMirrored, mats.busSide, mats.busRoof, mats.busUnder, mats.busFront, mats.busBack];

  const bodyMesh = new THREE.Mesh(geos.busBody, parkedMats);
  bodyMesh.position.y = (BUS_HEIGHT - 0.32) / 2 + 0.32;
  group.add(bodyMesh);

  // Sculpted golden-yellow raised aerodynamic roof fairing matching the real Foughal bus
  const roofPod = new THREE.Mesh(geos.busRoofPod, mats.busYellowCap);
  roofPod.position.set(0, BUS_HEIGHT + 0.08, 0);
  group.add(roofPod);

  // Oncoming front headlights & tall side wing mirrors (+Z front)
  const headlightGroup = new THREE.Group();
  for (const sx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(geos.busHeadlight, mats.headlight);
    hl.position.set(sx, 0.72, BUS_LENGTH / 2 + 0.04);
    headlightGroup.add(hl);
  }
  addMirrorPair(headlightGroup, BUS_LENGTH / 2, 1, mats, geos);
  headlightGroup.visible = false;
  group.add(headlightGroup);

  // Parked bus wing mirrors (-Z front)
  const parkedMirrorGroup = new THREE.Group();
  addMirrorPair(parkedMirrorGroup, -BUS_LENGTH / 2, -1, mats, geos);
  parkedMirrorGroup.visible = true;
  group.add(parkedMirrorGroup);

  // Crisp upright "16" number plates flush on both flanks (never mirrored!)
  const badgeR = new THREE.Mesh(geos.busBadge16, mats.busNumber16);
  badgeR.position.set(BUS_WIDTH / 2 + 0.014, 1.05, 0.4);
  badgeR.rotation.y = Math.PI / 2;
  const badgeL = new THREE.Mesh(geos.busBadge16, mats.busNumber16);
  badgeL.position.set(-BUS_WIDTH / 2 - 0.014, 1.05, 0.4);
  badgeL.rotation.y = -Math.PI / 2;
  group.add(badgeR, badgeL);

  const wheels: THREE.Object3D[] = [];
  for (const wz of [-BUS_LENGTH / 2 + 1.95, BUS_LENGTH / 2 - 1.95]) {
    for (const sx of [-1, 1]) {
      const wg = new THREE.Group();
      wg.position.set(sx * (BUS_WIDTH / 2 - 0.1), 0.48, wz);
      wg.add(new THREE.Mesh(geos.busWheel, mats.tire), new THREE.Mesh(geos.busHub, mats.hub));
      group.add(wg);
      wheels.push(wg);
    }
  }

  // Toggleable ramp group so pooled buses switch between parked / ramped / moving freely
  const rampGroup = new THREE.Group();
  const rampMesh = new THREE.Mesh(geos.rampWedge, mats.rampSide);
  rampMesh.position.set(0, BUS_HEIGHT / 2, BUS_LENGTH / 2 + RAMP_LENGTH / 2);
  rampGroup.add(rampMesh);

  const slopeAngle = Math.atan2(BUS_HEIGHT, RAMP_LENGTH);
  const deck = new THREE.Mesh(geos.rampDeck, mats.rampDeck);
  deck.position.set(0, BUS_HEIGHT / 2 + 0.03, BUS_LENGTH / 2 + RAMP_LENGTH / 2);
  deck.rotation.x = -(Math.PI / 2 - slopeAngle);
  rampGroup.add(deck);
  rampGroup.visible = false;
  group.add(rampGroup);

  const shadow = new THREE.Mesh(geos.shadowPlane, mats.contactShadowBus);
  shadow.position.y = 0.025;
  shadow.scale.set(BUS_WIDTH + 1.0, 1, BUS_LENGTH + 1.8);
  group.add(shadow);

  freezeStaticMatrices(group, new Set<THREE.Object3D>(wheels));

  return {
    group, wheels, rampGroup, headlightGroup, parkedMirrorGroup, bodyMesh, shadow,
    hasRamp: false, isMoving: false, parkedMats, movingMats,
  };
}

export type ObstacleType =
  | 'stop_sign'
  | 'barricade'
  | 'bollard'
  | 'overhead_arch'
  | 'car'
  | 'triporteur'
  | 'dumpster'
  | 'concrete_barrier'
  | 'open_manhole'
  | 'market_stall'
  | 'handcart'
  | 'moto';

export function createTrafficSignProp(
  signIndex: number,
  mats: SharedMaterials,
  geos: SharedGeometries,
  scale = 1,
): THREE.Group {
  const idx = ((signIndex % MOROCCO_TRAFFIC_SIGNS.length) + MOROCCO_TRAFFIC_SIGNS.length) % MOROCCO_TRAFFIC_SIGNS.length;
  const def = MOROCCO_TRAFFIC_SIGNS[idx];
  const shapePair = geos.signShapes[def.shape];

  const group = new THREE.Group();
  const base = new THREE.Mesh(geos.stopBase, mats.concreteBase);
  base.position.y = 0.09;

  // Separable upper pole+sign assembly so sliding snaps it cleanly off the base!
  const upper = new THREE.Group();
  const pole = new THREE.Mesh(geos.stopPole, mats.galvanizedSteel);
  pole.position.y = 1.19;
  const plate = new THREE.Mesh(shapePair.plate, mats.galvanizedSteel);
  plate.position.set(0, 2.26, 0.086);
  const face = new THREE.Mesh(shapePair.face, mats.trafficSigns[idx]);
  face.position.set(0, 2.26, 0.09);
  const brTop = new THREE.Mesh(geos.stopBracket, mats.galvanizedSteel);
  brTop.position.set(0, 2.46, 0.03);
  const brBot = new THREE.Mesh(geos.stopBracket, mats.galvanizedSteel);
  brBot.position.set(0, 2.04, 0.03);
  upper.add(pole, plate, face, brTop, brBot);

  group.add(base, upper);
  group.userData.plateMesh = plate;
  group.userData.faceMesh = face;
  group.userData.upperGroup = upper;
  if (scale !== 1) group.scale.setScalar(scale);
  return group;
}

/** Zero-allocation swap of any pooled lane traffic-sign obstacle to any of the 30 Morocco signs */
export function setObstacleTrafficSign(
  group: THREE.Group,
  signIndex: number,
  mats: SharedMaterials,
  geos: SharedGeometries,
): void {
  const plate = group.userData.plateMesh as THREE.Mesh | undefined;
  const face = group.userData.faceMesh as THREE.Mesh | undefined;
  if (!plate || !face) return;
  const idx = ((signIndex % MOROCCO_TRAFFIC_SIGNS.length) + MOROCCO_TRAFFIC_SIGNS.length) % MOROCCO_TRAFFIC_SIGNS.length;
  const def = MOROCCO_TRAFFIC_SIGNS[idx];
  const shapePair = geos.signShapes[def.shape];
  plate.geometry = shapePair.plate;
  face.geometry = shapePair.face;
  face.material = mats.trafficSigns[idx];
}

export function createObstacle(
  type: ObstacleType,
  mats: SharedMaterials,
  geos: SharedGeometries,
  variant = 0,
): THREE.Group {
  const group = new THREE.Group();

  if (type === 'stop_sign') {
    // Default to #10 STOP sign; engine dynamically cycles all 30 Morocco signs on spawn
    const signIdx = variant === 0 ? 9 : variant % MOROCCO_TRAFFIC_SIGNS.length;
    const signProp = createTrafficSignProp(signIdx, mats, geos, 1.05);
    group.userData.plateMesh = signProp.userData.plateMesh;
    group.userData.faceMesh = signProp.userData.faceMesh;
    group.userData.upperGroup = signProp.userData.upperGroup;
    const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowObs);
    sh.scale.set(1.1, 1, 1.1);
    sh.position.y = 0.025;
    group.add(signProp, sh);
  } else if (type === 'barricade') {
    // Realistic riveted steel folding A-frame sawhorse barrier with hazard planks & caged amber lamps
    const legGeo = new THREE.BoxGeometry(0.065, 1.14, 0.065);
    const padGeo = new THREE.BoxGeometry(0.14, 0.05, 0.14);
    for (const sx of [-0.94, 0.94]) {
      for (const sgn of [-1, 1] as const) {
        const leg = new THREE.Mesh(legGeo, mats.galvanizedSteel);
        leg.position.set(sx, 0.56, sgn * 0.17);
        leg.rotation.x = sgn * -0.24;
        const pad = new THREE.Mesh(padGeo, mats.tire);
        pad.position.set(sx, 0.025, sgn * 0.30);
        group.add(leg, pad);
      }
      // Side steel folding hinge gusset + horizontal spreader strut
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.14), mats.castIron);
      hinge.position.set(sx, 1.10, 0);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.42), mats.galvanizedSteel);
      brace.position.set(sx, 0.48, 0);
      group.add(hinge, brace);

      // Dual caged amber LED warning lamps mounted atop the A-frame
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.10, 8), mats.castIron);
      lampBase.position.set(sx, 1.19, 0);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 10), mats.amberBeacon);
      lens.position.set(sx, 1.31, 0);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.03, 10), mats.castIron);
      cap.position.set(sx, 1.39, 0);
      group.add(lampBase, lens, cap);
    }
    // Lower galvanized stabilizer bar
    const lowRail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.98, 8), mats.galvanizedSteel);
    lowRail.rotation.z = Math.PI / 2;
    lowRail.position.y = 0.28;
    group.add(lowRail);

    // Twin textured hazard planks ("أشغال / TRAVAUX") with steel backing & carriage bolts
    for (const [py, ph] of [[0.88, 0.36], [0.46, 0.22]] as const) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.26, ph, 0.07), mats.barricade);
      board.position.y = py;
      const trimTop = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.03, 0.088), mats.castIron);
      trimTop.position.y = py + ph / 2;
      group.add(board, trimTop);
    }

    const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowObs);
    sh.scale.set(2.55, 1, 1.05);
    sh.position.y = 0.025;
    group.add(sh);
  } else if (type === 'bollard') {
    // 3 classical turned Moroccan cast-iron bollards (LatheGeometry) with reflective collars & sagging chain
    const lathePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.22, 0.045),
      new THREE.Vector2(0.16, 0.08),
      new THREE.Vector2(0.135, 0.22),
      new THREE.Vector2(0.12, 0.56),
      new THREE.Vector2(0.145, 0.60),
      new THREE.Vector2(0.115, 0.64),
      new THREE.Vector2(0.115, 0.78),
      new THREE.Vector2(0.145, 0.82),
      new THREE.Vector2(0.125, 0.87),
      new THREE.Vector2(0.085, 0.94),
      new THREE.Vector2(0.0, 0.97),
    ];
    const bolGeo = new THREE.LatheGeometry(lathePts, 14);
    const bandGeo = new THREE.CylinderGeometry(0.124, 0.124, 0.12, 14);
    const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6);

    for (const bx of [-0.66, 0, 0.66]) {
      const b = new THREE.Mesh(bolGeo, mats.bollardMetal);
      b.position.set(bx, 0, 0);
      const band = new THREE.Mesh(bandGeo, mats.bollardReflector);
      band.position.set(bx, 0.71, 0);
      group.add(b, band);
      // 4 bolted flange anchors flush on road
      for (const ang of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        const bolt = new THREE.Mesh(boltGeo, mats.galvanizedSteel);
        bolt.position.set(bx + Math.cos(ang) * 0.175, 0.055, Math.sin(ang) * 0.175);
        group.add(bolt);
      }
    }
    // Sagging linked steel security chains bridging between bollards
    for (const cx of [-0.33, 0.33]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx - 0.28, 0.60, 0),
        new THREE.Vector3(cx, 0.44, 0.02),
        new THREE.Vector3(cx + 0.28, 0.60, 0),
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 6, false), mats.galvanizedSteel));
    }

    const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowObs);
    sh.scale.set(2.25, 1, 0.85);
    sh.position.y = 0.025;
    group.add(sh);
  } else if (type === 'overhead_arch') {
    const colGeo = new THREE.BoxGeometry(0.18, 2.95, 0.18);
    for (const sx of [-1.22, 1.22]) {
      const col = new THREE.Mesh(colGeo, mats.pole);
      col.position.set(sx, 1.475, 0);
      const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowObs);
      sh.scale.set(0.7, 1, 0.7);
      sh.position.set(sx, 0.025, 0);
      group.add(col, sh);
    }
    const bannerMat = mats.overheadBanners[variant % mats.overheadBanners.length];
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.24, 0.22), [
      mats.pole, mats.pole, mats.pole, mats.pole, bannerMat, bannerMat,
    ]);
    board.position.set(0, 1.9, 0);
    group.add(board);
  } else if (type === 'car') {
    // Realistic two-tier sculpted Moroccan cars, taxis, SUV & delivery van (6 distinct models)
    const { group: carGroup } = createDetailedCar(variant, mats.vehicles, geos.shadowPlane);
    batchStaticGroup(carGroup, undefined, false);
    return carGroup;
  } else if (type === 'triporteur') {
    const trip = createTriporteur(variant, mats.vehicles, geos.shadowPlane);
    batchStaticGroup(trip, undefined, false);
    return trip;
  } else if (type === 'dumpster') {
    // High-detail Moroccan municipal rolling waste container ("جماعة القنيطرة / PROPRETÉ")
    // 1. Tapered trapezoidal beveled steel hopper body
    const hopShape = new THREE.Shape();
    hopShape.moveTo(-0.56, 0.0);
    hopShape.lineTo(0.56, 0.0);
    hopShape.lineTo(0.65, 1.06);
    hopShape.lineTo(-0.65, 1.06);
    hopShape.closePath();
    const hopGeo = new THREE.ExtrudeGeometry(hopShape, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    hopGeo.center();
    hopGeo.rotateY(Math.PI / 2);
    const body = new THREE.Mesh(hopGeo, mats.dumpsterGreen);
    body.position.y = 0.72;
    group.add(body);

    // Front & back stenciled corrugated texture face plates so typography reads razor-sharp
    const labelGeo = new THREE.PlaneGeometry(1.74, 1.02);
    const fLabel = new THREE.Mesh(labelGeo, mats.dumpsterGreen);
    fLabel.position.set(0, 0.74, 0.655);
    fLabel.rotation.x = -0.085;
    const bLabel = new THREE.Mesh(labelGeo, mats.dumpsterGreen);
    bLabel.position.set(0, 0.74, -0.655);
    bLabel.rotation.y = Math.PI;
    bLabel.rotation.x = -0.085;
    group.add(fLabel, bLabel);

    // Top rolled steel collar rim & vertical corner reinforcement ribs
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 1.38), mats.dumpsterGreen);
    rim.position.y = 1.24;
    group.add(rim);
    for (const sx of [-0.88, 0.88]) {
      for (const sz of [-0.58, 0.58]) {
        const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.04, 0.08), mats.dumpsterGreen);
        gusset.position.set(sx, 0.72, sz);
        group.add(gusset);
      }
      // Galvanized side truck-lifting trunnion pins & tubular grab handle
      const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), mats.galvanizedSteel);
      trunnion.rotation.z = Math.PI / 2;
      trunnion.position.set(sx * 1.06, 0.94, 0);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.92), mats.galvanizedSteel);
      handle.position.set(sx * 1.08, 1.12, 0);
      group.add(trunnion, handle);
    }

    // Dark recessed interior cavity + slightly ajar lid variant revealing tied trash bag & cardboard box!
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 1.18), mats.manholeAbyss);
    mouth.position.y = 1.23;
    group.add(mouth);

    const isOpen = variant % 2 === 1;
    // Domed ribbed black HDPE twin lids
    const lidGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.86, 12, 1, false, 0, Math.PI);
    lidGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const lx = i === 0 ? -0.45 : 0.45;
      const lidPivot = new THREE.Group();
      lidPivot.position.set(lx, 1.28, -0.58);
      const lid = new THREE.Mesh(lidGeo, mats.dumpsterLid);
      lid.scale.set(1, 0.36, 1);
      lid.position.set(0, 0, 0.58);
      const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.07), mats.castIron);
      lidHandle.position.set(0, 0.16, 1.12);
      lidPivot.add(lid, lidHandle);
      if (isOpen && i === 1) lidPivot.rotation.x = -0.78;
      else lidPivot.rotation.x = -0.06;
      group.add(lidPivot);
    }

    if (isOpen) {
      // Crinkled tied garbage bag + taped cardboard carton peeking out of the open bin
      const bag = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), mats.trashBag);
      bag.scale.set(1.15, 0.86, 1.0);
      bag.position.set(0.36, 1.38, 0.12);
      const bagKnot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 7), mats.trashBag);
      bagKnot.position.set(0.36, 1.66, 0.12);
      bagKnot.rotation.z = 0.25;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.42), mats.cardboard);
      box.position.set(0.56, 1.35, -0.18);
      box.rotation.set(0.22, 0.35, -0.28);
      group.add(bag, bagKnot, box);
    }

    // Bottom steel skid frame + 4 heavy swiveling caster forks & rubber wheels flush at y = 0
    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 1.08), mats.castIron);
    skid.position.y = 0.20;
    group.add(skid);
    for (const sx of [-0.68, 0.68]) {
      for (const wz of [-0.42, 0.42]) {
        const fork = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.11), mats.galvanizedSteel);
        fork.position.set(sx, 0.15, wz);
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), mats.tire);
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.11, wz);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.095, 8), mats.galvanizedSteel);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(sx, 0.11, wz);
        group.add(fork, w, hub);
      }
    }

    const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowObs);
    sh.scale.set(2.35, 1, 1.85);
    sh.position.y = 0.025;
    group.add(sh);
  } else if (type === 'concrete_barrier') {
    // Realistic beveled poured-concrete Jersey roadblock with drainage notches, lifting rebar hooks, hazard plate & caged beacons
    const shape = new THREE.Shape();
    shape.moveTo(-0.39, 0);
    shape.lineTo(0.39, 0);
    shape.lineTo(0.26, 0.34);
    shape.lineTo(0.15, 1.04);
    shape.lineTo(-0.15, 1.04);
    shape.lineTo(-0.26, 0.34);
    shape.closePath();
    const bGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 2.16,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    bGeo.center();
    bGeo.rotateY(Math.PI / 2);
    const block = new THREE.Mesh(bGeo, mats.concreteJersey);
    block.position.y = 0.525;
    group.add(block);

    // Bottom forklift drainage cutouts (dark recessed shadows)
    for (const dx of [-0.58, 0.58]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.80), mats.manholeAbyss);
      slot.position.set(dx, 0.07, 0);
      group.add(slot);
    }

    // Bolted steel hazard chevron plate ("أشغال / TRAVAUX")
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 0.38), mats.barricade);
    stripe.position.y = 0.86;
    group.add(stripe);

    // Embedded steel lifting rebar eyes + dual caged amber warning beacons
    const eyeGeo = new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI);
    for (const hx of [-0.62, 0.62]) {
      const eye = new THREE.Mesh(eyeGeo, mats.castIron);
      eye.position.set(hx, 1.045, 0);
      group.add(eye);
    }
    for (const bx of [-0.88, 0.88]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.08, 8), mats.castIron);
      base.position.set(bx, 1.08, 0);
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.14, 10), mats.amberBeacon);
      bulb.position.set(bx, 1.19, 0);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.025, 10), mats.castIron);
      cage.position.set(bx, 1.27, 0);
      group.add(base, bulb, cage);
    }

    const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowObs);
    sh.scale.set(2.65, 1, 1.32);
    sh.position.y = 0.025;
    group.add(sh);
  } else if (type === 'open_manhole') {
    // Deep textured open Moroccan sewer manhole with cast-iron collar, brick shaft gradient, embossed shifted lid & detailed PVC cones
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.095, 10, 24), mats.castIron);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.055;
    // Recessed concentric brick/concrete shaft interior descending into darkness
    const shaftDisc = new THREE.Mesh(new THREE.CircleGeometry(0.74, 24), mats.manholeShaft);
    shaftDisc.rotation.x = -Math.PI / 2;
    shaftDisc.position.y = 0.026;
    const abyssCore = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), mats.manholeAbyss);
    abyssCore.rotation.x = -Math.PI / 2;
    abyssCore.position.y = 0.028;

    // Embossed cast-iron municipal lid shifted crookedly aside ("الماء والكهرباء • القنيطرة")
    const lidGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.065, 20);
    const lid = new THREE.Mesh(lidGeo, [mats.castIron, mats.manholeLid, mats.castIron]);
    lid.position.set(0.84, 0.07, -0.56);
    lid.rotation.set(0.05, 0.4, -0.14);
    group.add(collar, shaftDisc, abyssCore, lid);

    // Flared scuffed orange PVC cones with octagonal rubber bases & dual silver reflective sleeves
    for (const [cx, cz] of [[-0.86, 0.66], [0.86, 0.66]] as const) {
      const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), mats.tire);
      cBase.position.set(cx, 0.03, cz);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.145, 0.58, 12), mats.coneOrange);
      cone.position.set(cx, 0.35, cz);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 6, 12), mats.coneOrange);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx, 0.64, cz);
      group.add(cBase, cone, ring);
    }

    // Small resting warning plank linking the cones
    const warnPlank = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.11, 0.04), mats.barricade);
    warnPlank.position.set(0, 0.44, 0.68);
    warnPlank.rotation.z = 0.03;
    group.add(warnPlank);
  } else if (type === 'market_stall') {
    // Realistic Moroccan flea market stall ("فراشة") with striped canvas scalloped awning, planked wood table & heaped 3D produce
    const awningMat = mats.awningMats[variant % mats.awningMats.length];
    const poleGeo = new THREE.CylinderGeometry(0.042, 0.046, 2.28, 8);
    for (const sx of [-0.96, 0.96]) {
      for (const sz of [-0.76, 0.76]) {
        const p = new THREE.Mesh(poleGeo, mats.galvanizedSteel);
        p.position.set(sx, 1.14, sz);
        group.add(p);
      }
    }
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.09, 1.72), mats.woodPlank);
    tableTop.position.y = 0.80;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.72, 1.62), mats.burlap);
    apron.position.y = 0.40;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.07, 2.12), awningMat);
    roof.position.y = 2.28;
    roof.rotation.x = 0.12;
    const valance = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, 0.04), awningMat);
    valance.position.set(0, 2.08, 1.04);
    group.add(tableTop, apron, roof, valance);

    // Textured wooden crates piled with rounded 3D fruit clusters!
    const fruitGeo = new THREE.IcosahedronGeometry(0.11, 1);
    for (let i = 0; i < 4; i++) {
      const cx = -0.72 + i * 0.48;
      const cz = i % 2 === 0 ? -0.22 : 0.22;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.20, 0.54), mats.woodCrate);
      crate.position.set(cx, 0.94, cz);
      group.add(crate);
      const pMat = mats.produceMats[(i + variant) % mats.produceMats.length];
      for (let f = 0; f < 4; f++) {
        const fruit = new THREE.Mesh(fruitGeo, pMat);
        fruit.position.set(cx + ((f % 2) - 0.5) * 0.16, 1.06 + (f >= 2 ? 0.05 : 0), cz + (Math.floor(f / 2) - 0.5) * 0.2);
        group.add(fruit);
      }
    }

    const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowObs);
    sh.scale.set(2.55, 1, 2.25);
    sh.position.y = 0.025;
    group.add(sh);
  } else if (type === 'handcart') {
    // Classic Moroccan wooden produce pushcart ("كروسة") with spoked iron-rimmed wheels, hanging brass scale & real rounded fruit mounds
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 1.98), mats.woodPlank);
    bed.position.y = 0.62;
    group.add(bed);
    // Angled plank side rails
    for (const sx of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 1.98), mats.woodPlank);
      rail.position.set(sx, 0.78, 0);
      group.add(rail);
    }
    const frontBoard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 0.06), mats.woodPlank);
    frontBoard.position.set(0, 0.78, 0.97);
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 0.06), mats.woodPlank);
    backBoard.position.set(0, 0.78, -0.97);
    group.add(frontBoard, backBoard);

    // Large spoked iron-rimmed bicycle/cart wheels + steel axle
    const rimGeo = new THREE.TorusGeometry(0.37, 0.036, 8, 22);
    rimGeo.rotateY(Math.PI / 2);
    const spokeGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.70, 5);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.68, 8), mats.castIron);
    axle.rotation.z = Math.PI / 2;
    axle.position.y = 0.40;
    group.add(axle);

    for (const sx of [-0.82, 0.82]) {
      const wg = new THREE.Group();
      wg.position.set(sx, 0.40, 0);
      wg.add(new THREE.Mesh(rimGeo, mats.tire));
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(spokeGeo, mats.castIron);
        sp.rotation.x = (i * Math.PI) / 4;
        wg.add(sp);
      }
      group.add(wg);

      // Curved ergonomic push handles + rear ground resting prop legs
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.92, 8), mats.woodPlank);
      handle.position.set(sx * 0.62, 0.82, -1.32);
      handle.rotation.x = Math.PI / 2 + 0.22;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), mats.burlap);
      grip.position.set(sx * 0.62, 0.90, -1.66);
      grip.rotation.x = Math.PI / 2 + 0.22;
      const propLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), mats.castIron);
      propLeg.position.set(sx * 0.62, 0.28, -0.78);
      group.add(handle, grip, propLeg);
    }

    // Hanging brass produce scale arm on front-right corner
    const scalePole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), mats.castIron);
    scalePole.position.set(0.66, 1.02, 0.88);
    const scalePan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.04, 12), mats.brassScale);
    scalePan.position.set(0.66, 1.08, 1.05);
    group.add(scalePole, scalePan);

    // Textured crates overflowing with clustered rounded 3D oranges, tomatoes & lemons
    const fruitGeo = new THREE.IcosahedronGeometry(0.125, 1);
    for (let i = 0; i < 3; i++) {
      const cx = -0.45 + i * 0.45;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 1.56), mats.woodCrate);
      tray.position.set(cx, 0.76, 0);
      group.add(tray);
      const pMat = mats.produceMats[(i + variant) % mats.produceMats.length];
      for (let zIdx = -2; zIdx <= 2; zIdx++) {
        const fruit = new THREE.Mesh(fruitGeo, pMat);
        fruit.position.set(cx + (zIdx % 2 === 0 ? -0.05 : 0.05), 0.90 + (zIdx % 2 === 0 ? 0.04 : 0), zIdx * 0.28);
        group.add(fruit);
      }
    }

    const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowObs);
    sh.scale.set(2.05, 1, 2.55);
    sh.position.y = 0.025;
    group.add(sh);
  } else if (type === 'moto') {
    // High-detail textured Moroccan C90 / Sanya scooter with Torus treaded tires, wire spokes & slatted crate
    const moto = createDetailedMoto(variant, mats.vehicles, geos.shadowPlane);
    batchStaticGroup(moto, undefined, false);
    return moto;
  }

  if (type !== 'stop_sign') {
    batchStaticGroup(group, undefined, false);
  }
  return group;
}

export function createCoin(mats: SharedMaterials, geos: SharedGeometries): THREE.Mesh {
  return new THREE.Mesh(geos.coinGeos[1], [mats.coinRimSilver, mats.coinFaces[1], mats.coinFaces[1]]);
}

export function setCoinDenomination(
  mesh: THREE.Mesh,
  value: CoinDenomination,
  mats: SharedMaterials,
  geos: SharedGeometries,
): void {
  mesh.geometry = geos.coinGeos[value];
  const rim = value === 10 ? mats.coinRimBrass : mats.coinRimSilver;
  const face = mats.coinFaces[value];
  mesh.material = [rim, face, face];
}

export interface PedestrianInstance {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

const PED_OUTFITS = [0x1f4e5f, 0x8b3a2e, 0xd8cdb8, 0x2c3e50, 0x5d6d49, 0x6b3a5c, 0xc2934b];
const PED_SKIN = [0xc68655, 0xa86e44, 0xd9a074];

export function createPedestrian(variant: number, mats: SharedMaterials, geos: SharedGeometries): PedestrianInstance {
  const root = new THREE.Group();
  const outfitColor = PED_OUTFITS[variant % PED_OUTFITS.length];
  const skinColor = PED_SKIN[variant % PED_SKIN.length];
  const outfitMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.78 });
  const pantsMat = variant % 3 === 0 ? outfitMat : mats.busUnder; // djellaba-style long robe vs pants

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), outfitMat);
  body.position.y = 1.08;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.24), skinMat);
  head.position.y = 1.54;
  root.add(body, head);

  if (variant % 2 === 1) {
    // Headscarf / cap accent
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.14, 0.27), outfitMat);
    scarf.position.y = 1.62;
    root.add(scarf);
  }

  const legGeo = new THREE.BoxGeometry(0.14, 0.68, 0.14);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.11, 0.44, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.11, 0.44, 0);

  const armGeo = new THREE.BoxGeometry(0.11, 0.52, 0.11);
  const leftArm = new THREE.Mesh(armGeo, outfitMat);
  leftArm.position.set(-0.27, 1.04, 0);
  const rightArm = new THREE.Mesh(armGeo, outfitMat);
  rightArm.position.set(0.27, 1.04, 0);

  const sh = new THREE.Mesh(geos.shadowPlane, mats.contactShadowChar);
  sh.scale.set(0.85, 1, 0.85);
  sh.position.y = 0.02;

  root.add(leftLeg, rightLeg, leftArm, rightArm, sh);
  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

function appendTransformed(
  bucket: THREE.BufferGeometry[],
  geo: THREE.BufferGeometry,
  matrix: THREE.Matrix4,
): void {
  const cloned = geo.clone();
  cloned.applyMatrix4(matrix);
  bucket.push(cloned.index ? cloned.toNonIndexed() : cloned);
}

/**
 * Freezes static child local matrices so Three.js skips redundant TRS->Matrix4
 * recomputation on hundreds of non-moving parts every single frame.
 */
function freezeStaticMatrices(root: THREE.Object3D, skip?: Set<THREE.Object3D>): void {
  const visit = (node: THREE.Object3D, isRoot: boolean) => {
    if (!isRoot && skip?.has(node)) return;
    node.updateMatrix();
    if (!isRoot) node.matrixAutoUpdate = false;
    for (let i = 0; i < node.children.length; i++) {
      visit(node.children[i], false);
    }
  };
  visit(root, true);
}

function extractSingleSubGeometry(
  nonIndexed: THREE.BufferGeometry,
  start: number,
  count: number,
  relMatrix: THREE.Matrix4,
  flipWinding: boolean,
): THREE.BufferGeometry | null {
  const posSrc = nonIndexed.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!posSrc) return null;
  const safeStart = Math.max(0, start);
  const safeEnd = Math.min(posSrc.count, safeStart + count);
  const vertCount = safeEnd - safeStart;
  if (vertCount < 3) return null;

  const out = new THREE.BufferGeometry();
  const copyAttr = (name: string) => {
    const src = nonIndexed.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!src) return;
    const itemSize = src.itemSize;
    const arr = new Float32Array(vertCount * itemSize);
    for (let i = 0; i < vertCount; i++) {
      const si = safeStart + i;
      const baseD = i * itemSize;
      const baseS = si * itemSize;
      for (let k = 0; k < itemSize; k++) arr[baseD + k] = src.array[baseS + k];
    }
    if (flipWinding) {
      for (let i = 0; i + 2 < vertCount; i += 3) {
        const b1 = (i + 1) * itemSize;
        const b2 = (i + 2) * itemSize;
        for (let k = 0; k < itemSize; k++) {
          const tmp = arr[b1 + k];
          arr[b1 + k] = arr[b2 + k];
          arr[b2 + k] = tmp;
        }
      }
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, itemSize));
  };

  copyAttr('position');
  copyAttr('normal');
  copyAttr('uv');
  if (nonIndexed.getAttribute('color')) copyAttr('color');

  out.applyMatrix4(relMatrix);
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  return out;
}

/**
 * Factorio / Geometry Dash-style static draw-call batcher:
 * Merges every static mesh inside `root` sharing the EXACT same Material instance
 * into ONE single BufferGeometry mesh (preserving textures, UVs, normals,
 * multi-material BoxGeometry groups, transparency & renderOrder 100% identically).
 */
function batchStaticGroup(
  root: THREE.Group,
  skip?: Set<THREE.Object3D>,
  disposeOriginals = false,
): void {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const relMat = new THREE.Matrix4();

  interface Bucket {
    mat: THREE.Material;
    renderOrder: number;
    layersMask: number;
    geos: THREE.BufferGeometry[];
  }
  const buckets = new Map<string, Bucket>();
  const toRemove: THREE.Mesh[] = [];
  const toDisposeGeos = new Set<THREE.BufferGeometry>();

  const isSkipped = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== root) {
      if (skip?.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  };

  const pushSlice = (
    mesh: THREE.Mesh,
    nonIdx: THREE.BufferGeometry,
    mat: THREE.Material,
    start: number,
    count: number,
    flipWinding: boolean,
  ) => {
    const sliced = extractSingleSubGeometry(nonIdx, start, count, relMat, flipWinding);
    if (!sliced) return;
    const hasUv = sliced.getAttribute('uv') ? 1 : 0;
    const hasColor = sliced.getAttribute('color') ? 1 : 0;
    const key = `${mat.uuid}|${hasUv}|${hasColor}|${mesh.renderOrder}|${mesh.layers.mask}`;
    let b = buckets.get(key);
    if (!b) {
      b = { mat, renderOrder: mesh.renderOrder, layersMask: mesh.layers.mask, geos: [] };
      buckets.set(key, b);
    }
    b.geos.push(sliced);
  };

  root.traverse((obj) => {
    if (obj === root || !(obj as THREE.Mesh).isMesh) return;
    if (isSkipped(obj)) return;
    const mesh = obj as THREE.Mesh;
    const geo = mesh.geometry;
    if (!geo || !geo.getAttribute('position')) return;

    relMat.multiplyMatrices(invRoot, mesh.matrixWorld);
    const flipWinding = relMat.determinant() < 0;
    const nonIdx = geo.index ? geo.toNonIndexed() : geo;

    if (Array.isArray(mesh.material)) {
      const mats = mesh.material;
      const groups = geo.groups;
      if (groups.length > 0) {
        for (let i = 0; i < groups.length; i++) {
          const grp = groups[i];
          const mat = mats[grp.materialIndex ?? 0];
          if (mat) pushSlice(mesh, nonIdx, mat, grp.start, grp.count, flipWinding);
        }
      } else if (mats[0]) {
        const count = nonIdx.getAttribute('position').count;
        pushSlice(mesh, nonIdx, mats[0], 0, count, flipWinding);
      }
    } else if (mesh.material) {
      const count = nonIdx.getAttribute('position').count;
      pushSlice(mesh, nonIdx, mesh.material, 0, count, flipWinding);
    }

    if (nonIdx !== geo) nonIdx.dispose();
    toRemove.push(mesh);
    if (disposeOriginals) toDisposeGeos.add(geo);
  });

  if (toRemove.length === 0) return;

  for (let i = 0; i < toRemove.length; i++) {
    const m = toRemove[i];
    m.parent?.remove(m);
  }
  if (disposeOriginals) {
    toDisposeGeos.forEach((g) => g.dispose());
  }

  // Prune empty non-skipped Group containers left behind by storefront/vehicle assemblies
  const pruneEmpty = (node: THREE.Object3D) => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const ch = node.children[i];
      if (skip?.has(ch)) continue;
      pruneEmpty(ch);
      if (ch.children.length === 0 && !(ch as THREE.Mesh).isMesh) {
        node.remove(ch);
      }
    }
  };
  pruneEmpty(root);

  buckets.forEach((b) => {
    if (b.geos.length === 0) return;
    const merged = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
    if (b.geos.length > 1) {
      for (let i = 0; i < b.geos.length; i++) b.geos[i].dispose();
    }
    if (!merged) return;
    merged.computeBoundingSphere();
    const batchMesh = new THREE.Mesh(merged, b.mat);
    batchMesh.renderOrder = b.renderOrder;
    batchMesh.layers.mask = b.layersMask;
    batchMesh.updateMatrix();
    batchMesh.matrixAutoUpdate = false;
    root.add(batchMesh);
  });
}

/**
 * Builds a Kenitra avenue chunk with:
 * - Real recessed 3D walk-in store interiors (counter, warm light, shelves, bistro tables/crates, awnings)
 * - 6 unique Morocco Traffic Signs per chunk (6 × 5 chunks = ALL 30 signs simultaneously visible!)
 * - Merged static palms, lamps, aprons, and parapets for 60 FPS mobile performance.
 */
export function createRoadChunk(
  mats: SharedMaterials,
  geos: SharedGeometries,
  themeSeed: number,
): THREE.Group {
  const chunk = new THREE.Group();
  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3(1, 1, 1);

  // 1. Road Plane + subtle reflective wet-asphalt sheen patches (zero extra render passes!)
  const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, CHUNK_LENGTH);
  roadGeo.rotateX(-Math.PI / 2);
  chunk.add(new THREE.Mesh(roadGeo, mats.road));

  const puddleCount = 2 + (themeSeed % 2);
  for (let p = 0; p < puddleCount; p++) {
    const px = ((themeSeed * 3 + p * 7) % 3 - 1) * 2.55 + (p % 2 === 0 ? 0.35 : -0.35);
    const pz = -11 + p * 9.5 + ((themeSeed + p) % 3) * 1.4;
    const pw = 1.6 + ((themeSeed + p) % 3) * 0.45;
    const pl = 3.2 + ((themeSeed * 2 + p) % 3) * 1.1;
    const puddleGeo = new THREE.CircleGeometry(1, 14);
    puddleGeo.rotateX(-Math.PI / 2);
    const puddle = new THREE.Mesh(puddleGeo, mats.roadPuddle);
    puddle.position.set(px, 0.014, pz);
    puddle.scale.set(pw, 1, pl);
    chunk.add(puddle);
  }

  // Buckets for static geometry merging
  const apronBucket: THREE.BufferGeometry[] = [];
  const parapetBucket: THREE.BufferGeometry[] = [];
  const trunkBucket: THREE.BufferGeometry[] = [];
  const frondBucket: THREE.BufferGeometry[] = [];
  const poleBucket: THREE.BufferGeometry[] = [];
  const lanternBucket: THREE.BufferGeometry[] = [];

  const apronBase = new THREE.PlaneGeometry(16, CHUNK_LENGTH);
  apronBase.rotateX(-Math.PI / 2);

  for (const side of [-1, 1]) {
    const swX = side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2);
    const sw = new THREE.Mesh(
      new THREE.BoxGeometry(SIDEWALK_WIDTH, SIDEWALK_HEIGHT, CHUNK_LENGTH),
      [mats.curb, mats.curb, mats.sidewalk, mats.sidewalk, mats.sidewalk, mats.sidewalk],
    );
    sw.position.set(swX, SIDEWALK_HEIGHT / 2, 0);
    chunk.add(sw);

    pos.set(side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 8), SIDEWALK_HEIGHT - 0.02, 0);
    mat4.compose(pos, q.identity(), scl.set(1, 1, 1));
    appendTransformed(apronBucket, apronBase, mat4);
  }
  apronBase.dispose();

  // 2. Kenitra Apartment Buildings with TWO Realistic Recessed Moroccan Storefronts per Building!
  const buildingCountPerSide = 2;
  const bLen = CHUNK_LENGTH / buildingCountPerSide;
  const parapetBase = new THREE.BoxGeometry(7.25, 0.52, bLen);
  const shopBayH = 3.55;
  const shopDepth = 3.1;
  const storeKinds: StoreKind[] = ['cafe', 'bakery', 'pharmacy', 'grocery'];

  for (const side of [-1, 1]) {
    for (let i = 0; i < buildingCountPerSide; i++) {
      const paletteIdx = (themeSeed + i + (side > 0 ? 2 : 0)) % mats.facades.length;
      const bHeight = 9.8 + ((themeSeed * 3 + i * 5 + (side > 0 ? 2 : 1)) % 3) * 2.4;
      const upperH = bHeight - shopBayH;
      const bDepth = 7.2;
      const bz = -CHUNK_LENGTH / 2 + bLen * (i + 0.5);
      const frontWallX = side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 0.12);
      const bx = frontWallX + side * (bDepth / 2);

      // Upper apartment block resting above the ground-floor commercial arcade
      const upperMesh = new THREE.Mesh(
        new THREE.BoxGeometry(bDepth, upperH, bLen - 0.24),
        [
          mats.facades[paletteIdx],
          mats.facades[paletteIdx],
          mats.sideWalls[paletteIdx],
          mats.sideWalls[paletteIdx],
          mats.sideWalls[paletteIdx],
          mats.sideWalls[paletteIdx],
        ],
      );
      upperMesh.position.set(bx, SIDEWALK_HEIGHT + shopBayH + upperH / 2, bz);
      chunk.add(upperMesh);

      // Rear structural wall behind the recessed realistic storefronts
      const rearDepth = bDepth - shopDepth;
      const rearBlock = new THREE.Mesh(
        new THREE.BoxGeometry(rearDepth, shopBayH, bLen - 0.24),
        mats.sideWalls[paletteIdx],
      );
      rearBlock.position.set(frontWallX + side * (shopDepth + rearDepth / 2), SIDEWALK_HEIGHT + shopBayH / 2, bz);
      chunk.add(rearBlock);

      // Roof parapet
      pos.set(bx, SIDEWALK_HEIGHT + bHeight + 0.22, bz);
      mat4.compose(pos, q.identity(), scl.set(1, 1, 1));
      appendTransformed(parapetBucket, parapetBase, mat4);

      // Split each 16m building frontage into TWO distinct realistic Moroccan stores!
      const bayW = (bLen - 0.28) / 2;
      for (let s = 0; s < 2; s++) {
        const shopZ = bz + (s === 0 ? -bayW / 2 : bayW / 2);
        const kindIdx = (themeSeed * 2 + i * 2 + s + (side > 0 ? 1 : 0)) % storeKinds.length;
        const kind = storeKinds[kindIdx];
        const signIdx =
          kind === 'cafe' ? 0 : kind === 'bakery' ? 1 : kind === 'pharmacy' ? 2 : (themeSeed + i + s) % 2 === 0 ? 4 : 5;

        const storefront = createRealisticStorefront(
          kind,
          bayW,
          shopBayH,
          shopDepth,
          mats.stores,
          mats.shopSigns[signIdx],
          mats.sideWalls[paletteIdx],
        );
        storefront.position.set(frontWallX, SIDEWALK_HEIGHT, shopZ);
        if (side > 0) storefront.rotation.y = Math.PI;
        chunk.add(storefront);
      }
    }
  }
  parapetBase.dispose();

  // 3. Merged Palm Trees & Moroccan Street Lamps per chunk
  const trunkSeg = new THREE.CylinderGeometry(0.18, 0.29, 5.6, 6);
  const frondLeaf = new THREE.BoxGeometry(0.42, 0.05, 2.35);
  const lampPole = new THREE.CylinderGeometry(0.07, 0.11, 5.1, 6);
  const lampArm = new THREE.BoxGeometry(1.15, 0.08, 0.08);
  const lampGlobe = new THREE.CylinderGeometry(0.16, 0.1, 0.34, 6);

  for (const side of [-1, 1]) {
    const curbX = side * (ROAD_WIDTH / 2 + 0.78);
    for (const tz of [-CHUNK_LENGTH / 4, CHUNK_LENGTH / 4]) {
      pos.set(curbX, SIDEWALK_HEIGHT + 2.8, tz);
      mat4.compose(pos, q.identity(), scl.set(1, 1, 1));
      appendTransformed(trunkBucket, trunkSeg, mat4);

      for (let f = 0; f < 6; f++) {
        const angle = (f * Math.PI * 2) / 6 + 0.2;
        euler.set(0.32, angle, 0, 'YXZ');
        q.setFromEuler(euler);
        pos.set(
          curbX + Math.sin(angle) * 1.05,
          SIDEWALK_HEIGHT + 5.45,
          tz + Math.cos(angle) * 1.05,
        );
        mat4.compose(pos, q, scl.set(1, 1, 1));
        appendTransformed(frondBucket, frondLeaf, mat4);
      }
    }

    // Street lamp
    pos.set(curbX, SIDEWALK_HEIGHT + 2.55, 0);
    mat4.compose(pos, q.identity(), scl.set(1, 1, 1));
    appendTransformed(poleBucket, lampPole, mat4);

    const armDir = side > 0 ? -1 : 1;
    pos.set(curbX + armDir * 0.55, SIDEWALK_HEIGHT + 5.15, 0);
    mat4.compose(pos, q.identity(), scl.set(1, 1, 1));
    appendTransformed(poleBucket, lampArm, mat4);

    pos.set(curbX + armDir * 1.06, SIDEWALK_HEIGHT + 4.92, 0);
    mat4.compose(pos, q.identity(), scl.set(1, 1, 1));
    appendTransformed(lanternBucket, lampGlobe, mat4);
  }
  trunkSeg.dispose();
  frondLeaf.dispose();
  lampPole.dispose();
  lampArm.dispose();
  lampGlobe.dispose();

  // Optional Kenitra green highway direction signboard on alternating chunks
  if (themeSeed % 2 === 0) {
    pos.set(ROAD_WIDTH / 2 + 1.35, SIDEWALK_HEIGHT + 2.7, -CHUNK_LENGTH / 3);
    mat4.compose(pos, q.identity(), scl.set(1, 1, 1));
    const dirPoleGeo = new THREE.CylinderGeometry(0.1, 0.12, 5.4, 6);
    appendTransformed(poleBucket, dirPoleGeo, mat4);
    dirPoleGeo.dispose();

    const dirBoard = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.45, 0.18), [
      mats.pole, mats.pole, mats.pole, mats.pole, mats.directionSign, mats.directionSign,
    ]);
    dirBoard.position.set(ROAD_WIDTH / 2 - 0.35, SIDEWALK_HEIGHT + 5.1, -CHUNK_LENGTH / 3);
    chunk.add(dirBoard);
  }

  // Finalize merged meshes
  const attachMerged = (bucket: THREE.BufferGeometry[], mat: THREE.Material) => {
    if (bucket.length === 0) return;
    const merged = mergeGeometries(bucket, false);
    if (merged) chunk.add(new THREE.Mesh(merged, mat));
    for (const g of bucket) g.dispose();
  };
  attachMerged(apronBucket, mats.apron);
  attachMerged(parapetBucket, mats.parapet);
  attachMerged(trunkBucket, mats.palmTrunk);
  attachMerged(frondBucket, mats.palmFrond);
  attachMerged(poleBucket, mats.pole);
  attachMerged(lanternBucket, mats.lantern);

  // Batch EVERY storefront, building, sign, awning, chair, table, crate, puddle & road slab per material!
  batchStaticGroup(chunk, undefined, true);

  return chunk;
}

/**
 * Dedicated Moroccan right-turn escape street chunk spawned when Ali reaches ALI_WIN_SCORE.
 * Matches CHUNK_LENGTH (32m) so it seamlessly swaps into the road slot with zero gaps or clipping.
 */
export function createRightEscapeIntersection(
  mats: SharedMaterials,
  _geos: SharedGeometries,
): THREE.Group {
  const chunk = new THREE.Group();

  // 1. Main straight road continuing uninterrupted
  const mainRoadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, CHUNK_LENGTH);
  mainRoadGeo.rotateX(-Math.PI / 2);
  chunk.add(new THREE.Mesh(mainRoadGeo, mats.road));

  // 2. Left sidewalk & Kenitra apartments (keeps main avenue grounded)
  const leftSw = new THREE.Mesh(
    new THREE.BoxGeometry(SIDEWALK_WIDTH, SIDEWALK_HEIGHT, CHUNK_LENGTH),
    [mats.curb, mats.curb, mats.sidewalk, mats.sidewalk, mats.sidewalk, mats.sidewalk],
  );
  leftSw.position.set(-(ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2), SIDEWALK_HEIGHT / 2, 0);
  chunk.add(leftSw);

  const leftApronGeo = new THREE.PlaneGeometry(16, CHUNK_LENGTH);
  leftApronGeo.rotateX(-Math.PI / 2);
  const leftApron = new THREE.Mesh(leftApronGeo, mats.apron);
  leftApron.position.set(-(ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 8), SIDEWALK_HEIGHT - 0.02, 0);
  chunk.add(leftApron);

  for (let i = 0; i < 2; i++) {
    const pIdx = i % mats.facades.length;
    const bH = i === 0 ? 11.4 : 13.0;
    const bz = -CHUNK_LENGTH / 2 + 16 * (i + 0.5);
    const leftBldg = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, bH, 15.6),
      [
        mats.facades[pIdx], mats.facades[pIdx], mats.sideWalls[pIdx],
        mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx],
      ],
    );
    leftBldg.position.set(-(ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 3.72), SIDEWALK_HEIGHT + bH / 2, bz);
    chunk.add(leftBldg);
  }

  // 3. Right side flanking sidewalks & buildings leaving a WIDE 10.6m open escape street at z in [-5.3, +5.3]
  const wingLen = 10.7;
  for (const sgn of [-1, 1] as const) {
    const centerZ = sgn * (5.3 + wingLen / 2);
    const sw = new THREE.Mesh(
      new THREE.BoxGeometry(SIDEWALK_WIDTH, SIDEWALK_HEIGHT, wingLen),
      [mats.curb, mats.curb, mats.sidewalk, mats.sidewalk, mats.sideWalls[0], mats.sideWalls[0]],
    );
    sw.position.set(ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2, SIDEWALK_HEIGHT / 2, centerZ);
    chunk.add(sw);

    const pIdx = sgn > 0 ? 1 : 2;
    const bH = sgn > 0 ? 11.8 : 13.4;
    const cornerBldg = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, bH, wingLen - 0.3),
      [
        mats.facades[pIdx], mats.facades[pIdx], mats.sideWalls[pIdx],
        mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx],
      ],
    );
    cornerBldg.position.set(
      ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 3.82,
      SIDEWALK_HEIGHT + bH / 2,
      centerZ,
    );
    chunk.add(cornerBldg);
  }

  // 4. Right-branching escape street extending cleanly out to +X = 42m
  const alleyLen = 38;
  const alleyW = 8.4;
  const alleyStartX = ROAD_WIDTH / 2;
  const alleyAsphaltMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d42,
    roughness: 0.78,
    metalness: 0.06,
  });
  const alleyRoadGeo = new THREE.PlaneGeometry(alleyLen, alleyW);
  alleyRoadGeo.rotateX(-Math.PI / 2);
  const alleyRoad = new THREE.Mesh(alleyRoadGeo, alleyAsphaltMat);
  alleyRoad.position.set(alleyStartX + alleyLen / 2, 0.01, 0);
  chunk.add(alleyRoad);

  // Sidewalks & Moroccan terracotta/ochre apartment walls lining both sides of the right escape route
  for (const sgn of [-1, 1] as const) {
    const aSw = new THREE.Mesh(
      new THREE.BoxGeometry(alleyLen - 3.6, SIDEWALK_HEIGHT, 2.2),
      [mats.curb, mats.curb, mats.sidewalk, mats.sidewalk, mats.curb, mats.curb],
    );
    aSw.position.set(alleyStartX + 3.6 + (alleyLen - 3.6) / 2, SIDEWALK_HEIGHT / 2, sgn * (alleyW / 2 + 1.1));
    chunk.add(aSw);

    for (let k = 0; k < 3; k++) {
      const pIdx = (k + (sgn > 0 ? 1 : 0)) % mats.facades.length;
      const bH = 10.6 + (k % 2) * 2.2;
      const bW = 10.6;
      const wx = alleyStartX + 12.6 + k * 11.2;
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(bW, bH, 4.6),
        [
          mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx],
          mats.sideWalls[pIdx], mats.facades[pIdx], mats.facades[pIdx],
        ],
      );
      wall.position.set(wx, SIDEWALK_HEIGHT + bH / 2, sgn * (alleyW / 2 + 4.4));
      chunk.add(wall);
    }
  }

  // Painted white crosswalk zebra bars + golden right-turn directional arrow on the main lane
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf4f0e6, polygonOffset: true, polygonOffsetFactor: -2 });
  for (let i = 0; i < 6; i++) {
    const stripeGeo = new THREE.PlaneGeometry(1.75, 0.72);
    stripeGeo.rotateX(-Math.PI / 2);
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(ROAD_WIDTH / 2 + 0.95, 0.024, -3.4 + i * 1.36);
    chunk.add(stripe);
  }
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffc21a, polygonOffset: true, polygonOffsetFactor: -3 });
  const stemGeo = new THREE.PlaneGeometry(0.45, 2.2);
  stemGeo.rotateX(-Math.PI / 2);
  const stem = new THREE.Mesh(stemGeo, arrowMat);
  stem.position.set(2.35, 0.026, 1.8);
  const armGeo = new THREE.PlaneGeometry(2.1, 0.48);
  armGeo.rotateX(-Math.PI / 2);
  const arm = new THREE.Mesh(armGeo, arrowMat);
  arm.position.set(3.25, 0.026, 0.85);
  const headGeo = new THREE.ConeGeometry(0.68, 1.15, 3);
  headGeo.rotateZ(-Math.PI / 2);
  const head = new THREE.Mesh(headGeo, arrowMat);
  head.position.set(4.5, 0.05, 0.85);
  head.scale.set(1, 0.08, 1);
  chunk.add(stem, arm, head);

  // 5. Iconic Moroccan Medina Horseshoe/Pointed Archway framing the right escape entrance
  const archX = ROAD_WIDTH / 2 + 3.4;
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.78 });
  const greenTileMat = new THREE.MeshStandardMaterial({ color: 0x0b7a4b, roughness: 0.42, metalness: 0.14 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xffc21a, roughness: 0.32, metalness: 0.55 });
  const archGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });

  for (const sgn of [-1, 1] as const) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 1.5), plasterMat);
    pillar.position.set(archX, 3.1, sgn * 4.15);
    const dado = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.65, 1.58), greenTileMat);
    dado.position.set(archX, 0.825, sgn * 4.15);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 1.75), goldTrimMat);
    cap.position.set(archX, 6.25, sgn * 4.15);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.42), archGlowMat);
    lamp.position.set(archX - 0.92, 4.1, sgn * 3.45);
    chunk.add(pillar, dado, cap, lamp);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.85, 9.8), plasterMat);
  lintel.position.set(archX, 7.1, 0);
  const roofTile = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.52, 10.4), greenTileMat);
  roofTile.position.set(archX, 8.15, 0);
  const goldBand = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 9.95), goldTrimMat);
  goldBand.position.set(archX, 6.25, 0);
  const centerBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 2.8), mats.shopWarmLight);
  centerBeacon.position.set(archX - 0.82, 7.1, 0);
  // Crisp green-gold arrow plaque on top of the arch pointing into the right street
  chunk.add(lintel, roofTile, goldBand, centerBeacon);

  // Subtle glowing warm sunset beacon deep at the end of the right escape alley
  const exitGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ color: 0xffdf9e, fog: false, transparent: true, opacity: 0.45 }),
  );
  exitGlow.rotation.y = -Math.PI / 2;
  exitGlow.position.set(alleyStartX + alleyLen - 0.6, 4.5, 0);
  chunk.add(exitGlow);

  // Two corner palm trees framing the escape intersection
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 6.2, 7);
  const frondGeo = new THREE.ConeGeometry(1.45, 2.6, 6);
  for (const sgn of [-1, 1] as const) {
    const tMesh = new THREE.Mesh(trunkGeo, mats.palmTrunk);
    tMesh.position.set(ROAD_WIDTH / 2 + 1.5, SIDEWALK_HEIGHT + 3.1, sgn * 6.8);
    const fMesh = new THREE.Mesh(frondGeo, mats.palmFrond);
    fMesh.position.set(ROAD_WIDTH / 2 + 1.5, SIDEWALK_HEIGHT + 6.7, sgn * 6.8);
    fMesh.scale.set(1.5, 0.72, 1.5);
    chunk.add(tMesh, fMesh);
  }

  // Slight warm sunlit floor sheen down the right alley floor
  const escapePuddle = new THREE.Mesh(new THREE.CircleGeometry(1, 14), mats.roadPuddle);
  escapePuddle.rotation.x = -Math.PI / 2;
  escapePuddle.position.set(alleyStartX + 9.5, 0.018, 0);
  escapePuddle.scale.set(3.2, 1, 1.8);
  chunk.add(escapePuddle);

  batchStaticGroup(chunk, undefined, true);

  return chunk;
}

export interface GlassPowerupInstance {
  group: THREE.Group;
  core: THREE.Group;
  shards: THREE.Mesh[];
  ring: THREE.Mesh;
}

/** Crystalline translucent glass bottle/shard power-up for Blevarko slow-mo first-person throw */
export function createGlassPowerup(): GlassPowerupInstance {
  const group = new THREE.Group();
  const core = new THREE.Group();
  core.position.y = 1.15;
  group.add(core);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xd4f7ff,
    emissive: 0x1ba8c8,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.34,
    transparent: true,
    opacity: 0.78,
  });
  const shardMat = new THREE.MeshBasicMaterial({
    color: 0xe6fcff,
    transparent: true,
    opacity: 0.9,
  });
  const corkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9 });
  const rimMat = new THREE.MeshBasicMaterial({
    color: 0x53ecff,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });

  // Faceted Moroccan glass bottle body
  const bottleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.56, 7), glassMat);
  const shoulder = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.22, 7), glassMat);
  shoulder.position.y = 0.39;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.26, 7), glassMat);
  neck.position.y = 0.56;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 6, 10), glassMat);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.69;
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.1, 7), corkMat);
  cork.position.y = 0.72;
  const innerCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  innerCore.position.y = 0.04;
  core.add(bottleBody, shoulder, neck, lip, cork, innerCore);
  core.rotation.z = 0.24;

  // Orbiting glass splinters for instant readability
  const shards: THREE.Mesh[] = [];
  const shardGeo = new THREE.OctahedronGeometry(0.09, 0);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(shardGeo, shardMat);
    const a = (i / 4) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.55, 0.1 * ((i % 2) * 2 - 1), Math.sin(a) * 0.55);
    s.scale.set(0.55, 1.85, 0.35);
    core.add(s);
    shards.push(s);
  }

  // Ground beacon halo
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.74, 24), rimMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  // Batch bottle parts inside core while leaving orbiting shards independent
  batchStaticGroup(core, new Set<THREE.Object3D>(shards), true);
  ring.updateMatrix();
  ring.matrixAutoUpdate = false;

  return { group, core, shards, ring };
}

/** Spinning crystalline glass bottle/shard held in first-person & thrown at Ali */
export function createGlassProjectile(): THREE.Group {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe6f8ff,
    emissive: 0x3b8ea5,
    emissiveIntensity: 0.25,
    roughness: 0.08,
    metalness: 0.38,
    transparent: true,
    opacity: 0.88,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.36, 8), glassMat);
  const shoulder = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.14, 8), glassMat);
  shoulder.position.y = 0.25;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.17, 8), glassMat);
  neck.position.y = 0.37;
  const glint = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.065, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  glint.position.y = 0.04;
  const jagged = new THREE.Mesh(
    new THREE.ConeGeometry(0.045, 0.16, 4),
    new THREE.MeshBasicMaterial({ color: 0xf4fcff, transparent: true, opacity: 0.9 }),
  );
  jagged.position.set(0.08, 0.11, 0.05);
  jagged.rotation.set(0.3, 0.4, -0.5);
  g.add(body, shoulder, neck, glint, jagged);
  batchStaticGroup(g, undefined, true);
  return g;
}

export interface BloodDropInstance {
  group: THREE.Group;
  orb: THREE.Mesh;
  ring: THREE.Mesh;
}

// Lazily cached shared geometries for all pooled blood drops (zero per-instance alloc!)
let _bloodPuddleGeo: THREE.PlaneGeometry | null = null;
let _bloodTeardropGeo: THREE.LatheGeometry | null = null;
let _bloodBeadGeo: THREE.SphereGeometry | null = null;
let _bloodRingGeo: THREE.RingGeometry | null = null;

/** Collectible PBR textured blood splatter decal + sculpted 3D glossy teardrop left by Ali */
export function createBloodDrop(mats: SharedMaterials, seed = 0): BloodDropInstance {
  if (!_bloodPuddleGeo) {
    _bloodPuddleGeo = new THREE.PlaneGeometry(2.15, 2.15);
    _bloodPuddleGeo.rotateX(-Math.PI / 2);
  }
  if (!_bloodTeardropGeo) {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.16, 0.04),
      new THREE.Vector2(0.24, 0.16),
      new THREE.Vector2(0.21, 0.30),
      new THREE.Vector2(0.10, 0.48),
      new THREE.Vector2(0.015, 0.64),
      new THREE.Vector2(0.0, 0.66),
    ];
    _bloodTeardropGeo = new THREE.LatheGeometry(pts, 12);
    _bloodTeardropGeo.center();
  }
  if (!_bloodBeadGeo) _bloodBeadGeo = new THREE.SphereGeometry(0.06, 6, 5);
  if (!_bloodRingGeo) {
    _bloodRingGeo = new THREE.RingGeometry(0.76, 0.90, 20);
    _bloodRingGeo.rotateX(-Math.PI / 2);
  }

  const group = new THREE.Group();

  // Organic textured wet blood splatter decal lying flush on the asphalt
  const puddle = new THREE.Mesh(_bloodPuddleGeo, mats.bloodPuddle);
  puddle.position.y = 0.028;
  puddle.rotation.y = seed * 1.15;
  group.add(puddle);

  // Sculpted 3D glossy crimson teardrop floating cleanly above the puddle
  const orb = new THREE.Mesh(_bloodTeardropGeo, mats.bloodOrb);
  orb.position.y = 0.72;
  group.add(orb);

  // Satellite liquid droplets orbiting the main teardrop
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + seed;
    const bead = new THREE.Mesh(_bloodBeadGeo, mats.bloodOrb);
    bead.position.set(Math.cos(a) * 0.34, -0.08 + (i % 2) * 0.14, Math.sin(a) * 0.34);
    bead.scale.set(0.9, 1.2, 0.9);
    orb.add(bead);
  }

  // Subtle ground pickup ring
  const ring = new THREE.Mesh(_bloodRingGeo, mats.bloodRing);
  ring.position.y = 0.032;
  group.add(ring);

  return { group, orb, ring };
}



