import * as THREE from 'three';

/**
 * 1-to-1 Authentic Copy of All 30 Morocco Traffic Signs
 * Warning (1–8), Yield/Stop (9–10), Prohibitory (11–20),
 * Mandatory (21–26), Information (27–29), Priority Road (30).
 */

export type SignShape =
  | 'triangle_up'
  | 'triangle_down'
  | 'octagon'
  | 'circle'
  | 'square'
  | 'diamond';

export interface TrafficSignDef {
  id: number;
  name: string;
  shape: SignShape;
  isStop?: boolean;
}

export const MOROCCO_TRAFFIC_SIGNS: readonly TrafficSignDef[] = [
  { id: 1, name: 'Pedestrian Crossing', shape: 'triangle_up' },
  { id: 2, name: 'Children Crossing', shape: 'triangle_up' },
  { id: 3, name: 'Bicycles Crossing', shape: 'triangle_up' },
  { id: 4, name: 'Animals Crossing', shape: 'triangle_up' },
  { id: 5, name: 'Falling Rocks', shape: 'triangle_up' },
  { id: 6, name: 'Side Road Right', shape: 'triangle_up' },
  { id: 7, name: 'Side Road Left', shape: 'triangle_up' },
  { id: 8, name: 'Crossroads Ahead', shape: 'triangle_up' },
  { id: 9, name: 'Yield', shape: 'triangle_down' },
  { id: 10, name: 'Stop', shape: 'octagon', isStop: true },
  { id: 11, name: 'No Entry', shape: 'circle' },
  { id: 12, name: 'No Vehicles', shape: 'circle' },
  { id: 13, name: 'No Motor Vehicles', shape: 'circle' },
  { id: 14, name: 'No Trucks', shape: 'circle' },
  { id: 15, name: 'No Motorcycles', shape: 'circle' },
  { id: 16, name: 'No Bicycles', shape: 'circle' },
  { id: 17, name: 'No Pedestrians', shape: 'circle' },
  { id: 18, name: 'No Right Turn', shape: 'circle' },
  { id: 19, name: 'No Left Turn', shape: 'circle' },
  { id: 20, name: 'No U-Turn', shape: 'circle' },
  { id: 21, name: 'Go Straight Only', shape: 'circle' },
  { id: 22, name: 'Turn Right Only', shape: 'circle' },
  { id: 23, name: 'Turn Left Only', shape: 'circle' },
  { id: 24, name: 'Go Straight or Right', shape: 'circle' },
  { id: 25, name: 'Go Straight or Left', shape: 'circle' },
  { id: 26, name: 'Roundabout', shape: 'circle' },
  { id: 27, name: 'Parking Area', shape: 'square' },
  { id: 28, name: 'One Way Traffic', shape: 'square' },
  { id: 29, name: 'Pedestrian Underpass', shape: 'square' },
  { id: 30, name: 'Priority Road', shape: 'diamond' },
];

const TRAFFIC_RED = '#CF1420';
const TRAFFIC_BLUE = '#0D5BA6';
const PRIORITY_YELLOW = '#F7C91E';

function drawRoundedTriangle(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  radius: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const p0 = pts[(i + 2) % 3];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % 3];
    const v1x = p0[0] - p1[0];
    const v1y = p0[1] - p1[1];
    const l1 = Math.hypot(v1x, v1y);
    const v2x = p2[0] - p1[0];
    const v2y = p2[1] - p1[1];
    const l2 = Math.hypot(v2x, v2y);
    const s1x = p1[0] + (v1x / l1) * radius;
    const s1y = p1[1] + (v1y / l1) * radius;
    const s2x = p1[0] + (v2x / l2) * radius;
    const s2y = p1[1] + (v2y / l2) * radius;
    if (i === 0) ctx.moveTo(s1x, s1y);
    else ctx.lineTo(s1x, s1y);
    ctx.quadraticCurveTo(p1[0], p1[1], s2x, s2y);
  }
  ctx.closePath();
}

function drawWarningFrame(ctx: CanvasRenderingContext2D, inverted = false): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 256, 256);

  const outer: Array<[number, number]> = inverted
    ? [[16, 26], [240, 26], [128, 232]]
    : [[128, 16], [242, 224], [14, 224]];
  const inner: Array<[number, number]> = inverted
    ? [[52, 46], [204, 46], [128, 188]]
    : [[128, 56], [206, 198], [50, 198]];

  drawRoundedTriangle(ctx, outer, 16);
  ctx.fillStyle = TRAFFIC_RED;
  ctx.fill();

  drawRoundedTriangle(ctx, inner, 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
}

