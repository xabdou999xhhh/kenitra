import * as THREE from 'three';

/**
 * Realistic Moroccan Street-Level Storefront & Walk-In Interior Library
 * Each 16m building frontage is split into 2 distinct ~7.4m realistic shopfronts:
 *  - café (مقهى): glass folding doors, espresso machine, chalkboard menu, marble bistro tables & chairs, pendants
 *  - bakery (مخبزة): curved warm pastry display case, tiled wall, wooden khobz racks, striped scalloped awning
 *  - pharmacy (صيدلية): bright teal/white aluminum frame, sliding double glass doors, glowing green cross, stocked shelves
 *  - grocery (بقالة/عطارة): half-rolled ribbed galvanized shutter (rideau), zellige dado plinth, tilted fruit/veg stands
 */

export type StoreKind = 'cafe' | 'bakery' | 'pharmacy' | 'grocery';

export interface StoreSharedMats {
  stuccoCream: THREE.MeshStandardMaterial;
  zelligeDado: THREE.MeshStandardMaterial;
  shutterSteel: THREE.MeshStandardMaterial;
  tileFloor: THREE.MeshStandardMaterial;
  aluFrame: THREE.MeshStandardMaterial;
  storeGlass: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  marbleTop: THREE.MeshStandardMaterial;
  warmGlow: THREE.MeshBasicMaterial;
  whiteGlow: THREE.MeshBasicMaterial;
  chrome: THREE.MeshStandardMaterial;
  stripedAwnings: Record<StoreKind, THREE.MeshStandardMaterial>;
  backWalls: Record<StoreKind, THREE.MeshStandardMaterial>;
  pharmacyCross: THREE.MeshStandardMaterial;
  produceOranges: THREE.MeshStandardMaterial;
  produceTomatoes: THREE.MeshStandardMaterial;
  produceGreens: THREE.MeshStandardMaterial;
  breadCrust: THREE.MeshStandardMaterial;
  crateWood: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  clamp = true,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createStoreSharedMats(pharmacyCrossTex: THREE.CanvasTexture): StoreSharedMats {
  const textures: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };

