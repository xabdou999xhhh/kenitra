import * as THREE from 'three';
import type { PropTextures } from './propTextures';

/**
 * High-Detail Two-Tier Sculpted Moroccan Vehicle Models
 * True automotive proportions: wide lower chassis/fenders + tapered upper greenhouse cabin,
 * clearcoat metallic paint, A/B/C roof pillars framing recessed dark glass, wipers,
 * chrome grilles, projector headlights, fog lamps, mirror stems, door handles,
 * flared wheel arches, brake rotors & multi-spoke alloy wheels.
 * Also includes textured realistic C90/Sanya delivery motorcycle AND Moroccan Triporteur!
 */

export interface CarModelSpec {
  id: string;
  labelAr: string;
  isTaxi: boolean;
  length: number;
  width: number;
  roofY: number;
  halfW: number;
  halfL: number;
}

export const CAR_SPECS: readonly CarModelSpec[] = [
  // 0: Kenitra Petit Taxi (teal-blue compact hatchback)
  { id: 'petit_taxi', labelAr: 'طاكسي صغير', isTaxi: true, length: 4.12, width: 1.84, roofY: 1.48, halfW: 0.78, halfL: 1.88 },
  // 1: Kenitra Grand Taxi (Dacia Logan cream-white sedan with matte-black front bumper & checkered sill)
  { id: 'grand_taxi', labelAr: 'طاكسي كبير القنيطرة', isTaxi: true, length: 4.38, width: 1.84, roofY: 1.50, halfW: 0.78, halfL: 2.02 },
  // 2: Silver Logan-style Family Sedan
  { id: 'sedan_silver', labelAr: 'سيارة سيدان', isTaxi: false, length: 4.48, width: 1.84, roofY: 1.49, halfW: 0.78, halfL: 2.05 },
  // 3: Dark Navy Compact SUV / Crossover
  { id: 'suv_navy', labelAr: 'سيارة دفع رباعي', isTaxi: false, length: 4.58, width: 1.96, roofY: 1.78, halfW: 0.84, halfL: 2.08 },
  // 4: Moroccan White Utility Van (Kangoo / Partner style)
  { id: 'van_white', labelAr: 'شاحنة صغيرة', isTaxi: false, length: 4.48, width: 1.90, roofY: 1.92, halfW: 0.82, halfL: 2.06 },
  // 5: Crimson Compact Hatchback
  { id: 'hatch_red', labelAr: 'سيارة مدمجة', isTaxi: false, length: 4.08, width: 1.82, roofY: 1.44, halfW: 0.77, halfL: 1.86 },
];

export interface VehicleSharedMats {
  glass: THREE.MeshStandardMaterial;
  trimBlack: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  tire: THREE.MeshStandardMaterial;
  alloy: THREE.MeshStandardMaterial;
  rotor: THREE.MeshStandardMaterial;
  headlight: THREE.MeshBasicMaterial;
  taillight: THREE.MeshBasicMaterial;
  reverseLight: THREE.MeshBasicMaterial;
  amber: THREE.MeshBasicMaterial;
  plate: THREE.MeshStandardMaterial;
  taxiPlate: THREE.MeshStandardMaterial;
  taxiSide: THREE.MeshStandardMaterial;
  taxiFront: THREE.MeshStandardMaterial;
  taxiRear: THREE.MeshStandardMaterial;
  taxiRoofSign: THREE.MeshStandardMaterial;
  taxiYellow: THREE.MeshStandardMaterial;
  woodCrate: THREE.MeshStandardMaterial;
  cargoBlue: THREE.MeshStandardMaterial;
  cargoTarp: THREE.MeshStandardMaterial;
  motoFairings: THREE.MeshStandardMaterial[];
  motoSeat: THREE.MeshStandardMaterial;
  engineFins: THREE.MeshStandardMaterial;
  motoHeadlight: THREE.MeshStandardMaterial;
  motoTaillight: THREE.MeshStandardMaterial;
  speedo: THREE.MeshBasicMaterial;
  brakeCaliper: THREE.MeshStandardMaterial;
  shadow: THREE.MeshBasicMaterial;
  bodyPaints: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

export function createVehicleSharedMats(
  shadowTex: THREE.CanvasTexture,
  propTex?: PropTextures,
): VehicleSharedMats {
  // Crisp Moroccan license plate texture
  const pc = document.createElement('canvas');
  pc.width = 128;
  pc.height = 32;
  const pctx = pc.getContext('2d')!;
  pctx.fillStyle = '#F2F0EC';
  pctx.fillRect(0, 0, 128, 32);
  pctx.strokeStyle = '#14161A';
  pctx.lineWidth = 3;
  pctx.strokeRect(1, 1, 126, 30);
  pctx.fillStyle = '#111827';
  pctx.font = '800 15px monospace';
  pctx.textAlign = 'center';
  pctx.textBaseline = 'middle';
  pctx.fillText('18422 | ب | 28', 64, 17);
  const plateTex = new THREE.CanvasTexture(pc);
  plateTex.colorSpace = THREE.SRGBColorSpace;
  plateTex.needsUpdate = true;

  const paintMat = (color: number, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
    });