function drawProhibitoryFrame(ctx: CanvasRenderingContext2D, solidRed = false): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fillStyle = TRAFFIC_RED;
  ctx.fill();
  if (!solidRed) {
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }
}

function drawMandatoryFrame(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fillStyle = TRAFFIC_BLUE;
  ctx.fill();
}

function drawInfoFrame(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = TRAFFIC_BLUE;
  ctx.beginPath();
  ctx.roundRect(14, 14, 228, 228, 24);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(22, 22, 212, 212, 18);
  ctx.stroke();
}

function drawBicycleIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = '#0D0E10';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Wheels
  ctx.beginPath();
  ctx.arc(-34, 16, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(34, 16, 18, 0, Math.PI * 2);
  ctx.stroke();
  // Frame
  ctx.beginPath();
  ctx.moveTo(-34, 16);
  ctx.lineTo(-4, 16);
  ctx.lineTo(18, -10);
  ctx.lineTo(-16, -10);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(34, 16);
  ctx.lineTo(18, -16);
  ctx.lineTo(10, -20);
  ctx.moveTo(18, -16);
  ctx.lineTo(28, -20);
  ctx.moveTo(-16, -10);
  ctx.lineTo(-22, -20);
  ctx.moveTo(-29, -20);
  ctx.lineTo(-14, -20);
  ctx.stroke();
  ctx.restore();
}

function drawWalkerIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color = '#0D0E10'): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  // Head
  ctx.beginPath();
  ctx.arc(2, -32, 9, 0, Math.PI * 2);
  ctx.fill();
  // Torso
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(2, -20);
  ctx.lineTo(-2, 4);
  ctx.stroke();
  // Arms
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(1, -16);
  ctx.lineTo(-16, 2);
  ctx.moveTo(2, -16);
  ctx.lineTo(18, -2);
  ctx.stroke();
  // Legs
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-2, 4);
  ctx.lineTo(-16, 30);
  ctx.moveTo(-2, 4);
  ctx.lineTo(15, 29);
  ctx.stroke();
  ctx.restore();
}

