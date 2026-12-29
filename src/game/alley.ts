import * as THREE from 'three';
import type { SharedGeometries, SharedMaterials } from './models';
import type { AlleyTextures } from './textures';
import { CHUNK_LENGTH, ROAD_WIDTH, SIDEWALK_HEIGHT, SIDEWALK_WIDTH, type ParkourAction } from './types';

export const ALLEY_WIDTH = 5.8;
export const ALLEY_HALF_W = ALLEY_WIDTH / 2;
export const ALLEY_LENGTH = 132;
export const ALLEY_OBSTACLE_US = [28, 48, 67, 86, 105] as const;
export const ALLEY_EXIT_ROAD_CENTER_OFFSET = ROAD_WIDTH / 2 + ALLEY_LENGTH + ROAD_WIDTH / 2;

export interface AlleyObsSlot {
  u: number;
  container: THREE.Group;
  vault: THREE.Group;
  slide: THREE.Group;
  wallLeft: THREE.Group;
  wallRight: THREE.Group;
  activeKind: ParkourAction;
  resolved: boolean;
}

export interface AlleyWorldRig {
  root: THREE.Group;
  junctionSide: -1 | 1;
  corridorGroup: THREE.Group;
  exitBoulevardGroup: THREE.Group;
  obsSlots: AlleyObsSlot[];
  markerMats: THREE.MeshStandardMaterial[];
  lanternMats: THREE.MeshBasicMaterial[];
  setSide: (side: -1 | 1) => void;
  configureObstacles: (kinds: ParkourAction[]) => void;
  dispose: () => void;
}

/**
 * Converts alley runner coordinates (u = distance down alley from main road edge,
 * lat = runner-relative lateral offset: negative = runner's LEFT, positive = runner's RIGHT)
 * into junction-chunk local (x, z).
 */
export function alleyToLocal(side: -1 | 1, u: number, lat: number): { x: number; z: number } {
  return {
    x: side * (ROAD_WIDTH / 2 + u),
    z: side * lat,
  };
}