  const bodyPaints = [
    paintMat(0x167486, 0.36, 0.24), // 0 Petit Taxi teal
    paintMat(0xece5d4, 0.14, 0.28), // 1 Kenitra Dacia Logan Grand Taxi cream-white
    paintMat(0xb6bec8, 0.62, 0.22), // 2 Silver metallic
    paintMat(0x1a2c47, 0.56, 0.24), // 3 Navy SUV
    paintMat(0xeeeff2, 0.12, 0.30), // 4 White Kangoo van
    paintMat(0x9a1920, 0.52, 0.22), // 5 Crimson hatch
  ];

  const motoFairings = [
    new THREE.MeshStandardMaterial({
      map: propTex?.motoFairingRed,
      color: propTex ? 0xffffff : 0xb91c1c,
      metalness: 0.42,
      roughness: 0.26,
    }),
    new THREE.MeshStandardMaterial({
      map: propTex?.motoFairingTeal,
      color: propTex ? 0xffffff : 0x167486,
      metalness: 0.42,
      roughness: 0.26,
    }),
  ];

  const vm: VehicleSharedMats = {
    glass: new THREE.MeshStandardMaterial({
      color: 0x0e1a2b,
      roughness: 0.08,
      metalness: 0.55,
    }),
    trimBlack: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.80, metalness: 0.1 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.16, metalness: 0.90 }),
    tire: new THREE.MeshStandardMaterial({
      color: 0x17181b,
      roughness: 0.94,
      bumpMap: propTex?.tireTreadBump,
      bumpScale: 0.025,
    }),
    alloy: new THREE.MeshStandardMaterial({ color: 0xd2d8e2, roughness: 0.24, metalness: 0.82 }),
    rotor: new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.42, metalness: 0.78 }),
    headlight: new THREE.MeshBasicMaterial({ color: 0xf8fbff }),
    taillight: new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
    reverseLight: new THREE.MeshBasicMaterial({ color: 0xe5e7eb }),
    amber: new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
    plate: new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45 }),
    taxiPlate: new THREE.MeshStandardMaterial({
      map: propTex?.taxiPlateMap ?? plateTex,
      roughness: 0.45,
    }),
    taxiSide: new THREE.MeshStandardMaterial({
      map: propTex?.taxiSideMap,
      color: propTex?.taxiSideMap ? 0xffffff : 0xece5d4,
      roughness: 0.34,
      metalness: 0.12,
    }),
    taxiFront: new THREE.MeshStandardMaterial({
      map: propTex?.taxiFrontMap,
      color: propTex?.taxiFrontMap ? 0xffffff : 0xece5d4,
      roughness: 0.36,
      metalness: 0.14,
    }),
    taxiRear: new THREE.MeshStandardMaterial({
      map: propTex?.taxiRearMap,
      color: propTex?.taxiRearMap ? 0xffffff : 0xece5d4,
      roughness: 0.36,
      metalness: 0.14,
    }),
    taxiRoofSign: new THREE.MeshStandardMaterial({
      map: propTex?.taxiRoofSignMap,
      color: 0xffffff,
      emissive: 0x8f6200,
      emissiveIntensity: 0.28,
      roughness: 0.3,
    }),
    taxiYellow: new THREE.MeshStandardMaterial({
      color: 0xf5b316,
      roughness: 0.3,
      emissive: 0x6b4700,
      emissiveIntensity: 0.3,
    }),
    woodCrate: new THREE.MeshStandardMaterial({
      map: propTex?.crateWoodMap,
      bumpMap: propTex?.crateWoodBump,
      bumpScale: 0.025,
      color: propTex ? 0xffffff : 0x8b5d34,
      roughness: 0.88,
    }),
    cargoBlue: new THREE.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.38, metalness: 0.28 }),
    cargoTarp: new THREE.MeshStandardMaterial({
      map: propTex?.burlapMap,
      color: propTex ? 0xffffff : 0xc2b08e,
      roughness: 0.94,
    }),
    motoFairings,
    motoSeat: new THREE.MeshStandardMaterial({
      map: propTex?.motoSeatMap,
      bumpMap: propTex?.motoSeatBump,
      bumpScale: 0.028,
      color: propTex ? 0xffffff : 0x181a1f,
      roughness: 0.56,
      metalness: 0.06,
    }),
    engineFins: new THREE.MeshStandardMaterial({
      map: propTex?.engineFinsMap,
      bumpMap: propTex?.engineFinsBump,
      bumpScale: 0.04,
      color: propTex ? 0xffffff : 0x9aa2ab,
      metalness: 0.78,
      roughness: 0.36,
    }),
    motoHeadlight: new THREE.MeshStandardMaterial({
      map: propTex?.headlightGlassMap,
      color: 0xffffff,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.32,
      roughness: 0.14,
      metalness: 0.2,
    }),
    motoTaillight: new THREE.MeshStandardMaterial({
      map: propTex?.taillightLensMap,
      color: 0xffffff,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
      roughness: 0.24,
    }),
    speedo: new THREE.MeshBasicMaterial({ map: propTex?.speedoMap, color: 0xffffff }),
    brakeCaliper: new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.45, roughness: 0.34 }),
    shadow: new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.6, depthWrite: false }),
    bodyPaints,
    dispose() {
      plateTex.dispose();
      const list: THREE.Material[] = [
        this.glass, this.trimBlack, this.chrome, this.tire, this.alloy, this.rotor,
        this.headlight, this.taillight, this.reverseLight, this.amber, this.plate,
        this.taxiPlate, this.taxiSide, this.taxiFront, this.taxiRear, this.taxiRoofSign,
        this.taxiYellow, this.woodCrate, this.cargoBlue, this.cargoTarp,
        this.motoSeat, this.engineFins, this.motoHeadlight, this.motoTaillight,
        this.speedo, this.brakeCaliper, this.shadow,
        ...this.motoFairings, ...this.bodyPaints,
      ];
      for (const m of list) m.dispose();
    },
  };
  return vm;
}