function drawArrowUp(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color = '#FFFFFF'): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(36, -24);
  ctx.lineTo(14, -24);
  ctx.lineTo(14, 68);
  ctx.lineTo(-14, 68);
  ctx.lineTo(-14, -24);
  ctx.lineTo(-36, -24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTurnArrow(ctx: CanvasRenderingContext2D, dir: 1 | -1, color: string): void {
  ctx.save();
  ctx.translate(128, 128);
  ctx.scale(dir, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 22;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, 62);
  ctx.lineTo(-16, -4);
  ctx.quadraticCurveTo(-16, -28, 10, -28);
  ctx.lineTo(28, -28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(58, -28);
  ctx.lineTo(18, -56);
  ctx.lineTo(18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRedSlash(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = TRAFFIC_RED;
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(46, 46);
  ctx.lineTo(210, 210);
  ctx.stroke();
  ctx.restore();
}

function renderSignCanvas(def: TrafficSignDef): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  switch (def.id) {
    case 1: {
      // Pedestrian Crossing
      drawWarningFrame(ctx, false);
      drawWalkerIcon(ctx, 128, 134, 0.72, '#0D0E10');
      ctx.fillStyle = '#0D0E10';
      for (const zx of [78, 96, 114, 132, 150, 168]) {
        ctx.fillRect(zx, 174, 11, 16);
      }
      break;
    }
    case 2: {
      // Children Crossing
      drawWarningFrame(ctx, false);
      drawWalkerIcon(ctx, 108, 146, 0.62, '#0D0E10');
      drawWalkerIcon(ctx, 148, 156, 0.50, '#0D0E10');
      break;
    }
    case 3: {
      // Bicycles Crossing
      drawWarningFrame(ctx, false);
      drawBicycleIcon(ctx, 128, 156, 0.88);
      break;
    }
    case 4: {
      // Animals Crossing (cow silhouette)
      drawWarningFrame(ctx, false);
      ctx.fillStyle = '#0D0E10';
      ctx.beginPath();
      ctx.roundRect(96, 138, 62, 28, 8);
      ctx.fill();
      // Head
      ctx.beginPath();
      ctx.ellipse(88, 134, 13, 9, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Legs & tail
      for (const lx of [102, 116, 138, 150]) ctx.fillRect(lx, 162, 6, 24);
      ctx.fillRect(156, 140, 4, 24);
      break;
    }
    case 5: {
      // Falling Rocks
      drawWarningFrame(ctx, false);
      ctx.fillStyle = '#0D0E10';
      ctx.beginPath();
      ctx.moveTo(64, 194);
      ctx.lineTo(136, 98);
      ctx.lineTo(136, 194);
      ctx.closePath();
      ctx.fill();
      for (const [rx, ry, rr] of [[152, 138, 7], [166, 162, 6], [148, 178, 8], [176, 184, 5], [160, 116, 5]]) {
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 6: {
      // Side Road Right
      drawWarningFrame(ctx, false);
      ctx.fillStyle = '#0D0E10';
      ctx.fillRect(114, 102, 20, 88);
      ctx.fillRect(130, 138, 34, 18);
      break;
    }
    case 7: {
      // Side Road Left
      drawWarningFrame(ctx, false);
      ctx.fillStyle = '#0D0E10';
      ctx.fillRect(122, 102, 20, 88);
      ctx.fillRect(92, 138, 34, 18);
      break;
    }
    case 8: {
      // Crossroads Ahead
      drawWarningFrame(ctx, false);
      ctx.fillStyle = '#0D0E10';
      ctx.fillRect(118, 102, 20, 88);
      ctx.fillRect(88, 136, 80, 20);
      break;
    }
    case 9: {
      // Yield
      drawWarningFrame(ctx, true);
      break;
    }
    case 10: {
      // Stop (exact flat-top octagon)
      const drawOct = (r: number, fill: string | CanvasGradient) => {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = Math.PI / 8 + (i * Math.PI) / 4;
          const x = 128 + Math.cos(a) * r;
          const y = 128 + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 256, 256);
      drawOct(126, '#FFFFFF');
      drawOct(116, TRAFFIC_RED);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.direction = 'rtl';
      ctx.font = '900 88px Cairo, Tajawal, sans-serif';
      ctx.fillText('قف', 128, 102);
      ctx.direction = 'ltr';
      ctx.font = '900 44px "Arial Narrow", Arial, Cairo, sans-serif';
      ctx.fillText('STOP', 128, 174);
      break;
    }
    case 11: {
      // No Entry
      drawProhibitoryFrame(ctx, true);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(54, 106, 148, 44);
      break;
    }
    case 12: {
      // No Vehicles
      drawProhibitoryFrame(ctx, false);
      break;
    }
    case 13: {
      // No Motor Vehicles (front car)
      drawProhibitoryFrame(ctx, false);
      ctx.fillStyle = '#0D0E10';
      // Roof/cabin
      ctx.beginPath();
      ctx.moveTo(86, 126);
      ctx.lineTo(100, 92);
      ctx.lineTo(156, 92);
      ctx.lineTo(170, 126);
      ctx.closePath();
      ctx.fill();
      // Body
      ctx.beginPath();
      ctx.roundRect(72, 124, 112, 34, 8);
      ctx.fill();
      // Windshield cutout
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(96, 122);
      ctx.lineTo(105, 100);
      ctx.lineTo(151, 100);
      ctx.lineTo(160, 122);
      ctx.closePath();
      ctx.fill();
      // Headlights & tires
      ctx.beginPath();
      ctx.arc(92, 140, 7, 0, Math.PI * 2);
      ctx.arc(164, 140, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0D0E10';
      ctx.fillRect(82, 156, 20, 18);
      ctx.fillRect(154, 156, 20, 18);
      break;
    }
    case 14: {
      // No Trucks
      drawProhibitoryFrame(ctx, false);
      ctx.fillStyle = '#0D0E10';
      ctx.fillRect(102, 96, 84, 52);
      ctx.beginPath();
      ctx.moveTo(64, 148);
      ctx.lineTo(64, 122);
      ctx.lineTo(78, 108);
      ctx.lineTo(98, 108);
      ctx.lineTo(98, 148);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(72, 116, 20, 14);
      ctx.fillStyle = '#0D0E10';
      ctx.beginPath();
      ctx.arc(84, 152, 12, 0, Math.PI * 2);
      ctx.arc(160, 152, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(84, 152, 5, 0, Math.PI * 2);
      ctx.arc(160, 152, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 15: {
      // No Motorcycles
      drawProhibitoryFrame(ctx, false);
      ctx.strokeStyle = '#0D0E10';
      ctx.fillStyle = '#0D0E10';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(84, 150, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(170, 150, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(84, 150);
      ctx.lineTo(116, 124);
      ctx.lineTo(150, 124);
      ctx.lineTo(170, 150);
      ctx.stroke();
      ctx.fillRect(108, 116, 36, 14);
      // Rider
      ctx.beginPath();
      ctx.arc(128, 90, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(126, 98);
      ctx.lineTo(112, 122);
      ctx.moveTo(128, 102);
      ctx.lineTo(152, 114);
      ctx.stroke();
      break;
    }
    case 16: {
      // No Bicycles
      drawProhibitoryFrame(ctx, false);
      drawBicycleIcon(ctx, 128, 128, 1.06);
      break;
    }
    case 17: {
      // No Pedestrians
      drawProhibitoryFrame(ctx, false);
      drawWalkerIcon(ctx, 128, 128, 1.25, '#0D0E10');
      break;
    }
    case 18: {
      // No Right Turn
      drawProhibitoryFrame(ctx, false);
      drawTurnArrow(ctx, 1, '#0D0E10');
      drawRedSlash(ctx);
      break;
    }
    case 19: {
      // No Left Turn
      drawProhibitoryFrame(ctx, false);
      drawTurnArrow(ctx, -1, '#0D0E10');
      drawRedSlash(ctx);
      break;
    }
    case 20: {
      // No U-Turn
      drawProhibitoryFrame(ctx, false);
      ctx.strokeStyle = '#0D0E10';
      ctx.fillStyle = '#0D0E10';
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(156, 178);
      ctx.lineTo(156, 114);
      ctx.arc(126, 114, 30, 0, Math.PI, true);
      ctx.lineTo(96, 144);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(96, 178);
      ctx.lineTo(72, 138);
      ctx.lineTo(120, 138);
      ctx.closePath();
      ctx.fill();
      drawRedSlash(ctx);
      break;
    }
    case 21: {
      // Go Straight Only
      drawMandatoryFrame(ctx);
      drawArrowUp(ctx, 128, 128, 1.08, '#FFFFFF');
      break;
    }
    case 22: {
      // Turn Right Only
      drawMandatoryFrame(ctx);
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(Math.PI / 2);
      drawArrowUp(ctx, 0, 0, 1.05, '#FFFFFF');
      ctx.restore();
      break;
    }
    case 23: {
      // Turn Left Only
      drawMandatoryFrame(ctx);
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(-Math.PI / 2);
      drawArrowUp(ctx, 0, 0, 1.05, '#FFFFFF');
      ctx.restore();
      break;
    }
    case 24: {
      // Go Straight or Right
      drawMandatoryFrame(ctx);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(96, 86, 22, 112);
      ctx.beginPath();
      ctx.moveTo(107, 52);
      ctx.lineTo(136, 94);
      ctx.lineTo(78, 94);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(114, 122, 46, 20);
      ctx.beginPath();
      ctx.moveTo(196, 132);
      ctx.lineTo(154, 104);
      ctx.lineTo(154, 160);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 25: {
      // Go Straight or Left
      drawMandatoryFrame(ctx);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(138, 86, 22, 112);
      ctx.beginPath();
      ctx.moveTo(149, 52);
      ctx.lineTo(178, 94);
      ctx.lineTo(120, 94);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(96, 122, 46, 20);
      ctx.beginPath();
      ctx.moveTo(60, 132);
      ctx.lineTo(102, 104);
      ctx.lineTo(102, 160);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 26: {
      // Roundabout (3 white chasing curved arrows)
      drawMandatoryFrame(ctx);
      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 18;
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(128, 128);
        ctx.rotate((i * Math.PI * 2) / 3 - Math.PI / 2);
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0.25, 1.45);
        ctx.stroke();
        const ex = Math.cos(1.48) * 58;
        const ey = Math.sin(1.48) * 58;
        ctx.translate(ex, ey);
        ctx.rotate(1.48 + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-14, -18);
        ctx.lineTo(-10, 18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 27: {
      // Parking Area
      drawInfoFrame(ctx);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 162px Arial, Cairo, sans-serif';
      ctx.fillText('P', 128, 136);
      break;
    }
    case 28: {
      // One Way Traffic
      drawInfoFrame(ctx);
      drawArrowUp(ctx, 128, 128, 1.15, '#FFFFFF');
      break;
    }
    case 29: {
      // Pedestrian Underpass
      drawInfoFrame(ctx);
      drawWalkerIcon(ctx, 108, 104, 0.85, '#FFFFFF');
      ctx.fillStyle = '#FFFFFF';
      for (let s = 0; s < 5; s++) {
        ctx.fillRect(72 + s * 24, 178 - s * 14, 30, 12);
      }
      ctx.fillRect(72, 186, 128, 12);
      break;
    }
    case 30: {
      // Priority Road (white diamond, black border, yellow inner diamond)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#111214';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(128, 12);
      ctx.lineTo(244, 128);
      ctx.lineTo(128, 244);
      ctx.lineTo(12, 128);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = PRIORITY_YELLOW;
      ctx.beginPath();
      ctx.moveTo(128, 52);
      ctx.lineTo(204, 128);
      ctx.lineTo(128, 204);
      ctx.lineTo(52, 128);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111214';
      ctx.lineWidth = 6;
      ctx.stroke();
      break;
    }
  }

  return c;
}

export function createAllTrafficSignTextures(anisotropy: number): THREE.CanvasTexture[] {
  return MOROCCO_TRAFFIC_SIGNS.map((def) => {
    const tex = new THREE.CanvasTexture(renderSignCanvas(def));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.max(1, Math.min(4, anisotropy));
    tex.needsUpdate = true;
    return tex;
  });
}

function mapPlanarUV(geo: THREE.ShapeGeometry, size: number): THREE.ShapeGeometry {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, 0.5 + pos.getX(i) / (size * 2), 0.5 + pos.getY(i) / (size * 2));
  }
  uv.needsUpdate = true;
  return geo;
}

export interface SignShapeGeometries {
  triangle_up: { face: THREE.ShapeGeometry; plate: THREE.ExtrudeGeometry };
  triangle_down: { face: THREE.ShapeGeometry; plate: THREE.ExtrudeGeometry };
  octagon: { face: THREE.ShapeGeometry; plate: THREE.ExtrudeGeometry };
  circle: { face: THREE.ShapeGeometry; plate: THREE.ExtrudeGeometry };
  square: { face: THREE.ShapeGeometry; plate: THREE.ExtrudeGeometry };
  diamond: { face: THREE.ShapeGeometry; plate: THREE.ExtrudeGeometry };
  dispose: () => void;
}

export function createSignShapeGeometries(): SignShapeGeometries {
  const makePair = (shape: THREE.Shape, halfSize: number) => {
    const face = mapPlanarUV(new THREE.ShapeGeometry(shape), halfSize);
    const plate = new THREE.ExtrudeGeometry(shape, { depth: 0.036, bevelEnabled: false });
    plate.translate(0, 0, -0.038);
    return { face, plate };
  };

  const r = 0.56;

  // Upright triangle
  const triUp = new THREE.Shape();
  triUp.moveTo(0, r * 0.92);
  triUp.lineTo(r * 0.94, -r * 0.78);
  triUp.lineTo(-r * 0.94, -r * 0.78);
  triUp.closePath();

  // Inverted triangle (Yield)
  const triDown = new THREE.Shape();
  triDown.moveTo(-r * 0.92, r * 0.80);
  triDown.lineTo(r * 0.92, r * 0.80);
  triDown.lineTo(0, -r * 0.88);
  triDown.closePath();

  // Flat-top octagon (Stop)
  const octR = 0.62;
  const oct = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    const x = Math.cos(a) * octR;
    const y = Math.sin(a) * octR;
    if (i === 0) oct.moveTo(x, y);
    else oct.lineTo(x, y);
  }
  oct.closePath();

  // Circle (Prohibitory & Mandatory)
  const circ = new THREE.Shape();
  circ.absarc(0, 0, r * 0.96, 0, Math.PI * 2, false);

  // Rounded square (Information)
  const sq = new THREE.Shape();
  const s = r * 0.88;
  sq.moveTo(-s, -s + 0.14);
  sq.lineTo(-s, s - 0.14);
  sq.quadraticCurveTo(-s, s, -s + 0.14, s);
  sq.lineTo(s - 0.14, s);
  sq.quadraticCurveTo(s, s, s, s - 0.14);
  sq.lineTo(s, -s + 0.14);
  sq.quadraticCurveTo(s, -s, s - 0.14, -s);
  sq.lineTo(-s + 0.14, -s);
  sq.quadraticCurveTo(-s, -s, -s, -s + 0.14);

  // Diamond (Priority Road)
  const dia = new THREE.Shape();
  const d = r * 0.96;
  dia.moveTo(0, d);
  dia.lineTo(d, 0);
  dia.lineTo(0, -d);
  dia.lineTo(-d, 0);
  dia.closePath();

  const geos: SignShapeGeometries = {
    triangle_up: makePair(triUp, r),
    triangle_down: makePair(triDown, r),
    octagon: makePair(oct, octR),
    circle: makePair(circ, r),
    square: makePair(sq, r),
    diamond: makePair(dia, r),
    dispose() {
      const pairs = [
        this.triangle_up,
        this.triangle_down,
        this.octagon,
        this.circle,
        this.square,
        this.diamond,
      ];
      for (const p of pairs) {
        p.face.dispose();
        p.plate.dispose();
      }
    },
  };
  return geos;
}