export function createAlleyWorldRig(
  mats: SharedMaterials,
  _geos: SharedGeometries,
  tex: AlleyTextures,
): AlleyWorldRig {
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const addGeo = <T extends THREE.BufferGeometry>(g: T): T => { ownedGeos.push(g); return g; };
  const addMat = <T extends THREE.Material>(m: T): T => { ownedMats.push(m); return m; };

  const root = new THREE.Group();
  root.visible = false;

  // --- Shared Realistic PBR Alley Materials ---
  const wallTerraMat = addMat(new THREE.MeshStandardMaterial({
    map: tex.wallTerracottaMap,
    bumpMap: tex.wallTerracottaBump,
    bumpScale: 0.085,
    roughnessMap: tex.wallTerracottaRough,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const wallOchreMat = addMat(new THREE.MeshStandardMaterial({
    map: tex.wallOchreMap,
    bumpMap: tex.wallOchreBump,
    bumpScale: 0.075,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const cobbleMat = addMat(new THREE.MeshStandardMaterial({
    map: tex.cobbleMap,
    bumpMap: tex.cobbleBump,
    bumpScale: 0.09,
    roughnessMap: tex.cobbleRough,
    roughness: 0.88,
    metalness: 0.04,
  }));
  const cedarMat = addMat(new THREE.MeshStandardMaterial({
    map: tex.cedarMap,
    bumpMap: tex.cedarBump,
    bumpScale: 0.06,
    roughness: 0.9,
    metalness: 0.04,
  }));
  const crateMat = addMat(new THREE.MeshStandardMaterial({
    map: tex.crateMap,
    bumpMap: tex.crateBump,
    bumpScale: 0.065,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const zelligeMat = addMat(new THREE.MeshStandardMaterial({
    map: tex.zelligeMap,
    bumpMap: tex.zelligeBump,
    bumpScale: 0.035,
    roughness: 0.34,
    metalness: 0.08,
  }));
  const doorMat = addMat(new THREE.MeshStandardMaterial({
    map: tex.doorMap,
    bumpMap: tex.doorBump,
    bumpScale: 0.055,
    roughness: 0.72,
    metalness: 0.14,
  }));
  const pitMat = addMat(new THREE.MeshStandardMaterial({
    map: tex.pitMap,
    bumpMap: tex.pitBump,
    bumpScale: 0.12,
    roughness: 0.96,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));
  const ironMat = addMat(new THREE.MeshStandardMaterial({
    color: 0x1e1d1c,
    roughness: 0.52,
    metalness: 0.82,
  }));
  const clothMats = tex.clothMaps.map((m) =>
    addMat(new THREE.MeshStandardMaterial({
      map: m,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })),
  );
  const lanternCoreMat = addMat(new THREE.MeshBasicMaterial({ color: 0xffcf70 }));
  const lanternMats = [lanternCoreMat];

  // Subtle weathered plank edge tint (natural painted wood, never blocking or neon)
  const vaultPaintMat = addMat(new THREE.MeshStandardMaterial({
    color: 0xc98a22,
    emissive: 0x553000,
    emissiveIntensity: 0.12,
    roughness: 0.8,
  }));
  const slidePaintMat = addMat(new THREE.MeshStandardMaterial({
    color: 0x268f68,
    emissive: 0x063d28,
    emissiveIntensity: 0.12,
    roughness: 0.8,
  }));
  const wallPaintMat = addMat(new THREE.MeshStandardMaterial({
    color: 0x298fa3,
    emissive: 0x083844,
    emissiveIntensity: 0.14,
    roughness: 0.78,
  }));
  const markerMats = [vaultPaintMat, slidePaintMat, wallPaintMat];

  const turnArrowMat = addMat(new THREE.MeshBasicMaterial({
    color: 0xffc21a,
    transparent: true,
    opacity: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  }));

  // --- Shared Main-Road Piece (stays centered at x = 0) ---
  const mainRoadGeo = addGeo(new THREE.PlaneGeometry(ROAD_WIDTH, CHUNK_LENGTH));
  mainRoadGeo.rotateX(-Math.PI / 2);
  root.add(new THREE.Mesh(mainRoadGeo, mats.road));

  // Container flipped cleanly horizontally when switching side = -1 (left) vs +1 (right)
  const sideFlipGroup = new THREE.Group();
  root.add(sideFlipGroup);

  // Opposite-side sidewalk & Kenitra apartments (built at -X so when side=+1 it's left!)
  const oppSw = new THREE.Mesh(
    addGeo(new THREE.BoxGeometry(SIDEWALK_WIDTH, SIDEWALK_HEIGHT, CHUNK_LENGTH)),
    [mats.curb, mats.curb, mats.sidewalk, mats.sidewalk, mats.sidewalk, mats.sidewalk],
  );
  oppSw.position.set(-(ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2), SIDEWALK_HEIGHT / 2, 0);
  sideFlipGroup.add(oppSw);

  const oppApronGeo = addGeo(new THREE.PlaneGeometry(18, CHUNK_LENGTH));
  oppApronGeo.rotateX(-Math.PI / 2);
  const oppApron = new THREE.Mesh(oppApronGeo, mats.apron);
  oppApron.position.set(-(ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 9), SIDEWALK_HEIGHT - 0.02, 0);
  sideFlipGroup.add(oppApron);

  for (let i = 0; i < 2; i++) {
    const pIdx = i % mats.facades.length;
    const bH = i === 0 ? 11.4 : 13.0;
    const bz = -CHUNK_LENGTH / 2 + 16 * (i + 0.5);
    const bldg = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(7.2, bH, 15.6)),
      [mats.facades[pIdx], mats.facades[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx]],
    );
    bldg.position.set(-(ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 3.72), SIDEWALK_HEIGHT + bH / 2, bz);
    sideFlipGroup.add(bldg);
  }

  // Alley-side flanking sidewalks & corner buildings leaving a crisp 8.4m opening around z=0
  const wingLen = (CHUNK_LENGTH - 8.4) / 2;
  for (const sgn of [-1, 1] as const) {
    const cz = sgn * (4.2 + wingLen / 2);
    const sw = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(SIDEWALK_WIDTH, SIDEWALK_HEIGHT, wingLen)),
      [mats.curb, mats.curb, mats.sidewalk, mats.sidewalk, mats.sideWalls[0], mats.sideWalls[0]],
    );
    sw.position.set(ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2, SIDEWALK_HEIGHT / 2, cz);
    sideFlipGroup.add(sw);

    const pIdx = sgn > 0 ? 1 : 2;
    const bH = sgn > 0 ? 12.2 : 13.4;
    const bldg = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(7.6, bH, wingLen - 0.3)),
      [mats.facades[pIdx], mats.facades[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx]],
    );
    bldg.position.set(ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 3.9, SIDEWALK_HEIGHT + bH / 2, cz);
    sideFlipGroup.add(bldg);
  }

  // Painted curved amber arrow on main road lane guiding the eye into the real alley opening
  const turnArrowGroup = new THREE.Group();
  const aStem = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(0.45, 3.0)), turnArrowMat);
  aStem.rotation.x = -Math.PI / 2;
  aStem.position.set(2.3, 0.028, 2.2);
  const aArm = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(2.1, 0.48)), turnArrowMat);
  aArm.rotation.x = -Math.PI / 2;
  aArm.position.set(3.2, 0.028, 0.9);
  const aHead = new THREE.Mesh(addGeo(new THREE.ConeGeometry(0.72, 1.25, 3)), turnArrowMat);
  aHead.rotation.z = -Math.PI / 2;
  aHead.position.set(4.55, 0.05, 0.9);
  aHead.scale.set(1, 0.08, 1);
  turnArrowGroup.add(aStem, aArm, aHead);
  root.add(turnArrowGroup);

  // --- Perpendicular Medina Alley Corridor (+X local from road edge 5.3 -> 137.3) ---
  const corridorGroup = new THREE.Group();
  root.add(corridorGroup);

  // Cobblestone floor extending smoothly out from the main road edge
  const floorGeo = addGeo(new THREE.PlaneGeometry(ALLEY_LENGTH + 1.2, ALLEY_WIDTH + 1.2));
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, cobbleMat);
  floor.position.set(ROAD_WIDTH / 2 + ALLEY_LENGTH / 2, 0.018, 0);
  corridorGroup.add(floor);

  // Wall apron strip connecting alley mouth over sidewalk height seamlessly
  const mouthRampGeo = addGeo(new THREE.BoxGeometry(3.4, SIDEWALK_HEIGHT, ALLEY_WIDTH + 2.4));
  const mouthRamp = new THREE.Mesh(mouthRampGeo, cobbleMat);
  mouthRamp.position.set(ROAD_WIDTH / 2 + 1.7, SIDEWALK_HEIGHT / 2 - 0.16, 0);
  corridorGroup.add(mouthRamp);

  // Modular weathered walls, cedar rafters, doors, wrought-iron lanterns & woven laundry along entire 132m!
  const bayLen = 11.0;
  const bayCount = Math.ceil(ALLEY_LENGTH / bayLen);
  const wallGeo = addGeo(new THREE.BoxGeometry(bayLen + 0.08, 8.6, 0.72));
  const copingGeo = addGeo(new THREE.BoxGeometry(bayLen + 0.14, 0.36, 0.92));
  const rafterGeo = addGeo(new THREE.BoxGeometry(0.32, 0.32, ALLEY_WIDTH + 0.8));
  const doorGeo = addGeo(new THREE.BoxGeometry(1.55, 2.75, 0.16));
  const doorFrameGeo = addGeo(new THREE.BoxGeometry(1.9, 3.05, 0.12));
  const winGeo = addGeo(new THREE.BoxGeometry(1.05, 1.35, 0.18));
  const bracketGeo = addGeo(new THREE.BoxGeometry(0.1, 0.1, 0.8));
  const lanternBodyGeo = addGeo(new THREE.CylinderGeometry(0.16, 0.12, 0.38, 6));
  const lanternCapGeo = addGeo(new THREE.ConeGeometry(0.22, 0.2, 6));
  const ropeGeo = addGeo(new THREE.BoxGeometry(0.03, 0.03, ALLEY_WIDTH + 0.2));
  const clothGeo = addGeo(new THREE.PlaneGeometry(1.38, 1.18));

  for (let i = 0; i < bayCount; i++) {
    const ux = ROAD_WIDTH / 2 + i * bayLen + bayLen / 2;
    const isEven = i % 2 === 0;
    const wallMat = isEven ? wallTerraMat : wallOchreMat;
    const bHShift = (i % 3) * 0.55;

    for (const sgn of [-1, 1] as const) {
      const wz = sgn * (ALLEY_HALF_W + 0.36);
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(ux, 4.3 + bHShift * 0.5, wz);
      corridorGroup.add(wall);

      const coping = new THREE.Mesh(copingGeo, cedarMat);
      coping.position.set(ux, 8.6 + bHShift * 0.5, wz);
      corridorGroup.add(coping);

      // Authentic cedar doors & shuttered upper windows facing inward into the alley
      if ((i + (sgn > 0 ? 1 : 0)) % 2 === 0) {
        const dFrame = new THREE.Mesh(doorFrameGeo, zelligeMat);
        dFrame.position.set(ux + (isEven ? -1.4 : 1.6), 1.52, sgn * (ALLEY_HALF_W - 0.04));
        corridorGroup.add(dFrame);

        const door = new THREE.Mesh(doorGeo, doorMat);
        door.position.set(ux + (isEven ? -1.4 : 1.6), 1.38, sgn * (ALLEY_HALF_W - 0.08));
        corridorGroup.add(door);
      }
      if ((i + (sgn > 0 ? 0 : 1)) % 2 === 0) {
        const win = new THREE.Mesh(winGeo, cedarMat);
        win.position.set(ux - (isEven ? -1.8 : 1.6), 4.8 + bHShift * 0.4, sgn * (ALLEY_HALF_W - 0.06));
        corridorGroup.add(win);
      }
    }

    // Overhead cedar timber rafters creating deep dappled Medina shadow bands
    for (const sub of [-3.2, 2.2]) {
      const rafter = new THREE.Mesh(rafterGeo, cedarMat);
      rafter.position.set(ux + sub, 6.45 + ((i + (sub > 0 ? 1 : 0)) % 2) * 0.42, 0);
      corridorGroup.add(rafter);
    }

    // Wrought-iron bracket lantern every bay (alternating sides)
    const lSide = isEven ? -1 : 1;
    const bracket = new THREE.Mesh(bracketGeo, ironMat);
    bracket.position.set(ux, 4.35, lSide * (ALLEY_HALF_W - 0.4));
    corridorGroup.add(bracket);
    const lBody = new THREE.Mesh(lanternBodyGeo, lanternCoreMat);
    lBody.position.set(ux, 4.08, lSide * (ALLEY_HALF_W - 0.72));
    corridorGroup.add(lBody);
    const lCap = new THREE.Mesh(lanternCapGeo, ironMat);
    lCap.position.set(ux, 4.32, lSide * (ALLEY_HALF_W - 0.72));
    corridorGroup.add(lCap);

    // Real woven Moroccan laundry sheets draped between roofs
    if (i > 0 && i < bayCount - 1) {
      const rope = new THREE.Mesh(ropeGeo, ironMat);
      rope.position.set(ux + 3.4, 5.75, 0);
      corridorGroup.add(rope);
      for (let c = 0; c < 2; c++) {
        const cloth = new THREE.Mesh(clothGeo, clothMats[(i + c) % clothMats.length]);
        cloth.position.set(ux + 3.4, 5.14, -1.25 + c * 2.5);
        cloth.rotation.y = Math.PI / 2;
        cloth.rotation.x = (c === 0 ? -0.06 : 0.08);
        corridorGroup.add(cloth);
      }
    }
  }

  // Ornate Zellige-trimmed Moroccan Archways at Entry (u = 2.6) and Exit (u = ALLEY_LENGTH - 1.5)
  const buildMedinaArch = (uPos: number): THREE.Group => {
    const g = new THREE.Group();
    const pGeo = addGeo(new THREE.BoxGeometry(1.5, 8.8, 1.35));
    const zBandGeo = addGeo(new THREE.BoxGeometry(1.56, 2.25, 1.42));
    const lintelGeo = addGeo(new THREE.BoxGeometry(1.58, 2.85, ALLEY_WIDTH + 3.0));
    const trimGeo = addGeo(new THREE.BoxGeometry(1.66, 0.34, ALLEY_WIDTH + 3.2));
    for (const sgn of [-1, 1] as const) {
      const pillar = new THREE.Mesh(pGeo, wallOchreMat);
      pillar.position.set(0, 4.4, sgn * (ALLEY_HALF_W + 0.55));
      g.add(pillar);
      const zBand = new THREE.Mesh(zBandGeo, zelligeMat);
      zBand.position.set(0, 1.6, sgn * (ALLEY_HALF_W + 0.55));
      g.add(zBand);
    }
    const lintel = new THREE.Mesh(lintelGeo, wallTerraMat);
    lintel.position.set(0, 7.25, 0);
    g.add(lintel);
    const zHeader = new THREE.Mesh(trimGeo, zelligeMat);
    zHeader.position.set(0, 5.85, 0);
    g.add(zHeader);
    // Warm hanging arch center lantern
    const chain = new THREE.Mesh(addGeo(new THREE.BoxGeometry(0.06, 0.9, 0.06)), ironMat);
    chain.position.set(0, 5.35, 0);
    const core = new THREE.Mesh(lanternBodyGeo, lanternCoreMat);
    core.position.set(0, 4.78, 0);
    const cap = new THREE.Mesh(lanternCapGeo, ironMat);
    cap.position.set(0, 5.02, 0);
    g.add(chain, core, cap);
    g.position.set(ROAD_WIDTH / 2 + uPos, 0, 0);
    return g;
  };
  corridorGroup.add(buildMedinaArch(2.6));
  corridorGroup.add(buildMedinaArch(ALLEY_LENGTH - 1.4));

  // --- Far-End Perpendicular NEW MAIN BOULEVARD (matches standard CHUNK_LENGTH=32 layout for seamless exit!) ---
  const exitBoulevardGroup = new THREE.Group();
  const exitCenterX = ALLEY_EXIT_ROAD_CENTER_OFFSET;
  exitBoulevardGroup.position.set(exitCenterX, 0, 0);
  const exitRoadLen = CHUNK_LENGTH * 7; // 224m seamless horizon
  const exitRoadCenterZ = -CHUNK_LENGTH * 2.5;
  const exitRoadGeo = addGeo(new THREE.PlaneGeometry(ROAD_WIDTH, exitRoadLen));
  exitRoadGeo.rotateX(-Math.PI / 2);
  const exitRoad = new THREE.Mesh(exitRoadGeo, mats.road);
  exitRoad.position.set(0, 0.0, exitRoadCenterZ);
  exitBoulevardGroup.add(exitRoad);

  // Far-side sidewalk & Kenitra apartments lining the new avenue (swapped cleanly for side = -1 vs +1)
  const exitSideItems: Array<{ obj: THREE.Object3D; baseX: number }> = [];
  const trackSideItem = (obj: THREE.Object3D, baseX: number) => {
    obj.position.x = baseX;
    exitBoulevardGroup.add(obj);
    exitSideItems.push({ obj, baseX });
  };

  const farSw = new THREE.Mesh(
    addGeo(new THREE.BoxGeometry(SIDEWALK_WIDTH, SIDEWALK_HEIGHT, exitRoadLen)),
    [mats.curb, mats.curb, mats.sidewalk, mats.sidewalk, mats.sidewalk, mats.sidewalk],
  );
  farSw.position.set(0, SIDEWALK_HEIGHT / 2, exitRoadCenterZ);
  trackSideItem(farSw, ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2);

  const farApronGeo = addGeo(new THREE.PlaneGeometry(24, exitRoadLen));
  farApronGeo.rotateX(-Math.PI / 2);
  const farApron = new THREE.Mesh(farApronGeo, mats.apron);
  farApron.position.set(0, SIDEWALK_HEIGHT - 0.02, exitRoadCenterZ);
  trackSideItem(farApron, ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 12);

  const nearApronGeo = addGeo(new THREE.PlaneGeometry(24, exitRoadLen));
  nearApronGeo.rotateX(-Math.PI / 2);
  const nearApron = new THREE.Mesh(nearApronGeo, mats.apron);
  nearApron.position.set(0, SIDEWALK_HEIGHT - 0.02, exitRoadCenterZ - 14);
  trackSideItem(nearApron, -(ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 12));

  // Align exit boulevard buildings to 16m half-chunk bays matching main-road chunks!
  for (let k = 0; k < 10; k++) {
    const pIdx = k % mats.facades.length;
    const bH = 11.4 + (k % 3) * 1.2;
    const bz = 22 - k * 16;
    const bldg = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(7.2, bH, 15.6)),
      [mats.facades[pIdx], mats.facades[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx]],
    );
    bldg.position.set(0, SIDEWALK_HEIGHT + bH / 2, bz);
    trackSideItem(bldg, ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 3.72);
  }

  // Alley-side sidewalks & buildings along the new boulevard leaving the alley mouth open
  for (let k = 0; k < 10; k++) {
    const bz = 22 - k * 16;
    if (Math.abs(bz) < 9.5) continue; // Keep alley opening clear!
    const pIdx = (k + 1) % mats.facades.length;
    const bH = 11.2 + (k % 2) * 1.8;
    const sw = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(SIDEWALK_WIDTH, SIDEWALK_HEIGHT, 16.0)),
      [mats.curb, mats.curb, mats.sidewalk, mats.sidewalk, mats.sidewalk, mats.sidewalk],
    );
    sw.position.set(0, SIDEWALK_HEIGHT / 2, bz);
    trackSideItem(sw, -(ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2));
    const bldg = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(7.2, bH, 15.6)),
      [mats.facades[pIdx], mats.facades[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx], mats.sideWalls[pIdx]],
    );
    bldg.position.set(0, SIDEWALK_HEIGHT + bH / 2, bz);
    trackSideItem(bldg, -(ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 3.72));
  }

  // Palms lining the new avenue at matching CHUNK_LENGTH rhythm
  const palmTrunkGeo = addGeo(new THREE.CylinderGeometry(0.18, 0.28, 6.2, 7));
  const palmFrondGeo = addGeo(new THREE.ConeGeometry(1.45, 2.6, 6));
  for (let k = 0; k < 5; k++) {
    const pz = -18 - k * CHUNK_LENGTH;
    for (const sgn of [-1, 1] as const) {
      const trunk = new THREE.Mesh(palmTrunkGeo, mats.palmTrunk);
      trunk.position.set(sgn * (ROAD_WIDTH / 2 + 1.5), SIDEWALK_HEIGHT + 3.1, pz);
      exitBoulevardGroup.add(trunk);
      const frond = new THREE.Mesh(palmFrondGeo, mats.palmFrond);
      frond.position.set(sgn * (ROAD_WIDTH / 2 + 1.5), SIDEWALK_HEIGHT + 6.7, pz);
      frond.scale.set(1.5, 0.72, 1.5);
      exitBoulevardGroup.add(frond);
    }
  }
  corridorGroup.add(exitBoulevardGroup);

  // --- 5 Sleek Open Wooden-Plank Parkour Obstacles (clear sightlines straight through to Ali!) ---
  const obsSlots: AlleyObsSlot[] = [];
  const vaultPlankGeo = addGeo(new THREE.BoxGeometry(0.24, 0.26, ALLEY_WIDTH - 0.36));
  const vaultLegGeo = addGeo(new THREE.BoxGeometry(0.18, 1.15, 0.18));
  const vaultTopTrimGeo = addGeo(new THREE.BoxGeometry(0.26, 0.06, ALLEY_WIDTH - 0.36));
  const slidePlankGeo = addGeo(new THREE.BoxGeometry(0.22, 0.28, ALLEY_WIDTH - 0.2));
  const slideTrimGeo = addGeo(new THREE.BoxGeometry(0.24, 0.06, ALLEY_WIDTH - 0.2));
  const slidePostGeo = addGeo(new THREE.BoxGeometry(0.22, 2.55, 0.22));
  const pitGeo = addGeo(new THREE.PlaneGeometry(6.8, ALLEY_WIDTH - 0.08));
  const wallPlankGeo = addGeo(new THREE.BoxGeometry(7.2, 0.26, 0.14));
  const wallBracketGeo = addGeo(new THREE.BoxGeometry(0.14, 0.16, 0.28));

  const buildObsSlot = (u: number): AlleyObsSlot => {
    const container = new THREE.Group();
    container.position.set(ROAD_WIDTH / 2 + u, 0, 0);

    // 1. Vault: slim open cedar plank hurdle (you can see clearly OVER and UNDER it!)
    const vault = new THREE.Group();
    const vPlank = new THREE.Mesh(vaultPlankGeo, crateMat);
    vPlank.position.set(0, 0.94, 0);
    vault.add(vPlank);
    const vTrim = new THREE.Mesh(vaultTopTrimGeo, vaultPaintMat);
    vTrim.position.set(0, 1.09, 0);
    vault.add(vTrim);
    for (const sz of [-1, 1] as const) {
      const legF = new THREE.Mesh(vaultLegGeo, cedarMat);
      legF.position.set(-0.24, 0.54, sz * (ALLEY_HALF_W - 0.28));
      legF.rotation.z = -0.22;
      vault.add(legF);
      const legB = new THREE.Mesh(vaultLegGeo, cedarMat);
      legB.position.set(0.24, 0.54, sz * (ALLEY_HALF_W - 0.28));
      legB.rotation.z = 0.22;
      vault.add(legB);
    }
    container.add(vault);

    // 2. Slide: open overhead horizontal wooden planks (clear sightline above AND beneath!)
    const slide = new THREE.Group();
    const sPlankLow = new THREE.Mesh(slidePlankGeo, cedarMat);
    sPlankLow.position.set(0, 1.62, 0);
    slide.add(sPlankLow);
    const sPlankHigh = new THREE.Mesh(slidePlankGeo, cedarMat);
    sPlankHigh.position.set(0, 2.08, 0);
    slide.add(sPlankHigh);
    const sTrim = new THREE.Mesh(slideTrimGeo, slidePaintMat);
    sTrim.position.set(0, 1.46, 0);
    slide.add(sTrim);
    for (const sz of [-1, 1] as const) {
      const post = new THREE.Mesh(slidePostGeo, cedarMat);
      post.position.set(0, 1.275, sz * (ALLEY_HALF_W - 0.16));
      slide.add(post);
    }
    container.add(slide);

    // 3 & 4. Wall-run pits: realistic floor break + sleek bolted horizontal wooden wall planks (no giant squares!)
    const buildWallObs = (zSign: -1 | 1): THREE.Group => {
      const g = new THREE.Group();
      const pit = new THREE.Mesh(pitGeo, pitMat);
      pit.rotation.x = -Math.PI / 2;
      pit.position.set(0, 0.036, 0);
      g.add(pit);
      for (const py of [1.55, 2.15]) {
        const plank = new THREE.Mesh(wallPlankGeo, cedarMat);
        plank.position.set(0, py, zSign * (ALLEY_HALF_W - 0.18));
        g.add(plank);
        const edge = new THREE.Mesh(addGeo(new THREE.BoxGeometry(7.2, 0.06, 0.16)), wallPaintMat);
        edge.position.set(0, py + 0.15, zSign * (ALLEY_HALF_W - 0.18));
        g.add(edge);
      }
      for (const bx of [-2.8, 0, 2.8]) {
        const br = new THREE.Mesh(wallBracketGeo, ironMat);
        br.position.set(bx, 1.85, zSign * (ALLEY_HALF_W - 0.14));
        g.add(br);
      }
      return g;
    };
    const wallLeft = buildWallObs(-1);
    const wallRight = buildWallObs(1);
    container.add(wallLeft, wallRight);

    corridorGroup.add(container);
    return {
      u,
      container,
      vault,
      slide,
      wallLeft,
      wallRight,
      activeKind: 'vault',
      resolved: false,
    };
  };

  for (let i = 0; i < ALLEY_OBSTACLE_US.length; i++) {
    obsSlots.push(buildObsSlot(ALLEY_OBSTACLE_US[i]));
  }

  let currentSide: -1 | 1 = 1;

  const setSide = (side: -1 | 1) => {
    currentSide = side;
    sideFlipGroup.rotation.y = side === 1 ? 0 : Math.PI;
    corridorGroup.rotation.y = side === 1 ? 0 : Math.PI;
    // Keep the exit boulevard always running straight north (-Z) in BOTH left and right alleys
    exitBoulevardGroup.rotation.y = side === 1 ? 0 : Math.PI;
    // Mirror each sidewalk, apron & building exactly around exit boulevard centerline (x = 0)
    for (let i = 0; i < exitSideItems.length; i++) {
      exitSideItems[i].obj.position.x = side === 1 ? exitSideItems[i].baseX : -exitSideItems[i].baseX;
    }
    // Point painted golden turn arrow toward the real alley mouth while staying forward-facing (-Z -> side)
    aStem.position.set(side * 2.3, 0.028, 2.2);
    aArm.position.set(side * 3.2, 0.028, 0.9);
    aHead.position.set(side * 4.55, 0.05, 0.9);
    aHead.rotation.set(0, 0, side === 1 ? -Math.PI / 2 : Math.PI / 2);
  };

  const configureObstacles = (kinds: ParkourAction[]) => {
    for (let i = 0; i < obsSlots.length; i++) {
      const slot = obsSlots[i];
      const kind = kinds[i % kinds.length];
      slot.activeKind = kind;
      slot.resolved = false;
      slot.vault.visible = kind === 'vault';
      slot.slide.visible = kind === 'slide';
      // When corridorGroup.rotation.y = PI (side = -1):
      // corridor local +Z maps to world -Z (runner's RIGHT when facing -X!)
      // corridor local -Z maps to world +Z (runner's LEFT when facing -X!)
      // So wallLeft (-Z in corridor local) is ALWAYS runner's LEFT, and wallRight (+Z) is ALWAYS runner's RIGHT!
      slot.wallLeft.visible = kind === 'wallrun_left';
      slot.wallRight.visible = kind === 'wallrun_right';
    }
  };

  return {
    root,
    junctionSide: currentSide,
    corridorGroup,
    exitBoulevardGroup,
    obsSlots,
    markerMats,
    lanternMats,
    setSide,
    configureObstacles,
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    },
  };
}