function makeDetailedWheel(radius: number, width: number, vm: VehicleSharedMats): THREE.Group {
  const g = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 12);
  tireGeo.rotateZ(Math.PI / 2);
  g.add(new THREE.Mesh(tireGeo, vm.tire));

  // Inner brake disc rotor recessed inside rim
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.008, 10);
  rotorGeo.rotateZ(Math.PI / 2);
  g.add(new THREE.Mesh(rotorGeo, vm.rotor));

  // Outer machined alloy barrel ring (open spoke depth!)
  const rimOuter = new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width + 0.02, 12, 1, true);
  rimOuter.rotateZ(Math.PI / 2);
  g.add(new THREE.Mesh(rimOuter, vm.alloy));

  // 5-spoke machined alloy star
  const spokeGeo = new THREE.BoxGeometry(width + 0.028, radius * 0.13, radius * 0.62);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const sp = new THREE.Mesh(spokeGeo, vm.alloy);
    sp.rotation.x = a;
    sp.position.set(0, Math.cos(a) * radius * 0.3, Math.sin(a) * radius * 0.3);
    g.add(sp);
  }

  // Center chrome lug hub cap
  const capGeo = new THREE.CylinderGeometry(radius * 0.19, radius * 0.19, width + 0.04, 8);
  capGeo.rotateZ(Math.PI / 2);
  g.add(new THREE.Mesh(capGeo, vm.chrome));
  return g;
}

