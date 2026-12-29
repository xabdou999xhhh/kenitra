import * as THREE from 'three';

/**
 * High-Detail Procedural PBR Texture Library for Moroccan Street Props
 * Covers: municipal dumpsters/trashcans, C90/Sanya motorcycles, construction barricades,
 * concrete Jersey barriers, cast-iron bollards, open manhole shafts/covers, traffic cones,
 * wooden produce handcarts, and striped market stalls.
 * All color maps use SRGBColorSpace; bump/roughness maps remain linear.
 * Zero external file / 404 dependencies.
 */

export interface PropTextures {
  dumpsterBodyMap: THREE.CanvasTexture;
  dumpsterBodyBump: THREE.CanvasTexture;
  dumpsterBodyRough: THREE.CanvasTexture;
  dumpsterLidMap: THREE.CanvasTexture;
  dumpsterLidBump: THREE.CanvasTexture;
  trashBagMap: THREE.CanvasTexture;
  trashBagBump: THREE.CanvasTexture;
  cardboardMap: THREE.CanvasTexture;

  motoFairingRed: THREE.CanvasTexture;
  motoFairingTeal: THREE.CanvasTexture;
  motoSeatMap: THREE.CanvasTexture;
  motoSeatBump: THREE.CanvasTexture;
  tireTreadBump: THREE.CanvasTexture;
  engineFinsMap: THREE.CanvasTexture;
  engineFinsBump: THREE.CanvasTexture;
  crateWoodMap: THREE.CanvasTexture;
  crateWoodBump: THREE.CanvasTexture;
  headlightGlassMap: THREE.CanvasTexture;
  taillightLensMap: THREE.CanvasTexture;
  speedoMap: THREE.CanvasTexture;

  barricadeBoardMap: THREE.CanvasTexture;
  barricadeBoardBump: THREE.CanvasTexture;
  concreteJerseyMap: THREE.CanvasTexture;
  concreteJerseyBump: THREE.CanvasTexture;
  concreteJerseyRough: THREE.CanvasTexture;
  bollardMetalMap: THREE.CanvasTexture;
  bollardMetalBump: THREE.CanvasTexture;
  bollardReflectorMap: THREE.CanvasTexture;
  manholeLidMap: THREE.CanvasTexture;
  manholeLidBump: THREE.CanvasTexture;
  manholeShaftMap: THREE.CanvasTexture;
  manholeShaftBump: THREE.CanvasTexture;
  coneMap: THREE.CanvasTexture;
  woodPlankMap: THREE.CanvasTexture;
  woodPlankBump: THREE.CanvasTexture;
  awningStripedMaps: THREE.CanvasTexture[];
  fruitOrangeMap: THREE.CanvasTexture;
  fruitTomatoMap: THREE.CanvasTexture;
  fruitLemonMap: THREE.CanvasTexture;
  fruitMintMap: THREE.CanvasTexture;
  burlapMap: THREE.CanvasTexture;

  bloodPuddleMap: THREE.CanvasTexture;
  bloodPuddleBump: THREE.CanvasTexture;
  bloodPuddleRough: THREE.CanvasTexture;

  taxiSideMap: THREE.CanvasTexture;
  taxiFrontMap: THREE.CanvasTexture;
  taxiRearMap: THREE.CanvasTexture;
  taxiRoofSignMap: THREE.CanvasTexture;
  taxiPlateMap: THREE.CanvasTexture;

  dispose: () => void;
}

function seedRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalize(
  c: HTMLCanvasElement,
  aniso: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  clamp = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  if (clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX !== 1 || repeatY !== 1) tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = Math.max(1, Math.min(4, aniso));
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// 1. DUMPSTER / MUNICIPAL TRASHCAN
// ---------------------------------------------------------------------------
function makeDumpsterMaps(aniso: number) {
  const rand = seedRand(101);
  const [cMap, ctx] = makeCanvas(512, 256);
  const [cBump, bCtx] = makeCanvas(512, 256);
  const [cRough, rCtx] = makeCanvas(512, 256);

  // Base weathered olive-green powder-coated steel
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#2A5E3E');
  g.addColorStop(0.5, '#1F4D32');
  g.addColorStop(1, '#143321');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 256);
  rCtx.fillStyle = '#A8A8A8';
  rCtx.fillRect(0, 0, 512, 256);

  // Pressed horizontal stiffening corrugation ribs
  for (const ry of [54, 108, 162, 206]) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, ry - 4, 512, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(0, ry + 1, 512, 7);

    bCtx.fillStyle = '#D8D8D8';
    bCtx.fillRect(0, ry - 4, 512, 8);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, ry + 4, 512, 4);
  }

  // Vertical panel weld seams & rivets
  for (const vx of [128, 256, 384]) {
    ctx.fillStyle = 'rgba(10,18,12,0.4)';
    ctx.fillRect(vx - 1, 0, 3, 256);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(vx - 1, 0, 3, 256);
    for (let y = 16; y < 248; y += 28) {
      ctx.fillStyle = 'rgba(190,200,190,0.28)';
      ctx.beginPath();
      ctx.arc(vx + 7, y, 2.2, 0, Math.PI * 2);
      ctx.arc(vx - 7, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rainwater grime streaks running downward from lid edge
  for (let i = 0; i < 42; i++) {
    const x = rand() * 512;
    const len = 35 + rand() * 145;
    const sg = ctx.createLinearGradient(x, 0, x, len);
    sg.addColorStop(0, 'rgba(18, 20, 14, 0.45)');
    sg.addColorStop(1, 'rgba(18, 20, 14, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x, 0, 2 + rand() * 5, len);
  }

  // Bottom splash mud & oxidized rust patches + bare steel scratches
  const mud = ctx.createLinearGradient(0, 185, 0, 256);
  mud.addColorStop(0, 'rgba(54,42,30,0)');
  mud.addColorStop(1, 'rgba(42,32,24,0.72)');
  ctx.fillStyle = mud;
  ctx.fillRect(0, 185, 512, 71);
  rCtx.fillStyle = '#EAEAEA';
  rCtx.fillRect(0, 200, 512, 56);

  for (let i = 0; i < 36; i++) {
    const rx = rand() * 512;
    const ry = 20 + rand() * 230;
    const rw = 5 + rand() * 22;
    const rh = 4 + rand() * 16;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(112, 52, 24, 0.55)' : 'rgba(130, 134, 138, 0.42)';
    ctx.beginPath();
    ctx.ellipse(rx, ry, rw * 0.5, rh * 0.5, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    rCtx.fillStyle = rand() > 0.5 ? '#E5E5E5' : '#656565';
    rCtx.fillRect(rx - rw * 0.4, ry - rh * 0.4, rw * 0.8, rh * 0.8);
    bCtx.fillStyle = '#505050';
    bCtx.fillRect(rx - rw * 0.3, ry - rh * 0.3, rw * 0.6, rh * 0.6);
  }

  // Paint scrapes
  ctx.strokeStyle = 'rgba(175, 184, 188, 0.45)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 24; i++) {
    const x = rand() * 490;
    const y = rand() * 240;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 44, y + (rand() - 0.5) * 16);
    ctx.stroke();
  }

  // Yellow & white reflective corner safety chevrons
  for (const sx of [6, 476]) {
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(sx, 70, 30, 96);
    ctx.fillStyle = '#1C1E22';
    for (let y = 70; y < 166; y += 24) {
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx + 30, y + 10);
      ctx.lineTo(sx + 30, y + 20);
      ctx.lineTo(sx, y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Authentic Moroccan municipal stencil label (Kenitra)
  ctx.save();
  ctx.fillStyle = 'rgba(240, 238, 224, 0.82)';
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.font = '900 32px Cairo, sans-serif';
  ctx.fillText('النظافة مسؤولية الجميع', 256, 98);
  ctx.direction = 'ltr';
  ctx.fillStyle = 'rgba(245, 200, 74, 0.88)';
  ctx.font = '800 18px Arial, sans-serif';
  ctx.fillText('PROPRETÉ  •  KÉNITRA', 256, 142);

  // Subtle recycling triangle icon
  ctx.strokeStyle = 'rgba(232, 240, 230, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(256, 166);
  ctx.lineTo(276, 198);
  ctx.lineTo(236, 198);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Ribbed HDPE Black Lid
  const [lMap, lCtx] = makeCanvas(256, 256);
  const [lBump, lbCtx] = makeCanvas(256, 256);
  lCtx.fillStyle = '#202428';
  lCtx.fillRect(0, 0, 256, 256);
  lbCtx.fillStyle = '#7C7C7C';
  lbCtx.fillRect(0, 0, 256, 256);

  // Fine molded plastic grain + dust film
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = 26 + Math.floor(rand() * 34);
    lCtx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 4}, 0.55)`;
    lCtx.fillRect(x, y, 2, 2);
    const bv = 100 + Math.floor(rand() * 55);
    lbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    lbCtx.fillRect(x, y, 2, 2);
  }
  for (let y = 24; y < 240; y += 34) {
    lCtx.fillStyle = 'rgba(255,255,255,0.06)';
    lCtx.fillRect(14, y, 228, 7);
    lCtx.fillStyle = 'rgba(0,0,0,0.35)';
    lCtx.fillRect(14, y + 7, 228, 5);
    lbCtx.fillStyle = '#D8D8D8';
    lbCtx.fillRect(14, y, 228, 10);
  }
  // Dust patina across lid crest
  const dustG = lCtx.createLinearGradient(0, 0, 0, 256);
  dustG.addColorStop(0, 'rgba(190,174,148,0.16)');
  dustG.addColorStop(0.5, 'rgba(190,174,148,0.05)');
  dustG.addColorStop(1, 'rgba(190,174,148,0.18)');
  lCtx.fillStyle = dustG;
  lCtx.fillRect(0, 0, 256, 256);

  // Crinkled black polyethylene trash bag
  const [tbMap, tbCtx] = makeCanvas(128, 128);
  const [tbBump, tbbCtx] = makeCanvas(128, 128);
  tbCtx.fillStyle = '#15181E';
  tbCtx.fillRect(0, 0, 128, 128);
  tbbCtx.fillStyle = '#707070';
  tbbCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) {
    const x1 = rand() * 128;
    const y1 = rand() * 128;
    const x2 = x1 + (rand() - 0.5) * 48;
    const y2 = y1 + (rand() - 0.5) * 48;
    tbCtx.strokeStyle = rand() > 0.5 ? 'rgba(95,105,120,0.35)' : 'rgba(5,6,8,0.6)';
    tbCtx.lineWidth = 2 + rand() * 3;
    tbCtx.beginPath();
    tbCtx.moveTo(x1, y1);
    tbCtx.lineTo(x2, y2);
    tbCtx.stroke();
    tbbCtx.strokeStyle = rand() > 0.5 ? '#CFCFCF' : '#252525';
    tbbCtx.lineWidth = 3;
    tbbCtx.beginPath();
    tbbCtx.moveTo(x1, y1);
    tbbCtx.lineTo(x2, y2);
    tbbCtx.stroke();
  }

  // Corrugated cardboard
  const [cbMap, cbCtx] = makeCanvas(128, 128);
  cbCtx.fillStyle = '#A9845B';
  cbCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 450; i++) {
    cbCtx.fillStyle = rand() > 0.5 ? 'rgba(65,46,28,0.16)' : 'rgba(220,195,155,0.14)';
    cbCtx.fillRect(rand() * 128, rand() * 128, 6, 1.5);
  }
  cbCtx.fillStyle = 'rgba(205,172,118,0.75)';
  cbCtx.fillRect(54, 0, 20, 128); // packing tape strip
  cbCtx.strokeStyle = 'rgba(72,50,28,0.65)';
  cbCtx.lineWidth = 2;
  cbCtx.beginPath();
  cbCtx.moveTo(64, 0);
  cbCtx.lineTo(64, 128);
  cbCtx.stroke();

  return {
    dumpsterBodyMap: finalize(cMap, aniso, true, 1, 1, true),
    dumpsterBodyBump: finalize(cBump, aniso, false, 1, 1, true),
    dumpsterBodyRough: finalize(cRough, aniso, false, 1, 1, true),
    dumpsterLidMap: finalize(lMap, aniso, true, 1, 1, true),
    dumpsterLidBump: finalize(lBump, aniso, false, 1, 1, true),
    trashBagMap: finalize(tbMap, aniso, true, 1, 1, false),
    trashBagBump: finalize(tbBump, aniso, false, 1, 1, false),
    cardboardMap: finalize(cbMap, aniso, true, 1, 1, true),
  };
}

// ---------------------------------------------------------------------------
// 2. MOTORCYCLE / BIKE (MOROCCAN C90 / SANYA FICE)
// ---------------------------------------------------------------------------
function makeMotoFairing(aniso: number, baseTop: string, baseBot: string, stripeHex: string, label: string): THREE.CanvasTexture {
  const rand = seedRand(label === 'C90' ? 202 : 203);
  const [c, ctx] = makeCanvas(256, 256);

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, baseTop);
  g.addColorStop(0.62, baseBot);
  g.addColorStop(1, '#262120');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle metallic paint flake sheen
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }

  // Sporty slanted dual racing stripes
  ctx.fillStyle = stripeHex;
  ctx.beginPath();
  ctx.moveTo(0, 142);
  ctx.lineTo(256, 90);
  ctx.lineTo(256, 118);
  ctx.lineTo(0, 170);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(248, 248, 244, 0.9)';
  ctx.beginPath();
  ctx.moveTo(0, 176);
  ctx.lineTo(256, 124);
  ctx.lineTo(256, 134);
  ctx.lineTo(0, 186);
  ctx.closePath();
  ctx.fill();

  // Model emblem decal
  ctx.save();
  ctx.translate(128, 124);
  ctx.rotate(-0.18);
  ctx.font = 'italic 900 44px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0F1116';
  ctx.fillText(label, 2, 3);
  ctx.fillStyle = '#F7F5EE';
  ctx.fillText(label, 0, 0);
  ctx.restore();

  // Subtle lower road dust gradient
  const dust = ctx.createLinearGradient(0, 200, 0, 256);
  dust.addColorStop(0, 'rgba(130,115,92,0)');
  dust.addColorStop(1, 'rgba(110,95,74,0.48)');
  ctx.fillStyle = dust;
  ctx.fillRect(0, 200, 256, 56);

  return finalize(c, aniso, true, 1, 1, true);
}

function makeMotoMaps(aniso: number) {
  const rand = seedRand(209);

  // Stitched ribbed black vinyl leather seat
  const [sMap, sCtx] = makeCanvas(256, 256);
  const [sBump, sbCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#1B1D21';
  sCtx.fillRect(0, 0, 256, 256);
  sbCtx.fillStyle = '#707070';
  sbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const v = 22 + Math.floor(rand() * 26);
    sCtx.fillStyle = `rgb(${v},${v},${v + 2})`;
    sCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  for (let y = 24; y < 248; y += 30) {
    sCtx.fillStyle = 'rgba(0,0,0,0.48)';
    sCtx.fillRect(10, y, 236, 4);
    sCtx.fillStyle = 'rgba(255,255,255,0.08)';
    sCtx.fillRect(10, y - 4, 236, 4);
    sbCtx.fillStyle = '#252525';
    sbCtx.fillRect(10, y, 236, 4);
    sbCtx.fillStyle = '#CECECE';
    sbCtx.fillRect(10, y + 6, 236, 20);
  }
  // White double border stitching along edges
  sCtx.strokeStyle = 'rgba(205,205,198,0.55)';
  sCtx.setLineDash([6, 6]);
  sCtx.lineWidth = 2;
  sCtx.strokeRect(12, 8, 232, 240);

  // Repeating chevron/knobby rubber tire tread bump
  const [tBump, tCtx] = makeCanvas(256, 64);
  tCtx.fillStyle = '#242424';
  tCtx.fillRect(0, 0, 256, 64);
  tCtx.fillStyle = '#E0E0E0';
  for (let x = 0; x < 256; x += 24) {
    tCtx.beginPath();
    tCtx.moveTo(x + 2, 4);
    tCtx.lineTo(x + 12, 4);
    tCtx.lineTo(x + 20, 30);
    tCtx.lineTo(x + 10, 30);
    tCtx.closePath();
    tCtx.fill();

    tCtx.beginPath();
    tCtx.moveTo(x + 12, 60);
    tCtx.lineTo(x + 22, 60);
    tCtx.lineTo(x + 14, 34);
    tCtx.lineTo(x + 4, 34);
    tCtx.closePath();
    tCtx.fill();
  }

  // Brushed oil-darkened air-cooled aluminum engine fins
  const [eMap, eCtx] = makeCanvas(128, 128);
  const [eBump, ebCtx] = makeCanvas(128, 128);
  eCtx.fillStyle = '#8F969E';
  eCtx.fillRect(0, 0, 128, 128);
  ebCtx.fillStyle = '#404040';
  ebCtx.fillRect(0, 0, 128, 128);
  for (let y = 8; y < 124; y += 14) {
    eCtx.fillStyle = '#C8CFD8';
    eCtx.fillRect(0, y, 128, 6);
    eCtx.fillStyle = '#262A30';
    eCtx.fillRect(0, y + 6, 128, 6);
    ebCtx.fillStyle = '#EBEBEB';
    ebCtx.fillRect(0, y, 128, 6);
  }

  // Slatted wooden delivery crate with Moroccan produce stencil
  const [wMap, wCtx] = makeCanvas(256, 256);
  const [wBump, wbCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#9D7344';
  wCtx.fillRect(0, 0, 256, 256);
  wbCtx.fillStyle = '#A0A0A0';
  wbCtx.fillRect(0, 0, 256, 256);

  for (let p = 0; p < 4; p++) {
    const py = p * 64;
    const tone = ['#A57A4B', '#8E653B', '#B08454', '#865F35'][p];
    wCtx.fillStyle = tone;
    wCtx.fillRect(0, py + 4, 256, 56);
    for (let i = 0; i < 42; i++) {
      const gy = py + 6 + rand() * 52;
      wCtx.strokeStyle = rand() > 0.5 ? 'rgba(60,36,16,0.26)' : 'rgba(235,198,145,0.2)';
      wCtx.lineWidth = 1.2 + rand() * 1.4;
      wCtx.beginPath();
      wCtx.moveTo(0, gy);
      wCtx.bezierCurveTo(85, gy + (rand() - 0.5) * 8, 170, gy + (rand() - 0.5) * 8, 256, gy);
      wCtx.stroke();
    }
    // Dark gap between slats
    wCtx.fillStyle = '#2B1B0E';
    wCtx.fillRect(0, py, 256, 5);
    wbCtx.fillStyle = '#181818';
    wbCtx.fillRect(0, py, 256, 6);
    // Nail heads
    for (const nx of [14, 242]) {
      wCtx.fillStyle = '#33363A';
      wCtx.beginPath();
      wCtx.arc(nx, py + 20, 3.2, 0, Math.PI * 2);
      wCtx.arc(nx, py + 46, 3.2, 0, Math.PI * 2);
      wCtx.fill();
    }
  }
  wCtx.fillStyle = 'rgba(32, 22, 12, 0.72)';
  wCtx.direction = 'rtl';
  wCtx.textAlign = 'center';
  wCtx.font = '900 30px Cairo, sans-serif';
  wCtx.fillText('خضر • فواكه', 128, 134);

  // Fluted multi-reflector crystal headlight lens
  const [hlMap, hlCtx] = makeCanvas(128, 128);
  const hg = hlCtx.createRadialGradient(64, 64, 8, 64, 64, 64);
  hg.addColorStop(0, '#FFFFFF');
  hg.addColorStop(0.45, '#E4EEFA');
  hg.addColorStop(0.85, '#9FB2C8');
  hg.addColorStop(1, '#4A5666');
  hlCtx.fillStyle = hg;
  hlCtx.fillRect(0, 0, 128, 128);
  hlCtx.strokeStyle = 'rgba(70,90,115,0.45)';
  hlCtx.lineWidth = 2;
  for (let x = 8; x < 128; x += 10) {
    hlCtx.beginPath();
    hlCtx.moveTo(x, 0);
    hlCtx.lineTo(x, 128);
    hlCtx.stroke();
  }
  for (let r = 20; r < 60; r += 16) {
    hlCtx.beginPath();
    hlCtx.arc(64, 64, r, 0, Math.PI * 2);
    hlCtx.stroke();
  }

  // Ribbed ruby taillight lens
  const [tlMap, tlCtx] = makeCanvas(128, 64);
  const tg = tlCtx.createRadialGradient(64, 32, 4, 64, 32, 60);
  tg.addColorStop(0, '#FF6859');
  tg.addColorStop(0.55, '#C81E1E');
  tg.addColorStop(1, '#5B0B0B');
  tlCtx.fillStyle = tg;
  tlCtx.fillRect(0, 0, 128, 64);
  tlCtx.strokeStyle = 'rgba(255,180,170,0.3)';
  for (let x = 0; x < 128; x += 8) {
    tlCtx.beginPath();
    tlCtx.moveTo(x, 0);
    tlCtx.lineTo(x, 64);
    tlCtx.stroke();
  }

  // Analog speedometer dial
  const [spMap, spCtx] = makeCanvas(128, 128);
  spCtx.fillStyle = '#111419';
  spCtx.fillRect(0, 0, 128, 128);
  spCtx.strokeStyle = '#C8CDD6';
  spCtx.lineWidth = 6;
  spCtx.beginPath();
  spCtx.arc(64, 64, 54, 0, Math.PI * 2);
  spCtx.stroke();
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    spCtx.strokeStyle = i >= 7 ? '#EF4444' : '#F3F4F6';
    spCtx.lineWidth = 3;
    spCtx.beginPath();
    spCtx.moveTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
    spCtx.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
    spCtx.stroke();
  }
  spCtx.strokeStyle = '#F97316';
  spCtx.lineWidth = 4;
  spCtx.beginPath();
  spCtx.moveTo(64, 64);
  spCtx.lineTo(42, 86);
  spCtx.stroke();
  spCtx.fillStyle = '#E5E7EB';
  spCtx.font = 'bold 14px monospace';
  spCtx.textAlign = 'center';
  spCtx.fillText('km/h', 64, 98);

  return {
    motoFairingRed: makeMotoFairing(aniso, '#C8222B', '#7D1016', '#F59E0B', 'C90'),
    motoFairingTeal: makeMotoFairing(aniso, '#178295', '#0D4E5D', '#FACC15', 'SANYA'),
    motoSeatMap: finalize(sMap, aniso, true, 1, 1, true),
    motoSeatBump: finalize(sBump, aniso, false, 1, 1, true),
    tireTreadBump: finalize(tBump, aniso, false, 6, 1, false),
    engineFinsMap: finalize(eMap, aniso, true, 1, 1, false),
    engineFinsBump: finalize(eBump, aniso, false, 1, 1, false),
    crateWoodMap: finalize(wMap, aniso, true, 1, 1, true),
    crateWoodBump: finalize(wBump, aniso, false, 1, 1, true),
    headlightGlassMap: finalize(hlMap, aniso, true, 1, 1, true),
    taillightLensMap: finalize(tlMap, aniso, true, 1, 1, true),
    speedoMap: finalize(spMap, aniso, true, 1, 1, true),
  };
}

// ---------------------------------------------------------------------------
// 3. JUMP-OVER OBSTACLES (BARRICADES, CONCRETE BARRIERS, BOLLARDS, MANHOLES,
//    CONES, HANDCARTS, MARKET STALLS)
// ---------------------------------------------------------------------------
function makeJumpObstacleMaps(aniso: number) {
  const rand = seedRand(303);

  // Construction barricade weathered red/white chevron board with bolts & Arabic/French stencil
  const [brMap, brCtx] = makeCanvas(512, 128);
  const [brBump, brbCtx] = makeCanvas(512, 128);
  brCtx.fillStyle = '#EAE4D7';
  brCtx.fillRect(0, 0, 512, 128);
  brbCtx.fillStyle = '#909090';
  brbCtx.fillRect(0, 0, 512, 128);

  // Diagonal reflective red stripes
  brCtx.fillStyle = '#B81C1C';
  for (let x = -128; x < 640; x += 96) {
    brCtx.beginPath();
    brCtx.moveTo(x, 0);
    brCtx.lineTo(x + 48, 0);
    brCtx.lineTo(x - 16, 128);
    brCtx.lineTo(x - 64, 128);
    brCtx.closePath();
    brCtx.fill();
  }
  // Subtle wood/aluminum horizontal grain + paint chips
  for (let i = 0; i < 65; i++) {
    brCtx.fillStyle = rand() > 0.45 ? 'rgba(92,82,70,0.34)' : 'rgba(245,240,225,0.35)';
    brCtx.fillRect(rand() * 512, rand() * 128, 6 + rand() * 20, 2 + rand() * 7);
    brbCtx.fillStyle = rand() > 0.5 ? '#555555' : '#CCCCCC';
    brbCtx.fillRect(rand() * 512, rand() * 128, 8, 3);
  }
  // Center white stencil plate
  brCtx.fillStyle = 'rgba(242, 238, 228, 0.96)';
  brCtx.fillRect(156, 20, 200, 88);
  brCtx.strokeStyle = '#18181B';
  brCtx.lineWidth = 4;
  brCtx.strokeRect(156, 20, 200, 88);
  brCtx.fillStyle = '#111827';
  brCtx.textAlign = 'center';
  brCtx.direction = 'rtl';
  brCtx.font = '900 34px Cairo, sans-serif';
  brCtx.fillText('أشغال', 256, 56);
  brCtx.direction = 'ltr';
  brCtx.fillStyle = '#991B1B';
  brCtx.font = '900 24px Arial, sans-serif';
  brCtx.fillText('TRAVAUX', 256, 92);

  // Grime border + carriage bolt heads
  const bg = brCtx.createLinearGradient(0, 84, 0, 128);
  bg.addColorStop(0, 'rgba(38,30,22,0)');
  bg.addColorStop(1, 'rgba(38,30,22,0.38)');
  brCtx.fillStyle = bg;
  brCtx.fillRect(0, 84, 512, 44);
  brCtx.strokeStyle = '#1F2124';
  brCtx.lineWidth = 8;
  brCtx.strokeRect(0, 0, 512, 128);
  for (const bx of [32, 480]) {
    for (const by of [28, 100]) {
      brCtx.fillStyle = '#6B7280';
      brCtx.beginPath();
      brCtx.arc(bx, by, 7, 0, Math.PI * 2);
      brCtx.fill();
      brbCtx.fillStyle = '#FFFFFF';
      brbCtx.beginPath();
      brbCtx.arc(bx, by, 7, 0, Math.PI * 2);
      brbCtx.fill();
    }
  }

  // Poured weathered concrete for Jersey barriers
  const [cjMap, cjCtx] = makeCanvas(512, 256);
  const [cjBump, cjbCtx] = makeCanvas(512, 256);
  const [cjRough, cjrCtx] = makeCanvas(512, 256);
  cjCtx.fillStyle = '#9E988C';
  cjCtx.fillRect(0, 0, 512, 256);
  cjbCtx.fillStyle = '#808080';
  cjbCtx.fillRect(0, 0, 512, 256);
  cjrCtx.fillStyle = '#D8D8D8';
  cjrCtx.fillRect(0, 0, 512, 256);

  // Aggregate speckle & air-bubble bug-holes
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 256;
    const v = 115 + Math.floor(rand() * 72);
    cjCtx.fillStyle = `rgba(${v}, ${v - 4}, ${v - 10}, 0.48)`;
    cjCtx.fillRect(x, y, 2, 2);
    const bv = 90 + Math.floor(rand() * 80);
    cjbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    cjbCtx.fillRect(x, y, 2, 2);
  }
  for (let i = 0; i < 90; i++) {
    const px = rand() * 512;
    const py = rand() * 256;
    const pr = 1.5 + rand() * 3.5;
    cjCtx.fillStyle = 'rgba(58,54,48,0.52)';
    cjCtx.beginPath();
    cjCtx.arc(px, py, pr, 0, Math.PI * 2);
    cjCtx.fill();
    cjbCtx.fillStyle = '#202020';
    cjbCtx.beginPath();
    cjbCtx.arc(px, py, pr, 0, Math.PI * 2);
    cjbCtx.fill();
  }
  // Vertical formwork seam & tie-rod dimples
  for (const sx of [170, 340]) {
    cjCtx.fillStyle = 'rgba(65,60,52,0.45)';
    cjCtx.fillRect(sx, 0, 2, 256);
    cjbCtx.fillStyle = '#383838';
    cjbCtx.fillRect(sx, 0, 2, 256);
  }
  // Dampness & black rubber tire scuffs at base
  const damp = cjCtx.createLinearGradient(0, 160, 0, 256);
  damp.addColorStop(0, 'rgba(42,38,32,0)');
  damp.addColorStop(1, 'rgba(34,30,24,0.58)');
  cjCtx.fillStyle = damp;
  cjCtx.fillRect(0, 160, 512, 96);
  cjrCtx.fillStyle = '#A0A0A0';
  cjrCtx.fillRect(0, 200, 512, 56);
  for (let i = 0; i < 8; i++) {
    cjCtx.fillStyle = 'rgba(20,20,22,0.34)';
    cjCtx.fillRect(rand() * 440, 175 + rand() * 60, 36 + rand() * 68, 8 + rand() * 14);
  }

  // Hammered dark cast-iron bollard metal + reflective collar
  const [bmMap, bmCtx] = makeCanvas(256, 256);
  const [bmBump, bmbCtx] = makeCanvas(256, 256);
  bmCtx.fillStyle = '#262A30';
  bmCtx.fillRect(0, 0, 256, 256);
  bmbCtx.fillStyle = '#808080';
  bmbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = 28 + Math.floor(rand() * 34);
    bmCtx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    bmCtx.fillRect(x, y, 3, 3);
    const bv = 90 + Math.floor(rand() * 75);
    bmbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bmbCtx.fillRect(x, y, 3, 3);
  }
  // Rust flecks near base
  for (let i = 0; i < 36; i++) {
    bmCtx.fillStyle = 'rgba(116, 54, 24, 0.45)';
    bmCtx.fillRect(rand() * 256, 170 + rand() * 86, 6 + rand() * 18, 4 + rand() * 14);
  }

  const [rfMap, rfCtx] = makeCanvas(256, 64);
  rfCtx.fillStyle = '#FACC15';
  rfCtx.fillRect(0, 0, 256, 64);
  rfCtx.fillStyle = '#F8FAFC';
  rfCtx.fillRect(0, 20, 256, 24);
  for (let x = 0; x < 256; x += 16) {
    rfCtx.fillStyle = 'rgba(0,0,0,0.08)';
    rfCtx.fillRect(x, 0, 2, 64);
  }

  // Embossed Moroccan Cast-Iron Manhole Cover
  const [mhMap, mhCtx] = makeCanvas(256, 256);
  const [mhBump, mhbCtx] = makeCanvas(256, 256);
  mhCtx.fillStyle = '#3B3C40';
  mhCtx.fillRect(0, 0, 256, 256);
  mhbCtx.fillStyle = '#404040';
  mhbCtx.fillRect(0, 0, 256, 256);

  // Waffle tread grid
  for (let y = 16; y < 240; y += 16) {
    for (let x = 16; x < 240; x += 16) {
      if (Math.hypot(x - 128, y - 128) < 110) {
        mhCtx.fillStyle = '#4E5056';
        mhCtx.fillRect(x + 2, y + 2, 11, 11);
        mhbCtx.fillStyle = '#DCDCDC';
        mhbCtx.fillRect(x + 2, y + 2, 11, 11);
      }
    }
  }
  // Concentric rings + radial cast ribs
  for (const r of [118, 96, 62]) {
    mhCtx.strokeStyle = '#2B2C30';
    mhCtx.lineWidth = r === 118 ? 10 : 6;
    mhCtx.beginPath();
    mhCtx.arc(128, 128, r, 0, Math.PI * 2);
    mhCtx.stroke();

    mhbCtx.strokeStyle = '#EAEAEA';
    mhbCtx.lineWidth = 6;
    mhbCtx.beginPath();
    mhbCtx.arc(128, 128, r, 0, Math.PI * 2);
    mhbCtx.stroke();
  }
  // Rust patina pockets
  for (let i = 0; i < 42; i++) {
    mhCtx.fillStyle = 'rgba(105, 52, 24, 0.34)';
    mhCtx.beginPath();
    mhCtx.arc(24 + rand() * 208, 24 + rand() * 208, 4 + rand() * 14, 0, Math.PI * 2);
    mhCtx.fill();
  }
  // Central medallion text
  mhCtx.fillStyle = '#33353A';
  mhCtx.beginPath();
  mhCtx.arc(128, 128, 56, 0, Math.PI * 2);
  mhCtx.fill();
  mhCtx.fillStyle = '#B4AEA2';
  mhCtx.direction = 'rtl';
  mhCtx.textAlign = 'center';
  mhCtx.font = '900 18px Cairo, sans-serif';
  mhCtx.fillText('الماء والكهرباء', 128, 120);
  mhCtx.font = '800 16px Cairo, sans-serif';
  mhCtx.fillText('القنيطرة', 128, 146);

  // Damp brick/concrete manhole shaft interior darkening smoothly into abyss
  const [shMap, shCtx] = makeCanvas(256, 256);
  const [shBump, shbCtx] = makeCanvas(256, 256);
  const shg = shCtx.createRadialGradient(128, 128, 16, 128, 128, 128);
  shg.addColorStop(0.0, '#020204');
  shg.addColorStop(0.32, '#07080B');
  shg.addColorStop(0.68, '#282522');
  shg.addColorStop(1.0, '#4E473E');
  shCtx.fillStyle = shg;
  shCtx.fillRect(0, 0, 256, 256);
  shbCtx.fillStyle = '#707070';
  shbCtx.fillRect(0, 0, 256, 256);
  // Concentric brick rings descending toward center abyss
  for (const r of [118, 98, 78, 58]) {
    shCtx.strokeStyle = `rgba(12,10,8,${0.4 + (120 - r) * 0.005})`;
    shCtx.lineWidth = 3;
    shCtx.beginPath();
    shCtx.arc(128, 128, r, 0, Math.PI * 2);
    shCtx.stroke();
    shbCtx.strokeStyle = '#181818';
    shbCtx.lineWidth = 3;
    shbCtx.beginPath();
    shbCtx.arc(128, 128, r, 0, Math.PI * 2);
    shbCtx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    shCtx.strokeStyle = 'rgba(18,14,10,0.42)';
    shCtx.lineWidth = 2;
    shCtx.beginPath();
    shCtx.moveTo(128 + Math.cos(a) * 44, 128 + Math.sin(a) * 44);
    shCtx.lineTo(128 + Math.cos(a) * 126, 128 + Math.sin(a) * 126);
    shCtx.stroke();
  }
  // Faint iron ladder rungs on one rim side descending down
  shCtx.strokeStyle = '#524940';
  shCtx.lineWidth = 5;
  for (const r of [108, 86, 66]) {
    shCtx.beginPath();
    shCtx.arc(128, 128, r, -0.35, 0.35);
    shCtx.stroke();
  }

  // Scuffed safety orange PVC cone with dual reflective silver bands
  const [cnMap, cnCtx] = makeCanvas(128, 256);
  const cng = cnCtx.createLinearGradient(0, 0, 0, 256);
  cng.addColorStop(0, '#FB7121');
  cng.addColorStop(0.7, '#E04D0A');
  cng.addColorStop(1, '#7A3316');
  cnCtx.fillStyle = cng;
  cnCtx.fillRect(0, 0, 128, 256);
  // Dual reflective silver-white sleeves
  cnCtx.fillStyle = '#F2F4F7';
  cnCtx.fillRect(0, 74, 128, 36);
  cnCtx.fillRect(0, 138, 128, 34);
  for (let i = 0; i < 40; i++) {
    cnCtx.fillStyle = 'rgba(28,22,18,0.22)';
    cnCtx.fillRect(rand() * 128, 160 + rand() * 96, 4 + rand() * 14, 3 + rand() * 6);
  }

  // Weathered pine timber planks for pushcart & stall tables
  const [wpMap, wpCtx] = makeCanvas(512, 256);
  const [wpBump, wpbCtx] = makeCanvas(512, 256);
  wpCtx.fillStyle = '#8F6438';
  wpCtx.fillRect(0, 0, 512, 256);
  wpbCtx.fillStyle = '#909090';
  wpbCtx.fillRect(0, 0, 512, 256);
  for (let p = 0; p < 4; p++) {
    const py = p * 64;
    wpCtx.fillStyle = ['#9C6E3F', '#865A30', '#A67848', '#7C532B'][p];
    wpCtx.fillRect(0, py + 3, 512, 58);
    for (let gIdx = 0; gIdx < 28; gIdx++) {
      const gy = py + 5 + rand() * 54;
      wpCtx.strokeStyle = rand() > 0.5 ? 'rgba(54,32,14,0.24)' : 'rgba(232,192,138,0.18)';
      wpCtx.lineWidth = 1.4 + rand() * 1.6;
      wpCtx.beginPath();
      wpCtx.moveTo(0, gy);
      wpCtx.bezierCurveTo(170, gy + (rand() - 0.5) * 10, 340, gy + (rand() - 0.5) * 10, 512, gy);
      wpCtx.stroke();
      wpbCtx.strokeStyle = rand() > 0.5 ? '#B8B8B8' : '#686868';
      wpbCtx.lineWidth = 1.2;
      wpbCtx.beginPath();
      wpbCtx.moveTo(0, gy);
      wpbCtx.lineTo(512, gy);
      wpbCtx.stroke();
    }
    wpCtx.fillStyle = '#2B1B0D';
    wpCtx.fillRect(0, py, 512, 4);
    wpbCtx.fillStyle = '#1C1C1C';
    wpbCtx.fillRect(0, py, 512, 5);
  }

  // Striped weathered market canvas awnings
  const makeAwning = (stripeColor: string) => {
    const [aC, aCtx] = makeCanvas(256, 256);
    for (let x = 0; x < 256; x += 32) {
      aCtx.fillStyle = (x / 32) % 2 === 0 ? stripeColor : '#E8DFCC';
      aCtx.fillRect(x, 0, 32, 256);
    }
    // Woven fabric cross-hatch & sun-fade
    for (let y = 0; y < 256; y += 4) {
      aCtx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
      aCtx.fillRect(0, y, 256, 2);
    }
    const fade = aCtx.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(0, 'rgba(255,244,224,0.16)');
    fade.addColorStop(1, 'rgba(30,22,16,0.22)');
    aCtx.fillStyle = fade;
    aCtx.fillRect(0, 0, 256, 256);
    return finalize(aC, aniso, true, 1, 1, true);
  };

  // Produce textures (oranges, tomatoes, lemons, mint)
  const makeFruitTex = (c1: string, c2: string, speckle: string) => {
    const [fc, fCtx] = makeCanvas(128, 128);
    fCtx.fillStyle = c1;
    fCtx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 420; i++) {
      fCtx.fillStyle = rand() > 0.45 ? c2 : speckle;
      fCtx.beginPath();
      fCtx.arc(rand() * 128, rand() * 128, 1 + rand() * 2.5, 0, Math.PI * 2);
      fCtx.fill();
    }
    return finalize(fc, aniso, true, 1, 1, false);
  };

  // Woven burlap sack texture
  const [bpC, bpCtx] = makeCanvas(128, 128);
  bpCtx.fillStyle = '#B59B70';
  bpCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 6) {
    bpCtx.fillStyle = i % 12 === 0 ? 'rgba(65,48,26,0.22)' : 'rgba(235,212,170,0.18)';
    bpCtx.fillRect(i, 0, 3, 128);
    bpCtx.fillRect(0, i, 128, 3);
  }

  return {
    barricadeBoardMap: finalize(brMap, aniso, true, 1, 1, true),
    barricadeBoardBump: finalize(brBump, aniso, false, 1, 1, true),
    concreteJerseyMap: finalize(cjMap, aniso, true, 1, 1, false),
    concreteJerseyBump: finalize(cjBump, aniso, false, 1, 1, false),
    concreteJerseyRough: finalize(cjRough, aniso, false, 1, 1, false),
    bollardMetalMap: finalize(bmMap, aniso, true, 1, 1, false),
    bollardMetalBump: finalize(bmBump, aniso, false, 1, 1, false),
    bollardReflectorMap: finalize(rfMap, aniso, true, 1, 1, false),
    manholeLidMap: finalize(mhMap, aniso, true, 1, 1, true),
    manholeLidBump: finalize(mhBump, aniso, false, 1, 1, true),
    manholeShaftMap: finalize(shMap, aniso, true, 1, 1, true),
    manholeShaftBump: finalize(shBump, aniso, false, 1, 1, true),
    coneMap: finalize(cnMap, aniso, true, 1, 1, true),
    woodPlankMap: finalize(wpMap, aniso, true, 1, 1, false),
    woodPlankBump: finalize(wpBump, aniso, false, 1, 1, false),
    awningStripedMaps: [
      makeAwning('#165A3F'),
      makeAwning('#9B2320'),
      makeAwning('#1F4579'),
      makeAwning('#B16418'),
    ],
    fruitOrangeMap: makeFruitTex('#EA580C', '#F97316', '#9A3412'),
    fruitTomatoMap: makeFruitTex('#C41C1C', '#E11D48', '#7F1D1D'),
    fruitLemonMap: makeFruitTex('#EAB308', '#FACC15', '#A16207'),
    fruitMintMap: makeFruitTex('#166534', '#22C55E', '#14532D'),
    burlapMap: finalize(bpC, aniso, true, 1, 1, false),
  };
}

// ---------------------------------------------------------------------------
// 4. REALISTIC GLOSSY BLOOD SPLATTER PBR MAPS
// ---------------------------------------------------------------------------
function makeBloodMaps(aniso: number) {
  const rand = seedRand(777);
  const [cMap, ctx] = makeCanvas(256, 256);
  const [cBump, bCtx] = makeCanvas(256, 256);
  const [cRough, rCtx] = makeCanvas(256, 256);

  // Transparent background for clean organic decal alpha edge
  ctx.clearRect(0, 0, 256, 256);
  bCtx.fillStyle = '#000000';
  bCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#909090';
  rCtx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;

  // Draw irregular coagulated multi-lobed central splatter
  const drawBlob = (ox: number, oy: number, baseR: number, lobes: number, color: string, bCol: string, rCol: string) => {
    ctx.beginPath();
    bCtx.beginPath();
    rCtx.beginPath();
    const steps = lobes * 4;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * lobes + ox * 0.1) * 0.24 + Math.cos(a * (lobes + 2) + oy * 0.12) * 0.16;
      const r = baseR * wobble;
      const px = ox + Math.cos(a) * r;
      const py = oy + Math.sin(a) * r;
      if (i === 0) {
        ctx.moveTo(px, py);
        bCtx.moveTo(px, py);
        rCtx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
        bCtx.lineTo(px, py);
        rCtx.lineTo(px, py);
      }
    }
    ctx.closePath();
    bCtx.closePath();
    rCtx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    bCtx.fillStyle = bCol;
    bCtx.fill();
    rCtx.fillStyle = rCol;
    rCtx.fill();
  };

  // Outer arterial rim pool
  drawBlob(cx, cy, 62, 7, '#7A0614', '#A8A8A8', '#222222');
  // Thick deep venous center pool
  drawBlob(cx - 4, cy + 3, 44, 5, '#4A010A', '#EFEFEF', '#101010');
  // Wet bright crimson highlight edge
  drawBlob(cx + 8, cy - 6, 30, 6, '#A3081D', '#FFFFFF', '#0D0D0D');

  // Radiating splatter streaks & droplet beads
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 48 + rand() * 64;
    const bx = cx + Math.cos(a) * dist;
    const by = cy + Math.sin(a) * dist;
    const br = 3 + rand() * 11;
    const shade = rand() > 0.45 ? '#8C0718' : '#58020C';
    drawBlob(bx, by, br, 3 + Math.floor(rand() * 3), shade, '#C8C8C8', '#1C1C1C');

    // Thin connecting splash tail
    if (i % 2 === 0) {
      ctx.strokeStyle = 'rgba(130, 6, 20, 0.82)';
      ctx.lineWidth = 2 + rand() * 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }

  // Fine droplet mist
  for (let i = 0; i < 42; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 54 + rand() * 68;
    const mx = cx + Math.cos(a) * dist;
    const my = cy + Math.sin(a) * dist;
    const mr = 1.2 + rand() * 2.6;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(148, 8, 22, 0.88)' : 'rgba(65, 2, 10, 0.9)';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle wet specular crescent sheen baked onto upper-left meniscus
  const sheen = ctx.createRadialGradient(cx - 18, cy - 16, 4, cx - 10, cy - 10, 38);
  sheen.addColorStop(0, 'rgba(255, 160, 170, 0.55)');
  sheen.addColorStop(0.5, 'rgba(220, 30, 50, 0.16)');
  sheen.addColorStop(1, 'rgba(120, 0, 15, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx - 10, cy - 10, 38, 0, Math.PI * 2);
  ctx.fill();

  return {
    bloodPuddleMap: finalize(cMap, aniso, true, 1, 1, true),
    bloodPuddleBump: finalize(cBump, aniso, false, 1, 1, true),
    bloodPuddleRough: finalize(cRough, aniso, false, 1, 1, true),
  };
}

// ---------------------------------------------------------------------------
// 5. KENITRA DACIA LOGAN GRAND TAXI (from user photo: cream, black front bumper,
//    checkered sill strip, emblem, plate 3365 | ب | 59, yellow TAXI roof light)
// ---------------------------------------------------------------------------
function makeTaxiMaps(aniso: number) {
  // Authentic Moroccan plate matching photo: 3365 | ب | 59
  const [cPlate, pl] = makeCanvas(160, 40);
  pl.fillStyle = '#EAE6DC';
  pl.fillRect(0, 0, 160, 40);
  pl.strokeStyle = '#15171B';
  pl.lineWidth = 4;
  pl.strokeRect(2, 2, 156, 36);
  pl.strokeStyle = '#22252A';
  pl.lineWidth = 2;
  pl.beginPath();
  pl.moveTo(82, 4); pl.lineTo(82, 36);
  pl.moveTo(114, 4); pl.lineTo(114, 36);
  pl.stroke();
  pl.fillStyle = '#111419';
  pl.font = '900 18px monospace';
  pl.textAlign = 'center';
  pl.textBaseline = 'middle';
  pl.fillText('3365', 43, 21);
  pl.font = '900 19px Cairo, sans-serif';
  pl.fillText('ب', 98, 20);
  pl.font = '900 18px monospace';
  pl.fillText('59', 136, 21);

  // Yellow TAXI roof beacon sign
  const [cRoof, rf] = makeCanvas(128, 48);
  rf.fillStyle = '#F5B818';
  rf.fillRect(0, 0, 128, 48);
  rf.strokeStyle = '#1A1C20';
  rf.lineWidth = 4;
  rf.strokeRect(2, 2, 124, 44);
  rf.fillStyle = '#15171A';
  rf.font = '900 28px Cairo, sans-serif';
  rf.textAlign = 'center';
  rf.textBaseline = 'middle';
  rf.fillText('TAXI', 64, 25);

  // Side door panel decal (cream body, checkered taxi sill, front matte-black bumper wraparound, municipal crest, door handles)
  const [cSide, sd] = makeCanvas(512, 192);
  sd.fillStyle = '#ECE5D4';
  sd.fillRect(0, 0, 512, 192);

  // Subtle vertical body curvature shading
  const sideGrad = sd.createLinearGradient(0, 0, 0, 192);
  sideGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
  sideGrad.addColorStop(0.55, 'rgba(0,0,0,0.0)');
  sideGrad.addColorStop(1, 'rgba(70,62,48,0.18)');
  sd.fillStyle = sideGrad;
  sd.fillRect(0, 0, 512, 192);

  // Front wraparound matte dark-charcoal bumper guard (matches photo!)
  sd.fillStyle = '#242528';
  sd.beginPath();
  sd.moveTo(392, 192);
  sd.lineTo(392, 118);
  sd.quadraticCurveTo(418, 86, 464, 78);
  sd.lineTo(512, 74);
  sd.lineTo(512, 192);
  sd.closePath();
  sd.fill();

  // Iconic black & white checkered taxi sill strip along bottom rocker
  const sillY = 148;
  const sq = 16;
  for (let row = 0; row < 2; row++) {
    for (let x = 36; x < 392; x += sq) {
      const dark = ((Math.floor(x / sq) + row) % 2) === 0;
      sd.fillStyle = dark ? '#202124' : '#ECE5D4';
      sd.fillRect(x, sillY + row * 12, sq, 12);
    }
  }
  sd.fillStyle = '#1E1F22';
  sd.fillRect(0, sillY + 24, 512, 20);

  // Door seam lines
  sd.strokeStyle = 'rgba(40,38,34,0.52)';
  sd.lineWidth = 3;
  sd.beginPath();
  sd.moveTo(148, 8); sd.lineTo(148, 152);
  sd.moveTo(278, 8); sd.lineTo(278, 152);
  sd.moveTo(398, 12); sd.lineTo(398, 148);
  sd.stroke();

  // Sculpted matte-black door handles
  sd.fillStyle = '#1E2024';
  sd.fillRect(166, 38, 34, 12);
  sd.fillRect(296, 38, 34, 12);

  // Circular olive/gold Kenitra municipal taxi crest emblem on front door
  sd.strokeStyle = '#6E6B52';
  sd.lineWidth = 4;
  sd.beginPath();
  sd.arc(332, 92, 20, 0, Math.PI * 2);
  sd.stroke();
  sd.fillStyle = '#7A7656';
  sd.beginPath();
  sd.arc(332, 92, 13, 0, Math.PI * 2);
  sd.fill();
  sd.fillStyle = '#ECE5D4';
  sd.font = '900 10px monospace';
  sd.textAlign = 'center';
  sd.fillText('59', 332, 96);

  // Dacia Logan front fascia (cream upper edge, wide matte-black lower bumper, honeycomb grille, chrome shield, swept headlights, fog lamps)
  const [cFront, fr] = makeCanvas(256, 160);
  fr.fillStyle = '#ECE5D4';
  fr.fillRect(0, 0, 256, 160);

  // Wide dark-charcoal lower bumper matching the photo
  fr.fillStyle = '#242528';
  fr.fillRect(0, 62, 256, 98);
  fr.fillStyle = '#EAE3D2';
  fr.fillRect(0, 144, 256, 16);

  // Black Dacia honeycomb grille + dual chrome bars
  fr.fillStyle = '#17191C';
  fr.fillRect(58, 22, 140, 42);
  fr.fillStyle = '#D1D7DF';
  fr.fillRect(62, 30, 132, 4);
  fr.fillRect(62, 44, 132, 4);
  // Central Dacia chrome badge shield
  fr.fillStyle = '#DCE2E8';
  fr.beginPath();
  fr.moveTo(116, 22); fr.lineTo(140, 22); fr.lineTo(136, 54); fr.lineTo(128, 60); fr.lineTo(120, 54);
  fr.closePath();
  fr.fill();
  fr.fillStyle = '#1A1D22';
  fr.beginPath();
  fr.moveTo(121, 27); fr.lineTo(135, 27); fr.lineTo(132, 50); fr.lineTo(128, 54); fr.lineTo(124, 50);
  fr.closePath();
  fr.fill();

  // Angular swept-back projector headlights (left & right)
  for (const sx of [0, 1]) {
    fr.save();
    if (sx === 1) { fr.translate(256, 0); fr.scale(-1, 1); }
    fr.fillStyle = '#D8E1EC';
    fr.beginPath();
    fr.moveTo(10, 20); fr.lineTo(62, 24); fr.lineTo(58, 58); fr.lineTo(18, 54);
    fr.closePath();
    fr.fill();
    fr.strokeStyle = '#1F242C';
    fr.lineWidth = 3;
    fr.stroke();
    fr.fillStyle = '#FFFFFF';
    fr.beginPath();
    fr.ellipse(38, 39, 13, 9, 0, 0, Math.PI * 2);
    fr.fill();
    // Lower rectangular chrome-ringed fog light
    fr.fillStyle = '#111316';
    fr.fillRect(20, 108, 42, 22);
    fr.fillStyle = '#E5EDF5';
    fr.fillRect(26, 113, 30, 12);
    fr.restore();
  }

  // Lower black air intake mesh
  fr.fillStyle = '#121417';
  fr.fillRect(70, 112, 116, 26);
  fr.strokeStyle = '#2F3338';
  fr.lineWidth = 2;
  for (let gx = 78; gx < 186; gx += 12) {
    fr.beginPath(); fr.moveTo(gx, 112); fr.lineTo(gx, 138); fr.stroke();
  }

  // Baked license plate on front bumper
  fr.drawImage(cPlate, 82, 74, 92, 24);

  // Dacia Logan rear fascia
  const [cRear, rr] = makeCanvas(256, 160);
  rr.fillStyle = '#ECE5D4';
  rr.fillRect(0, 0, 256, 160);
  rr.fillStyle = '#242528';
  rr.fillRect(0, 96, 256, 64);
  for (const sx of [10, 200]) {
    rr.fillStyle = '#B91C1C';
    rr.fillRect(sx, 26, 46, 56);
    rr.fillStyle = '#E5E7EB';
    rr.fillRect(sx + 8, 52, 30, 12);
  }
  rr.fillStyle = '#1F2329';
  rr.font = '900 18px Cairo, sans-serif';
  rr.textAlign = 'center';
  rr.fillText('LOGAN • TAXI', 128, 38);
  rr.drawImage(cPlate, 82, 58, 92, 24);

  return {
    taxiSideMap: finalize(cSide, aniso, true, 1, 1, true),
    taxiFrontMap: finalize(cFront, aniso, true, 1, 1, true),
    taxiRearMap: finalize(cRear, aniso, true, 1, 1, true),
    taxiRoofSignMap: finalize(cRoof, aniso, true, 1, 1, true),
    taxiPlateMap: finalize(cPlate, aniso, true, 1, 1, true),
  };
}

export function createPropTextures(anisotropy: number): PropTextures {
  const a = Math.max(1, Math.min(2, anisotropy));
  const d = makeDumpsterMaps(a);
  const m = makeMotoMaps(a);
  const j = makeJumpObstacleMaps(a);
  const bl = makeBloodMaps(a);
  const tx = makeTaxiMaps(a);

  return {
    ...d,
    ...m,
    ...j,
    ...bl,
    ...tx,
    dispose() {
      const singles: THREE.CanvasTexture[] = [
        this.dumpsterBodyMap,
        this.dumpsterBodyBump,
        this.dumpsterBodyRough,
        this.dumpsterLidMap,
        this.dumpsterLidBump,
        this.trashBagMap,
        this.trashBagBump,
        this.cardboardMap,
        this.motoFairingRed,
        this.motoFairingTeal,
        this.motoSeatMap,
        this.motoSeatBump,
        this.tireTreadBump,
        this.engineFinsMap,
        this.engineFinsBump,
        this.crateWoodMap,
        this.crateWoodBump,
        this.headlightGlassMap,
        this.taillightLensMap,
        this.speedoMap,
        this.barricadeBoardMap,
        this.barricadeBoardBump,
        this.concreteJerseyMap,
        this.concreteJerseyBump,
        this.concreteJerseyRough,
        this.bollardMetalMap,
        this.bollardMetalBump,
        this.bollardReflectorMap,
        this.manholeLidMap,
        this.manholeLidBump,
        this.manholeShaftMap,
        this.manholeShaftBump,
        this.coneMap,
        this.woodPlankMap,
        this.woodPlankBump,
        this.fruitOrangeMap,
        this.fruitTomatoMap,
        this.fruitLemonMap,
        this.fruitMintMap,
        this.burlapMap,
        this.bloodPuddleMap,
        this.bloodPuddleBump,
        this.bloodPuddleRough,
        this.taxiSideMap,
        this.taxiFrontMap,
        this.taxiRearMap,
        this.taxiRoofSignMap,
        this.taxiPlateMap,
        ...this.awningStripedMaps,
      ];
      for (const tex of singles) tex.dispose();
    },
  };
}