  // Corrugated rolling steel shutter ("rideau") texture
  const shutterTex = track(
    makeCanvasTex(128, 256, (ctx, w, h) => {
      ctx.fillStyle = '#9BA4AE';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 12) {
        const g = ctx.createLinearGradient(0, y, 0, y + 12);
        g.addColorStop(0, '#BCC4CE');
        g.addColorStop(0.5, '#7E8791');
        g.addColorStop(1, '#4C545D');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, w, 12);
      }
      // Subtle weathered bottom dirt + painted handle bar
      const dirt = ctx.createLinearGradient(0, h - 60, 0, h);
      dirt.addColorStop(0, 'rgba(30,26,22,0)');
      dirt.addColorStop(1, 'rgba(30,26,22,0.45)');
      ctx.fillStyle = dirt;
      ctx.fillRect(0, h - 60, w, 60);
      ctx.fillStyle = '#333A42';
      ctx.fillRect(0, h - 14, w, 14);
    }, false, 2, 1),
  );

  // Subtle Moroccan zellige lower plinth dado tile
  const zelligeTex = track(
    makeCanvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#E5DEC9';
      ctx.fillRect(0, 0, w, h);
      const step = 32;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#185A4A' : '#E8E2D2';
          ctx.fillRect(x, y, step, step);
          ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#E8E2D2' : '#1E466E';
          ctx.beginPath();
          ctx.moveTo(x + step / 2, y + 4);
          ctx.lineTo(x + step - 4, y + step / 2);
          ctx.lineTo(x + step / 2, y + step - 4);
          ctx.lineTo(x + 4, y + step / 2);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(0, h - 14, w, 14);
    }, false, 2, 1),
  );

  // Checkered terrazzo / ceramic shop interior floor
  const floorTex = track(
    makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#DDD3C0';
      ctx.fillRect(0, 0, w, h);
      const s = 32;
      for (let y = 0; y < h; y += s) {
        for (let x = 0; x < w; x += s) {
          if (((x + y) / s) % 2 === 0) {
            ctx.fillStyle = '#C9BBA3';
            ctx.fillRect(x, y, s, s);
          }
          ctx.strokeStyle = 'rgba(90,78,64,0.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, s, s);
        }
      }
    }, false, 2, 2),
  );

  const makeAwningTex = (colorA: string, colorB: string) =>
    track(
      makeCanvasTex(256, 128, (ctx, w, h) => {
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
          ctx.fillRect(i * 32, 0, 32, h);
        }
        // Subtle sun-fade and fabric weave shading
        const shade = ctx.createLinearGradient(0, 0, 0, h);
        shade.addColorStop(0, 'rgba(255,255,255,0.12)');
        shade.addColorStop(0.75, 'rgba(0,0,0,0.08)');
        shade.addColorStop(1, 'rgba(0,0,0,0.34)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, w, h);
        // Bottom trim line
        ctx.fillStyle = colorA;
        ctx.fillRect(0, h - 12, w, 12);
      }, false, 2, 1),
    );

  // Detailed realistic shop back-wall interiors (lighting, signage, shelves, tiles)
  const makeBackWall = (kind: StoreKind) =>
    track(
      makeCanvasTex(512, 256, (ctx, w, h) => {
        if (kind === 'cafe') {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#5A3A26');
          g.addColorStop(0.65, '#3E271A');
          g.addColorStop(1, '#241710');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Warm pendant glow pools
          for (const lx of [128, 256, 384]) {
            const glow = ctx.createRadialGradient(lx, 54, 10, lx, 80, 120);
            glow.addColorStop(0, 'rgba(255, 224, 152, 0.42)');
            glow.addColorStop(1, 'rgba(255, 200, 100, 0)');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, h);
          }
          // Chalkboard menu with realistic lines
          ctx.fillStyle = '#191E20';
          ctx.fillRect(160, 44, 192, 92);
          ctx.strokeStyle = '#9C6D3E';
          ctx.lineWidth = 6;
          ctx.strokeRect(160, 44, 192, 92);
          ctx.direction = 'rtl';
          ctx.fillStyle = '#F5EAD0';
          ctx.textAlign = 'center';
          ctx.font = '800 24px Cairo, sans-serif';
          ctx.fillText('قائمة المشروبات', 256, 74);
          ctx.fillStyle = '#EAB308';
          ctx.font = '700 18px Tajawal, sans-serif';
          ctx.fillText('شاي بالنعناع  •  قهوة  •  عصير', 256, 108);
          // Back bottle/cup shelves
          for (const sy of [72, 118]) {
            ctx.fillStyle = '#6E472B';
            ctx.fillRect(24, sy, 110, 8);
            ctx.fillRect(378, sy, 110, 8);
            for (let i = 0; i < 6; i++) {
              ctx.fillStyle = i % 2 === 0 ? '#EAE4D8' : '#C89238';
              ctx.fillRect(32 + i * 17, sy - 16, 10, 16);
              ctx.fillRect(386 + i * 17, sy - 16, 10, 16);
            }
          }
        } else if (kind === 'bakery') {
          ctx.fillStyle = '#F1E2C8';
          ctx.fillRect(0, 0, w, h);
          // Subtle cream ceramic subway tile lines
          ctx.strokeStyle = 'rgba(138, 106, 74, 0.24)';
          ctx.lineWidth = 2;
          for (let y = 0; y < h; y += 26) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
            const off = (y / 26) % 2 === 0 ? 0 : 28;
            for (let x = off; x < w; x += 56) {
              ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
            }
          }
          // Warm bread shelves full of Moroccan khobz & baguettes
          for (const sy of [66, 118, 170]) {
            ctx.fillStyle = '#6B4226';
            ctx.fillRect(28, sy, 456, 10);
            for (let x = 42; x < 462; x += 34) {
              ctx.fillStyle = (x + sy) % 68 === 0 ? '#D9933B' : '#B56E25';
              ctx.beginPath();
              ctx.ellipse(x + 12, sy - 8, 14, 9, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#F0C070';
              ctx.beginPath();
              ctx.ellipse(x + 9, sy - 11, 7, 3, -0.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (kind === 'pharmacy') {
          ctx.fillStyle = '#F4F9F9';
          ctx.fillRect(0, 0, w, h);
          // Soft LED backlit shelf panels
          ctx.fillStyle = '#E0F2F1';
          ctx.fillRect(18, 22, 476, 210);
          ctx.fillStyle = '#146348';
          ctx.fillRect(244, 28, 24, 52);
          ctx.fillRect(230, 42, 52, 24);
          for (const sy of [112, 152, 192]) {
            ctx.fillStyle = '#B8CFD0';
            ctx.fillRect(30, sy, 452, 6);
            for (let x = 40; x < 464; x += 22) {
              const colors = ['#0D9488', '#38BDF8', '#FFFFFF', '#059669', '#E2E8F0'];
              ctx.fillStyle = colors[(x + sy) % colors.length];
              ctx.fillRect(x, sy - 22, 15, 21);
              ctx.strokeStyle = 'rgba(15,23,42,0.18)';
              ctx.lineWidth = 1;
              ctx.strokeRect(x, sy - 22, 15, 21);
            }
          }
        } else {
          // Grocery / Attara stocked floor-to-ceiling colorful goods
          ctx.fillStyle = '#D5BC96';
          ctx.fillRect(0, 0, w, h);
          const pkgColors = ['#C8232C', '#D97706', '#15803D', '#1D4ED8', '#EAB308', '#F4F1EA'];
          for (const sy of [56, 98, 140, 182]) {
            ctx.fillStyle = '#5D3C22';
            ctx.fillRect(18, sy, 476, 8);
            for (let i = 0; i < 20; i++) {
              ctx.fillStyle = pkgColors[(i * 3 + sy) % pkgColors.length];
              ctx.fillRect(26 + i * 23, sy - 26, 17, 25);
              ctx.fillStyle = 'rgba(255,255,255,0.28)';
              ctx.fillRect(28 + i * 23, sy - 20, 13, 6);
            }
          }
        }
      }),
    );

  const stripedAwnings: Record<StoreKind, THREE.MeshStandardMaterial> = {
    cafe: new THREE.MeshStandardMaterial({ map: makeAwningTex('#14533C', '#ECE5D5'), roughness: 0.84 }),
    bakery: new THREE.MeshStandardMaterial({ map: makeAwningTex('#8B1E24', '#F3EBDC'), roughness: 0.84 }),
    pharmacy: new THREE.MeshStandardMaterial({ map: makeAwningTex('#0F6A56', '#F4F8F7'), roughness: 0.72 }),
    grocery: new THREE.MeshStandardMaterial({ map: makeAwningTex('#1E3F73', '#E8B838'), roughness: 0.85 }),
  };

  const backWalls: Record<StoreKind, THREE.MeshStandardMaterial> = {
    cafe: new THREE.MeshStandardMaterial({ map: makeBackWall('cafe'), roughness: 0.78, emissive: 0x3b2614, emissiveIntensity: 0.35 }),
    bakery: new THREE.MeshStandardMaterial({ map: makeBackWall('bakery'), roughness: 0.76, emissive: 0x4b3214, emissiveIntensity: 0.32 }),
    pharmacy: new THREE.MeshStandardMaterial({ map: makeBackWall('pharmacy'), roughness: 0.55, emissive: 0xdff5f0, emissiveIntensity: 0.32 }),
    grocery: new THREE.MeshStandardMaterial({ map: makeBackWall('grocery'), roughness: 0.82, emissive: 0x2c2010, emissiveIntensity: 0.25 }),
  };

  const mats: StoreSharedMats = {
    stuccoCream: new THREE.MeshStandardMaterial({ color: 0xe6dac6, roughness: 0.88 }),
    zelligeDado: new THREE.MeshStandardMaterial({ map: zelligeTex, roughness: 0.45, metalness: 0.08 }),
    shutterSteel: new THREE.MeshStandardMaterial({ map: shutterTex, roughness: 0.48, metalness: 0.55 }),
    tileFloor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 }),
    aluFrame: new THREE.MeshStandardMaterial({ color: 0x2e353d, roughness: 0.32, metalness: 0.72 }),
    storeGlass: new THREE.MeshStandardMaterial({
      color: 0x8bb0c9,
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.72 }),
    marbleTop: new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.25, metalness: 0.06 }),
    warmGlow: new THREE.MeshBasicMaterial({ color: 0xffe9b0 }),
    whiteGlow: new THREE.MeshBasicMaterial({ color: 0xf4ffff }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd6dce5, roughness: 0.2, metalness: 0.86 }),
    stripedAwnings,
    backWalls,
    pharmacyCross: new THREE.MeshStandardMaterial({
      map: pharmacyCrossTex,
      emissive: 0x10b981,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    }),
    produceOranges: new THREE.MeshStandardMaterial({ color: 0xea6a12, roughness: 0.7 }),
    produceTomatoes: new THREE.MeshStandardMaterial({ color: 0xc22723, roughness: 0.65 }),
    produceGreens: new THREE.MeshStandardMaterial({ color: 0x1f7a38, roughness: 0.76 }),
    breadCrust: new THREE.MeshStandardMaterial({ color: 0xc98432, roughness: 0.85 }),
    crateWood: new THREE.MeshStandardMaterial({ color: 0x8e6036, roughness: 0.9 }),
    dispose() {
      for (const t of textures) t.dispose();
      const list: THREE.Material[] = [
        this.stuccoCream, this.zelligeDado, this.shutterSteel, this.tileFloor,
        this.aluFrame, this.storeGlass, this.darkWood, this.marbleTop,
        this.warmGlow, this.whiteGlow, this.chrome, this.pharmacyCross,
        this.produceOranges, this.produceTomatoes, this.produceGreens,
        this.breadCrust, this.crateWood,
        ...Object.values(this.stripedAwnings),
        ...Object.values(this.backWalls),
      ];
      for (const m of list) m.dispose();
    },
  };
  return mats;
}