function extrudeSideProfile(
  pts: Array<[number, number]>,
  width: number,
  bevel = 0.06,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geo.center();
  // Rotate so shape X runs along +Z (front of car at +Z), extrusion depth along X
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function placeExtruded(
  pts: Array<[number, number]>,
  width: number,
  bevel: number,
  mat: THREE.Material,
): THREE.Mesh {
  const ys = pts.map((p) => p[1]);
  const zs = pts.map((p) => p[0]);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const mesh = new THREE.Mesh(extrudeSideProfile(pts, width, bevel), mat);
  mesh.position.set(0, (minY + maxY) / 2, (minZ + maxZ) / 2);
  return mesh;
}

/**
 * Builds one of the 6 realistic two-tier sculpted Moroccan vehicles.
 * Front always faces +Z.
 */
export function createDetailedCar(
  variantIdx: number,
  vm: VehicleSharedMats,
  shadowPlaneGeo: THREE.PlaneGeometry,
): { group: THREE.Group; spec: CarModelSpec } {
  const idx = ((variantIdx % CAR_SPECS.length) + CAR_SPECS.length) % CAR_SPECS.length;
  const spec = CAR_SPECS[idx];
  const paint = vm.bodyPaints[idx];
  const group = new THREE.Group();

  const { length: L, width: W, roofY } = spec;
  const halfL = L / 2;
  const isHatch = idx === 0 || idx === 5;
  const isSedan = idx === 1 || idx === 2;
  const isSuv = idx === 3;
  const isVan = idx === 4;

  const beltY = isSuv ? 1.06 : isVan ? 1.08 : 0.88;
  const groundClear = isSuv ? 0.30 : 0.23;
  const wheelR = isSuv ? 0.40 : isHatch ? 0.32 : 0.34;
  const wheelZFront = halfL - (isSedan ? 0.80 : 0.72);
  const wheelZRear = -halfL + (isSedan ? 0.84 : 0.70);

  // 1. Wide sculpted lower chassis body (fenders, hood, doors, trunk)
  const lowerProfile: Array<[number, number]> = isVan
    ? [
        [-halfL, groundClear], [-halfL, beltY + 0.08], [1.08, beltY + 0.04],
        [halfL - 0.16, 0.90], [halfL, 0.68], [halfL, groundClear],
      ]
    : isSuv
      ? [
          [-halfL, groundClear], [-halfL, beltY + 0.04], [1.14, beltY],
          [halfL - 0.18, 0.94], [halfL, 0.70], [halfL, groundClear],
        ]
      : isSedan
        ? [
            [-halfL, groundClear], [-halfL, 0.82], [-halfL + 0.22, beltY + 0.02],
            [1.08, beltY + 0.02], [halfL - 0.18, 0.80], [halfL, 0.58], [halfL, groundClear],
          ]
        : [
            [-halfL, groundClear], [-halfL, 0.82], [1.02, beltY],
            [halfL - 0.18, 0.76], [halfL, 0.56], [halfL, groundClear],
          ];
  group.add(placeExtruded(lowerProfile, W, 0.065, paint));

  // 2. Tapered narrower upper greenhouse cabin (true realistic car tumblehome!)
  const cabW = isVan ? W * 0.92 : W * 0.83;
  const cabZRear = isVan ? -halfL + 0.06 : isHatch ? -halfL + 0.14 : isSuv ? -halfL + 0.16 : -1.34;
  const cabZTopRear = isVan ? -halfL + 0.16 : isHatch ? -halfL + 0.54 : isSuv ? -halfL + 0.52 : -0.92;
  const cabZTopFront = isVan ? 0.82 : isSuv ? 0.56 : isSedan ? 0.52 : 0.44;
  const cabZFront = isVan ? 1.18 : isSuv ? 1.16 : 1.08;

  const glassProfile: Array<[number, number]> = [
    [cabZRear, beltY - 0.02],
    [cabZTopRear, roofY - 0.09],
    [cabZTopFront, roofY - 0.09],
    [cabZFront, beltY - 0.02],
  ];
  group.add(placeExtruded(glassProfile, cabW - 0.02, 0.035, vm.glass));

  // Thin curved roof cap painted in body color sitting cleanly over the greenhouse
  const roofProfile: Array<[number, number]> = [
    [cabZTopRear - 0.06, roofY - 0.11],
    [cabZTopRear + 0.08, roofY],
    [cabZTopFront - 0.06, roofY],
    [cabZTopFront + 0.06, roofY - 0.11],
  ];
  group.add(placeExtruded(roofProfile, cabW + 0.03, 0.04, paint));

  // Painted A-pillars, B-pillars & C-pillars wrapping the recessed glass!
  const pillarW = 0.075;
  for (const sx of [-1, 1]) {
    const px = sx * (cabW / 2 + 0.005);
    // Front angled A-pillar
    const aLen = Math.hypot(cabZFront - cabZTopFront, roofY - beltY);
    const aAng = Math.atan2(cabZFront - cabZTopFront, roofY - beltY);
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(pillarW, aLen, 0.085), paint);
    aPillar.position.set(px, (beltY + roofY) / 2 - 0.02, (cabZFront + cabZTopFront) / 2);
    aPillar.rotation.x = aAng;
    // Center glossy-black B-pillar divider
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(pillarW + 0.01, roofY - beltY - 0.04, 0.11), vm.trimBlack);
    bPillar.position.set(px, (beltY + roofY) / 2 - 0.04, isVan ? 0.42 : -0.14);
    // Rear painted C-pillar
    const cLen = Math.hypot(cabZTopRear - cabZRear, roofY - beltY);
    const cAng = -Math.atan2(cabZTopRear - cabZRear, roofY - beltY);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(pillarW, cLen, isVan ? 0.9 : 0.16), paint);
    cPillar.position.set(px, (beltY + roofY) / 2 - 0.02, (cabZRear + cabZTopRear) / 2);
    cPillar.rotation.x = cAng;
    group.add(aPillar, bPillar, cPillar);

    // Chrome / black beltline window trim strip
    const beltStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.035, cabZFront - cabZRear - 0.05),
      idx === 1 || idx === 2 ? vm.chrome : vm.trimBlack,
    );
    beltStrip.position.set(sx * (cabW / 2 + 0.02), beltY, (cabZFront + cabZRear) / 2);
    group.add(beltStrip);
  }

  // Delivery van enclosed rear cargo side panels (keeps windows on front doors only!)
  if (isVan) {
    const cargoLen = 2.08;
    const cargoPanel = new THREE.Mesh(
      new THREE.BoxGeometry(cabW + 0.04, roofY - beltY - 0.02, cargoLen),
      paint,
    );
    cargoPanel.position.set(0, (roofY + beltY) / 2 - 0.03, -halfL + cargoLen / 2 + 0.06);
    group.add(cargoPanel);
  }

  // 3. Kenitra Dacia Logan Grand Taxi Photo-Textured Body Panels (checkered sill, black bumper guard, crest, real fascia & plate!)
  if (idx === 1) {
    const panelH = beltY - groundClear - 0.04;
    const sideGeo = new THREE.PlaneGeometry(L - 0.14, panelH);
    const leftSide = new THREE.Mesh(sideGeo, vm.taxiSide);
    leftSide.rotation.y = Math.PI / 2;
    leftSide.position.set(W / 2 + 0.012, groundClear + panelH / 2 + 0.02, 0);
    const rightSide = new THREE.Mesh(sideGeo, vm.taxiSide);
    rightSide.rotation.y = -Math.PI / 2;
    rightSide.position.set(-(W / 2 + 0.012), groundClear + panelH / 2 + 0.02, 0);
    group.add(leftSide, rightSide);

    // Textured Dacia Logan front fascia (matte black wraparound bumper, honeycomb grille, headlights, fog lamps, 3365 | ب | 59 plate)
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.08, 0.56), vm.taxiFront);
    frontFace.position.set(0, groundClear + 0.29, halfL + 0.015);
    group.add(frontFace);

    // Textured Dacia Logan rear fascia
    const rearFace = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.08, 0.58), vm.taxiRear);
    rearFace.rotation.y = Math.PI;
    rearFace.position.set(0, groundClear + 0.30, -halfL - 0.015);
    group.add(rearFace);
  }

  // Sculpted lower bumpers, side skirts, front splitter & chrome/dark grille
  const bumperMat = vm.trimBlack;
  const fBumperY = isSuv ? 0.42 : 0.36;
  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, idx === 1 ? 0.24 : 0.20, 0.24), bumperMat);
  fBumper.position.set(0, fBumperY, halfL - 0.02);
  const rBumper = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, 0.22, 0.24), bumperMat);
  rBumper.position.set(0, fBumperY + 0.02, -halfL + 0.02);
  group.add(fBumper, rBumper);

  // Dark lower rocker side skirts, rub strip, handles & wing mirrors
  for (const sx of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, wheelZFront - wheelZRear - wheelR * 1.9), vm.trimBlack);
    skirt.position.set(sx * (W / 2 + 0.015), groundClear + 0.06, 0);
    group.add(skirt);

    if (idx !== 1) {
      const rub = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, L * 0.46), idx === 2 ? vm.chrome : vm.trimBlack);
      rub.position.set(sx * (W / 2 + 0.02), beltY - 0.30, 0);
      group.add(rub);

      const handleZList = isVan ? [0.22] : [0.12, -0.78];
      for (const hz of handleZList) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.17), idx === 2 ? vm.chrome : vm.trimBlack);
        handle.position.set(sx * (W / 2 + 0.025), beltY - 0.12, hz);
        group.add(handle);
      }
    }

    // Wing mirrors mounted on slim angled stems (dark charcoal on Logan taxi!)
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), vm.trimBlack);
    stem.position.set(sx * (W / 2 + 0.05), beltY + 0.02, cabZFront - 0.24);
    const mCap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.12, 0.14), idx === 1 ? vm.trimBlack : paint);
    mCap.position.set(sx * (W / 2 + 0.14), beltY + 0.05, cabZFront - 0.26);
    group.add(stem, mCap);
  }

  // Non-taxi cars use 3D sculpted grille, headlights, fog lamps & taillights; Logan Grand Taxi uses crisp photo-mapped fascia!
  const grilleY = isSuv ? 0.72 : 0.62;
  if (idx !== 1) {
    const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.46, 0.22, 0.08), vm.trimBlack);
    grille.position.set(0, grilleY, halfL + 0.015);
    group.add(grille);
    for (const gy of [-0.05, 0.05]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 0.028, 0.095), vm.chrome);
      slat.position.set(0, grilleY + gy, halfL + 0.02);
      group.add(slat);
    }
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 10), vm.chrome);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, grilleY, halfL + 0.045);
    group.add(emblem);

    for (const sx of [-1, 1]) {
      const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.17, 0.09), vm.trimBlack);
      hlHousing.position.set(sx * (W * 0.34), grilleY + 0.04, halfL + 0.01);
      const hlLens = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.10), vm.headlight);
      hlLens.position.set(sx * (W * 0.33), grilleY + 0.04, halfL + 0.018);
      const amb = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.10), vm.amber);
      amb.position.set(sx * (W * 0.46), grilleY + 0.04, halfL + 0.014);
      const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 8), vm.headlight);
      fog.rotation.x = Math.PI / 2;
      fog.position.set(sx * (W * 0.36), fBumperY, halfL + 0.10);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.09), vm.taillight);
      tl.position.set(sx * (W * 0.34), grilleY + 0.10, -halfL - 0.012);
      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.10), vm.reverseLight);
      rev.position.set(sx * (W * 0.28), grilleY + 0.06, -halfL - 0.016);
      group.add(hlHousing, hlLens, amb, fog, tl, rev);
    }
  }

  // Windshield wiper blades + chrome rear exhaust tip
  for (const wx of [-0.26, 0.24]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.025, 0.03), vm.trimBlack);
    wiper.position.set(wx, beltY + 0.06, cabZFront - 0.03);
    wiper.rotation.z = 0.08;
    group.add(wiper);
  }
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.22, 8), vm.chrome);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(W * 0.3, groundClear + 0.02, -halfL - 0.02);
  group.add(exhaust);

  // Subtle sculpted hood crease lines
  for (const sx of [-0.38, 0.38]) {
    const crease = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.72), paint);
    crease.position.set(sx, beltY - 0.02, halfL - 0.56);
    crease.rotation.x = 0.14;
    group.add(crease);
  }

  // Moroccan license plates (front & rear) — authentic 3365 | ب | 59 on Kenitra Grand Taxi!
  const plateMat = idx === 1 ? vm.taxiPlate : vm.plate;
  const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), plateMat);
  fPlate.position.set(0, fBumperY, halfL + 0.11);
  const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), plateMat);
  rPlate.position.set(0, fBumperY + 0.02, -halfL - 0.11);
  rPlate.rotation.y = Math.PI;
  group.add(fPlate, rPlate);

  // Roof accessories: authentic textured yellow TAXI roof light sign!
  if (spec.isTaxi) {
    const signMats = [vm.taxiYellow, vm.taxiYellow, vm.taxiYellow, vm.trimBlack, vm.taxiRoofSign, vm.taxiRoofSign];
    const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.20), signMats);
    taxiSign.position.set(0, roofY + 0.08, 0.14);
    group.add(taxiSign);
  } else if (isSuv) {
    for (const sx of [-0.62, 0.62]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.85), vm.alloy);
      rail.position.set(sx, roofY + 0.05, -0.2);
      group.add(rail);
    }
  } else {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), vm.trimBlack);
    fin.position.set(0, roofY + 0.06, cabZTopRear + 0.32);
    group.add(fin);
  }

  // 4. Flared wheel arch lips + deep dark wheel wells + 5-spoke machined alloy wheels
  for (const wz of [wheelZRear, wheelZFront]) {
    for (const sx of [-1, 1]) {
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelR + 0.075, wheelR + 0.075, 0.28, 14),
        vm.trimBlack,
      );
      well.rotation.z = Math.PI / 2;
      well.position.set(sx * (W / 2 - 0.14), wheelR + 0.02, wz);
      group.add(well);

      const wheel = makeDetailedWheel(wheelR, 0.25, vm);
      wheel.position.set(sx * (W / 2 - 0.03), wheelR, wz);
      group.add(wheel);
    }
  }

  // Grounded contact shadow
  const sh = new THREE.Mesh(shadowPlaneGeo, vm.shadow);
  sh.scale.set(W + 0.68, 1, L + 0.78);
  sh.position.y = 0.025;
  group.add(sh);

  return { group, spec };
}

