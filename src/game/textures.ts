import * as THREE from 'three';

/**
 * IRL-Weathered Kenitra Procedural CanvasTexture Library
 * Sun-faded paint, oil stains, grime streaks, authentic Foughal Kenitra buses,
 * real-world octagonal STOP/قف sign, and bilingual Arabic+French slide banners.
 * Automatically overridden when real image files are provided via manifest.json.
 */

import type { CoinDenomination } from './types';
import { createAllTrafficSignTextures } from './signs';

export interface GameTextures {
  asphalt: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  curb: THREE.CanvasTexture;
  stuccoPalettes: THREE.CanvasTexture[];
  shopSigns: THREE.CanvasTexture[];
  shopInteriors: THREE.CanvasTexture[];
  murals: THREE.CanvasTexture[];
  directionSign: THREE.CanvasTexture;
  pharmacyCross: THREE.CanvasTexture;
  busSide: THREE.CanvasTexture;
  busFront: THREE.CanvasTexture;
  busBack: THREE.CanvasTexture;
  busRoof: THREE.CanvasTexture;
  busNumber16: THREE.CanvasTexture;
  rampChevron: THREE.CanvasTexture;
  stopSign: THREE.CanvasTexture;
  trafficSigns: THREE.CanvasTexture[];
  barricade: THREE.CanvasTexture;
  overheadBanners: THREE.CanvasTexture[];
  coinFaces: Record<CoinDenomination, THREE.CanvasTexture>;
  contactShadow: THREE.CanvasTexture;
  skyGradient: THREE.CanvasTexture;
  alley: AlleyTextures;
  dispose: () => void;
}