/**
 * Builds a single realistic 3D recessed Moroccan shopfront bay.
 * Local coordinates: front facade faces +X when side=-1 (left side of road) or -X when side=+1.
 * For simplicity we construct it facing +X (interior receding to -X), then rotate Y=Math.PI when side=+1!
 */
export function createRealisticStorefront(
  kind: StoreKind,
  bayWidth: number,
  bayHeight: number,
  bayDepth: number,
  sm: StoreSharedMats,
  signMat: THREE.MeshStandardMaterial,
  wallMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();
  const halfW = bayWidth / 2;

  // 1. Interior tiled floor + ceiling slab + warm back wall
  const floor = new THREE.Mesh(new THREE.BoxGeometry(bayDepth, 0.08, bayWidth), sm.tileFloor);
  floor.position.set(-bayDepth / 2, 0.04, 0);
  g.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(bayDepth + 0.1, 0.12, bayWidth), sm.stuccoCream);
  ceiling.position.set(-bayDepth / 2, bayHeight - 0.06, 0);
  g.add(ceiling);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(bayWidth - 0.4, bayHeight - 0.18), sm.backWalls[kind]);
  backWall.position.set(-bayDepth + 0.06, bayHeight / 2, 0);
  backWall.rotation.y = Math.PI / 2;
  g.add(backWall);

  // 2. Masonry side pilasters with Moroccan zellige tiled lower dado plinths
  const pilasterW = 0.56;
  for (const sz of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(bayDepth + 0.12, bayHeight, pilasterW), wallMat);
    pil.position.set(-bayDepth / 2 + 0.06, bayHeight / 2, sz * (halfW - pilasterW / 2));
    g.add(pil);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, pilasterW + 0.04), sm.zelligeDado);
    dado.position.set(0.07, 0.575, sz * (halfW - pilasterW / 2));
    g.add(dado);
  }

  // 3. Recessed aluminum/metal entrance frame + half-open glass panels
  const openW = bayWidth - pilasterW * 2;
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, openW), sm.aluFrame);
  frameTop.position.set(-0.08, bayHeight - 0.58, 0);
  g.add(frameTop);

  // Partially rolled corrugated galvanized steel security shutter ("rideau") tucked above doorway
  const shutterH = kind === 'grocery' ? 0.68 : 0.42;
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.14, shutterH, openW - 0.08), sm.shutterSteel);
  shutter.position.set(-0.14, bayHeight - shutterH / 2 - 0.08, 0);
  g.add(shutter);

  // 4. Fascia cornice + crisp Arabic storefront signboard mounted flush above bay
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, bayWidth + 0.06), sm.stuccoCream);
  fascia.position.set(0.12, bayHeight + 0.08, 0);
  g.add(fascia);

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, bayWidth - 0.55), signMat);
  signBoard.position.set(0.2, bayHeight + 0.68, 0);
  g.add(signBoard);

  // 5. Realistic slanted striped cloth awning with front valance & angled steel support arms
  const awningDepth = 1.48;
  const awningMat = sm.stripedAwnings[kind];
  const awning = new THREE.Mesh(new THREE.BoxGeometry(awningDepth, 0.07, bayWidth - 0.34), awningMat);
  awning.position.set(awningDepth / 2 - 0.06, bayHeight - 0.36, 0);
  awning.rotation.z = -0.32;
  g.add(awning);

  const valance = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, bayWidth - 0.34), awningMat);
  valance.position.set(awningDepth - 0.14, bayHeight - 0.68, 0);
  g.add(valance);

  for (const sz of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(awningDepth * 0.85, 0.05, 0.05), sm.aluFrame);
    arm.position.set(awningDepth * 0.42, bayHeight - 0.52, sz * (halfW - 0.45));
    arm.rotation.z = 0.22;
    g.add(arm);
  }

  // 6. Tailored realistic 3D interior & threshold furniture per shop type!
  if (kind === 'cafe') {
    // Espresso bar counter + chrome espresso machine + hanging warm pendant lamps
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.0, openW - 0.8), sm.darkWood);
    bar.position.set(-bayDepth + 1.05, 0.52, 0);
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, openW - 0.72), sm.marbleTop);
    barTop.position.set(-bayDepth + 1.05, 1.04, 0);
    const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.65), sm.chrome);
    espresso.position.set(-bayDepth + 1.05, 1.26, -0.6);
    g.add(bar, barTop, espresso);

    // Side glazed folding door wing
    const doorPane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.35, 1.4), sm.storeGlass);
    doorPane.position.set(-0.08, 1.2, -halfW + pilasterW + 0.75);
    g.add(doorPane);

    // Two warm hanging pendant lights
    for (const lz of [-1.4, 1.4]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), sm.aluFrame);
      cord.position.set(-0.85, bayHeight - 0.42, lz);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 8, 1, true), sm.aluFrame);
      shade.position.set(-0.85, bayHeight - 0.74, lz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), sm.warmGlow);
      bulb.position.set(-0.85, bayHeight - 0.8, lz);
      g.add(cord, shade, bulb);
    }

    // Two realistic round marble bistro café tables with metallic bases & tucked chairs
    for (const tz of [-1.55, 1.55]) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 12), sm.marbleTop);
      top.position.set(0.45, 0.74, tz);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 8), sm.aluFrame);
      ped.position.set(0.45, 0.36, tz);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 8), sm.aluFrame);
      foot.position.set(0.45, 0.03, tz);
      g.add(top, ped, foot);

      for (const cz of [-0.48, 0.48]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.32), sm.darkWood);
        seat.position.set(0.45, 0.46, tz + cz);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.04), sm.darkWood);
        back.position.set(0.45, 0.65, tz + cz + (cz > 0 ? 0.14 : -0.14));
        g.add(seat, back);
      }
    }
  } else if (kind === 'bakery') {
    // Illuminated glass pastry display showcase counter + warm ceiling tube
    const baseCab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, openW - 0.9), sm.darkWood);
    baseCab.position.set(-1.15, 0.38, 0);
    const glassCase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, openW - 0.94), sm.storeGlass);
    glassCase.position.set(-1.15, 1.02, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, openW - 0.88), sm.chrome);
    trim.position.set(-1.15, 1.32, 0);
    g.add(baseCab, glassCase, trim);

    // Golden bread/pastry trays visible inside the glass display
    for (let i = 0; i < 4; i++) {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.86), sm.breadCrust);
      tray.position.set(-1.15, 0.82, -1.7 + i * 1.15);
      g.add(tray);
    }

    const warmBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, openW - 1.4), sm.warmGlow);
    warmBar.position.set(-1.15, bayHeight - 0.22, 0);
    g.add(warmBar);
  } else if (kind === 'pharmacy') {
    // Clean white counter + aluminum framed double sliding glass doors + bright LED strips
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.95, openW - 1.0), sm.marbleTop);
    counter.position.set(-bayDepth + 1.05, 0.48, 0);
    g.add(counter);

    // Left & right glass display sidelights
    for (const sz of [-1, 1]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.38, 1.55), sm.storeGlass);
      pane.position.set(-0.08, 1.24, sz * (halfW - pilasterW - 0.8));
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.42, 0.08), sm.aluFrame);
      post.position.set(-0.08, 1.24, sz * (halfW - pilasterW - 1.58));
      g.add(pane, post);
    }

    const led1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, openW - 0.8), sm.whiteGlow);
    led1.position.set(-0.95, bayHeight - 0.18, 0);
    const led2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, openW - 0.8), sm.whiteGlow);
    led2.position.set(-1.85, bayHeight - 0.18, 0);
    g.add(led1, led2);

    // Protruding double-sided glowing green Moroccan pharmacy cross sign!
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), sm.aluFrame);
    crossArm.position.set(0.28, bayHeight + 0.55, halfW - 0.25);
    const crossBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.12), sm.pharmacyCross);
    crossBox.position.set(0.82, bayHeight + 0.55, halfW - 0.25);
    g.add(crossArm, crossBox);
  } else {
    // Classic Moroccan Grocery / Hanout: wooden counter inside + tilted outdoor vegetable/fruit crates!
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.92, openW - 0.7), sm.darkWood);
    counter.position.set(-bayDepth + 1.0, 0.48, 0);
    g.add(counter);

    const warmBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, openW - 1.4), sm.warmGlow);
    warmBar.position.set(-0.95, bayHeight - 0.24, 0);
    g.add(warmBar);

    const prodMats = [sm.produceOranges, sm.produceTomatoes, sm.produceGreens];
    for (let i = 0; i < 4; i++) {
      const kz = -1.9 + i * 1.25;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.46, 1.02), sm.crateWood);
      stand.position.set(0.32, 0.23, kz);
      const pile = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.26, 0.88), prodMats[i % prodMats.length]);
      pile.position.set(0.34, 0.56, kz);
      pile.rotation.z = -0.18;
      g.add(stand, pile);
    }
  }

  return g;
}