function makeSpokedMotoWheel(radius: number, tubeR: number, vm: VehicleSharedMats, hasDisc: boolean): THREE.Group {
  const g = new THREE.Group();
  // Rounded Torus rubber tire with deep repeating chevron tread bump
  const tireGeo = new THREE.TorusGeometry(radius - tubeR, tubeR, 8, 16);
  tireGeo.rotateY(Math.PI / 2);
  g.add(new THREE.Mesh(tireGeo, vm.tire));

  // Inner brushed chrome wheel rim barrel
  const rimR = radius - tubeR * 1.95;
  const rimGeo = new THREE.TorusGeometry(rimR, 0.022, 8, 22);
  rimGeo.rotateY(Math.PI / 2);
  g.add(new THREE.Mesh(rimGeo, vm.chrome));

  // Center machined axle hub
  const hubGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.13, 12);
  hubGeo.rotateZ(Math.PI / 2);
  g.add(new THREE.Mesh(hubGeo, vm.alloy));

  // 8 crossed wire spokes
  const spokeGeo = new THREE.CylinderGeometry(0.008, 0.008, rimR * 1.96, 5);
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(spokeGeo, vm.chrome);
    sp.rotation.x = (i * Math.PI) / 4;
    sp.position.x = i % 2 === 0 ? 0.015 : -0.015;
    g.add(sp);
  }

  // Front drilled brake disc rotor + red hydraulic caliper
  if (hasDisc) {
    const discGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.016, 16);
    discGeo.rotateZ(Math.PI / 2);
    const disc = new THREE.Mesh(discGeo, vm.rotor);
    disc.position.x = -0.055;
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.085, 0.07), vm.brakeCaliper);
    caliper.position.set(-0.068, 0.075, -0.09);
    g.add(disc, caliper);
  }
  return g;
}