export interface AlleyTextures {
  wallTerracottaMap: THREE.CanvasTexture;
  wallTerracottaBump: THREE.CanvasTexture;
  wallTerracottaRough: THREE.CanvasTexture;
  wallOchreMap: THREE.CanvasTexture;
  wallOchreBump: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  cobbleRough: THREE.CanvasTexture;
  cedarMap: THREE.CanvasTexture;
  cedarBump: THREE.CanvasTexture;
  crateMap: THREE.CanvasTexture;
  crateBump: THREE.CanvasTexture;
  zelligeMap: THREE.CanvasTexture;
  zelligeBump: THREE.CanvasTexture;
  doorMap: THREE.CanvasTexture;
  doorBump: THREE.CanvasTexture;
  pitMap: THREE.CanvasTexture;
  pitBump: THREE.CanvasTexture;
  wallGripMap: THREE.CanvasTexture;
  wallGripBump: THREE.CanvasTexture;
  clothMaps: THREE.CanvasTexture[];
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  options?: { repeatX?: number; repeatY?: number; isColor?: boolean; clamp?: boolean },
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (options?.isColor !== false) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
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
  tex.anisotropy = Math.max(1, Math.min(4, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

function makeAsphalt(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Sun-bleached Kenitra slate asphalt
  ctx.fillStyle = '#3C3B3A';
  ctx.fillRect(0, 0, 512, 512);

  // Older patched tar rectangles
  ctx.fillStyle = 'rgba(30, 29, 28, 0.34)';
  ctx.fillRect(58, 92, 84, 118);
  ctx.fillRect(352, 280, 96, 134);
  ctx.fillStyle = 'rgba(72, 68, 64, 0.22)';
  ctx.fillRect(212, 46, 86, 120);

  // Aggregate mineral grit noise (compact loop for fast boot)
  for (let i = 0; i < 6200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 42 + Math.floor(Math.random() * 54);
    ctx.fillStyle = `rgba(${v + 2}, ${v}, ${v - 2}, ${0.26 + Math.random() * 0.38})`;
    ctx.fillRect(x, y, Math.random() < 0.85 ? 1.5 : 2.5, 1.5);
  }

  // Worn tire polish tracks + center oil drip strip per lane
  for (const cx of [104, 256, 408]) {
    for (const off of [-26, 26]) {
      const grad = ctx.createLinearGradient(cx + off - 18, 0, cx + off + 18, 0);
      grad.addColorStop(0, 'rgba(14,13,12,0)');
      grad.addColorStop(0.5, 'rgba(14,13,12,0.38)');
      grad.addColorStop(1, 'rgba(14,13,12,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx + off - 18, 0, 36, 512);
    }
    const oil = ctx.createLinearGradient(cx - 10, 0, cx + 10, 0);
    oil.addColorStop(0, 'rgba(16,15,14,0)');
    oil.addColorStop(0.5, 'rgba(16,15,14,0.22)');
    oil.addColorStop(1, 'rgba(16,15,14,0)');
    ctx.fillStyle = oil;
    ctx.fillRect(cx - 10, 0, 20, 512);
  }

  // Tar-sealed cracks
  ctx.strokeStyle = 'rgba(18, 17, 16, 0.72)';
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 8; k++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 34;
      y += 16 + Math.random() * 24;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Atlantic coastal sand dust drifted against curbs
  const lDust = ctx.createLinearGradient(0, 0, 56, 0);
  lDust.addColorStop(0, 'rgba(196, 172, 138, 0.44)');
  lDust.addColorStop(1, 'rgba(196, 172, 138, 0)');
  ctx.fillStyle = lDust;
  ctx.fillRect(0, 0, 56, 512);

  const rDust = ctx.createLinearGradient(512, 0, 456, 0);
  rDust.addColorStop(0, 'rgba(196, 172, 138, 0.44)');
  rDust.addColorStop(1, 'rgba(196, 172, 138, 0)');
  ctx.fillStyle = rDust;
  ctx.fillRect(456, 0, 56, 512);

  // Sun-faded shoulder lines
  ctx.fillStyle = 'rgba(228, 222, 210, 0.65)';
  ctx.fillRect(14, 0, 8, 512);
  ctx.fillRect(490, 0, 8, 512);

  // Weathered dashed lane dividers
  ctx.fillStyle = 'rgba(235, 228, 212, 0.78)';
  for (const dx of [176, 326]) {
    for (let dy = 20; dy < 512; dy += 128) {
      ctx.fillRect(dx, dy, 9, 70);
      // Slight tire chip erosion
      ctx.fillStyle = 'rgba(60, 59, 58, 0.35)';
      ctx.fillRect(dx + 1, dy + 22, 4, 9);
      ctx.fillStyle = 'rgba(235, 228, 212, 0.78)';
    }
  }

  return finalizeTexture(c, anisotropy, { repeatX: 1, repeatY: 3 });
}

function makeSidewalkTile(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#C9BEAC';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle muted zellige border edge along curb side
  for (const bx of [0, 232]) {
    ctx.fillStyle = '#2B5B4A';
    ctx.fillRect(bx, 0, 24, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.save();
      ctx.translate(bx + 12, y + 16);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#DDD4C4' : '#963029';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
  }

  // Weathered concrete paver grid
  const step = 52;
  for (let y = 0; y < 256; y += step) {
    for (let x = 24; x < 232; x += step) {
      const shade = ((x + y) / step) % 2 === 0 ? '#CEC3B0' : '#BFB29E';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.strokeStyle = 'rgba(72, 62, 50, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  // Fine sidewalk dust & grit
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = `rgba(62, 54, 44, ${Math.random() * 0.14})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  return finalizeTexture(c, anisotropy, { repeatX: 1, repeatY: 8 });
}

function makeCurb(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  // Sun-faded real Moroccan red & cream painted curbs
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#9F2B26' : '#DDD5C7';
    ctx.fillRect(i * 64, 0, 64, 64);
    ctx.fillStyle = 'rgba(30,24,20,0.42)';
    ctx.fillRect(i * 64, 0, 2, 64);
  }

  // Paint chips exposing gray concrete underneath
  ctx.fillStyle = 'rgba(130, 124, 114, 0.55)';
  for (let i = 0; i < 24; i++) {
    ctx.fillRect(Math.random() * 256, Math.random() * 32, 6 + Math.random() * 10, 4 + Math.random() * 8);
  }

  // Bottom street grime gradient
  const dirt = ctx.createLinearGradient(0, 24, 0, 64);
  dirt.addColorStop(0, 'rgba(32,26,20,0)');
  dirt.addColorStop(1, 'rgba(32,26,20,0.58)');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, 24, 256, 40);

  return finalizeTexture(c, anisotropy, { repeatX: 12, repeatY: 1 });
}

function makeStuccoFacade(
  anisotropy: number,
  wallHex: string,
  trimHex: string,
  awningHex: string,
  shutterHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sun-faded plaster aging & vertical rain streaks
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,246,232,0.06)' : 'rgba(62,48,36,0.07)';
    ctx.fillRect(x, y, 10 + Math.random() * 16, 8 + Math.random() * 14);
  }

  // Cornice ledges + dark rainwater drip shadow underneath
  for (const fy of [0, 128, 256, 384]) {
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, fy, 512, 9);
    const drip = ctx.createLinearGradient(0, fy + 9, 0, fy + 26);
    drip.addColorStop(0, 'rgba(28,22,18,0.28)');
    drip.addColorStop(1, 'rgba(28,22,18,0)');
    ctx.fillStyle = drip;
    ctx.fillRect(0, fy + 9, 512, 17);
  }

  // Kenitra apartment windows & balconies
  for (let row = 0; row < 3; row++) {
    const baseY = row * 128 + 30;
    for (let col = 0; col < 4; col++) {
      const wx = col * 128 + 34;

      // Rain stain under sill
      const sillGrime = ctx.createLinearGradient(wx, baseY + 84, wx, baseY + 114);
      sillGrime.addColorStop(0, 'rgba(34,26,20,0.26)');
      sillGrime.addColorStop(1, 'rgba(34,26,20,0)');
      ctx.fillStyle = sillGrime;
      ctx.fillRect(wx - 2, baseY + 84, 64, 30);

      // Louvered wooden/aluminum shutters
      ctx.fillStyle = shutterHex;
      ctx.fillRect(wx - 11, baseY + 18, 12, 60);
      ctx.fillRect(wx + 59, baseY + 18, 12, 60);

      // Recessed window frame
      ctx.fillStyle = trimHex;
      ctx.fillRect(wx + 2, baseY + 12, 56, 68);

      // Realistic dark glass reflection
      ctx.fillStyle = (row + col) % 3 === 0 ? '#27292C' : '#1A242D';
      ctx.fillRect(wx + 7, baseY + 17, 46, 58);

      // Subtle sky reflection gradient
      const refl = ctx.createLinearGradient(wx + 7, baseY + 17, wx + 53, baseY + 75);
      refl.addColorStop(0, 'rgba(218, 224, 232, 0.24)');
      refl.addColorStop(0.45, 'rgba(180, 192, 204, 0.06)');
      refl.addColorStop(1, 'rgba(20, 20, 20, 0.25)');
      ctx.fillStyle = refl;
      ctx.fillRect(wx + 7, baseY + 17, 46, 58);

      // Mullions
      ctx.strokeStyle = trimHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx + 30, baseY + 17);
      ctx.lineTo(wx + 30, baseY + 75);
      ctx.moveTo(wx + 7, baseY + 46);
      ctx.lineTo(wx + 53, baseY + 46);
      ctx.stroke();

      // Wrought-iron balcony railing
      ctx.fillStyle = '#242529';
      ctx.fillRect(wx - 8, baseY + 64, 76, 4);
      for (let b = 0; b <= 72; b += 10) {
        ctx.fillRect(wx - 6 + b, baseY + 66, 2.5, 20);
      }
      ctx.fillRect(wx - 8, baseY + 86, 76, 4);
    }
  }

  // Ground floor storefronts
  for (const sx of [24, 272]) {
    ctx.fillStyle = '#211D1B';
    ctx.fillRect(sx, 418, 214, 94);
    const g = ctx.createLinearGradient(0, 418, 0, 512);
    g.addColorStop(0, 'rgba(195, 168, 128, 0.28)');
    g.addColorStop(1, 'rgba(26, 20, 18, 0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(sx + 8, 426, 198, 86);
    ctx.fillStyle = '#191615';
    ctx.fillRect(sx + 104, 426, 6, 86);
  }

  // Weathered canvas awning
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? awningHex : '#DFD8CA';
    ctx.fillRect(i * 32, 396, 32, 24);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 420, 512, 8);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeArabicSign(
  anisotropy: number,
  titleAr: string,
  subAr: string,
  bgHex: string,
  accentHex: string,
  badge?: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle sun-fade & dirt wash
  const fade = ctx.createLinearGradient(0, 0, 0, 128);
  fade.addColorStop(0, 'rgba(255,255,255,0.08)');
  fade.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  if (badge) {
    ctx.fillStyle = '#ECEAE4';
    ctx.fillRect(38, 30, 68, 68);
    ctx.fillStyle = '#146348';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 46px Cairo, sans-serif';
    ctx.fillText(badge, 72, 66);
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F2F0EB';
  ctx.font = '900 48px Cairo, Tajawal, sans-serif';
  ctx.fillText(titleAr, badge ? 286 : 256, 48);

  ctx.fillStyle = accentHex;
  ctx.font = '800 24px Tajawal, Cairo, sans-serif';
  ctx.fillText(subAr, badge ? 286 : 256, 94);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeMural(
  anisotropy: number,
  headlineAr: string,
  tagAr: string,
  bgHex: string,
  stripeHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 60, 256, 150);

  // Clean weathered poster grain
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 320, 256, 64);

  ctx.strokeStyle = '#1F2024';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 376);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4F1EA';
  ctx.font = '900 34px Cairo, sans-serif';
  ctx.fillText(headlineAr, 128, 142);
  ctx.fillStyle = accentHex;
  ctx.font = '800 24px Tajawal, sans-serif';
  ctx.fillText(tagAr, 128, 286);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeDirectionSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#15613E';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#EFECE4';
  ctx.lineWidth = 9;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#EFECE4';
  ctx.font = '900 38px Cairo, sans-serif';
  ctx.fillText('القنيطرة المركز  •  وسط المدينة', 474, 62);
  ctx.fillStyle = '#EAB308';
  ctx.font = '800 28px Tajawal, sans-serif';
  ctx.fillText('← الرباط   •   سيدي يحيى ↑', 474, 118);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D7E5DD';
  ctx.font = '800 20px Cairo, sans-serif';
  ctx.fillText('KÉNITRA CENTRE  •  RABAT', 28, 158);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makePharmacyCross(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F0EEEA';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 122, 122);
  ctx.fillStyle = '#146348';
  ctx.fillRect(46, 18, 36, 92);
  ctx.fillRect(18, 46, 92, 36);
  ctx.fillStyle = '#F0EEEA';
  ctx.beginPath();
  ctx.arc(64, 64, 15, 0, Math.PI * 2);
  ctx.fill();
  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeFoughalBusSide(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  // Photo-inspired modern Foughal Kenitra bus:
  // Deep royal blue (#243894) + golden amber-yellow (#F5AF14) + huge dark panoramic glass
  // Drawn with REAR on LEFT (x=0) and FRONT on RIGHT (x=1024).

  // 1. Base golden-yellow body & upper roofline band
  const yellowGrad = ctx.createLinearGradient(0, 0, 0, 384);
  yellowGrad.addColorStop(0, '#FFBF29');
  yellowGrad.addColorStop(0.55, '#F4AC14');
  yellowGrad.addColorStop(1, '#DD910E');
  ctx.fillStyle = yellowGrad;
  ctx.fillRect(0, 0, 1024, 384);

  // 2. Royal blue upper rear roof cap edge
  ctx.fillStyle = '#253999';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(255, 0);
  ctx.quadraticCurveTo(210, 14, 175, 44);
  ctx.lineTo(0, 44);
  ctx.closePath();
  ctx.fill();

  // Clean white accent pinstripe near rear roof corner (symmetric on mirrored flanks)
  ctx.fillStyle = 'rgba(240, 244, 255, 0.8)';
  ctx.fillRect(16, 20, 128, 4);

  // 3. Sweeping royal blue lower skirt wave (front wheel up to mid door + rear corner)
  const blueGrad = ctx.createLinearGradient(0, 220, 0, 384);
  blueGrad.addColorStop(0, '#2B42AA');
  blueGrad.addColorStop(0.55, '#22358E');
  blueGrad.addColorStop(1, '#19286E');
  ctx.fillStyle = blueGrad;

  // Front-to-mid iconic upward sweeping blue wave
  ctx.beginPath();
  ctx.moveTo(410, 384);
  ctx.lineTo(410, 310);
  ctx.bezierCurveTo(540, 290, 625, 225, 790, 225);
  ctx.lineTo(1024, 225);
  ctx.lineTo(1024, 384);
  ctx.closePath();
  ctx.fill();

  // Mid lower blue strip connecting toward rear arch
  ctx.fillStyle = '#203287';
  ctx.fillRect(268, 344, 152, 40);

  // Front lower nose blue bumper curve
  ctx.fillStyle = blueGrad;
  ctx.beginPath();
  ctx.moveTo(940, 200);
  ctx.quadraticCurveTo(960, 285, 1024, 290);
  ctx.lineTo(1024, 384);
  ctx.lineTo(920, 384);
  ctx.closePath();
  ctx.fill();

  // 4. Rear horizontal tapered speed-stripe graphic (orange/yellow stripes over blue)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 208, 178, 176);
  ctx.clip();
  ctx.fillStyle = '#22348A';
  ctx.fillRect(0, 208, 178, 176);
  for (let sy = 212; sy < 372; sy += 13) {
    const progress = (sy - 212) / 160;
    const len = 178 - progress * 76;
    ctx.fillStyle = sy % 26 === 0 ? '#FFBC24' : '#EC9A14';
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(len, sy + 2);
    ctx.lineTo(len - 10, sy + 8);
    ctx.lineTo(0, sy + 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 5. Huge seamless glossy dark panoramic glass window band
  const glassGrad = ctx.createLinearGradient(0, 40, 0, 228);
  glassGrad.addColorStop(0, '#0B121E');
  glassGrad.addColorStop(0.32, '#132033');
  glassGrad.addColorStop(0.68, '#0E1726');
  glassGrad.addColorStop(1, '#091019');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(962, 42);
  ctx.quadraticCurveTo(996, 44, 1004, 78);
  ctx.lineTo(1014, 212);
  ctx.lineTo(0, 216);
  ctx.closePath();
  ctx.fill();

  // Realistic sky & diagonal reflections across dark glass
  const skyRefl = ctx.createLinearGradient(0, 44, 0, 148);
  skyRefl.addColorStop(0, 'rgba(130, 178, 228, 0.24)');
  skyRefl.addColorStop(0.55, 'rgba(84, 126, 176, 0.08)');
  skyRefl.addColorStop(1, 'rgba(12, 18, 28, 0)');
  ctx.fillStyle = skyRefl;
  ctx.fillRect(0, 44, 994, 104);

  // Subtle angled reflection bands (like urban street reflection in photo)
  ctx.fillStyle = 'rgba(186, 212, 238, 0.14)';
  for (const rx of [90, 310, 560, 770]) {
    ctx.beginPath();
    ctx.moveTo(rx, 214);
    ctx.lineTo(rx + 68, 44);
    ctx.lineTo(rx + 106, 44);
    ctx.lineTo(rx + 38, 214);
    ctx.closePath();
    ctx.fill();
  }

  // Faint dark window pillar mullions inside the glass
  ctx.fillStyle = 'rgba(6, 9, 14, 0.85)';
  for (const mx of [186, 488, 636, 784]) {
    ctx.fillRect(mx, 44, 7, 172);
  }

  // 6. Mid-rear double folding black-framed door
  const drawDoor = (dx: number, dw: number, dy: number, dh: number, chevrons: boolean) => {
    ctx.fillStyle = '#11161F';
    ctx.fillRect(dx, dy, dw, dh);
    // Two tall dark glass leaf panes
    for (const off of [8, dw / 2 + 3]) {
      const pw = dw / 2 - 11;
      const g = ctx.createLinearGradient(dx + off, dy + 10, dx + off + pw, dy + dh - 14);
      g.addColorStop(0, '#1B2B40');
      g.addColorStop(0.5, '#0F1824');
      g.addColorStop(1, '#192638');
      ctx.fillStyle = g;
      ctx.fillRect(dx + off, dy + 10, pw, dh - 20);

      // Subtle yellow inner safety bars/chevrons on front door (matching photo!)
      if (chevrons) {
        ctx.strokeStyle = 'rgba(244, 196, 48, 0.82)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(dx + off + 4, dy + 150);
        ctx.lineTo(dx + off + pw - 4, dy + 225);
        ctx.moveTo(dx + off + pw - 4, dy + 185);
        ctx.lineTo(dx + off + 4, dy + 265);
        ctx.moveTo(dx + off + 4, dy + 240);
        ctx.lineTo(dx + off + pw - 4, dy + 310);
        ctx.stroke();
      }
    }
    // Door frame rubber border & center seam
    ctx.strokeStyle = '#07090D';
    ctx.lineWidth = 5;
    ctx.strokeRect(dx, dy, dw, dh);
    ctx.fillStyle = '#07090D';
    ctx.fillRect(dx + dw / 2 - 2, dy, 4, dh);
  };

  drawDoor(282, 114, 70, 294, false);
  drawDoor(842, 126, 62, 304, true);

  // 7. Side amber reflector marker lights along lower skirt
  for (const lx of [262, 434, 650, 818]) {
    ctx.fillStyle = '#F97316';
    ctx.fillRect(lx, 344, 18, 9);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx, 344, 18, 9);
  }

  // 8. Dark rubberized panel seams & subtle road spray grime along very bottom
  ctx.strokeStyle = 'rgba(10, 12, 18, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(410, 214);
  ctx.lineTo(410, 384);
  ctx.moveTo(640, 214);
  ctx.lineTo(640, 384);
  ctx.stroke();

  const grime = ctx.createLinearGradient(0, 342, 0, 384);
  grime.addColorStop(0, 'rgba(12, 14, 20, 0)');
  grime.addColorStop(1, 'rgba(12, 14, 20, 0.42)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 342, 1024, 42);

  // 9. Dark wheel arch cutouts aligned with 3D wheel positions
  ctx.fillStyle = '#0D0F14';
  ctx.beginPath();
  ctx.arc(198, 384, 74, Math.PI, 0);
  ctx.arc(734, 384, 74, Math.PI, 0);
  ctx.fill();

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeFoughalBusFront(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Royal blue base nose matching photo
  const blueGrad = ctx.createLinearGradient(0, 0, 0, 512);
  blueGrad.addColorStop(0, '#2B42AA');
  blueGrad.addColorStop(0.55, '#22358E');
  blueGrad.addColorStop(1, '#18266B');
  ctx.fillStyle = blueGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Sculpted golden-yellow upper brow cap
  ctx.fillStyle = '#F7B416';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 74);
  ctx.quadraticCurveTo(256, 36, 0, 74);
  ctx.closePath();
  ctx.fill();

  // Wide tall panoramic black-framed windshield (matching photo!)
  const glassGrad = ctx.createLinearGradient(0, 54, 0, 326);
  glassGrad.addColorStop(0, '#0D1726');
  glassGrad.addColorStop(0.45, '#233A59');
  glassGrad.addColorStop(0.75, '#162438');
  glassGrad.addColorStop(1, '#0C1420');
  ctx.fillStyle = '#0B0F17';
  ctx.beginPath();
  ctx.roundRect(18, 52, 476, 286, 28);
  ctx.fill();

  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.roundRect(28, 62, 456, 266, 22);
  ctx.fill();

  // LED amber destination board inside top of windshield — Bus Line 16
  ctx.fillStyle = '#090D12';
  ctx.fillRect(72, 72, 368, 52);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFBE2E';
  ctx.font = '900 30px Cairo, sans-serif';
  ctx.fillText('16 • القنيطرة - ساحة الإدارية', 256, 108);

  // Crisp angled sky reflection across windshield
  ctx.fillStyle = 'rgba(205, 228, 248, 0.2)';
  ctx.beginPath();
  ctx.moveTo(68, 328);
  ctx.lineTo(188, 128);
  ctx.lineTo(272, 128);
  ctx.lineTo(152, 328);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 210, 240, 0.1)';
  ctx.beginPath();
  ctx.moveTo(300, 328);
  ctx.lineTo(410, 128);
  ctx.lineTo(454, 128);
  ctx.lineTo(344, 328);
  ctx.closePath();
  ctx.fill();

  // Twin windshield wipers
  ctx.strokeStyle = '#090B0E';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(136, 320);
  ctx.lineTo(222, 244);
  ctx.moveTo(376, 320);
  ctx.lineTo(290, 244);
  ctx.stroke();

  // Iconic curved golden-yellow U-SMILE panel directly beneath the windshield!
  const smileGrad = ctx.createLinearGradient(0, 316, 0, 404);
  smileGrad.addColorStop(0, '#FFC42E');
  smileGrad.addColorStop(1, '#E59710');
  ctx.fillStyle = smileGrad;
  ctx.beginPath();
  ctx.moveTo(54, 336);
  ctx.quadraticCurveTo(256, 366, 458, 336);
  ctx.quadraticCurveTo(426, 398, 256, 412);
  ctx.quadraticCurveTo(86, 398, 54, 336);
  ctx.closePath();
  ctx.fill();

  // White sculpted teardrop dual headlights (matching photo!)
  const drawHeadlight = (flip: number) => {
    ctx.save();
    ctx.translate(flip > 0 ? 416 : 96, 416);
    ctx.scale(flip, 1);
    ctx.fillStyle = '#0E162B';
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 26, -0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2F6FC';
    ctx.beginPath();
    ctx.ellipse(0, 0, 50, 21, -0.34, 0, Math.PI * 2);
    ctx.fill();
    // Inner projector lenses
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(-14, 4, 11, 0, Math.PI * 2);
    ctx.arc(16, -5, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-16, 2, 5, 0, Math.PI * 2);
    ctx.arc(14, -7, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawHeadlight(-1);
  drawHeadlight(1);

  // Subtle dark lower bumper grille slit
  ctx.fillStyle = '#0E1630';
  ctx.beginPath();
  ctx.roundRect(166, 456, 180, 14, 6);
  ctx.fill();

  // Authentic Kenitra license plate (28)
  ctx.fillStyle = '#F2F0EC';
  ctx.fillRect(178, 418, 156, 32);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 3;
  ctx.strokeRect(178, 418, 156, 32);
  ctx.fillStyle = '#111827';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.font = '800 20px Cairo, monospace';
  ctx.fillText('24910 | ب | 28', 256, 442);

  // Lower dark bumper lip shadow
  ctx.fillStyle = '#101836';
  ctx.fillRect(0, 488, 512, 24);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeFoughalBusBack(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Royal blue base matching photo rear
  const blueGrad = ctx.createLinearGradient(0, 0, 0, 512);
  blueGrad.addColorStop(0, '#2B42AA');
  blueGrad.addColorStop(0.65, '#203287');
  blueGrad.addColorStop(1, '#15225E');
  ctx.fillStyle = blueGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Golden-yellow upper roof cap arch
  ctx.fillStyle = '#F5B014';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 72);
  ctx.quadraticCurveTo(256, 42, 0, 72);
  ctx.closePath();
  ctx.fill();

  // Horizontal tapered golden-orange speed stripes wrapping rear sides
  for (let sy = 258; sy < 350; sy += 16) {
    const w = 128 - (sy - 258) * 0.45;
    ctx.fillStyle = sy % 32 === 0 ? '#FFBC24' : '#E89612';
    ctx.fillRect(0, sy, w, 9);
    ctx.fillRect(512 - w, sy, w, 9);
  }

  // Dark panoramic rear glass window
  ctx.fillStyle = '#0B0F17';
  ctx.beginPath();
  ctx.roundRect(44, 86, 424, 152, 16);
  ctx.fill();
  const glassGrad = ctx.createLinearGradient(0, 96, 0, 228);
  glassGrad.addColorStop(0, '#1B2D47');
  glassGrad.addColorStop(1, '#0C1420');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.roundRect(52, 94, 408, 136, 12);
  ctx.fill();

  // Subtle Foughal Kenitra text + bold Line 16 badge on back
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 46px Cairo, sans-serif';
  ctx.fillText('فوغال  16', 256, 304);
  ctx.direction = 'ltr';
  ctx.fillStyle = '#FFBE2E';
  ctx.font = '800 22px Cairo, sans-serif';
  ctx.fillText('KÉNITRA  •  LIGNE 16', 256, 340);

  // Rear red/amber modern vertical taillight clusters
  for (const tx of [28, 434]) {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(tx, 346, 50, 98, 10);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(tx + 8, 356, 34, 42);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(tx + 8, 402, 34, 20);
    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(tx + 8, 425, 34, 12);
  }

  // Kenitra rear license plate
  ctx.fillStyle = '#F2F0EC';
  ctx.fillRect(178, 386, 156, 34);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 3;
  ctx.strokeRect(178, 386, 156, 34);
  ctx.fillStyle = '#111827';
  ctx.direction = 'rtl';
  ctx.font = '800 20px Cairo, monospace';
  ctx.fillText('24910 | ب | 28', 256, 411);

  // Dark bottom bumper lip
  ctx.fillStyle = '#0E1530';
  ctx.fillRect(0, 476, 512, 36);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeBusRoof(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Matching vibrant golden-yellow aerodynamic roof pod
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#E29810');
  g.addColorStop(0.25, '#FFBF29');
  g.addColorStop(0.5, '#FFCB47');
  g.addColorStop(0.75, '#FFBF29');
  g.addColorStop(1, '#E29810');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle dark-blue rear cap strip
  ctx.fillStyle = '#243894';
  ctx.fillRect(0, 456, 256, 56);

  // Panel seams & low-profile AC vent louvers
  ctx.strokeStyle = 'rgba(92, 58, 4, 0.25)';
  ctx.lineWidth = 3;
  for (let y = 76; y < 448; y += 92) {
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(242, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(30, 34, 42, 0.22)';
  ctx.beginPath();
  ctx.roundRect(70, 120, 116, 78, 12);
  ctx.roundRect(70, 286, 116, 78, 12);
  ctx.fill();

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeRampChevron(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#2B2B2E';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#D6A11E';
  ctx.lineWidth = 22;
  ctx.lineCap = 'square';
  for (let y = 76; y <= 250; y += 84) {
    ctx.beginPath();
    ctx.moveTo(38, y + 34);
    ctx.lineTo(128, y - 26);
    ctx.lineTo(218, y + 34);
    ctx.stroke();
  }
  ctx.fillStyle = '#9F2B26';
  ctx.fillRect(0, 0, 16, 256);
  ctx.fillRect(240, 0, 16, 256);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeBarricade(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#E6E1D6';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#B91C1C';
  for (let x = -128; x < 640; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x - 16, 128);
    ctx.lineTo(x - 64, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Grime edge
  ctx.fillStyle = 'rgba(28,24,20,0.22)';
  ctx.fillRect(0, 96, 512, 32);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, 512, 128);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

/**
 * Bilingual Arabic + French/Latin Overhead Slide-Under Banners
 * Authentic Moroccan street/transit signage style.
 */
function makeOverheadBanner(
  anisotropy: number,
  arLine: string,
  frLine: string,
  bgHex: string,
  stripeHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#F0EEEA';
  ctx.lineWidth = 9;
  ctx.strokeRect(9, 9, 494, 142);

  // Diagonal hazard stripe along bottom rim
  ctx.fillStyle = stripeHex;
  for (let x = 16; x < 496; x += 44) {
    ctx.fillRect(x, 124, 22, 16);
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F7F5F0';
  ctx.font = '900 44px Cairo, sans-serif';
  ctx.fillText(arLine, 256, 56);

  ctx.direction = 'ltr';
  ctx.fillStyle = stripeHex;
  ctx.font = '900 30px Cairo, sans-serif';
  ctx.fillText(frLine, 256, 102);

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeBusNumber16(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1E3184';
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 116, 18);
  ctx.fill();
  ctx.strokeStyle = '#FFBF29';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFCA3A';
  ctx.font = '900 84px Cairo, Arial, sans-serif';
  ctx.fillText('16', 128, 68);
  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeShopInterior(
  anisotropy: number,
  wallHex: string,
  shelfHex: string,
  accentHex: string,
  kind: 'cafe' | 'bakery' | 'pharmacy' | 'grocery',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  // Warm lit back wall
  const g = ctx.createLinearGradient(0, 0, 0, 192);
  g.addColorStop(0, '#FFF4DC');
  g.addColorStop(0.28, wallHex);
  g.addColorStop(1, '#3A2E25');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 192);

  // Subtle ceiling light strip
  ctx.fillStyle = '#FFFCE8';
  ctx.fillRect(36, 8, 184, 12);

  if (kind === 'cafe') {
    // Espresso bar chalkboard menu + warm wooden shelves
    ctx.fillStyle = '#1B1E1F';
    ctx.fillRect(30, 32, 110, 56);
    ctx.fillStyle = '#F3EAD8';
    ctx.fillRect(42, 46, 68, 5);
    ctx.fillRect(42, 58, 54, 5);
    ctx.fillRect(42, 70, 74, 5);
    // Cups & tea glasses shelf
    ctx.fillStyle = shelfHex;
    ctx.fillRect(154, 54, 82, 8);
    ctx.fillRect(154, 88, 82, 8);
    for (let x = 162; x < 230; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? '#E8E3D8' : accentHex;
      ctx.fillRect(x, 42, 9, 12);
      ctx.fillRect(x, 76, 9, 12);
    }
  } else if (kind === 'bakery') {
    // Tiered warm bread shelves
    for (const sy of [52, 88, 124]) {
      ctx.fillStyle = shelfHex;
      ctx.fillRect(20, sy, 216, 8);
      for (let x = 28; x < 224; x += 24) {
        ctx.fillStyle = (x + sy) % 48 === 0 ? '#D99B43' : '#B87228';
        ctx.beginPath();
        ctx.ellipse(x + 9, sy - 6, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === 'pharmacy') {
    // Bright white-teal medicine shelves + green cross
    ctx.fillStyle = '#EEF5F5';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#146348';
    ctx.fillRect(118, 22, 20, 46);
    ctx.fillRect(105, 35, 46, 20);
    for (const sy of [88, 120, 152]) {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(18, sy, 220, 6);
      for (let x = 26; x < 226; x += 18) {
        ctx.fillStyle = x % 36 === 0 ? '#0F766E' : '#38BDF8';
        ctx.fillRect(x, sy - 16, 12, 15);
      }
    }
  } else {
    // Grocery / Attara stacked goods & spice jars
    for (const sy of [52, 88, 124]) {
      ctx.fillStyle = shelfHex;
      ctx.fillRect(16, sy, 224, 7);
      const colors = ['#D97706', '#B91C1C', '#15803D', '#EAB308', '#1D4ED8'];
      for (let i = 0; i < 11; i++) {
        ctx.fillStyle = colors[(i + sy) % colors.length];
        ctx.fillRect(24 + i * 19, sy - 20, 14, 19);
      }
    }
  }

  return finalizeTexture(c, anisotropy, { clamp: true });
}

/** Draw simplified Moroccan Royal Coat of Arms emblem matching the coin photo */
function drawMoroccanArms(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;

  // Royal crown at top
  ctx.beginPath();
  ctx.arc(0, -34, 14, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-14, -36, 28, 6);
  ctx.beginPath();
  ctx.arc(0, -49, 4, 0, Math.PI * 2);
  ctx.fill();

  // Central shield with pentagram star
  ctx.beginPath();
  ctx.roundRect(-22, -22, 44, 42, 8);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const a2 = -Math.PI / 2 + (((i + 2) % 5) * Math.PI * 2) / 5;
    ctx.moveTo(Math.cos(a1) * 14, -2 + Math.sin(a1) * 14);
    ctx.lineTo(Math.cos(a2) * 14, -2 + Math.sin(a2) * 14);
  }
  ctx.stroke();

  // Flanking Atlas lions silhouettes
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.ellipse(34, -4, 11, 20, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(31, -24, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(28, 12, 8, 14);
    ctx.restore();
  }

  // Bottom scroll ribbon
  ctx.beginPath();
  ctx.moveTo(-36, 26);
  ctx.quadraticCurveTo(0, 38, 36, 26);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Real Moroccan Dirham Coins matching the attached photo (10, 5, 2, 1 DH ONLY — NO 1/2 DH!)
 */
function makeMoroccanCoin(anisotropy: number, value: CoinDenomination): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  if (value === 10) {
    // 10 DH: Brass/gold outer ring + silver inner disc
    const outer = ctx.createRadialGradient(90, 80, 24, 128, 128, 128);
    outer.addColorStop(0, '#E4CA7E');
    outer.addColorStop(0.65, '#BEA054');
    outer.addColorStop(1, '#8D7233');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();

    // Inner silver-cupronickel disc
    const inner = ctx.createRadialGradient(98, 92, 12, 128, 128, 86);
    inner.addColorStop(0, '#D4D8DC');
    inner.addColorStop(0.6, '#AEB3B8');
    inner.addColorStop(1, '#868B91');
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(128, 128, 86, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(72,62,36,0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rim inscriptions
    ctx.fillStyle = '#6A5627';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1995', 52, 68);
    ctx.fillText('1415', 204, 68);
    ctx.direction = 'rtl';
    ctx.font = '900 26px Cairo, sans-serif';
    ctx.fillText('عشرة دراهم', 128, 232);

    drawMoroccanArms(ctx, 128, 108, 0.92, '#5E6368');
    ctx.direction = 'ltr';
    ctx.fillStyle = '#4B5056';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillText('10', 128, 186);
  } else if (value === 5) {
    // 5 DH: Silver outer ring + brass/gold inner disc
    const outer = ctx.createRadialGradient(92, 82, 24, 128, 128, 128);
    outer.addColorStop(0, '#D0D5DB');
    outer.addColorStop(0.65, '#9AA2AA');
    outer.addColorStop(1, '#687078');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();

    // Inner brass disc
    const inner = ctx.createRadialGradient(100, 94, 10, 128, 128, 82);
    inner.addColorStop(0, '#E2CA88');
    inner.addColorStop(0.65, '#B89B5B');
    inner.addColorStop(1, '#826A38');
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(128, 128, 82, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(42,46,52,0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#E5E9EE';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1987', 52, 72);
    ctx.fillText('1407', 206, 72);
    ctx.direction = 'rtl';
    ctx.font = '900 24px Cairo, sans-serif';
    ctx.fillText('خمسة دراهم', 128, 232);

    drawMoroccanArms(ctx, 128, 110, 0.88, '#665228');
    ctx.direction = 'ltr';
    ctx.fillStyle = '#4A3A18';
    ctx.font = '900 48px Arial, sans-serif';
    ctx.fillText('5', 128, 186);
  } else if (value === 2) {
    // 2 DH: Silver-nickel solid dodecagonal-feel coin
    const metal = ctx.createRadialGradient(90, 82, 20, 128, 128, 128);
    metal.addColorStop(0, '#DCDFE3');
    metal.addColorStop(0.65, '#AFB4BA');
    metal.addColorStop(1, '#7D8288');
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(70,74,78,0.55)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.stroke();

    drawMoroccanArms(ctx, 128, 108, 1.0, '#5B6066');
    ctx.fillStyle = '#45494E';
    ctx.textAlign = 'center';
    ctx.font = '900 60px Arial, sans-serif';
    ctx.fillText('2', 128, 212);
    ctx.direction = 'rtl';
    ctx.font = '800 24px Cairo, sans-serif';
    ctx.save();
    ctx.translate(42, 132);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('درهمان', 0, 0);
    ctx.restore();
    ctx.direction = 'ltr';
    ctx.save();
    ctx.translate(214, 132);
    ctx.rotate(Math.PI / 2);
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('2002-1423', 0, 0);
    ctx.restore();
  } else {
    // 1 DH: Smaller classic round silver-nickel coin
    const metal = ctx.createRadialGradient(94, 86, 18, 128, 128, 128);
    metal.addColorStop(0, '#DCDEE2');
    metal.addColorStop(0.6, '#AEB2B6');
    metal.addColorStop(1, '#797E84');
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(62,66,70,0.6)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 116, 0, Math.PI * 2);
    ctx.stroke();

    drawMoroccanArms(ctx, 128, 108, 0.96, '#585D63');
    ctx.fillStyle = '#42464B';
    ctx.textAlign = 'center';
    ctx.font = '900 62px Arial, sans-serif';
    ctx.fillText('1', 128, 212);
    ctx.direction = 'rtl';
    ctx.font = '800 22px Cairo, sans-serif';
    ctx.fillText('درهم', 202, 168);
    ctx.fillText('واحد', 56, 168);
  }

  return finalizeTexture(c, anisotropy, { clamp: true });
}

function makeContactShadow(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18, 14, 10, 0.56)');
  grad.addColorStop(0.55, 'rgba(18, 14, 10, 0.24)');
  grad.addColorStop(1, 'rgba(18, 14, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeSkyGradient(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#2B6294');
  grad.addColorStop(0.36, '#6EA2C9');
  grad.addColorStop(0.58, '#E6CEAC');
  grad.addColorStop(0.74, '#DFC49A');
  grad.addColorStop(1.0, '#C7AB84');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeMedinaWallSet(
  anisotropy: number,
  seed: number,
  baseRgb: [number, number, number],
  brickRgb: [number, number, number],
  plinthRgb: [number, number, number],
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture } {
  const S = 512;
  const rng = makeSeededRng(seed);
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = S;
  cMap.height = cBump.height = cRough.height = S;
  const m = cMap.getContext('2d')!;
  const b = cBump.getContext('2d')!;
  const r = cRough.getContext('2d')!;

  const [br, bg, bb] = baseRgb;
  m.fillStyle = `rgb(${br},${bg},${bb})`;
  m.fillRect(0, 0, S, S);
  b.fillStyle = '#888888';
  b.fillRect(0, 0, S, S);
  r.fillStyle = '#dedede';
  r.fillRect(0, 0, S, S);

  // Subtle lime plaster mottling & trowel strokes (layered real tadelakt patina)
  for (let i = 0; i < 420; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 14 + rng() * 44;
    const d = (rng() - 0.5) * 30;
    const g = m.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, `rgba(${Math.max(0, Math.min(255, br + d))},${Math.max(0, Math.min(255, bg + d * 0.9))},${Math.max(0, Math.min(255, bb + d * 0.8))},0.22)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = g;
    m.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const bv = Math.floor(128 + d * 1.4);
    b.fillStyle = `rgba(${bv},${bv},${bv},0.16)`;
    b.beginPath();
    b.arc(x, y, rad * 0.65, 0, Math.PI * 2);
    b.fill();
  }

  // Exposed worn clay brick patches where old plaster flaked off
  const patches = [
    { x: 52 + rng() * 140, y: 120 + rng() * 180, w: 74 + rng() * 42, h: 52 + rng() * 34 },
    { x: 280 + rng() * 140, y: 240 + rng() * 150, w: 86 + rng() * 48, h: 64 + rng() * 34 },
    { x: 140 + rng() * 200, y: 345 + rng() * 65, w: 112 + rng() * 40, h: 48 + rng() * 26 },
  ];
  for (const p of patches) {
    m.save();
    b.save();
    m.beginPath();
    b.beginPath();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const rx = p.w * (0.42 + rng() * 0.16);
      const ry = p.h * (0.4 + rng() * 0.18);
      const px = p.x + Math.cos(a) * rx;
      const py = p.y + Math.sin(a) * ry;
      if (k === 0) { m.moveTo(px, py); b.moveTo(px, py); }
      else { m.lineTo(px, py); b.lineTo(px, py); }
    }
    m.closePath();
    b.closePath();
    m.clip();
    b.clip();
    // Recessed mortar bed
    m.fillStyle = `rgb(${Math.max(0, brickRgb[0] - 42)},${Math.max(0, brickRgb[1] - 36)},${Math.max(0, brickRgb[2] - 28)})`;
    m.fillRect(p.x - p.w, p.y - p.h, p.w * 2, p.h * 2);
    b.fillStyle = '#383838';
    b.fillRect(p.x - p.w, p.y - p.h, p.w * 2, p.h * 2);
    // Individual clay bricks
    const bw = 22;
    const bh = 11;
    for (let row = 0; row < 14; row++) {
      const oy = p.y - p.h + row * (bh + 3);
      const off = (row % 2) * (bw * 0.5);
      for (let col = -1; col < 10; col++) {
        const ox = p.x - p.w + off + col * (bw + 3);
        const tv = (rng() - 0.5) * 26;
        m.fillStyle = `rgb(${Math.max(0, Math.min(255, brickRgb[0] + tv))},${Math.max(0, Math.min(255, brickRgb[1] + tv * 0.7))},${Math.max(0, Math.min(255, brickRgb[2] + tv * 0.55))})`;
        m.fillRect(ox, oy, bw, bh);
        b.fillStyle = `rgb(${108 + Math.floor(rng() * 28)},${108 + Math.floor(rng() * 28)},${108 + Math.floor(rng() * 28)})`;
        b.fillRect(ox, oy, bw, bh);
      }
    }
    m.restore();
    b.restore();
    // Crisp flaking plaster shadow lip
    m.strokeStyle = 'rgba(42,26,16,0.48)';
    m.lineWidth = 2.4;
    m.strokeRect(p.x - 1, p.y - 1, 0, 0);
  }

  // Fine mineral grit & sand pores
  for (let i = 0; i < 4200; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const dark = rng() < 0.58;
    m.fillStyle = dark ? `rgba(54,34,20,${0.08 + rng() * 0.14})` : `rgba(255,244,226,${0.06 + rng() * 0.12})`;
    const sz = rng() < 0.8 ? 1.5 : 2.5;
    m.fillRect(x, y, sz, sz);
    b.fillStyle = dark ? 'rgba(60,60,60,0.22)' : 'rgba(190,190,190,0.18)';
    b.fillRect(x, y, sz, sz);
  }

  // Vertical rain & rooftop dust grime streaks
  for (let i = 0; i < 42; i++) {
    const x = rng() * S;
    const w = 3 + rng() * 14;
    const h = 90 + rng() * 240;
    const g = m.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(48,30,18,${0.12 + rng() * 0.16})`);
    g.addColorStop(1, 'rgba(48,30,18,0)');
    m.fillStyle = g;
    m.fillRect(x, 0, w, h);
  }

  // Hairline structural plaster cracks
  m.strokeStyle = 'rgba(48,28,16,0.52)';
  b.strokeStyle = 'rgba(28,28,28,0.85)';
  m.lineWidth = 1.2;
  b.lineWidth = 1.8;
  for (let k = 0; k < 6; k++) {
    let x = rng() * S;
    let y = rng() * (S * 0.72);
    m.beginPath(); b.beginPath();
    m.moveTo(x, y); b.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rng() - 0.5) * 26;
      y += 14 + rng() * 24;
      m.lineTo(x, y); b.lineTo(x, y);
    }
    m.stroke(); b.stroke();
  }

  // Lower limewash plinth & rising damp stain gradient
  const [pr, pg, pb] = plinthRgb;
  const plinthH = 112;
  m.fillStyle = `rgba(${pr},${pg},${pb},0.88)`;
  m.fillRect(0, S - plinthH, S, plinthH);
  // Subtle uneven painted brush line
  m.fillStyle = 'rgba(40,22,12,0.34)';
  m.fillRect(0, S - plinthH, S, 4);
  const damp = m.createLinearGradient(0, S - plinthH - 22, 0, S);
  damp.addColorStop(0, 'rgba(32,20,12,0)');
  damp.addColorStop(0.55, 'rgba(32,20,12,0.18)');
  damp.addColorStop(1, 'rgba(22,14,9,0.58)');
  m.fillStyle = damp;
  m.fillRect(0, S - plinthH - 22, S, plinthH + 22);

  // Damp glossy patches in roughness map near floor
  const rDamp = r.createLinearGradient(0, S - 120, 0, S);
  rDamp.addColorStop(0, 'rgba(225,225,225,0)');
  rDamp.addColorStop(1, 'rgba(130,130,130,0.85)');
  r.fillStyle = rDamp;
  r.fillRect(0, S - 120, S, 120);

  return {
    map: finalizeTexture(cMap, anisotropy, { repeatX: 1, repeatY: 1, isColor: true }),
    bump: finalizeTexture(cBump, anisotropy, { repeatX: 1, repeatY: 1, isColor: false }),
    rough: finalizeTexture(cRough, anisotropy, { repeatX: 1, repeatY: 1, isColor: false }),
  };
}

function makeCobbleFloorSet(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} {
  const S = 512;
  const rng = makeSeededRng(7331);
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = S;
  cMap.height = cBump.height = cRough.height = S;
  const m = cMap.getContext('2d')!;
  const b = cBump.getContext('2d')!;
  const r = cRough.getContext('2d')!;

  // Dark sandy mortar seams
  m.fillStyle = '#3d3024';
  m.fillRect(0, 0, S, S);
  b.fillStyle = '#181818';
  b.fillRect(0, 0, S, S);
  r.fillStyle = '#f2f2f2';
  r.fillRect(0, 0, S, S);

  // Staggered worn Moroccan sandstone & limestone cobblestones
  const rows = 16;
  const cols = 10;
  const rh = S / rows;
  const cw = S / cols;
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const wVar = cw * (0.82 + rng() * 0.14);
      const hVar = rh * (0.76 + rng() * 0.14);
      const x = col * cw + off + (cw - wVar) * 0.5 + (rng() - 0.5) * 3;
      const y = row * rh + (rh - hVar) * 0.5 + (rng() - 0.5) * 2;
      const tone = 110 + Math.floor(rng() * 48);
      const warm = Math.floor(rng() * 24);
      const baseR = tone + warm;
      const baseG = tone + Math.floor(warm * 0.65) - 6;
      const baseB = tone - 18 + Math.floor(rng() * 14);

      const drawRounded = (ctx: CanvasRenderingContext2D, rx: number, ry: number, rw: number, rh2: number, rad: number) => {
        ctx.beginPath();
        ctx.moveTo(rx + rad, ry);
        ctx.lineTo(rx + rw - rad, ry);
        ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
        ctx.lineTo(rx + rw, ry + rh2 - rad);
        ctx.quadraticCurveTo(rx + rw, ry + rh2, rx + rw - rad, ry + rh2);
        ctx.lineTo(rx + rad, ry + rh2);
        ctx.quadraticCurveTo(rx, ry + rh2, rx, ry + rh2 - rad);
        ctx.lineTo(rx, ry + rad);
        ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
        ctx.closePath();
      };

      const rad = 5 + rng() * 3;
      // Color stone with worn sunlit crown
      drawRounded(m, x, y, wVar, hVar, rad);
      const sg = m.createRadialGradient(x + wVar * 0.45, y + hVar * 0.4, 2, x + wVar * 0.5, y + hVar * 0.5, wVar * 0.65);
      sg.addColorStop(0, `rgb(${Math.min(255, baseR + 20)},${Math.min(255, baseG + 18)},${Math.min(255, baseB + 12)})`);
      sg.addColorStop(1, `rgb(${Math.max(0, baseR - 22)},${Math.max(0, baseG - 22)},${Math.max(0, baseB - 18)})`);
      m.fillStyle = sg;
      m.fill();

      // Height bump dome
      drawRounded(b, x, y, wVar, hVar, rad);
      const bg = b.createRadialGradient(x + wVar * 0.5, y + hVar * 0.5, 2, x + wVar * 0.5, y + hVar * 0.5, wVar * 0.68);
      const peak = 185 + Math.floor(rng() * 52);
      bg.addColorStop(0, `rgb(${peak},${peak},${peak})`);
      bg.addColorStop(0.78, `rgb(${peak - 55},${peak - 55},${peak - 55})`);
      bg.addColorStop(1, '#363636');
      b.fillStyle = bg;
      b.fill();

      // Worn stone crown slightly smoother than rough mortar
      drawRounded(r, x + 2, y + 2, wVar - 4, hVar - 4, rad * 0.7);
      const rv = 152 + Math.floor(rng() * 48);
      r.fillStyle = `rgb(${rv},${rv},${rv})`;
      r.fill();
    }
  }

  // Drifted windblown sand along alley edges (top & bottom in UV along alley width)
  const sandA = m.createLinearGradient(0, 0, 0, 74);
  sandA.addColorStop(0, 'rgba(182,148,104,0.52)');
  sandA.addColorStop(1, 'rgba(182,148,104,0)');
  m.fillStyle = sandA;
  m.fillRect(0, 0, S, 74);
  const sandB = m.createLinearGradient(0, S - 74, 0, S);
  sandB.addColorStop(0, 'rgba(182,148,104,0)');
  sandB.addColorStop(1, 'rgba(182,148,104,0.52)');
  m.fillStyle = sandB;
  m.fillRect(0, S - 74, S, 74);

  // Damp oil/foot-worn sheen puddle streak down center of alley
  const wet = r.createRadialGradient(S * 0.5, S * 0.5, 24, S * 0.5, S * 0.5, 210);
  wet.addColorStop(0, 'rgba(65,65,65,0.62)');
  wet.addColorStop(1, 'rgba(65,65,65,0)');
  r.fillStyle = wet;
  r.fillRect(0, 0, S, S);
  const wetTint = m.createRadialGradient(S * 0.5, S * 0.5, 18, S * 0.5, S * 0.5, 175);
  wetTint.addColorStop(0, 'rgba(26,18,12,0.28)');
  wetTint.addColorStop(1, 'rgba(26,18,12,0)');
  m.fillStyle = wetTint;
  m.fillRect(0, 0, S, S);

  return {
    map: finalizeTexture(cMap, anisotropy, { repeatX: 20, repeatY: 1, isColor: true }),
    bump: finalizeTexture(cBump, anisotropy, { repeatX: 20, repeatY: 1, isColor: false }),
    rough: finalizeTexture(cRough, anisotropy, { repeatX: 20, repeatY: 1, isColor: false }),
  };
}

function makeWoodSet(
  anisotropy: number,
  seed: number,
  baseHex: [number, number, number],
  planks: number,
  bracedCrate: boolean,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const S = 256;
  const rng = makeSeededRng(seed);
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cBump.width = S;
  cMap.height = cBump.height = S;
  const m = cMap.getContext('2d')!;
  const b = cBump.getContext('2d')!;
  const [cr, cg, cb] = baseHex;
  m.fillStyle = `rgb(${cr},${cg},${cb})`;
  m.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);

  const ph = S / planks;
  for (let p = 0; p < planks; p++) {
    const py = p * ph;
    const tone = (rng() - 0.5) * 26;
    m.fillStyle = `rgb(${Math.max(0, Math.min(255, cr + tone))},${Math.max(0, Math.min(255, cg + tone * 0.8))},${Math.max(0, Math.min(255, cb + tone * 0.65))})`;
    m.fillRect(0, py, S, ph);
    // Fine wood grain fibers
    for (let g = 0; g < 36; g++) {
      const gy = py + rng() * ph;
      m.strokeStyle = rng() < 0.5 ? `rgba(26,14,6,${0.12 + rng() * 0.18})` : `rgba(218,178,132,${0.08 + rng() * 0.12})`;
      m.lineWidth = 0.8 + rng() * 1.4;
      m.beginPath();
      m.moveTo(0, gy);
      m.bezierCurveTo(S * 0.33, gy + (rng() - 0.5) * 5, S * 0.66, gy + (rng() - 0.5) * 5, S, gy + (rng() - 0.5) * 3);
      m.stroke();
      b.strokeStyle = 'rgba(42,42,42,0.22)';
      b.lineWidth = 1;
      b.beginPath();
      b.moveTo(0, gy);
      b.lineTo(S, gy);
      b.stroke();
    }
    // Deep plank seam
    m.fillStyle = 'rgba(20,10,4,0.82)';
    m.fillRect(0, py, S, 2.5);
    b.fillStyle = '#181818';
    b.fillRect(0, py, S, 3);
    // Iron nail heads on plank ends
    for (const nx of [12, S - 12]) {
      m.fillStyle = '#241e1c';
      m.beginPath(); m.arc(nx, py + ph * 0.32, 2.4, 0, Math.PI * 2); m.fill();
      m.beginPath(); m.arc(nx, py + ph * 0.68, 2.4, 0, Math.PI * 2); m.fill();
    }
  }

  if (bracedCrate) {
    // Diagonal crate brace + frame boards
    m.strokeStyle = `rgb(${Math.max(0, cr - 18)},${Math.max(0, cg - 14)},${Math.max(0, cb - 10)})`;
    m.lineWidth = 22;
    m.strokeRect(11, 11, S - 22, S - 22);
    m.beginPath(); m.moveTo(18, 18); m.lineTo(S - 18, S - 18); m.stroke();
    m.strokeStyle = 'rgba(24,12,4,0.55)';
    m.lineWidth = 2;
    m.strokeRect(22, 22, S - 44, S - 44);
    b.strokeStyle = '#d4d4d4';
    b.lineWidth = 20;
    b.strokeRect(11, 11, S - 22, S - 22);
    b.beginPath(); b.moveTo(18, 18); b.lineTo(S - 18, S - 18); b.stroke();
  }

  return {
    map: finalizeTexture(cMap, anisotropy, { repeatX: 1, repeatY: 1, isColor: true }),
    bump: finalizeTexture(cBump, anisotropy, { repeatX: 1, repeatY: 1, isColor: false }),
  };
}

function makeZelligeTrimSet(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const S = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cBump.width = S;
  cMap.height = cBump.height = S;
  const m = cMap.getContext('2d')!;
  const b = cBump.getContext('2d')!;

  m.fillStyle = '#ddd3be';
  m.fillRect(0, 0, S, S);
  b.fillStyle = '#606060';
  b.fillRect(0, 0, S, S);

  const cell = 64;
  const palette = ['#0f5e47', '#1c446c', '#b66c22', '#8f2920'];
  for (let y = 0; y < S; y += cell) {
    for (let x = 0; x < S; x += cell) {
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      const col = palette[((x / cell) + (y / cell)) % palette.length];
      // Outer diamond tile
      m.save(); m.translate(cx, cy); m.rotate(Math.PI / 4);
      m.fillStyle = col; m.fillRect(-20, -20, 40, 40);
      m.strokeStyle = '#3b2d22'; m.lineWidth = 2; m.strokeRect(-20, -20, 40, 40);
      m.restore();
      // Inner 8-point Moroccan star
      m.fillStyle = '#ebe1cc';
      m.fillRect(cx - 10, cy - 10, 20, 20);
      m.save(); m.translate(cx, cy); m.rotate(Math.PI / 4);
      m.fillStyle = '#ebe1cc'; m.fillRect(-10, -10, 20, 20);
      m.fillStyle = '#1b1a1d'; m.fillRect(-4, -4, 8, 8);
      m.restore();

      b.save(); b.translate(cx, cy); b.rotate(Math.PI / 4);
      b.fillStyle = '#dadada'; b.fillRect(-19, -19, 38, 38);
      b.restore();
      b.fillStyle = '#efefef'; b.fillRect(cx - 9, cy - 9, 18, 18);
    }
  }
  // Subtle aged dust film over tiles
  m.fillStyle = 'rgba(130, 102, 72, 0.14)';
  m.fillRect(0, 0, S, S);

  return {
    map: finalizeTexture(cMap, anisotropy, { repeatX: 2, repeatY: 1, isColor: true }),
    bump: finalizeTexture(cBump, anisotropy, { repeatX: 2, repeatY: 1, isColor: false }),
  };
}

function makeMedinaDoorSet(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const S = 256;
  const rng = makeSeededRng(4119);
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cBump.width = S;
  cMap.height = cBump.height = S;
  const m = cMap.getContext('2d')!;
  const b = cBump.getContext('2d')!;

  m.fillStyle = '#2d4e5a'; // Classic faded Moroccan teal-blue painted cedar door
  m.fillRect(0, 0, S, S);
  b.fillStyle = '#909090';
  b.fillRect(0, 0, S, S);

  for (let p = 0; p < 6; p++) {
    const px = p * (S / 6);
    m.fillStyle = `rgba(0,0,0,${0.05 + rng() * 0.08})`;
    m.fillRect(px, 0, 2, S);
    b.fillStyle = '#383838';
    b.fillRect(px, 0, 3, S);
  }
  // Recessed panels
  for (const py of [28, 140]) {
    m.strokeStyle = 'rgba(16,28,34,0.7)';
    m.lineWidth = 4;
    m.strokeRect(24, py, S - 48, 86);
    b.strokeStyle = '#303030';
    b.lineWidth = 6;
    b.strokeRect(24, py, S - 48, 86);
  }
  // Hammered brass studs & ring knocker
  m.fillStyle = '#c89b44';
  b.fillStyle = '#ffffff';
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const sx = 34 + col * 47;
      const sy = 22 + row * 52;
      m.beginPath(); m.arc(sx, sy, 3.2, 0, Math.PI * 2); m.fill();
      b.beginPath(); b.arc(sx, sy, 3.4, 0, Math.PI * 2); b.fill();
    }
  }
  m.strokeStyle = '#d4a64a';
  m.lineWidth = 5;
  m.beginPath(); m.arc(S / 2, 128, 14, 0, Math.PI * 2); m.stroke();
  // Bottom weathered dust
  const g = m.createLinearGradient(0, S - 64, 0, S);
  g.addColorStop(0, 'rgba(64,46,32,0)');
  g.addColorStop(1, 'rgba(64,46,32,0.55)');
  m.fillStyle = g;
  m.fillRect(0, S - 64, S, 64);

  return {
    map: finalizeTexture(cMap, anisotropy, { repeatX: 1, repeatY: 1, isColor: true }),
    bump: finalizeTexture(cBump, anisotropy, { repeatX: 1, repeatY: 1, isColor: false }),
  };
}

function makePitCisternSet(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const S = 256;
  const rng = makeSeededRng(9901);
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cBump.width = S;
  cMap.height = cBump.height = S;
  const m = cMap.getContext('2d')!;
  const b = cBump.getContext('2d')!;

  // Broken sandstone outer edge fading into deep black sewer/cistern void
  m.fillStyle = '#5c4b3b';
  m.fillRect(0, 0, S, S);
  b.fillStyle = '#b4b4b4';
  b.fillRect(0, 0, S, S);

  // Jagged fractured hole center
  m.beginPath();
  b.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const rad = 86 + rng() * 24;
    const px = S / 2 + Math.cos(a) * rad * 1.15;
    const py = S / 2 + Math.sin(a) * rad * 0.92;
    if (i === 0) { m.moveTo(px, py); b.moveTo(px, py); }
    else { m.lineTo(px, py); b.lineTo(px, py); }
  }
  m.closePath(); b.closePath();
  const holeG = m.createRadialGradient(S / 2, S / 2, 16, S / 2, S / 2, 118);
  holeG.addColorStop(0, '#040406');
  holeG.addColorStop(0.75, '#0c090a');
  holeG.addColorStop(1, '#2a2018');
  m.fillStyle = holeG;
  m.fill();
  b.fillStyle = '#080808';
  b.fill();

  // Rusted exposed iron rebar stubs over the rim
  m.strokeStyle = '#5a2d1b';
  m.lineWidth = 4;
  for (const ry of [84, 134, 174]) {
    m.beginPath(); m.moveTo(22, ry); m.lineTo(68 + rng() * 24, ry + (rng() - 0.5) * 8); m.stroke();
    m.beginPath(); m.moveTo(S - 22, ry); m.lineTo(S - 68 - rng() * 24, ry + (rng() - 0.5) * 8); m.stroke();
  }
  // Caution hazard stripe chunks along front & rear rim
  m.fillStyle = '#d99e1a';
  for (let x = 8; x < S - 8; x += 32) {
    m.fillRect(x, 4, 16, 10);
    m.fillRect(x, S - 14, 16, 10);
  }

  return {
    map: finalizeTexture(cMap, anisotropy, { repeatX: 1, repeatY: 1, isColor: true, clamp: true }),
    bump: finalizeTexture(cBump, anisotropy, { repeatX: 1, repeatY: 1, isColor: false, clamp: true }),
  };
}

function makeWallGripSet(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const S = 256;
  const rng = makeSeededRng(5521);
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cBump.width = S;
  cMap.height = cBump.height = S;
  const m = cMap.getContext('2d')!;
  const b = cBump.getContext('2d')!;

  // Dark weathered plank scaffolding grip wall with bold painted chevrons & shoe scuffs
  m.fillStyle = '#2d3b46';
  m.fillRect(0, 0, S, S);
  b.fillStyle = '#707070';
  b.fillRect(0, 0, S, S);

  for (let p = 0; p < 8; p++) {
    const py = p * (S / 8);
    m.fillStyle = `rgba(0,0,0,${0.08 + rng() * 0.1})`;
    m.fillRect(0, py, S, 3);
    b.fillStyle = '#242424';
    b.fillRect(0, py, S, 4);
  }
  // Painted weathered cyan/amber directional parkour chevrons
  m.strokeStyle = '#38d8f0';
  m.lineWidth = 14;
  for (const cx of [54, 128, 202]) {
    m.beginPath();
    m.moveTo(cx - 22, 68);
    m.lineTo(cx + 22, 128);
    m.lineTo(cx - 22, 188);
    m.stroke();
  }
  // Chalky shoe scuff marks across planks
  for (let i = 0; i < 42; i++) {
    m.fillStyle = `rgba(225,215,195,${0.08 + rng() * 0.14})`;
    m.fillRect(rng() * S, 60 + rng() * 140, 12 + rng() * 24, 3 + rng() * 4);
  }

  return {
    map: finalizeTexture(cMap, anisotropy, { repeatX: 1, repeatY: 1, isColor: true }),
    bump: finalizeTexture(cBump, anisotropy, { repeatX: 1, repeatY: 1, isColor: false }),
  };
}

function makeWovenCloth(anisotropy: number, hex: [number, number, number], seed: number): THREE.CanvasTexture {
  const S = 128;
  const rng = makeSeededRng(seed);
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  const [r, g, b] = hex;
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, S, S);
  // Subtle drape fold lighting
  for (let x = 0; x < S; x++) {
    const fold = Math.sin((x / S) * Math.PI * 6) * 18;
    ctx.fillStyle = fold >= 0 ? `rgba(255,248,236,${fold / 190})` : `rgba(24,14,10,${-fold / 160})`;
    ctx.fillRect(x, 0, 1, S);
  }
  // Fine linen weave crosshatch
  ctx.fillStyle = 'rgba(255,250,240,0.06)';
  for (let i = 0; i < S; i += 4) {
    ctx.fillRect(i, 0, 1, S);
    ctx.fillRect(0, i, S, 1);
  }
  // Sun-faded worn bottom hem
  const fade = ctx.createLinearGradient(0, S - 28, 0, S);
  fade.addColorStop(0, 'rgba(235,220,196,0)');
  fade.addColorStop(1, `rgba(235,220,196,${0.18 + rng() * 0.1})`);
  ctx.fillStyle = fade;
  ctx.fillRect(0, S - 28, S, 28);

  return finalizeTexture(c, anisotropy, { repeatX: 1, repeatY: 1, isColor: true, clamp: true });
}

function createAlleyTextures(anisotropy: number): AlleyTextures {
  const terra = makeMedinaWallSet(anisotropy, 1301, [186, 114, 78], [148, 72, 48], [116, 62, 40]);
  const ochre = makeMedinaWallSet(anisotropy, 2407, [212, 182, 138], [156, 94, 58], [134, 96, 62]);
  const cobble = makeCobbleFloorSet(anisotropy);
  const cedar = makeWoodSet(anisotropy, 3109, [92, 56, 32], 5, false);
  const crate = makeWoodSet(anisotropy, 4401, [142, 92, 48], 6, true);
  const zellige = makeZelligeTrimSet(anisotropy);
  const door = makeMedinaDoorSet(anisotropy);
  const pit = makePitCisternSet(anisotropy);
  const wallGrip = makeWallGripSet(anisotropy);
  const clothMaps = [
    makeWovenCloth(anisotropy, [168, 48, 44], 601),
    makeWovenCloth(anisotropy, [38, 88, 132], 602),
    makeWovenCloth(anisotropy, [202, 152, 48], 603),
    makeWovenCloth(anisotropy, [224, 212, 190], 604),
  ];

  return {
    wallTerracottaMap: terra.map,
    wallTerracottaBump: terra.bump,
    wallTerracottaRough: terra.rough,
    wallOchreMap: ochre.map,
    wallOchreBump: ochre.bump,
    cobbleMap: cobble.map,
    cobbleBump: cobble.bump,
    cobbleRough: cobble.rough,
    cedarMap: cedar.map,
    cedarBump: cedar.bump,
    crateMap: crate.map,
    crateBump: crate.bump,
    zelligeMap: zellige.map,
    zelligeBump: zellige.bump,
    doorMap: door.map,
    doorBump: door.bump,
    pitMap: pit.map,
    pitBump: pit.bump,
    wallGripMap: wallGrip.map,
    wallGripBump: wallGrip.bump,
    clothMaps,
    dispose() {
      const list: THREE.CanvasTexture[] = [
        terra.map, terra.bump, terra.rough,
        ochre.map, ochre.bump,
        cobble.map, cobble.bump, cobble.rough,
        cedar.map, cedar.bump,
        crate.map, crate.bump,
        zellige.map, zellige.bump,
        door.map, door.bump,
        pit.map, pit.bump,
        wallGrip.map, wallGrip.bump,
        ...clothMaps,
      ];
      for (const t of list) t.dispose();
    },
  };
}

export function createGameTextures(maxAnisotropy: number): GameTextures {
  const a = Math.max(1, Math.min(4, maxAnisotropy));

  // Realistic sun-faded Kenitra building stucco palettes
  const stuccoPalettes = [
    makeStuccoFacade(a, '#C78566', '#E5D8C5', '#1B5E43', '#2F4842'),
    makeStuccoFacade(a, '#D3B07A', '#ECE3D3', '#8C2A24', '#374151'),
    makeStuccoFacade(a, '#D8C7AE', '#EFE9DF', '#1E4068', '#2C5242'),
    makeStuccoFacade(a, '#B8755C', '#E2D4C0', '#9A5A1A', '#2B2E36'),
  ];

  // Authentic Kenitra street & shop signage (Bus line updated to 16!)
  const shopSigns = [
    makeArabicSign(a, 'مقهى القنيطرة', 'شاي بالنعناع • قهوة', '#14533C', '#EAB308'),
    makeArabicSign(a, 'مخبزة المعمورة', 'خبز وحلويات مغربية', '#7F1D1D', '#E8D6B0'),
    makeArabicSign(a, 'صيدلية الأمل', 'خدمة الليل والنهار', '#115E59', '#F0EEEA', '+'),
    makeArabicSign(a, 'حافلة فوغال', 'خط 16 • ساحة الإدارية', '#1E3184', '#FFBF29'),
    makeArabicSign(a, 'عطارة الغرب', 'توابل وأعشاب طبيعية', '#6E351A', '#E5BA48'),
    makeArabicSign(a, 'سوق المدينة', 'خضر • فواكه • تجارة', '#1E3A5F', '#E8D6B0'),
    makeArabicSign(a, 'مطعم سبو', 'طاجين • سمك • مشاوي', '#78350F', '#F0EEEA'),
    makeArabicSign(a, 'مكتبة النهضة', 'كتب • قرطاسية • صحف', '#27272A', '#34D399'),
  ];

  const shopInteriors = [
    makeShopInterior(a, '#C4A882', '#6E472B', '#B91C1C', 'cafe'),
    makeShopInterior(a, '#D7BA92', '#8B5A2B', '#EAB308', 'bakery'),
    makeShopInterior(a, '#E2ECEC', '#CBD5E1', '#0F766E', 'pharmacy'),
    makeShopInterior(a, '#C99F6D', '#6D4325', '#15803D', 'grocery'),
  ];

  const murals = [
    makeMural(a, 'القنيطرة', 'شارع محمد الخامس', '#1E293B', '#9F2B26', '#EAB308'),
    makeMural(a, 'موقف فوغال', 'حافلات المدينة • خط 16', '#1E3184', '#F5AF14', '#FFFFFF'),
    makeMural(a, 'احترم الممر', 'سلامتكم أولوية', '#27272A', '#B91C1C', '#F0EEEA'),
  ];

  // Bilingual Arabic + French/Latin overhead slide-under transit banners
  const overheadBanners = [
    makeOverheadBanner(a, 'ارتفاع أقصى 2.5 م', 'HAUTEUR MAX 2.5M', '#A61C1C', '#EAB308'),
    makeOverheadBanner(a, 'ممر الحافلات', 'BUS FOUGHAL 16 / VOIE BUS', '#1E3184', '#FFBF29'),
  ];

  // All 30 authentic Morocco traffic signs
  const trafficSigns = createAllTrafficSignTextures(a);

  const coinFaces: Record<CoinDenomination, THREE.CanvasTexture> = {
    1: makeMoroccanCoin(a, 1),
    2: makeMoroccanCoin(a, 2),
    5: makeMoroccanCoin(a, 5),
    10: makeMoroccanCoin(a, 10),
  };

  const all: GameTextures = {
    asphalt: makeAsphalt(a),
    sidewalkTile: makeSidewalkTile(a),
    curb: makeCurb(a),
    stuccoPalettes,
    shopSigns,
    shopInteriors,
    murals,
    directionSign: makeDirectionSign(a),
    pharmacyCross: makePharmacyCross(a),
    busSide: makeFoughalBusSide(a),
    busFront: makeFoughalBusFront(a),
    busBack: makeFoughalBusBack(a),
    busRoof: makeBusRoof(a),
    busNumber16: makeBusNumber16(a),
    rampChevron: makeRampChevron(a),
    stopSign: trafficSigns[9], // #10 is the exact Stop octagon sign!
    trafficSigns,
    barricade: makeBarricade(a),
    overheadBanners,
    coinFaces,
    contactShadow: makeContactShadow(),
    skyGradient: makeSkyGradient(),
    alley: createAlleyTextures(a),
    dispose() {
      const singles: THREE.CanvasTexture[] = [
        this.asphalt,
        this.sidewalkTile,
        this.curb,
        this.directionSign,
        this.pharmacyCross,
        this.busSide,
        this.busFront,
        this.busBack,
        this.busRoof,
        this.busNumber16,
        this.rampChevron,
        this.barricade,
        this.contactShadow,
        this.skyGradient,
        this.coinFaces[1],
        this.coinFaces[2],
        this.coinFaces[5],
        this.coinFaces[10],
      ];
      for (const t of singles) t.dispose();
      for (const t of this.stuccoPalettes) t.dispose();
      for (const t of this.shopSigns) t.dispose();
      for (const t of this.shopInteriors) t.dispose();
      for (const t of this.murals) t.dispose();
      for (const t of this.overheadBanners) t.dispose();
      for (const t of this.trafficSigns) t.dispose();
      this.alley.dispose();
    },
  };

  return all;
}
