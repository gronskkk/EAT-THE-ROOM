import Phaser from 'phaser';
import { WORLD } from '../data/world';

type Ctx = CanvasRenderingContext2D;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rrPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRR(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void {
  rrPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeRR(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: string,
  lineWidth: number,
): void {
  rrPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function canvasGradient(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Array<[number, string]>,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

const DESIGN_SCALE = 0.72;
export const BG_TEXTURE_KEY = 'room-bg';

/**
 * Paints the whole diorama once into a single canvas texture:
 * a warm loft room, a garden, pavements and two roads.
 */
export function createRoomBackground(scene: Phaser.Scene): void {
  if (scene.textures.exists(BG_TEXTURE_KEY)) {
    scene.add.image(0, 0, BG_TEXTURE_KEY).setOrigin(0).setDisplaySize(WORLD.width, WORLD.height).setDepth(0);
    return;
  }
  const W = WORLD.width;
  const H = WORLD.height;
  const cw = Math.round(W * DESIGN_SCALE);
  const ch = Math.round(H * DESIGN_SCALE);
  const canvasTex = scene.textures.createCanvas(BG_TEXTURE_KEY, cw, ch);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext() as Ctx;
  ctx.save();
  ctx.scale(DESIGN_SCALE, DESIGN_SCALE);

  paintGarden(ctx, W, H);
  paintRoadsAndPavements(ctx, W, H);
  paintOutsideDecor(ctx);
  paintRoom(ctx);

  ctx.restore();
  canvasTex.refresh();
  scene.add.image(0, 0, BG_TEXTURE_KEY).setOrigin(0).setDisplaySize(W, H).setDepth(0);
}

// ── Garden & exterior ────────────────────────────────────────────────────
function paintGarden(ctx: Ctx, W: number, H: number): void {
  const rng = mulberry32(90417);
  const grass = canvasGradient(ctx, 0, 0, W, H, [
    [0, '#9ccf8b'],
    [0.45, '#8ac281'],
    [1, '#78b178'],
  ]);
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, W, H);

  // Soft mowing stripes.
  for (let x = 0; x < W; x += 220) {
    ctx.fillStyle = Math.round(x / 220) % 2 === 0 ? 'rgba(255,255,215,0.055)' : 'rgba(18,75,35,0.04)';
    ctx.fillRect(x, 0, 110, H);
  }

  // Tiny grass blade ticks for texture.
  ctx.lineCap = 'round';
  for (let i = 0; i < 520; i += 1) {
    const x = rng() * W;
    const y = rng() * H;
    const len = 4 + rng() * 6;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,255,230,0.10)' : 'rgba(24,84,44,0.11)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 5, y - len);
    ctx.stroke();
  }

  // Daisies and little wildflowers on the lawn (kept out of the roads).
  const flowerColors = ['#fff7e6', '#ffe08a', '#ffc2d1', '#ffffff', '#f8b4d9'];
  for (let i = 0; i < 150; i += 1) {
    const x = rng() * W;
    const y = rng() * H;
    const inRightRoad = x > 2810;
    const inBottomRoad = y > 2135;
    const onRoom = x > 200 && x < 2160 && y > 220 && y < 1580;
    if (inRightRoad || inBottomRoad || onRoom) continue;
    const r = 2.4 + rng() * 3;
    ctx.fillStyle = 'rgba(30,80,45,0.16)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 3, r * 1.2, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flowerColors[Math.floor(rng() * flowerColors.length)];
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f6b73c';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintRoadsAndPavements(ctx: Ctx, W: number, H: number): void {
  const sidewalkGardenEdge = WORLD.paint.rightGardenEnd;
  const sidewalkRoadEdge = WORLD.paint.rightSidewalkEnd;
  const bottomSidewalkStart = WORLD.paint.bottomGardenEnd;
  const bottomRoadStart = WORLD.paint.bottomSidewalkEnd;

  // Pavement tiles: bottom strip and right strip (forming an L).
  const pav = canvasGradient(ctx, 0, bottomSidewalkStart, 0, bottomRoadStart, [
    [0, '#f6ead6'],
    [0.5, '#efdfc7'],
    [1, '#e5d2b6'],
  ]);
  ctx.fillStyle = pav;
  ctx.fillRect(0, bottomSidewalkStart, sidewalkRoadEdge, bottomRoadStart - bottomSidewalkStart);
  ctx.fillStyle = pav;
  ctx.fillRect(sidewalkGardenEdge, 0, sidewalkRoadEdge - sidewalkGardenEdge, bottomRoadStart);

  // Tile joints.
  ctx.strokeStyle = 'rgba(120,95,70,0.18)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= sidewalkRoadEdge; x += 62) {
    ctx.beginPath();
    ctx.moveTo(x, bottomSidewalkStart);
    ctx.lineTo(x, bottomRoadStart);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, bottomSidewalkStart + (bottomRoadStart - bottomSidewalkStart) / 2);
  ctx.lineTo(sidewalkRoadEdge, bottomSidewalkStart + (bottomRoadStart - bottomSidewalkStart) / 2);
  ctx.stroke();
  for (let y = 0; y <= bottomRoadStart; y += 62) {
    ctx.beginPath();
    ctx.moveTo(sidewalkGardenEdge, y);
    ctx.lineTo(sidewalkRoadEdge, y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(sidewalkGardenEdge + (sidewalkRoadEdge - sidewalkGardenEdge) / 2, 0);
  ctx.lineTo(sidewalkGardenEdge + (sidewalkRoadEdge - sidewalkGardenEdge) / 2, bottomRoadStart);
  ctx.stroke();

  // Garden-side edging.
  ctx.fillStyle = 'rgba(70,95,60,0.22)';
  ctx.fillRect(sidewalkGardenEdge - 5, 0, 7, bottomRoadStart);
  ctx.fillStyle = '#cdb897';
  ctx.fillRect(sidewalkGardenEdge, 0, 10, bottomRoadStart);
  ctx.fillStyle = 'rgba(70,95,60,0.20)';
  ctx.fillRect(0, bottomSidewalkStart - 5, sidewalkGardenEdge, 7);
  ctx.fillStyle = '#cdb897';
  ctx.fillRect(0, bottomSidewalkStart, sidewalkGardenEdge, 10);

  // Roads (an L-shaped sheet of asphalt).
  const asphalt = canvasGradient(ctx, 0, 0, W, H, [
    [0, '#454b60'],
    [0.5, '#3a3f53'],
    [1, '#303447'],
  ]);
  ctx.fillStyle = asphalt;
  ctx.beginPath();
  ctx.moveTo(sidewalkRoadEdge, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.lineTo(0, bottomRoadStart);
  ctx.lineTo(sidewalkRoadEdge, bottomRoadStart);
  ctx.closePath();
  ctx.fill();

  // Subtle asphalt grain.
  const rng = mulberry32(4411);
  for (let i = 0; i < 520; i += 1) {
    const onVertical = rng() > 0.45;
    const x = onVertical ? sidewalkRoadEdge + rng() * (W - sidewalkRoadEdge) : rng() * W;
    const y = onVertical ? rng() * H : bottomRoadStart + rng() * (H - bottomRoadStart);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)';
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + rng() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kerbs with a soft shadow.
  ctx.fillStyle = 'rgba(10,12,24,0.25)';
  ctx.fillRect(sidewalkRoadEdge, 0, 8, H);
  ctx.fillStyle = '#d9d3c7';
  ctx.fillRect(sidewalkRoadEdge - 12, 0, 14, bottomRoadStart);
  ctx.fillStyle = 'rgba(10,12,24,0.25)';
  ctx.fillRect(0, bottomRoadStart - 2, W, 8);
  ctx.fillStyle = '#d9d3c7';
  ctx.fillRect(0, bottomRoadStart - 14, sidewalkRoadEdge + 14, 14);
  ctx.fillStyle = 'rgba(25,28,45,0.35)';
  ctx.fillRect(sidewalkRoadEdge - 2, 0, 3, bottomRoadStart);
  ctx.fillRect(0, bottomRoadStart - 2, sidewalkRoadEdge, 3);

  // Lane dashes.
  ctx.fillStyle = 'rgba(255,236,180,0.72)';
  const vLane = (sidewalkRoadEdge + W) / 2;
  for (let y = 24; y < H; y += 92) {
    ctx.fillRect(vLane - 7, y, 14, 48);
  }
  const hLane = (bottomRoadStart + H) / 2;
  for (let x = 24; x < sidewalkRoadEdge - 30; x += 92) {
    ctx.fillRect(x, hLane - 7, 48, 14);
  }

  // Zebra crossings near the corner.
  ctx.fillStyle = 'rgba(255,248,230,0.68)';
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(sidewalkRoadEdge + 34, 1862 + i * 24, W - sidewalkRoadEdge - 68, 13);
  }
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(2262 + i * 23, bottomRoadStart + 30, 13, H - bottomRoadStart - 60);
  }

  // A couple of friendly manhole covers.
  const manhole = (x: number, y: number) => {
    ctx.fillStyle = 'rgba(10,12,22,0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 5, 36, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#565c70';
    ctx.beginPath();
    ctx.arc(x, y, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,22,35,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
      ctx.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22);
      ctx.stroke();
    }
  };
  manhole(3060, 1080);
  manhole(1400, 2370);
}

function drawBush(ctx: Ctx, cx: number, cy: number, radius: number, seed: number): void {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.shadowColor = 'rgba(22,66,40,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#4c8a5d';
  const lobes: Array<[number, number, number]> = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + rng() * 0.4;
    lobes.push([Math.cos(a) * radius * 0.35, Math.sin(a) * radius * 0.3, radius * (0.55 + rng() * 0.2)]);
  }
  for (const [ox, oy, r] of lobes) {
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Highlights.
  const greens = ['#5ea36c', '#6cb47a', '#7ec58a'];
  for (let i = 0; i < 7; i += 1) {
    const ox = (rng() - 0.5) * radius * 1.25;
    const oy = (rng() - 0.5) * radius * 0.95 - radius * 0.12;
    ctx.fillStyle = greens[Math.floor(rng() * greens.length)];
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, radius * (0.24 + rng() * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Tiny flowers on some bushes.
  for (let i = 0; i < 4; i += 1) {
    const ox = (rng() - 0.5) * radius * 1.1;
    const oy = (rng() - 0.5) * radius * 0.7;
    ctx.fillStyle = rng() > 0.5 ? '#ffe4a3' : '#ffd0de';
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintOutsideDecor(ctx: Ctx): void {
  // Quiet bushes frame the top and left garden edges, away from giant snacks.
  drawBush(ctx, 118, 500, 64, 11);
  drawBush(ctx, 108, 980, 56, 22);
  drawBush(ctx, 126, 1470, 72, 33);
  drawBush(ctx, 520, 138, 62, 44);
  drawBush(ctx, 880, 122, 52, 55);
  drawBush(ctx, 1320, 136, 66, 66);
  drawBush(ctx, 1760, 128, 56, 77);
  drawBush(ctx, 2080, 118, 48, 88);

  // Stepping-stone path from the front door to the pavement.
  const stones = [
    { x: 1080, y: 1688, rx: 84, ry: 34 },
    { x: 1060, y: 1776, rx: 80, ry: 32 },
    { x: 1092, y: 1862, rx: 86, ry: 34 },
    { x: 1072, y: 1946, rx: 82, ry: 32 },
  ];
  for (const s of stones) {
    ctx.fillStyle = 'rgba(40,70,55,0.22)';
    ctx.beginPath();
    ctx.ellipse(s.x + 5, s.y + 8, s.rx, s.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = canvasGradient(ctx, s.x, s.y - s.ry, s.x, s.y + s.ry, [
      [0, '#f6ecda'],
      [1, '#e2d1b5'],
    ]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,125,95,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx - 7, s.ry - 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Doormat just outside the room.
  ctx.save();
  ctx.shadowColor = 'rgba(18,25,35,0.3)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  fillRR(ctx, 978, 1558, 204, 62, 12, '#273f60');
  ctx.restore();
  strokeRR(ctx, 988, 1568, 184, 42, 7, 'rgba(244,229,204,0.85)', 4);
  ctx.fillStyle = 'rgba(242,138,106,0.9)';
  ctx.fillRect(1004, 1586, 152, 6);
}

// ── The room ─────────────────────────────────────────────────────────────
function paintRoom(ctx: Ctx): void {
  const { x: RX, y: RY, w: RW, h: RH } = WORLD.room;
  const { x: IX, y: IY, w: IW, h: IH } = WORLD.roomInner;

  // Drop shadow around the house footprint.
  ctx.save();
  ctx.shadowColor = 'rgba(12,28,33,0.5)';
  ctx.shadowBlur = 55;
  ctx.shadowOffsetY = 24;
  fillRR(ctx, RX, RY, RW, RH, 18, '#3a4868');
  ctx.restore();

  // Thick walls.
  const wallGrad = canvasGradient(ctx, RX, RY, RX + RW * 0.3, RY + RH, [
    [0, '#53658c'],
    [0.5, '#405174'],
    [1, '#33415f'],
  ]);
  fillRR(ctx, RX, RY, RW, RH, 18, wallGrad);
  // Top bevel highlight and bottom inner edge.
  ctx.save();
  rrPath(ctx, RX + 3, RY + 3, RW - 6, RH - 6, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // A subtle wallpaper pattern on the wall band.
  ctx.save();
  rrPath(ctx, RX, RY, RW, RH, 18);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.055)';
  ctx.lineWidth = 3;
  for (let x = RX + 30; x < RX + RW; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, RY);
    ctx.lineTo(x, IY);
    ctx.moveTo(x, IY + IH);
    ctx.lineTo(x, RY + RH);
    ctx.stroke();
  }
  for (let y = RY + 34; y < RY + RH; y += 46) {
    ctx.beginPath();
    ctx.moveTo(RX, y);
    ctx.lineTo(IX, y);
    ctx.moveTo(IX + IW, y);
    ctx.lineTo(RX + RW, y);
    ctx.stroke();
  }
  ctx.restore();

  // ── Floor, clipped to the interior ────────────────────────────────────
  ctx.save();
  ctx.beginPath();
  ctx.rect(IX, IY, IW, IH);
  ctx.clip();

  paintWoodFloor(ctx, IX, IY, IW, IH);
  paintRug(ctx);
  paintKitchen(ctx);
  paintInteriorMat(ctx);
  paintWallShadows(ctx, IX, IY, IW, IH);
  paintSunbeams(ctx);
  ctx.restore();

  // Crisp inner edge where wall meets floor.
  ctx.strokeStyle = 'rgba(18,24,44,0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(IX + 2.5, IY + 2.5, IW - 5, IH - 5);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(IX - 2, IY - 2, IW + 4, IH + 4);

  paintWindowsAndDoor(ctx);
}

function paintWoodFloor(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const rng = mulberry32(77123);
  const rowH = 58;
  const tones = ['#ebcfa6', '#e7c79b', '#f0d7b2', '#e4c294', '#eed2ab'];
  ctx.fillStyle = '#e8c99f';
  ctx.fillRect(x, y, w, h);
  for (let row = 0; row * rowH < h; row += 1) {
    const top = y + row * rowH;
    let px = x - rng() * 180;
    while (px < x + w) {
      const len = 190 + rng() * 190;
      ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
      ctx.fillRect(px, top, len, rowH);
      ctx.fillStyle = 'rgba(255,255,255,0.11)';
      ctx.fillRect(px, top + 1, len, 2.5);
      ctx.fillStyle = 'rgba(105,68,35,0.16)';
      ctx.fillRect(px + len - 2.5, top, 2.5, rowH);
      ctx.fillStyle = 'rgba(105,68,35,0.11)';
      ctx.fillRect(px, top + rowH - 2, len, 2);
      // A gentle wood grain curve.
      if (rng() > 0.35) {
        const gy = top + 16 + rng() * (rowH - 34);
        const gx = px + 20 + rng() * Math.max(10, len - 120);
        ctx.strokeStyle = 'rgba(120,80,45,0.10)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.bezierCurveTo(gx + 30, gy - 5, gx + 62, gy + 6, gx + 96, gy - 1);
        ctx.stroke();
      }
      px += len;
    }
    ctx.fillStyle = 'rgba(100,65,35,0.12)';
    ctx.fillRect(x, top + rowH - 1, w, 2);
  }
  // Warm light gradient across the planks.
  ctx.fillStyle = canvasGradient(ctx, x, y, x + w, y + h, [
    [0, 'rgba(255,240,205,0.16)'],
    [0.55, 'rgba(255,255,255,0)'],
    [1, 'rgba(60,35,30,0.10)'],
  ]);
  ctx.fillRect(x, y, w, h);
}

function paintRug(ctx: Ctx): void {
  const x = 430;
  const y = 690;
  const w = 840;
  const h = 650;
  const rng = mulberry32(3319);
  // Fringe (drawn before the rug body).
  ctx.strokeStyle = 'rgba(245,232,210,0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let fy = y + 22; fy < y + h - 10; fy += 19) {
    const jitter = (rng() - 0.5) * 4;
    ctx.beginPath();
    ctx.moveTo(x + 2, fy);
    ctx.lineTo(x - 18, fy + jitter);
    ctx.moveTo(x + w - 2, fy);
    ctx.lineTo(x + w + 18, fy - jitter);
    ctx.stroke();
  }

  ctx.save();
  ctx.shadowColor = 'rgba(35,25,30,0.34)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  fillRR(ctx, x, y, w, h, 44, '#345a80');
  ctx.restore();

  ctx.save();
  rrPath(ctx, x, y, w, h, 44);
  ctx.clip();

  const body = canvasGradient(ctx, x, y, x + w, y + h, [
    [0, '#3f6b95'],
    [0.5, '#345a80'],
    [1, '#284668'],
  ]);
  ctx.fillStyle = body;
  ctx.fillRect(x, y, w, h);

  // Subtle woven diagonal texture.
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 6;
  for (let i = -h; i < w + h; i += 22) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
  }

  // Repeating diamond lattice.
  ctx.strokeStyle = 'rgba(244,229,204,0.16)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i += 1) {
    for (let j = 0; j < 7; j += 1) {
      const cx = x + 95 + i * 82 + (j % 2) * 41;
      const cy = y + 82 + j * 82;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18);
      ctx.lineTo(cx + 18, cy);
      ctx.lineTo(cx, cy + 18);
      ctx.lineTo(cx - 18, cy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Border set.
  strokeRR(ctx, x + 22, y + 22, w - 44, h - 44, 30, 'rgba(247,236,216,0.88)', 10);
  strokeRR(ctx, x + 42, y + 42, w - 84, h - 84, 22, 'rgba(242,146,112,0.92)', 5);
  ctx.save();
  ctx.setLineDash([16, 12]);
  strokeRR(ctx, x + 58, y + 58, w - 116, h - 116, 16, 'rgba(247,236,216,0.42)', 4);
  ctx.restore();

  // Central medallion.
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  const diamond = (sx: number, sy: number) => {
    ctx.beginPath();
    ctx.moveTo(0, -sy);
    ctx.lineTo(sx, 0);
    ctx.lineTo(0, sy);
    ctx.lineTo(-sx, 0);
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(247,236,216,0.12)';
  diamond(170, 130);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,236,216,0.65)';
  ctx.lineWidth = 6;
  diamond(170, 130);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,146,112,0.9)';
  ctx.lineWidth = 8;
  diamond(126, 96);
  ctx.stroke();
  ctx.fillStyle = 'rgba(242,146,112,0.32)';
  diamond(82, 62);
  ctx.fill();
  ctx.fillStyle = 'rgba(247,236,216,0.92)';
  diamond(34, 26);
  ctx.fill();
  // Little corner stars around the medallion.
  ctx.fillStyle = 'rgba(247,236,216,0.65)';
  for (const [ox, oy] of [
    [-215, -130],
    [215, -130],
    [-215, 130],
    [215, 130],
  ]) {
    ctx.beginPath();
    ctx.arc(ox, oy, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();

  // Edge shading.
  strokeRR(ctx, x + 2, y + 2, w - 4, h - 4, 43, 'rgba(16,28,48,0.35)', 4);
}

function paintKitchen(ctx: Ctx): void {
  // Tiled kitchen corner.
  const tx = 1528;
  const ty = WORLD.roomInner.y;
  const tw = WORLD.roomInner.x + WORLD.roomInner.w - tx;
  const th = 540;
  ctx.save();
  ctx.beginPath();
  ctx.rect(tx, ty, tw, th);
  ctx.clip();
  const tile = 46;
  for (let row = 0; row * tile < th; row += 1) {
    for (let col = 0; col * tile < tw; col += 1) {
      const even = (row + col) % 2 === 0;
      ctx.fillStyle = even ? '#ebe4d4' : '#c7d8cc';
      ctx.fillRect(tx + col * tile, ty + row * tile, tile, tile);
    }
  }
  ctx.strokeStyle = 'rgba(80,90,85,0.13)';
  ctx.lineWidth = 2;
  for (let col = 0; col <= tw / tile; col += 1) {
    ctx.beginPath();
    ctx.moveTo(tx + col * tile, ty);
    ctx.lineTo(tx + col * tile, ty + th);
    ctx.stroke();
  }
  for (let row = 0; row <= th / tile; row += 1) {
    ctx.beginPath();
    ctx.moveTo(tx, ty + row * tile);
    ctx.lineTo(tx + tw, ty + row * tile);
    ctx.stroke();
  }
  // Soft warm tone and a threshold strip.
  ctx.fillStyle = canvasGradient(ctx, tx, ty, tx + tw, ty + th, [
    [0, 'rgba(255,255,255,0.13)'],
    [1, 'rgba(40,55,45,0.08)'],
  ]);
  ctx.fillRect(tx, ty, tw, th);
  ctx.restore();
  ctx.fillStyle = 'rgba(70,60,45,0.22)';
  ctx.fillRect(tx - 4, ty, 5, th);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(tx + 1, ty, 3, th);

  // Counter shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(25,22,32,0.34)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#b9ad9c';
  fillRR(ctx, 1540, 298, 544, 150, 12, '#b9ad9c');
  fillRR(ctx, 1900, 298, 184, 476, 12, '#b9ad9c');
  ctx.restore();

  // Counter surface (an L shape made of two merged slabs).
  const slab = canvasGradient(ctx, 1540, 298, 2084, 774, [
    [0, '#fffaf2'],
    [0.55, '#f3ece0'],
    [1, '#e6dccb'],
  ]);
  fillRR(ctx, 1540, 298, 544, 150, 12, slab);
  fillRR(ctx, 1900, 298, 184, 476, 12, slab);

  // Marble veins.
  ctx.save();
  ctx.beginPath();
  ctx.rect(1540, 298, 544, 150);
  ctx.rect(1900, 298, 184, 476);
  ctx.clip();
  ctx.strokeStyle = 'rgba(155,160,170,0.22)';
  ctx.lineWidth = 2.5;
  const veins: Array<[number, number, number, number, number, number]> = [
    [1550, 402, 1640, 360, 1730, 420],
    [1730, 420, 1800, 452, 1870, 390],
    [1830, 330, 1900, 380, 1960, 340],
    [1920, 520, 1990, 620, 2070, 680],
    [1980, 600, 2030, 700, 2060, 740],
  ];
  for (const [x0, y0, cx, cy, x1] of veins) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, cy + (y0 % 17) - 8);
    ctx.stroke();
  }
  ctx.restore();

  // Counter rim highlights.
  strokeRR(ctx, 1541, 299, 542, 148, 11, 'rgba(255,255,255,0.8)', 3);
  strokeRR(ctx, 1901, 299, 182, 474, 11, 'rgba(255,255,255,0.65)', 3);
  ctx.strokeStyle = 'rgba(110,95,80,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1546, 446);
  ctx.lineTo(1902, 446);
  ctx.moveTo(1898, 446);
  ctx.lineTo(1898, 770);
  ctx.stroke();

  // Cabinet fronts along the lower edge for a hint of depth.
  ctx.fillStyle = '#7b8b7e';
  ctx.fillRect(1548, 446, 348, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(1548, 446, 348, 2.5);
  ctx.fillStyle = '#7b8b7e';
  ctx.fillRect(1898, 450, 9, 316);

  // Sink.
  const sinkGrad = canvasGradient(ctx, 1616, 326, 1616, 420, [
    [0, '#d7e2ea'],
    [1, '#aabac7'],
  ]);
  fillRR(ctx, 1612, 326, 164, 88, 18, sinkGrad);
  fillRR(ctx, 1623, 337, 142, 66, 12, '#94a7b6');
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(1630, 343, 128, 5);
  ctx.fillStyle = '#4e5b66';
  ctx.beginPath();
  ctx.arc(1694, 373, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(1692, 371, 3, 0, Math.PI * 2);
  ctx.fill();
  // Faucet.
  ctx.strokeStyle = '#c4ccd4';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1694, 332);
  ctx.lineTo(1694, 310);
  ctx.quadraticCurveTo(1694, 294, 1672, 300);
  ctx.quadraticCurveTo(1648, 306, 1652, 344);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(1690, 330);
  ctx.lineTo(1690, 310);
  ctx.quadraticCurveTo(1690, 298, 1672, 303);
  ctx.stroke();

  // Soap bottle and fruit bowl.
  fillRR(ctx, 1792, 352, 24, 40, 8, '#7cc6b5');
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(1798, 342, 12, 11);
  ctx.fillStyle = '#d9d5cd';
  ctx.fillRect(1802, 334, 16, 8);
  // Fruit bowl.
  ctx.fillStyle = 'rgba(70,45,25,0.2)';
  ctx.beginPath();
  ctx.ellipse(1866, 398, 42, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c88e54';
  ctx.beginPath();
  ctx.ellipse(1862, 390, 42, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e4b57b';
  ctx.beginPath();
  ctx.ellipse(1862, 386, 36, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  const fruits: Array<[number, number, number, string]> = [
    [1850, 380, 13, '#f4b63f'],
    [1872, 377, 12, '#f08b5c'],
    [1860, 394, 14, '#9ccf6b'],
    [1880, 393, 11, '#f4c64a'],
  ];
  for (const [fx, fy, fr, color] of fruits) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(fx - fr * 0.3, fy - fr * 0.35, fr * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cooktop on the right arm.
  fillRR(ctx, 1932, 506, 120, 152, 16, '#2c303b');
  strokeRR(ctx, 1936, 510, 112, 144, 13, 'rgba(255,255,255,0.15)', 2.5);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath();
  ctx.ellipse(1974, 552, 34, 30, -0.4, 0, Math.PI * 2);
  ctx.fill();
  const burners: Array<[number, number, number]> = [
    [1964, 542, 21],
    [2020, 542, 17],
    [1964, 614, 17],
    [2020, 614, 21],
  ];
  for (const [bx, by, br] of burners) {
    ctx.strokeStyle = '#666d7e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,160,90,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, br * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintInteriorMat(ctx: Ctx): void {
  ctx.save();
  ctx.shadowColor = 'rgba(20,18,28,0.25)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  fillRR(ctx, 990, 1408, 180, 58, 14, '#2a4567');
  ctx.restore();
  strokeRR(ctx, 1000, 1418, 160, 38, 8, 'rgba(244,229,204,0.85)', 4);
  ctx.fillStyle = 'rgba(242,138,106,0.9)';
  ctx.fillRect(1018, 1434, 124, 6);
}

function paintWallShadows(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  // Top wall shadow.
  let g = ctx.createLinearGradient(0, y, 0, y + 120);
  g.addColorStop(0, 'rgba(24,22,45,0.34)');
  g.addColorStop(1, 'rgba(24,22,45,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, 120);
  // Left wall shadow.
  g = ctx.createLinearGradient(x, 0, x + 88, 0);
  g.addColorStop(0, 'rgba(24,22,45,0.28)');
  g.addColorStop(1, 'rgba(24,22,45,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, 88, h);
  // Right wall shadow.
  g = ctx.createLinearGradient(x + w, 0, x + w - 88, 0);
  g.addColorStop(0, 'rgba(24,22,45,0.28)');
  g.addColorStop(1, 'rgba(24,22,45,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x + w - 88, y, 88, h);
  // Bottom wall shadow.
  g = ctx.createLinearGradient(0, y + h, 0, y + h - 70);
  g.addColorStop(0, 'rgba(24,22,45,0.26)');
  g.addColorStop(1, 'rgba(24,22,45,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y + h - 70, w, 70);
}

function paintSunbeams(ctx: Ctx): void {
  const beams: Array<[number, number, number, number, number, number, number, number]> = [
    // top-left, top-right of beam, bottom-right, bottom-left
    [534, 296, 774, 296, 1060, 710, 730, 710],
    [914, 296, 1154, 296, 1420, 720, 1090, 720],
    [1614, 296, 1882, 296, 2010, 650, 1730, 650],
  ];
  for (const [x0, y0, x1, y1, x2, y2, x3, y3] of beams) {
    const g = ctx.createLinearGradient(0, y0, 0, y2);
    g.addColorStop(0, 'rgba(255,242,196,0.26)');
    g.addColorStop(0.55, 'rgba(255,242,196,0.10)');
    g.addColorStop(1, 'rgba(255,242,196,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  }
  // Light from the left-wall window.
  const g2 = ctx.createLinearGradient(276, 760, 640, 880);
  g2.addColorStop(0, 'rgba(255,242,196,0.20)');
  g2.addColorStop(1, 'rgba(255,242,196,0)');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.moveTo(276, 650);
  ctx.lineTo(276, 900);
  ctx.lineTo(630, 1040);
  ctx.lineTo(630, 790);
  ctx.closePath();
  ctx.fill();
}

function paintWindowH(ctx: Ctx, x: number, w: number, wallY: number): void {
  // Trim frame.
  fillRR(ctx, x - 7, wallY + 1, w + 14, 34, 8, '#f3ede4');
  // Glass.
  const glass = canvasGradient(ctx, x, wallY + 5, x + w, wallY + 31, [
    [0, '#c8f0ff'],
    [0.45, '#8fd4f5'],
    [1, '#5cb4e6'],
  ]);
  fillRR(ctx, x, wallY + 5, w, 26, 5, glass);
  // Reflection streaks.
  ctx.save();
  rrPath(ctx, x, wallY + 5, w, 26, 5);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.12, wallY + 5);
  ctx.lineTo(x + w * 0.26, wallY + 5);
  ctx.lineTo(x + w * 0.12, wallY + 31);
  ctx.lineTo(x - 2, wallY + 31);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.34, wallY + 5);
  ctx.lineTo(x + w * 0.4, wallY + 5);
  ctx.lineTo(x + w * 0.26, wallY + 31);
  ctx.lineTo(x + w * 0.2, wallY + 31);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Center mullion.
  ctx.fillStyle = '#f3ede4';
  ctx.fillRect(x + w / 2 - 3.5, wallY + 5, 7, 26);
  // Sill highlight.
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(x + 2, wallY + 3, w - 4, 3);
}

function paintWindowV(ctx: Ctx, wallX: number, y: number, h: number): void {
  fillRR(ctx, wallX + 1, y - 7, 34, h + 14, 8, '#f3ede4');
  const glass = canvasGradient(ctx, wallX + 5, y, wallX + 31, y + h, [
    [0, '#c8f0ff'],
    [0.5, '#8fd4f5'],
    [1, '#5cb4e6'],
  ]);
  fillRR(ctx, wallX + 5, y, 26, h, 5, glass);
  ctx.save();
  rrPath(ctx, wallX + 5, y, 26, h, 5);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.beginPath();
  ctx.moveTo(wallX + 5, y + h * 0.14);
  ctx.lineTo(wallX + 5, y + h * 0.28);
  ctx.lineTo(wallX + 31, y + h * 0.1);
  ctx.lineTo(wallX + 31, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f3ede4';
  ctx.fillRect(wallX + 5, y + h / 2 - 3.5, 26, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(wallX + 3, y + 2, 3, h - 4);
}

function paintWindowsAndDoor(ctx: Ctx): void {
  const { x: RX, y: RY, w: RW, h: RH } = WORLD.room;
  const { x: IX, y: IY, w: IW, h: IH } = WORLD.roomInner;

  // Top wall windows.
  paintWindowH(ctx, 520, 250, RY + 1);
  paintWindowH(ctx, 900, 250, RY + 1);
  paintWindowH(ctx, 1600, 270, RY + 1);
  // Left wall window.
  paintWindowV(ctx, RX + 1, 650, 250);
  // Right wall windows.
  paintWindowV(ctx, IX + IW, 590, 240);
  paintWindowV(ctx, IX + IW, 1040, 200);

  // Front door in the bottom wall.
  const dx = 984;
  const dy = IY + IH - 2;
  fillRR(ctx, dx - 8, dy + 1, 192, 34, 8, '#f3ede4');
  const wood = canvasGradient(ctx, dx, dy, dx + 176, dy + 30, [
    [0, '#b97a55'],
    [0.5, '#a36343'],
    [1, '#864d34'],
  ]);
  fillRR(ctx, dx, dy + 4, 176, 28, 6, wood);
  strokeRR(ctx, dx + 12, dy + 9, 64, 18, 4, 'rgba(60,30,18,0.35)', 3);
  strokeRR(ctx, dx + 100, dy + 9, 64, 18, 4, 'rgba(60,30,18,0.35)', 3);
  // Brass handle.
  ctx.fillStyle = '#f5c451';
  ctx.beginPath();
  ctx.arc(dx + 154, dy + 18, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(dx + 152.5, dy + 16.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Corner rivets on the walls add a neat diorama feel.
  const corners: Array<[number, number]> = [
    [RX + 18, RY + 18],
    [RX + RW - 18, RY + 18],
    [RX + 18, RY + RH - 18],
    [RX + RW - 18, RY + RH - 18],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