/**
 * High-Detail Moroccan C90 / Sanya Fice Delivery Motorcycle
 * Sculpted underbone frame, Torus treaded tires, wire spokes, brake caliper,
 * rubber fork gaiters, speedometer dial, stitched vinyl seat, finned aluminum engine,
 * rear coil-over shocks, chrome exhaust, deployed kickstand & slatted wooden crate.
 * Front faces +Z.
 */
export function createDetailedMoto(
  variantIdx: number,
  vm: VehicleSharedMats,
  shadowPlaneGeo: THREE.PlaneGeometry,
): THREE.Group {
  const group = new THREE.Group();
  const fairingMat = vm.motoFairings[variantIdx % vm.motoFairings.length];
  const solidPaint = vm.bodyPaints[variantIdx % 2 === 0 ? 5 : 0];

  // 1. Spoked motorcycle wheels with rounded treaded Torus tires
  const fw = makeSpokedMotoWheel(0.30, 0.058, vm, true);
  fw.position.set(0, 0.30, 0.69);
  const rw = makeSpokedMotoWheel(0.30, 0.064, vm, false);
  rw.position.set(0, 0.30, -0.66);
  group.add(fw, rw);

  // Curved arc hugging fenders
  const fFenderGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.14, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.72);
  fFenderGeo.rotateZ(Math.PI / 2);
  fFenderGeo.rotateX(Math.PI * 0.08);
  const fFenderMat = solidPaint.clone();
  fFenderMat.side = THREE.DoubleSide;
  const fFender = new THREE.Mesh(fFenderGeo, fFenderMat);
  fFender.position.set(0, 0.30, 0.69);
  const rFenderGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.16, 14, 1, true, Math.PI * 0.56, Math.PI * 0.78);
  rFenderGeo.rotateZ(Math.PI / 2);
  const rFender = new THREE.Mesh(rFenderGeo, fFenderMat);
  rFender.position.set(0, 0.30, -0.66);
  group.add(fFender, rFender);

  // 2. Telescopic chrome forks with ribbed black rubber gaiters & triple-tree clamp
  for (const sx of [-0.095, 0.095]) {
    const forkLower = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.026, 0.34, 10), vm.alloy);
    forkLower.position.set(sx, 0.44, 0.62);
    forkLower.rotation.x = -0.32;
    const gaiter = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.22, 10), vm.trimBlack);
    gaiter.position.set(sx, 0.66, 0.54);
    gaiter.rotation.x = -0.32;
    const forkUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 10), vm.chrome);
    forkUpper.position.set(sx, 0.84, 0.47);
    forkUpper.rotation.x = -0.32;
    group.add(forkLower, gaiter, forkUpper);
  }
  const tripleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.08), vm.trimBlack);
  tripleClamp.position.set(0, 0.94, 0.43);

  // 3. Sculpted extruded underbone body chassis & textured C90 / Sanya fairing decals
  const frameProfile: Array<[number, number]> = [
    [-0.78, 0.54],
    [-0.84, 0.78],
    [-0.32, 0.78],
    [-0.08, 0.52],
    [0.24, 0.52],
    [0.42, 0.92],
    [0.30, 0.92],
    [0.14, 0.40],
    [-0.22, 0.40],
    [-0.54, 0.50],
  ];
  group.add(placeExtruded(frameProfile, 0.25, 0.035, solidPaint));

  // Textured fairing decal side panels & front flared leg shield wings
  const shieldCore = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.14), fairingMat);
  shieldCore.position.set(0, 0.68, 0.36);
  shieldCore.rotation.x = -0.26;
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.24), fairingMat);
    wing.position.set(sx * 0.22, 0.65, 0.32);
    wing.rotation.set(-0.24, sx * 0.38, sx * -0.14);
    const sideDecal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.58), fairingMat);
    sideDecal.position.set(sx * 0.145, 0.64, -0.44);
    group.add(wing, sideDecal);
  }
  group.add(tripleClamp, shieldCore);

  // 4. Exposed air-cooled horizontal engine cylinder with cooling fins, chain guard & rear coil shocks
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 0.28), vm.engineFins);
  engineBlock.position.set(0, 0.36, -0.06);
  const cylHead = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 10), vm.engineFins);
  cylHead.rotation.x = Math.PI * 0.44;
  cylHead.position.set(0, 0.38, 0.14);
  const crankCover = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.27, 12), vm.alloy);
  crankCover.rotation.z = Math.PI / 2;
  crankCover.position.set(0, 0.34, -0.11);
  const chainGuard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.58), vm.trimBlack);
  chainGuard.position.set(-0.125, 0.32, -0.40);
  // Kickstart lever
  const kick = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.035), vm.chrome);
  kick.position.set(0.155, 0.39, -0.16);
  kick.rotation.x = 0.52;
  group.add(engineBlock, cylHead, crankCover, chainGuard, kick);

  // Twin rear coil-over chrome shock absorbers & swingarm
  for (const sx of [-0.135, 0.135]) {
    const swing = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.54), vm.trimBlack);
    swing.position.set(sx, 0.30, -0.40);
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 8), vm.chrome);
    shock.position.set(sx, 0.48, -0.58);
    shock.rotation.x = 0.28;
    const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8), vm.brakeCaliper);
    spring.position.set(sx, 0.46, -0.58);
    spring.rotation.x = 0.28;
    group.add(swing, shock, spring);
  }

  // Swept chrome exhaust pipe + heat-shielded muffler on right side
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.29, 0.16),
    new THREE.Vector3(0.16, 0.21, -0.02),
    new THREE.Vector3(0.19, 0.24, -0.34),
    new THREE.Vector3(0.21, 0.35, -0.68),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 12, 0.024, 7, false), vm.chrome));
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.46, 10), vm.chrome);
  muffler.rotation.x = Math.PI / 2 - 0.16;
  muffler.position.set(0.215, 0.38, -0.66);
  const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.051, 0.26, 8, 1, true, 0, Math.PI), vm.trimBlack);
  heatShield.rotation.x = Math.PI / 2 - 0.16;
  heatShield.position.set(0.222, 0.38, -0.62);
  group.add(muffler, heatShield);

  // Deployed steel side kickstand angled down to rest on asphalt
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.38, 6), vm.trimBlack);
  stand.position.set(-0.22, 0.18, -0.10);
  stand.rotation.z = -0.62;
  stand.rotation.x = 0.15;
  group.add(stand);

  // 5. Stepped stitched vinyl seat & chrome passenger grab rail
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.68), vm.motoSeat);
  seat.position.set(0, 0.80, -0.16);
  const seatNose = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.24), vm.motoSeat);
  seatNose.position.set(0, 0.77, 0.18);
  seatNose.rotation.x = 0.28;
  group.add(seat, seatNose);

  // 6. Headlight cowl, crystal fluted lens, speedometer dial, curved handlebar, amber blinkers & mirrors
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.20, 0.24), solidPaint);
  cowl.position.set(0, 1.01, 0.42);
  const hlBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06, 14), vm.chrome);
  hlBezel.rotation.x = Math.PI / 2;
  hlBezel.position.set(0, 1.01, 0.54);
  const hlLens = new THREE.Mesh(new THREE.CircleGeometry(0.088, 14), vm.motoHeadlight);
  hlLens.position.set(0, 1.01, 0.573);
  const speedoDial = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12), vm.speedo);
  speedoDial.position.set(0, 1.115, 0.34);
  speedoDial.rotation.x = -0.58;
  speedoDial.rotation.y = Math.PI;
  group.add(cowl, hlBezel, hlLens, speedoDial);

  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 1.02, 0.32),
    new THREE.Vector3(-0.18, 1.05, 0.42),
    new THREE.Vector3(0.0, 1.01, 0.44),
    new THREE.Vector3(0.18, 1.05, 0.42),
    new THREE.Vector3(0.36, 1.02, 0.32),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 12, 0.015, 6, false), vm.chrome));
  for (const sx of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8), vm.trimBlack);
    grip.rotation.z = Math.PI / 2;
    grip.rotation.y = sx * -0.45;
    grip.position.set(sx * 0.34, 1.02, 0.33);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.015, 0.02), vm.chrome);
    lever.position.set(sx * 0.30, 1.00, 0.39);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), vm.chrome);
    stem.position.set(sx * 0.27, 1.15, 0.40);
    stem.rotation.z = sx * -0.18;
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.024, 12), vm.chrome);
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(sx * 0.30, 1.25, 0.40);
    const blinker = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), vm.amber);
    blinker.position.set(sx * 0.20, 1.00, 0.48);
    group.add(grip, lever, stem, mirror, blinker);
  }

  // 7. Rear luggage rack + textured slatted wood delivery crate + bungee cords + ruby taillight & plate
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.46), vm.chrome);
  rack.position.set(0, 0.80, -0.72);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.46), vm.woodCrate);
  crate.position.set(0, 0.99, -0.70);
  const crateRim = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.04, 0.49), vm.trimBlack);
  crateRim.position.set(0, 1.16, -0.70);
  // Elastic black bungee tie-down straps across crate
  for (const bx of [-0.14, 0.14]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.38, 0.485), vm.trimBlack);
    strap.position.set(bx, 0.99, -0.70);
    group.add(strap);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.06), vm.motoTaillight);
  tail.position.set(0, 0.68, -0.94);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), vm.plate);
  plate.position.set(0, 0.54, -0.94);
  plate.rotation.y = Math.PI;
  group.add(rack, crate, crateRim, tail, plate);

  // Grounded contact shadow matching sideways angled footprint
  const sh = new THREE.Mesh(shadowPlaneGeo, vm.shadow);
  sh.scale.set(0.96, 1, 2.15);
  sh.position.y = 0.025;
  group.add(sh);

  return group;
}

/**
 * Iconic Moroccan Cargo Triporteur (3-wheel blue/red utility tuk-tuk loaded with crates/sacks)
 * Front faces +Z.
 */
export function createTriporteur(
  variantIdx: number,
  vm: VehicleSharedMats,
  shadowPlaneGeo: THREE.PlaneGeometry,
): THREE.Group {
  const group = new THREE.Group();
  const bodyPaint = variantIdx % 2 === 0 ? vm.cargoBlue : vm.bodyPaints[5];

  // Single front motorcycle wheel + twin rear cargo wheels
  const fw = makeDetailedWheel(0.28, 0.14, vm);
  fw.position.set(0, 0.28, 1.38);
  group.add(fw);
  for (const sx of [-0.68, 0.68]) {
    const rw = makeDetailedWheel(0.32, 0.16, vm);
    rw.position.set(sx, 0.32, -0.78);
    group.add(rw);
  }

  // Front cab nose, windshield frame & roof canopy
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.68), bodyPaint);
  nose.position.set(0, 0.74, 1.04);
  const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), vm.headlight);
  headlight.rotation.x = Math.PI / 2;
  headlight.position.set(0, 0.86, 1.39);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.58, 0.06), vm.glass);
  cabGlass.position.set(0, 1.36, 1.02);
  cabGlass.rotation.x = -0.18;
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.92), vm.trimBlack);
  cabRoof.position.set(0, 1.66, 0.68);
  for (const sx of [-0.42, 0.42]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.06), vm.trimBlack);
    post.position.set(sx, 1.34, 1.06);
    const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.06), vm.trimBlack);
    rPost.position.set(sx, 1.34, 0.28);
    group.add(post, rPost);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.46), vm.trimBlack);
  seat.position.set(0, 0.78, 0.48);
  group.add(nose, headlight, cabGlass, cabRoof, seat);

  // Rear metal flatbed cargo box with wooden side rails & loaded sacks/crates
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 1.82), bodyPaint);
  bed.position.set(0, 0.58, -0.78);
  for (const sx of [-0.71, 0.71]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.82), bodyPaint);
    sideWall.position.set(sx, 0.92, -0.78);
    group.add(sideWall);
  }
  const backGate = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 0.08), bodyPaint);
  backGate.position.set(0, 0.92, -1.66);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.86, 0.08), bodyPaint);
  frontWall.position.set(0, 1.08, 0.1);
  group.add(bed, backGate, frontWall);

  // Stacked cargo load (crates + canvas-wrapped cement sacks)
  const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.46, 0.72), vm.woodCrate);
  crate1.position.set(-0.32, 0.92, -0.62);
  const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.68), vm.woodCrate);
  crate2.position.set(0.32, 0.96, -1.16);
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 1.12), vm.cargoTarp);
  tarp.position.set(0, 1.24, -0.68);
  group.add(crate1, crate2, tarp);

  // Rear taillights + Moroccan plate
  for (const sx of [-0.52, 0.52]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), vm.taillight);
    tl.position.set(sx, 0.62, -1.72);
    group.add(tl);
  }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.12), vm.plate);
  plate.position.set(0, 0.54, -1.72);
  plate.rotation.y = Math.PI;
  group.add(plate);

  const sh = new THREE.Mesh(shadowPlaneGeo, vm.shadow);
  sh.scale.set(1.9, 1, 3.6);
  sh.position.set(0, 0.025, -0.15);
  group.add(sh);

  return group;
}
