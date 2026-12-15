import Phaser from 'phaser';
import { OBJECT_DEFS } from '../data/objects';

type Ctx = CanvasRenderingContext2D;
type Painter = (c: Ctx) => void;
type Stops = Array<[number, string]>;

const SIZE = 256;
export const OBJECT_TEXTURE_SIZE = SIZE;
/** Baked art fills ~200/256 of the square; scale sprites by 1.28 so visuals match physics radii. */
export const OBJECT_TEXTURE_PADDING = 1.28;

// ── Tiny canvas helpers ───────────────────────────────────────────────────
function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.lineTo(x + w - rad, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rad);
  c.lineTo(x + w, y + h - rad);
  c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  c.lineTo(x + rad, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rad);
  c.lineTo(x, y + rad);
  c.quadraticCurveTo(x, y, x + rad, y);
  c.closePath();
}

function lin(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Stops): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}

function rad(c: Ctx, cx: number, cy: number, r0: number, r1: number, stops: Stops, fx = cx, fy = cy): CanvasGradient {
  const g = c.createRadialGradient(fx, fy, r0, cx, cy, r1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}

function fillRR(c: Ctx, x: number, y: number, w: number, h: number, r: number, style: string | CanvasGradient): void {
  rr(c, x, y, w, h, r);
  c.fillStyle = style;
  c.fill();
}

function strokeRR(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  style: string | CanvasGradient,
  lw: number,
): void {
  rr(c, x, y, w, h, r);
  c.strokeStyle = style;
  c.lineWidth = lw;
  c.stroke();
}

function ell(c: Ctx, cx: number, cy: number, rx: number, ry: number, style: string | CanvasGradient, rot = 0): void {
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = style;
  c.fill();
}

function circ(c: Ctx, cx: number, cy: number, r: number, style: string | CanvasGradient): void {
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fillStyle = style;
  c.fill();
}

function line(
  c: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  style: string | CanvasGradient,
  lw: number,
  cap: CanvasLineCap = 'round',
): void {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.strokeStyle = style;
  c.lineWidth = lw;
  c.lineCap = cap;
  c.stroke();
}

function poly(c: Ctx, pts: Array<[number, number]>, style: string | CanvasGradient, stroke?: string, lw = 3): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
  c.closePath();
  c.fillStyle = style;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.stroke();
  }
}

function starPath(c: Ctx, cx: number, cy: number, spikes: number, outer: number, inner: number, rot = -Math.PI / 2): void {
  c.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / spikes;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
}

function gloss(c: Ctx, cx: number, cy: number, r: number, a0: number, a1: number, alpha = 0.45, lw = 8): void {
  c.beginPath();
  c.arc(cx, cy, r, a0, a1);
  c.strokeStyle = `rgba(255,255,255,${alpha})`;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.stroke();
}

// ── TINY ──────────────────────────────────────────────────────────────────
const paintCoin: Painter = (c) => {
  c.save();
  c.translate(128, 128);
  c.rotate(-0.14);
  circ(c, 0, 0, 94, lin(c, -80, -90, 80, 90, [[0, '#fff2ad'], [0.5, '#f6c443'], [1, '#d78a18']]));
  circ(c, 0, 0, 84, lin(c, -70, -80, 70, 80, [[0, '#ffe784'], [0.55, '#f7b62b'], [1, '#e1951c']]));
  circ(c, 0, 0, 63, rad(c, 0, 0, 8, 66, [[0, '#fff3b4'], [0.7, '#fbc944'], [1, '#eda52a']], -18, -24));
  c.beginPath();
  c.arc(0, 0, 63, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(196,120,20,0.75)';
  c.lineWidth = 6;
  c.stroke();
  starPath(c, 0, 2, 5, 38, 17);
  c.fillStyle = lin(c, -30, -30, 30, 34, [[0, '#fff8d6'], [1, '#f2a91d']]);
  c.fill();
  c.strokeStyle = 'rgba(176,104,14,0.8)';
  c.lineWidth = 3.5;
  c.lineJoin = 'round';
  c.stroke();
  gloss(c, 0, 0, 75, -2.55, -1.45, 0.6, 8);
  gloss(c, 0, 0, 75, 0.4, 0.8, 0.25, 5);
  c.restore();
};

const paintPencil: Painter = (c) => {
  c.save();
  c.translate(128, 128);
  c.rotate(-Math.PI / 4);
  // eraser
  fillRR(c, -114, -20, 34, 40, 10, lin(c, 0, -20, 0, 20, [[0, '#ffb1c8'], [1, '#f06b95']]));
  // ferrule
  fillRR(c, -88, -22, 22, 44, 4, lin(c, 0, -22, 0, 22, [[0, '#f4f7fb'], [0.45, '#b7c1cf'], [0.7, '#eef2f7'], [1, '#8e9aad']]));
  line(c, -81, -21, -81, 21, 'rgba(70,80,100,0.35)', 2.5, 'butt');
  line(c, -74, -21, -74, 21, 'rgba(70,80,100,0.28)', 2.5, 'butt');
  // wooden cone + lead
  poly(c, [[68, -21], [108, 0], [68, 21]], lin(c, 68, -21, 68, 21, [[0, '#ffe2b8'], [0.5, '#efc18a'], [1, '#d69f66']]));
  poly(c, [[95, -8.4], [112, 0], [95, 8.4]], '#3c3348');
  line(c, 86, -11, 102, -4, 'rgba(120,80,40,0.28)', 2.2);
  // body
  fillRR(c, -68, -22, 140, 44, 4, lin(c, 0, -22, 0, 22, [[0, '#fff08a'], [0.3, '#ffd94a'], [0.7, '#f9be2d'], [1, '#e59d1b']]));
  line(c, -66, -8, 66, -8, 'rgba(255,255,255,0.42)', 3, 'butt');
  line(c, -66, 8, 66, 8, 'rgba(170,105,10,0.26)', 3, 'butt');
  line(c, -64, -19, 64, -19, 'rgba(255,255,255,0.5)', 2.2, 'butt');
  line(c, 68, -22, 68, 22, 'rgba(140,90,15,0.32)', 3, 'butt');
  line(c, -5, -21, -5, 21, 'rgba(190,120,15,0.12)', 2, 'butt');
  c.restore();
};

const paintEraser: Painter = (c) => {
  c.save();
  c.translate(128, 132);
  c.rotate(-0.24);
  // bottom thickness
  fillRR(c, -82, -36, 164, 86, 22, lin(c, 0, -36, 0, 50, [[0, '#ff9bbb'], [0.55, '#f56f99'], [1, '#c94373']]));
  // top face
  fillRR(c, -82, -50, 164, 68, 22, lin(c, 0, -50, 0, 18, [[0, '#ffc4d5'], [0.55, '#ff90b0'], [1, '#ff769f']]));
  // sleeve band
  fillRR(c, -28, -50, 60, 100, 8, lin(c, 0, -50, 0, 50, [[0, '#7db4ff'], [0.5, '#4a85ec'], [1, '#2f61c9']]));
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.fillRect(-22, -38, 8, 68);
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(-6, -38, 4, 68);
  // shine
  line(c, -68, -37, 54, -37, 'rgba(255,255,255,0.65)', 5, 'round');
  // corner nibble
  line(c, 74, -50, 82, -24, 'rgba(180,60,100,0.35)', 4, 'round');
  c.restore();
};

const paintButton: Painter = (c) => {
  circ(c, 128, 128, 94, lin(c, 60, 40, 200, 210, [[0, '#ff9d8c'], [0.5, '#ef564f'], [1, '#b82835']]));
  circ(c, 128, 128, 78, rad(c, 128, 128, 10, 80, [[0, '#ff9e8f'], [0.7, '#ec554f'], [1, '#d13c41']], 106, 102));
  c.beginPath();
  c.arc(128, 128, 76, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(120,25,40,0.35)';
  c.lineWidth = 5;
  c.stroke();
  gloss(c, 128, 128, 83, -2.7, -1.55, 0.55, 9);
  const holes: Array<[number, number]> = [
    [104, 106],
    [152, 106],
    [104, 150],
    [152, 150],
  ];
  for (const [hx, hy] of holes) {
    circ(c, hx, hy, 14, '#842132');
    circ(c, hx + 1.5, hy + 2, 10.5, '#360c18');
    gloss(c, hx, hy, 12, 0.3, 1.5, 0.25, 3);
  }
  // thread cross
  c.lineCap = 'round';
  c.strokeStyle = '#fff1dd';
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(101, 104);
  c.lineTo(155, 152);
  c.moveTo(155, 104);
  c.lineTo(101, 152);
  c.stroke();
  c.strokeStyle = 'rgba(170,110,80,0.45)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(101, 104);
  c.lineTo(155, 152);
  c.moveTo(155, 104);
  c.lineTo(101, 152);
  c.stroke();
};

const paintPaperclip: Painter = (c) => {
  c.save();
  c.translate(134, 128);
  c.rotate(-0.42);
  const path = new Path2D(
    'M21.44 11.05 L12.25 20.24 A6 6 0 0 1 3.76 11.75 L12.95 2.56 A4 4 0 0 1 18.61 8.22 L9.41 17.41 A2 2 0 0 1 6.58 14.58 L15.07 6.1',
  );
  c.scale(7.15, 7.15);
  c.translate(-12, -11.25);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = '#7387a3';
  c.lineWidth = 3.5;
  c.stroke(path);
  c.strokeStyle = lin(c, 0, 0, 24, 24, [[0, '#ffffff'], [0.4, '#cfd9e8'], [1, '#8fa2bd']]);
  c.lineWidth = 2.5;
  c.stroke(path);
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineWidth = 0.65;
  c.stroke(path);
  c.restore();
};

// ── SMALL ─────────────────────────────────────────────────────────────────
const paintBook: Painter = (c) => {
  c.save();
  c.translate(128, 130);
  c.rotate(-0.12);
  // page block peeking out right/bottom
  fillRR(c, -62, -56, 156, 138, 12, lin(c, 0, -56, 0, 82, [[0, '#fffaf0'], [1, '#e7d4b4']]));
  c.strokeStyle = 'rgba(150,120,80,0.35)';
  c.lineWidth = 2.5;
  for (let i = 0; i < 5; i += 1) {
    c.beginPath();
    c.moveTo(84, -44 + i * 23);
    c.lineTo(94, -44 + i * 23);
    c.stroke();
  }
  line(c, -54, 76, 86, 76, 'rgba(150,120,80,0.3)', 2.5, 'butt');
  // cover
  fillRR(c, -80, -76, 158, 142, 14, lin(c, -70, -76, 70, 66, [[0, '#37c2b2'], [0.55, '#1c9996'], [1, '#126a78']]));
  // spine
  c.save();
  rr(c, -80, -76, 158, 142, 14);
  c.clip();
  c.fillStyle = '#0f5c6c';
  c.fillRect(-80, -76, 26, 142);
  c.fillStyle = 'rgba(255,255,255,0.22)';
  c.fillRect(-62, -76, 4, 142);
  c.restore();
  // cover frame + label
  strokeRR(c, -44, -62, 108, 114, 8, 'rgba(255,214,122,0.75)', 3.5);
  fillRR(c, -30, -46, 80, 38, 7, 'rgba(255,247,230,0.94)');
  c.fillStyle = '#1d8a8c';
  c.fillRect(-18, -34, 44, 6);
  c.fillStyle = 'rgba(29,138,140,0.45)';
  c.fillRect(-18, -22, 56, 4);
  // little emblem
  circ(c, 22, 22, 17, 'rgba(255,214,122,0.25)');
  starPath(c, 22, 22, 5, 13, 5.6);
  c.fillStyle = '#ffd67a';
  c.fill();
  gloss(c, 0, 0, 0, 0, 0, 0);
  line(c, -40, -66, 48, -66, 'rgba(255,255,255,0.35)', 3.5);
  // bookmark ribbon
  c.fillStyle = '#ff7c70';
  c.beginPath();
  c.moveTo(40, -76);
  c.lineTo(58, -76);
  c.lineTo(58, -26);
  c.lineTo(49, -34);
  c.lineTo(40, -26);
  c.closePath();
  c.fill();
  c.restore();
};

const paintMug: Painter = (c) => {
  // handle
  c.save();
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(170, 108);
  c.bezierCurveTo(232, 92, 238, 176, 162, 172);
  c.strokeStyle = '#c9473f';
  c.lineWidth = 24;
  c.stroke();
  c.strokeStyle = '#ff866d';
  c.lineWidth = 15;
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.lineWidth = 4;
  c.stroke();
  c.restore();
  // body
  c.beginPath();
  c.moveTo(56, 88);
  c.lineTo(68, 192);
  c.quadraticCurveTo(70, 218, 96, 218);
  c.lineTo(140, 218);
  c.quadraticCurveTo(166, 218, 168, 192);
  c.lineTo(180, 88);
  c.closePath();
  c.fillStyle = lin(c, 60, 88, 176, 218, [[0, '#ffab8a'], [0.45, '#f8745c'], [1, '#cf4844']]);
  c.fill();
  c.save();
  c.clip();
  // cream band
  c.fillStyle = 'rgba(255,246,230,0.94)';
  c.fillRect(50, 136, 150, 24);
  c.fillStyle = '#f27962';
  for (let i = 0; i < 6; i += 1) c.fillRect(66 + i * 20, 144, 10, 8);
  // highlights / shading
  c.fillStyle = 'rgba(255,255,255,0.28)';
  c.fillRect(74, 96, 14, 110);
  c.fillStyle = 'rgba(80,15,20,0.18)';
  c.fillRect(156, 96, 20, 130);
  c.restore();
  // rim + coffee
  ell(c, 118, 88, 62, 22, '#ffe1cf');
  ell(c, 118, 89, 52, 16, rad(c, 118, 89, 2, 52, [[0, '#7a4a2e'], [0.7, '#4b2716'], [1, '#2e160c']]));
  c.beginPath();
  c.ellipse(118, 89, 52, 16, 0, 0.15, Math.PI - 0.2);
  c.strokeStyle = 'rgba(255,255,255,0.22)';
  c.lineWidth = 3.5;
  c.lineCap = 'round';
  c.stroke();
  // steam
  c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.lineWidth = 6;
  c.lineCap = 'round';
  for (const ox of [-24, 6, 34]) {
    c.beginPath();
    c.moveTo(118 + ox, 66);
    c.bezierCurveTo(108 + ox, 52, 124 + ox, 44, 114 + ox, 28);
    c.stroke();
  }
};

const paintPhone: Painter = (c) => {
  c.save();
  c.translate(128, 128);
  c.rotate(-0.17);
  // side buttons
  fillRR(c, 88, 16, 16, 22, 5, '#2f3550');
  fillRR(c, 152, 16, 16, 30, 5, '#2f3550');
  // body
  fillRR(c, -64, -106, 128, 212, 28, lin(c, -64, -106, 64, 106, [[0, '#3d4462'], [0.45, '#1c2035'], [1, '#0e1120']]));
  strokeRR(c, -60, -102, 120, 204, 25, 'rgba(255,255,255,0.16)', 2.5);
  // screen
  fillRR(c, -54, -94, 108, 188, 20, lin(c, -54, -94, 54, 94, [[0, '#5b6cf0'], [0.45, '#9a4de0'], [1, '#ff6fae']]));
  c.save();
  rr(c, -54, -94, 108, 188, 20);
  c.clip();
  // wallpaper glow
  circ(c, 28, 34, 76, 'rgba(255,170,220,0.30)');
  circ(c, -36, -40, 62, 'rgba(120,230,255,0.28)');
  c.fillStyle = 'rgba(255,255,255,0.12)';
  c.beginPath();
  c.moveTo(-60, -94);
  c.lineTo(20, -94);
  c.lineTo(-20, 94);
  c.lineTo(-60, 94);
  c.closePath();
  c.fill();
  c.restore();
  // app icons
  const icons: Array<[number, number, string]> = [
    [-32, -42, '#ffd166'],
    [0, -42, '#6ee7d8'],
    [32, -42, '#ff9bb5'],
    [-32, -8, '#ff8f6b'],
    [0, -8, '#ffffff'],
    [32, -8, '#a7b8ff'],
    [-32, 26, '#8ce99a'],
    [0, 26, '#ffe066'],
    [32, 26, '#f7a8ff'],
  ];
  for (const [ax, ay, color] of icons) {
    fillRR(c, ax - 11, ay - 11, 22, 22, 7, 'rgba(255,255,255,0.25)');
    fillRR(c, ax - 9, ay - 9, 18, 18, 6, color);
  }
  fillRR(c, -42, 58, 84, 20, 10, 'rgba(255,255,255,0.26)');
  fillRR(c, -28, 65, 20, 6, 3, 'rgba(255,255,255,0.72)');
  fillRR(c, 0, 65, 12, 6, 3, 'rgba(255,255,255,0.55)');
  fillRR(c, 18, 65, 12, 6, 3, 'rgba(255,255,255,0.55)');
  // notch
  fillRR(c, -22, -90, 44, 10, 5, '#0b0d1a');
  // screen glare
  c.strokeStyle = 'rgba(255,255,255,0.4)';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-42, -68);
  c.lineTo(-30, -84);
  c.stroke();
  c.restore();
};

const paintToy: Painter = (c) => {
  // tail
  c.beginPath();
  c.moveTo(66, 144);
  c.quadraticCurveTo(34, 128, 42, 100);
  c.quadraticCurveTo(66, 112, 88, 128);
  c.closePath();
  c.fillStyle = lin(c, 40, 100, 80, 140, [[0, '#ffe16a'], [1, '#f5b833']]);
  c.fill();
  // body
  ell(c, 116, 158, 76, 56, rad(c, 116, 158, 12, 82, [[0, '#fff08c'], [0.55, '#ffd84c'], [1, '#f1ad28']], 96, 136));
  // wing
  c.beginPath();
  c.moveTo(88, 152);
  c.quadraticCurveTo(114, 130, 148, 150);
  c.quadraticCurveTo(124, 178, 88, 152);
  c.closePath();
  c.fillStyle = lin(c, 90, 140, 142, 170, [[0, '#ffe577'], [1, '#f0ac24']]);
  c.fill();
  c.strokeStyle = 'rgba(180,110,20,0.35)';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(96, 153);
  c.quadraticCurveTo(116, 144, 138, 150);
  c.stroke();
  // head
  circ(c, 156, 104, 48, rad(c, 156, 104, 8, 52, [[0, '#fff29a'], [0.55, '#ffd94d'], [1, '#f3b32b']], 140, 86));
  // beak
  ell(c, 204, 110, 28, 13, lin(c, 180, 100, 224, 120, [[0, '#ffa23c'], [1, '#ef6f17']]), 0.08);
  ell(c, 200, 122, 23, 9, '#e46612');
  gloss(c, 200, 106, 20, -2.6, -1.5, 0.45, 3.5);
  // cheek + eye
  ell(c, 150, 122, 14, 9, 'rgba(255,130,120,0.4)');
  circ(c, 170, 94, 10, '#2c2520');
  circ(c, 173, 90, 3.5, '#ffffff');
  circ(c, 166, 98, 1.8, 'rgba(255,255,255,0.6)');
  // body highlight
  gloss(c, 116, 158, 60, 2.5, 3.5, 0.35, 8);
};

const paintBottle: Painter = (c) => {
  // cap
  fillRR(c, 108, 22, 40, 24, 9, lin(c, 108, 22, 148, 46, [[0, '#5cc0f2'], [0.5, '#2c92db'], [1, '#1a6ab6']]));
  for (let x = 116; x <= 142; x += 8) line(c, x, 28, x, 41, 'rgba(255,255,255,0.25)', 2.5, 'butt');
  line(c, 112, 26, 142, 26, 'rgba(255,255,255,0.45)', 3);
  // neck
  fillRR(c, 112, 44, 32, 24, 4, lin(c, 112, 44, 144, 68, [[0, '#e6f8ff'], [0.5, '#b4e6fa'], [1, '#7cc7ea']]));
  // body
  const bodyGrad = lin(c, 88, 60, 168, 228, [[0, '#d8f6ff'], [0.35, '#9fe2fb'], [0.75, '#5fc0ea'], [1, '#3b9ad2']]);
  c.beginPath();
  c.moveTo(112, 64);
  c.lineTo(100, 82);
  c.quadraticCurveTo(88, 94, 88, 116);
  c.lineTo(88, 206);
  c.quadraticCurveTo(88, 230, 112, 230);
  c.lineTo(144, 230);
  c.quadraticCurveTo(168, 230, 168, 206);
  c.lineTo(168, 116);
  c.quadraticCurveTo(168, 94, 156, 82);
  c.lineTo(144, 64);
  c.closePath();
  c.fillStyle = bodyGrad;
  c.fill();
  // water inside
  c.save();
  c.clip();
  c.fillStyle = lin(c, 88, 110, 168, 230, [[0, 'rgba(90,200,250,0.55)'], [1, 'rgba(20,120,200,0.62)']]);
  c.fillRect(80, 106, 100, 130);
  c.beginPath();
  c.ellipse(128, 106, 42, 10, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(210,245,255,0.7)';
  c.fill();
  // label
  c.fillStyle = 'rgba(255,252,242,0.95)';
  c.fillRect(86, 128, 86, 54);
  c.fillStyle = '#2b9bd6';
  c.fillRect(86, 128, 86, 7);
  c.fillRect(86, 175, 86, 7);
  circ(c, 112, 155, 14, '#49b7e8');
  c.beginPath();
  c.moveTo(112, 144);
  c.quadraticCurveTo(123, 156, 118, 162);
  c.quadraticCurveTo(112, 167, 106, 162);
  c.quadraticCurveTo(101, 156, 112, 144);
  c.fillStyle = '#ffffff';
  c.fill();
  c.fillStyle = '#2b9bd6';
  c.fillRect(132, 146, 28, 5);
  c.fillStyle = 'rgba(43,155,214,0.55)';
  c.fillRect(132, 156, 20, 4);
  c.fillRect(132, 164, 26, 4);
  // bubbles
  circ(c, 150, 104, 5, 'rgba(255,255,255,0.45)');
  circ(c, 138, 94, 3, 'rgba(255,255,255,0.5)');
  c.restore();
  // glass highlights
  gloss(c, 103, 150, 0, 0, 0, 0);
  line(c, 101, 102, 101, 202, 'rgba(255,255,255,0.55)', 7);
  line(c, 156, 102, 156, 198, 'rgba(255,255,255,0.22)', 5);
};

const paintPlant: Painter = (c) => {
  const leaf = (angle: number, length: number, width: number, c1: string, c2: string, vein: string) => {
    c.save();
    c.translate(128, 152);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-width, -length * 0.35, -width * 0.72, -length * 0.82, 0, -length);
    c.bezierCurveTo(width * 0.72, -length * 0.82, width, -length * 0.35, 0, 0);
    c.closePath();
    c.fillStyle = lin(c, 0, 0, 0, -length, [[0, c1], [1, c2]]);
    c.fill();
    c.strokeStyle = 'rgba(12,60,35,0.3)';
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.moveTo(0, -8);
    c.quadraticCurveTo(4, -length * 0.5, 0, -length + 12);
    c.strokeStyle = vein;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.stroke();
    c.restore();
  };
  leaf(-1.12, 108, 32, '#1d6b43', '#3a9c62', 'rgba(150,225,160,0.6)');
  leaf(1.1, 112, 34, '#1f7047', '#3fa165', 'rgba(150,225,160,0.6)');
  leaf(-0.78, 124, 34, '#237a4c', '#4eb374', 'rgba(175,236,175,0.65)');
  leaf(0.78, 122, 34, '#237a4c', '#4eb374', 'rgba(175,236,175,0.65)');
  leaf(-0.42, 134, 36, '#2b8a55', '#63c283', 'rgba(190,245,190,0.7)');
  leaf(0.42, 132, 36, '#2b8a55', '#63c283', 'rgba(190,245,190,0.7)');
  leaf(0.02, 144, 37, '#32945d', '#7dd391', 'rgba(205,250,205,0.75)');
  // pot
  fillRR(c, 74, 154, 108, 28, 12, lin(c, 74, 154, 182, 182, [[0, '#f09e6d'], [0.5, '#dc7b52'], [1, '#b9543a']]));
  line(c, 86, 162, 170, 162, 'rgba(255,255,255,0.35)', 4.5);
  c.beginPath();
  c.moveTo(84, 180);
  c.lineTo(92, 224);
  c.quadraticCurveTo(94, 234, 108, 234);
  c.lineTo(148, 234);
  c.quadraticCurveTo(162, 234, 164, 224);
  c.lineTo(172, 180);
  c.closePath();
  c.fillStyle = lin(c, 80, 180, 176, 234, [[0, '#e8895c'], [0.55, '#ca6a47'], [1, '#9f4732']]);
  c.fill();
  c.fillStyle = 'rgba(60,20,15,0.18)';
  c.beginPath();
  c.moveTo(146, 180);
  c.lineTo(172, 180);
  c.lineTo(164, 224);
  c.quadraticCurveTo(162, 234, 148, 234);
  c.closePath();
  c.fill();
  line(c, 102, 190, 100, 222, 'rgba(255,255,255,0.26)', 5);
};

const paintBox: Painter = (c) => {
  c.save();
  c.translate(128, 132);
  c.rotate(-0.05);
  // shadow under
  // top face
  poly(c, [[-92, -48], [0, -88], [92, -48], [0, -10]], lin(c, -60, -88, 60, -10, [[0, '#f6d59d'], [1, '#e2b271']]), 'rgba(120,75,35,0.35)', 3);
  // left face
  poly(c, [[-92, -48], [0, -10], [0, 94], [-86, 58]], lin(c, -80, -30, -10, 90, [[0, '#e0a35f'], [1, '#c18346']]), 'rgba(110,65,30,0.3)', 3);
  // right face
  poly(c, [[0, -10], [92, -48], [86, 58], [0, 94]], lin(c, 20, -10, 80, 90, [[0, '#c98a4c'], [1, '#a86a36']]), 'rgba(95,55,25,0.35)', 3);
  // packing tape across top
  c.beginPath();
  c.moveTo(-24, -74);
  c.lineTo(-4, -82);
  c.lineTo(24, -40);
  c.lineTo(4, -32);
  c.closePath();
  c.fillStyle = 'rgba(255,240,200,0.75)';
  c.fill();
  line(c, -24, -74, -4, -82, 'rgba(255,255,255,0.5)', 2.5);
  // tape down the right face
  poly(c, [[4, -32], [24, -40], [20, 50], [0, 58]], 'rgba(255,236,190,0.5)');
  // flap seam
  c.strokeStyle = 'rgba(105,60,25,0.4)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-92, -48);
  c.lineTo(0, -10);
  c.lineTo(92, -48);
  c.stroke();
  // fragile label on right face
  c.save();
  c.translate(48, 30);
  c.transform(0.86, 0.36, 0, 1, 0, 0);
  c.rotate(-0.02);
  fillRR(c, -26, -24, 52, 48, 5, 'rgba(255,248,232,0.95)');
  c.strokeStyle = '#d64b45';
  c.lineWidth = 4.5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-13, -10);
  c.lineTo(0, 6);
  c.lineTo(13, -10);
  c.moveTo(0, -14);
  c.lineTo(0, 12);
  c.stroke();
  c.fillStyle = '#b57138';
  c.fillRect(-13, 17, 26, 3.5);
  c.restore();
  // barcode on left face
  c.save();
  c.translate(-46, 34);
  c.transform(0.86, -0.36, 0, 1, 0, 0);
  c.rotate(0.02);
  fillRR(c, -24, -16, 48, 32, 4, 'rgba(255,248,232,0.9)');
  c.fillStyle = '#3b3030';
  for (let i = 0; i < 9; i += 1) c.fillRect(-17 + i * 4.2, -8, i % 3 === 0 ? 3 : 1.8, 17);
  c.restore();
  // edge highlights
  line(c, 0, -10, 0, 92, 'rgba(255,255,255,0.2)', 3.5);
  line(c, -90, -46, -2, -10, 'rgba(255,255,255,0.22)', 3.5);
  c.restore();
};

// ── MEDIUM ────────────────────────────────────────────────────────────────
const paintChair: Painter = (c) => {
  const wood = lin(c, 0, 120, 0, 236, [[0, '#bb8257'], [0.5, '#a26b46'], [1, '#7f4f34']]);
  // back legs
  fillRR(c, 76, 128, 18, 100, 7, '#875639');
  fillRR(c, 162, 128, 18, 100, 7, '#875639');
  // back posts
  fillRR(c, 68, 40, 20, 118, 10, lin(c, 68, 40, 88, 150, [[0, '#c28a5d'], [1, '#95603f']]));
  fillRR(c, 168, 40, 20, 118, 10, lin(c, 168, 40, 188, 150, [[0, '#b77f54'], [1, '#8b5839']]));
  // back panel
  fillRR(c, 82, 62, 92, 82, 18, lin(c, 82, 62, 174, 144, [[0, '#47aaa2'], [0.55, '#2f8685'], [1, '#236a70']]));
  // top rail
  fillRR(c, 58, 30, 140, 46, 23, lin(c, 58, 30, 198, 76, [[0, '#c99262'], [0.6, '#a9714a'], [1, '#865437']]));
  line(c, 76, 40, 180, 40, 'rgba(255,255,255,0.3)', 4.5);
  // buttons on back cushion
  for (const [bx, by] of [
    [108, 88],
    [148, 88],
    [108, 118],
    [148, 118],
  ]) {
    circ(c, bx, by, 4.5, 'rgba(15,60,65,0.45)');
    circ(c, bx - 1, by - 1, 2, 'rgba(190,240,235,0.45)');
  }
  // seat cushion
  fillRR(c, 52, 138, 152, 50, 22, lin(c, 52, 138, 204, 188, [[0, '#4cb2a8'], [0.55, '#2f8a88'], [1, '#226f73']]));
  line(c, 70, 148, 186, 148, 'rgba(255,255,255,0.32)', 4.5);
  fillRR(c, 52, 176, 152, 24, 12, lin(c, 60, 180, 196, 200, [[0, '#bd8559'], [1, '#8d5a3b']]));
  // front legs
  fillRR(c, 58, 188, 20, 50, 8, wood);
  fillRR(c, 178, 188, 20, 50, 8, wood);
  line(c, 64, 198, 64, 226, 'rgba(255,255,255,0.25)', 4);
  line(c, 184, 198, 184, 226, 'rgba(255,255,255,0.2)', 4);
};

const paintBin: Painter = (c) => {
  // body
  c.beginPath();
  c.moveTo(58, 76);
  c.lineTo(76, 218);
  c.quadraticCurveTo(78, 232, 92, 232);
  c.lineTo(164, 232);
  c.quadraticCurveTo(178, 232, 180, 218);
  c.lineTo(198, 76);
  c.closePath();
  c.fillStyle = lin(c, 58, 76, 200, 232, [[0, '#7a98ab'], [0.45, '#516f86'], [1, '#344c63']]);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 7; i += 1) {
    const x = 78 + i * 17;
    const topX = 64 + i * 21;
    line(c, topX, 84, x, 228, 'rgba(255,255,255,0.10)', 4, 'butt');
    line(c, topX + 6, 84, x + 7, 228, 'rgba(15,25,40,0.16)', 4, 'butt');
  }
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.fillRect(82, 88, 16, 138);
  c.restore();
  // rim
  ell(c, 128, 76, 70, 24, lin(c, 68, 56, 188, 100, [[0, '#9cb7c8'], [0.5, '#6f8da3'], [1, '#4b677f']]));
  ell(c, 128, 77, 57, 17, '#1e2c3b');
  c.beginPath();
  c.ellipse(128, 77, 57, 17, 0, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(255,255,255,0.25)';
  c.lineWidth = 3;
  c.stroke();
  // crumpled paper balls
  const ball = (cx: number, cy: number, r: number) => {
    poly(
      c,
      [
        [cx - r, cy + r * 0.15],
        [cx - r * 0.6, cy - r * 0.8],
        [cx + r * 0.2, cy - r * 0.95],
        [cx + r * 0.95, cy - r * 0.25],
        [cx + r * 0.75, cy + r * 0.7],
        [cx - r * 0.1, cy + r * 0.9],
      ],
      lin(c, cx - r, cy - r, cx + r, cy + r, [[0, '#ffffff'], [0.6, '#e9e6e0'], [1, '#c3c2c6']]),
      'rgba(90,95,110,0.4)',
      3,
    );
    c.strokeStyle = 'rgba(120,125,140,0.4)';
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - r * 0.4, cy - r * 0.2);
    c.lineTo(cx + r * 0.1, cy + r * 0.1);
    c.lineTo(cx + r * 0.5, cy - r * 0.3);
    c.moveTo(cx - r * 0.1, cy + r * 0.5);
    c.lineTo(cx + r * 0.25, cy + r * 0.25);
    c.stroke();
  };
  ball(104, 68, 24);
  ball(144, 56, 26);
  ball(164, 78, 18);
};

const paintNightstand: Painter = (c) => {
  // legs
  fillRR(c, 64, 208, 16, 30, 6, '#7a4f34');
  fillRR(c, 176, 208, 16, 30, 6, '#7a4f34');
  // body
  fillRR(c, 52, 74, 152, 152, 14, lin(c, 52, 74, 204, 226, [[0, '#b88255'], [0.5, '#9d6a45'], [1, '#7f5237']]));
  // top slab
  fillRR(c, 38, 42, 180, 54, 16, lin(c, 38, 42, 218, 96, [[0, '#edc28e'], [0.5, '#d6a36c'], [1, '#b27e50']]));
  line(c, 56, 52, 200, 52, 'rgba(255,255,255,0.38)', 5);
  c.fillStyle = 'rgba(80,45,25,0.25)';
  c.fillRect(54, 92, 148, 6);
  // drawers
  fillRR(c, 66, 102, 124, 48, 10, lin(c, 66, 102, 190, 150, [[0, '#d9aa76'], [1, '#b98557']]));
  strokeRR(c, 66, 102, 124, 48, 10, 'rgba(90,55,30,0.35)', 3);
  line(c, 78, 110, 178, 110, 'rgba(255,255,255,0.25)', 3.5);
  fillRR(c, 66, 158, 124, 52, 10, lin(c, 66, 158, 190, 210, [[0, '#d3a16d'], [1, '#b17c50']]));
  strokeRR(c, 66, 158, 124, 52, 10, 'rgba(90,55,30,0.35)', 3);
  line(c, 78, 166, 168, 166, 'rgba(255,255,255,0.22)', 3.5);
  // knobs
  for (const ky of [126, 184]) {
    circ(c, 128, ky + 2, 11, 'rgba(70,40,20,0.3)');
    circ(c, 128, ky, 10, lin(c, 118, ky - 10, 138, ky + 10, [[0, '#fff2b8'], [0.5, '#f3c54f'], [1, '#c88a22']]));
    circ(c, 125, ky - 3, 3, 'rgba(255,255,255,0.7)');
  }
  // wood grain
  c.strokeStyle = 'rgba(100,60,30,0.14)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(160, 112);
  c.quadraticCurveTo(172, 122, 164, 140);
  c.moveTo(150, 168);
  c.quadraticCurveTo(166, 180, 158, 198);
  c.stroke();
};

const paintSmallTable: Painter = (c) => {
  // back leg
  line(c, 128, 132, 128, 212, '#8e5d3c', 14);
  // side legs
  line(c, 70, 124, 52, 228, lin(c, 52, 120, 70, 230, [[0, '#b27a4f'], [1, '#7e5035']]), 16);
  line(c, 186, 124, 204, 228, lin(c, 186, 120, 204, 230, [[0, '#a97249'], [1, '#74482f']]), 16);
  // rim / apron
  ell(c, 128, 104, 102, 46, lin(c, 30, 60, 220, 140, [[0, '#b27a4c'], [0.5, '#93623e'], [1, '#7d5034']]));
  // top
  ell(c, 128, 88, 102, 46, lin(c, 40, 50, 210, 130, [[0, '#f2cb98'], [0.45, '#d8a56d'], [1, '#b98251']]));
  c.beginPath();
  c.ellipse(128, 88, 88, 38, 0, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(110,70,40,0.25)';
  c.lineWidth = 4;
  c.stroke();
  c.beginPath();
  c.ellipse(128, 86, 74, 31, 0, 3.5, 5.9);
  c.strokeStyle = 'rgba(255,255,255,0.36)';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.stroke();
  // wood grain rings
  for (const r of [52, 28]) {
    c.beginPath();
    c.ellipse(128, 90, r + 22, r * 0.44, 0, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(120,78,45,0.16)';
    c.lineWidth = 3;
    c.stroke();
  }
  // little vase with a flower
  fillRR(c, 116, 56, 24, 38, 10, lin(c, 116, 56, 140, 94, [[0, '#7fd4e8'], [1, '#3b9ec4']]));
  line(c, 125, 60, 125, 40, '#3d9a62', 4.5);
  line(c, 126, 50, 140, 38, '#3d9a62', 4);
  circ(c, 128, 34, 11, '#ffd166');
  circ(c, 128, 34, 5, '#f08a4b');
  circ(c, 143, 35, 8, '#ff9bb5');
  circ(c, 143, 35, 3.5, '#fff0a8');
  line(c, 120, 66, 120, 84, 'rgba(255,255,255,0.45)', 4);
  // a small book on the table
  fillRR(c, 64, 76, 42, 22, 5, '#2f8f93');
  line(c, 68, 82, 102, 82, 'rgba(255,255,255,0.4)', 3);
};

const paintFloorLamp: Painter = (c) => {
  // soft glow
  const glow = c.createRadialGradient(128, 96, 20, 128, 100, 122);
  glow.addColorStop(0, 'rgba(255,226,140,0.45)');
  glow.addColorStop(1, 'rgba(255,226,140,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 256, 256);
  // base
  ell(c, 128, 226, 52, 18, lin(c, 76, 210, 180, 244, [[0, '#7c8aa3'], [0.5, '#4d5b74'], [1, '#2e3950']]));
  ell(c, 128, 222, 44, 13, 'rgba(255,255,255,0.14)');
  // stem
  fillRR(c, 121, 112, 14, 112, 6, lin(c, 121, 112, 135, 224, [[0, '#ffe7a0'], [0.45, '#d9a84e'], [1, '#9c6c2e']]));
  line(c, 124, 122, 124, 210, 'rgba(255,255,255,0.5)', 3.5);
  // shade
  c.beginPath();
  c.moveTo(100, 34);
  c.lineTo(156, 34);
  c.quadraticCurveTo(160, 34, 163, 44);
  c.lineTo(190, 118);
  c.quadraticCurveTo(192, 130, 178, 132);
  c.lineTo(78, 132);
  c.quadraticCurveTo(64, 130, 66, 118);
  c.lineTo(93, 44);
  c.quadraticCurveTo(96, 34, 100, 34);
  c.closePath();
  c.fillStyle = lin(c, 70, 34, 190, 132, [[0, '#fff0b8'], [0.45, '#ffd36b'], [1, '#f0a63a']]);
  c.fill();
  c.strokeStyle = 'rgba(170,100,25,0.35)';
  c.lineWidth = 4;
  c.stroke();
  // shade ribs
  c.strokeStyle = 'rgba(190,120,35,0.25)';
  c.lineWidth = 3;
  for (const ox of [-24, 0, 24]) {
    c.beginPath();
    c.moveTo(128 + ox * 0.55, 35);
    c.lineTo(128 + ox * 1.45, 131);
    c.stroke();
  }
  // inner light
  ell(c, 128, 130, 50, 8, 'rgba(255,250,220,0.9)');
  // top cap
  fillRR(c, 102, 26, 52, 14, 7, '#c68f3d');
  line(c, 108, 30, 148, 30, 'rgba(255,255,255,0.45)', 3);
  // pull chain
  line(c, 166, 128, 166, 162, '#d9b25a', 3.5);
  circ(c, 166, 167, 6, '#ffe28a');
};

// ── LARGE ─────────────────────────────────────────────────────────────────
const paintSofa: Painter = (c) => {
  const tealA = '#48afa8';
  const tealB = '#2a8588';
  const tealC = '#1d676f';
  // legs
  for (const lx of [50, 188]) {
    fillRR(c, lx, 208, 18, 28, 6, '#7e5338');
  }
  // backrest
  fillRR(c, 28, 38, 200, 86, 32, lin(c, 28, 38, 228, 124, [[0, '#3d9d9a'], [0.5, '#2b8588'], [1, '#1f6b73']]));
  // back cushions
  for (const [bx, bw] of [
    [42, 54],
    [100, 56],
    [160, 54],
  ] as Array<[number, number]>) {
    fillRR(c, bx, 52, bw, 62, 22, lin(c, bx, 52, bx, 114, [[0, '#55b9b1'], [1, '#338e90']]));
    line(c, bx + 12, 60, bx + bw - 12, 60, 'rgba(255,255,255,0.22)', 4);
  }
  // armrests
  fillRR(c, 16, 82, 52, 130, 25, lin(c, 16, 82, 68, 212, [[0, '#3f9f9b'], [0.55, '#2b8185'], [1, '#1d646d']]));
  fillRR(c, 188, 82, 52, 130, 25, lin(c, 188, 82, 240, 212, [[0, '#389692'], [0.55, '#27787e'], [1, '#1b5e68']]));
  line(c, 28, 94, 28, 190, 'rgba(255,255,255,0.3)', 5);
  line(c, 200, 94, 200, 190, 'rgba(255,255,255,0.2)', 5);
  // seat cushions
  for (const [sx, sw] of [
    [56, 48],
    [104, 48],
    [152, 48],
  ] as Array<[number, number]>) {
    fillRR(c, sx, 112, sw, 76, 18, lin(c, sx, 112, sx, 188, [[0, tealA], [0.6, tealB], [1, '#237378']]));
    line(c, sx + 8, 120, sx + sw - 8, 120, 'rgba(255,255,255,0.22)', 3.5);
  }
  // front rail
  fillRR(c, 44, 180, 168, 42, 18, lin(c, 44, 180, 212, 222, [[0, '#2c8688'], [1, tealC]]));
  line(c, 62, 190, 194, 190, 'rgba(255,255,255,0.16)', 4);
  // throw pillows
  c.save();
  c.translate(82, 128);
  c.rotate(-0.22);
  fillRR(c, -23, -23, 46, 46, 13, lin(c, -23, -23, 23, 23, [[0, '#ffd775'], [1, '#ecab37']]));
  strokeRR(c, -14, -14, 28, 28, 8, 'rgba(150,95,20,0.35)', 3);
  c.restore();
  c.save();
  c.translate(174, 128);
  c.rotate(0.2);
  fillRR(c, -22, -22, 44, 44, 13, lin(c, -22, -22, 22, 22, [[0, '#ffb3bf'], [1, '#e97a92']]));
  strokeRR(c, -13, -13, 26, 26, 8, 'rgba(140,45,70,0.3)', 3);
  c.restore();
  // middle cushion accent pillow
  c.save();
  c.translate(128, 130);
  c.rotate(0.06);
  fillRR(c, -17, -15, 34, 34, 10, lin(c, -17, -15, 17, 19, [[0, '#9ad7f0'], [1, '#5aaed3']]));
  c.restore();
};

const paintWardrobe: Painter = (c) => {
  // feet
  fillRR(c, 60, 214, 20, 26, 6, '#6f452c');
  fillRR(c, 176, 214, 20, 26, 6, '#6f452c');
  // body
  fillRR(c, 46, 50, 164, 178, 14, lin(c, 46, 50, 210, 228, [[0, '#c28d5d'], [0.5, '#a57149'], [1, '#815336']]));
  // cornice
  fillRR(c, 34, 32, 188, 36, 12, lin(c, 34, 32, 222, 68, [[0, '#d6a271'], [0.5, '#b27c50'], [1, '#8e5c3c']]));
  line(c, 48, 40, 208, 40, 'rgba(255,255,255,0.35)', 4.5);
  fillRR(c, 44, 62, 168, 12, 4, 'rgba(65,35,20,0.3)');
  // doors
  const door = (x: number, flip: boolean) => {
    fillRR(c, x, 78, 64, 132, 9, lin(c, x, 78, x + 64, 210, [[0, '#d8a773'], [0.5, '#c08b5c'], [1, '#9b6944']]));
    strokeRR(c, x, 78, 64, 132, 9, 'rgba(70,40,22,0.45)', 3.5);
    // panel insets
    strokeRR(c, x + 10, 90, 44, 48, 6, 'rgba(80,48,26,0.35)', 3.5);
    line(c, x + 16, 96, x + 48, 96, 'rgba(255,255,255,0.22)', 3);
    strokeRR(c, x + 10, 148, 44, 50, 6, 'rgba(80,48,26,0.35)', 3.5);
    line(c, x + 16, 154, x + 48, 154, 'rgba(255,255,255,0.2)', 3);
    line(c, x + 8, 84, x + 8, 200, 'rgba(255,255,255,0.2)', 3.5);
    // handle
    const hx = flip ? x + 8 : x + 56;
    fillRR(c, hx - 5, 128, 10, 40, 5, lin(c, hx - 5, 128, hx + 5, 168, [[0, '#fff3bd'], [0.5, '#f0c24c'], [1, '#b98022']]));
    fillRR(c, hx - 7, 126, 14, 8, 4, '#f7d36a');
    fillRR(c, hx - 7, 162, 14, 8, 4, '#eab94a');
  };
  door(56, false);
  door(136, true);
  // keyhole
  circ(c, 128, 136, 4.5, '#5a3a22');
  line(c, 128, 136, 128, 147, '#5a3a22', 3);
  // top left subtle highlight
  line(c, 54, 72, 54, 202, 'rgba(255,255,255,0.2)', 4);
  line(c, 202, 72, 202, 202, 'rgba(30,15,8,0.2)', 4);
};

const paintFridge: Painter = (c) => {
  // shadow/feet
  fillRR(c, 72, 226, 28, 14, 5, '#37414f');
  fillRR(c, 156, 226, 28, 14, 5, '#37414f');
  // body
  fillRR(c, 58, 24, 140, 208, 30, lin(c, 58, 24, 198, 232, [[0, '#c8f5e3'], [0.35, '#98e3cd'], [0.75, '#6cc7b4'], [1, '#4ba99b']]));
  strokeRR(c, 62, 28, 132, 200, 27, 'rgba(255,255,255,0.5)', 4);
  // door split
  c.save();
  rr(c, 58, 24, 140, 208, 30);
  c.clip();
  c.fillStyle = 'rgba(30,100,95,0.35)';
  c.fillRect(58, 103, 140, 7);
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(58, 110, 140, 3);
  // shading
  c.fillStyle = lin(c, 150, 0, 198, 0, [[0, 'rgba(20,90,90,0)'], [1, 'rgba(20,90,90,0.28)']]);
  c.fillRect(140, 24, 58, 208);
  c.restore();
  // chrome handles
  const handle = (x: number, y: number, h: number) => {
    fillRR(c, x - 6, y, 12, h, 6, lin(c, x - 6, y, x + 6, y, [[0, '#ffffff'], [0.5, '#cfdadd'], [1, '#8fa2a8']]));
    fillRR(c, x - 3, y + 4, 3, h - 8, 1.5, 'rgba(255,255,255,0.8)');
  };
  handle(80, 68, 32);
  handle(80, 122, 52);
  // magnets & notes
  c.save();
  c.translate(144, 134);
  c.rotate(-0.08);
  fillRR(c, -16, -16, 32, 32, 3, '#fff3b0');
  c.fillStyle = 'rgba(120,95,50,0.5)';
  c.fillRect(-9, -6, 18, 2.5);
  c.fillRect(-9, 0, 13, 2.5);
  circ(c, 0, -11, 4.5, '#ef5a5a');
  c.restore();
  c.save();
  c.translate(142, 174);
  c.rotate(0.1);
  fillRR(c, -14, -13, 30, 28, 3, '#ffd3dd');
  circ(c, 4, -9, 4.5, '#4d9be8');
  c.restore();
  circ(c, 160, 76, 9, '#ffd166');
  starPath(c, 160, 76, 5, 6, 2.6);
  c.fillStyle = '#fff7d0';
  c.fill();
  // brand badge
  fillRR(c, 118, 62, 44, 10, 5, 'rgba(30,110,100,0.35)');
};

const paintTv: Painter = (c) => {
  // stand base
  ell(c, 128, 216, 78, 16, lin(c, 50, 200, 206, 232, [[0, '#6b7694'], [0.5, '#434d68'], [1, '#262e45']]));
  ell(c, 128, 212, 68, 11, 'rgba(255,255,255,0.12)');
  fillRR(c, 112, 168, 32, 42, 6, lin(c, 112, 168, 144, 210, [[0, '#58627f'], [1, '#2e364e']]));
  // frame
  fillRR(c, 22, 28, 212, 148, 16, lin(c, 22, 28, 234, 176, [[0, '#3c4665'], [0.5, '#1e253b'], [1, '#111524']]));
  strokeRR(c, 26, 32, 204, 140, 13, 'rgba(255,255,255,0.22)', 2.5);
  // screen
  fillRR(c, 34, 40, 188, 124, 9, lin(c, 34, 40, 222, 164, [[0, '#1b2a67'], [0.4, '#4a3b9e'], [1, '#b348a8']]));
  c.save();
  rr(c, 34, 40, 188, 124, 9);
  c.clip();
  // screen artwork: synthwave sun + hills
  circ(c, 176, 88, 28, '#ffd166');
  c.fillStyle = 'rgba(255,209,102,0.35)';
  circ(c, 176, 88, 42, 'rgba(255,209,102,0.28)');
  for (let i = 0; i < 4; i += 1) {
    c.fillStyle = 'rgba(120,50,150,0.55)';
    c.fillRect(160, 80 + i * 9, 34, 4);
  }
  c.fillStyle = '#3a2680';
  c.beginPath();
  c.moveTo(34, 140);
  c.quadraticCurveTo(88, 102, 134, 136);
  c.quadraticCurveTo(174, 112, 222, 142);
  c.lineTo(222, 170);
  c.lineTo(34, 170);
  c.closePath();
  c.fill();
  c.fillStyle = '#25155e';
  c.beginPath();
  c.moveTo(34, 154);
  c.quadraticCurveTo(96, 130, 150, 156);
  c.quadraticCurveTo(188, 144, 222, 158);
  c.lineTo(222, 170);
  c.lineTo(34, 170);
  c.closePath();
  c.fill();
  // glare
  c.fillStyle = 'rgba(255,255,255,0.12)';
  c.beginPath();
  c.moveTo(34, 40);
  c.lineTo(98, 40);
  c.lineTo(42, 164);
  c.lineTo(34, 164);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.08)';
  c.beginPath();
  c.moveTo(112, 40);
  c.lineTo(130, 40);
  c.lineTo(74, 164);
  c.lineTo(56, 164);
  c.closePath();
  c.fill();
  c.restore();
  // little power LED
  circ(c, 128, 164, 3.5, '#5af0d0');
};

const paintBigTable: Painter = (c) => {
  // chairs around the table (top view-ish)
  const chair = (x: number, y: number, w: number, h: number, back: 'top' | 'bottom' | 'left' | 'right') => {
    fillRR(c, x, y, w, h, 14, lin(c, x, y, x + w, y + h, [[0, '#48a8a2'], [1, '#2b7e81']]));
    c.fillStyle = 'rgba(255,255,255,0.2)';
    if (back === 'top') c.fillRect(x + 8, y + 5, w - 16, 5);
    if (back === 'bottom') c.fillRect(x + 8, y + h - 10, w - 16, 5);
    if (back === 'left') c.fillRect(x + 5, y + 8, 5, h - 16);
    if (back === 'right') c.fillRect(x + w - 10, y + 8, 5, h - 16);
  };
  chair(74, 24, 44, 42, 'left');
  chair(138, 24, 44, 42, 'right');
  chair(74, 190, 44, 42, 'left');
  chair(138, 190, 44, 42, 'right');
  chair(26, 108, 42, 44, 'left');
  chair(188, 108, 42, 44, 'left');
  // table rim
  fillRR(c, 50, 74, 156, 114, 34, '#8d5c3c');
  // top
  fillRR(c, 50, 64, 156, 112, 34, lin(c, 50, 64, 206, 176, [[0, '#e2b27d'], [0.5, '#c9935f'], [1, '#a56f47']]));
  strokeRR(c, 54, 68, 148, 104, 31, 'rgba(255,255,255,0.32)', 3.5);
  // runner
  fillRR(c, 104, 64, 48, 112, 4, lin(c, 104, 64, 152, 176, [[0, '#3f9d9e'], [1, '#2b7b84']]));
  c.fillStyle = 'rgba(255,240,205,0.7)';
  c.fillRect(106, 72, 44, 3);
  c.fillRect(106, 165, 44, 3);
  // plates
  for (const px of [80, 176]) {
    ell(c, px, 120, 20, 24, 'rgba(255,255,255,0.94)');
    c.beginPath();
    c.ellipse(px, 120, 14, 17, 0, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(80,140,150,0.35)';
    c.lineWidth = 2.5;
    c.stroke();
  }
  // centerpiece vase + flowers
  fillRR(c, 119, 104, 18, 34, 8, lin(c, 119, 104, 137, 138, [[0, '#fff2d8'], [1, '#d9b88a']]));
  line(c, 127, 106, 120, 84, '#3d9a62', 4.5);
  line(c, 129, 106, 138, 82, '#3d9a62', 4.5);
  circ(c, 119, 82, 10, '#ffd166');
  circ(c, 119, 82, 4.5, '#ef8d44');
  circ(c, 140, 80, 9, '#ff9bb5');
  circ(c, 140, 80, 4, '#fff2c2');
  // candlesticks
  for (const cx of [94, 162]) {
    fillRR(c, cx - 5, 146, 10, 18, 4, '#fff2d8');
    circ(c, cx, 143, 5, '#ffcf5c');
    circ(c, cx, 141, 2.5, '#fff5c0');
  }
};

// ── MASSIVE ───────────────────────────────────────────────────────────────
const paintCar: Painter = (c) => {
  c.save();
  c.translate(128, 128);
  c.rotate(-0.32);
  // wheels peeking out
  for (const wy of [-66, 30]) {
    fillRR(c, -86, wy, 22, 44, 9, '#232736');
    fillRR(c, 64, wy, 22, 44, 9, '#232736');
  }
  // body
  fillRR(c, -66, -104, 132, 208, 46, lin(c, -66, -104, 66, 104, [[0, '#ff8a76'], [0.38, '#f45a58'], [0.78, '#d93c4b'], [1, '#a8253d']]));
  strokeRR(c, -62, -100, 124, 200, 43, 'rgba(255,255,255,0.28)', 3.5);
  // hood shading
  fillRR(c, -48, -96, 96, 46, 26, 'rgba(255,255,255,0.13)');
  // windshield
  c.beginPath();
  c.moveTo(-46, -34);
  c.quadraticCurveTo(-40, -56, -24, -58);
  c.lineTo(24, -58);
  c.quadraticCurveTo(40, -56, 46, -34);
  c.lineTo(40, -14);
  c.lineTo(-40, -14);
  c.closePath();
  c.fillStyle = lin(c, -40, -58, 40, -14, [[0, '#9cdcf5'], [0.45, '#3c6fa8'], [1, '#1b2a55']]);
  c.fill();
  c.strokeStyle = 'rgba(20,25,45,0.5)';
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  c.moveTo(-28, -52);
  c.lineTo(-14, -52);
  c.lineTo(-24, -22);
  c.lineTo(-36, -22);
  c.closePath();
  c.fill();
  // side windows
  poly(c, [[-54, -10], [-46, -10], [-48, 28], [-56, 22]], '#2f5588');
  poly(c, [[54, -10], [46, -10], [48, 28], [56, 22]], '#2f5588');
  // roof
  fillRR(c, -42, -12, 84, 58, 18, lin(c, -42, -12, 42, 46, [[0, '#ff9180'], [1, '#e64a52']]));
  // racing stripe
  fillRR(c, -9, -12, 18, 58, 3, 'rgba(255,247,232,0.9)');
  // rear window
  poly(c, [[-38, 50], [38, 50], [44, 76], [-44, 76]], lin(c, 0, 50, 0, 76, [[0, '#274b7d'], [1, '#16284e']]), 'rgba(20,25,45,0.5)', 4);
  // rear deck
  fillRR(c, -46, 78, 92, 18, 8, 'rgba(170,35,55,0.55)');
  // mirrors
  fillRR(c, -84, -18, 20, 14, 6, '#d93c4b');
  fillRR(c, 64, -18, 20, 14, 6, '#d93c4b');
  // headlights
  ell(c, -38, -93, 16, 8, '#fff3b0');
  ell(c, 38, -93, 16, 8, '#fff3b0');
  ell(c, -38, -93, 8, 4, '#ffffff');
  ell(c, 38, -93, 8, 4, '#ffffff');
  // tail lights
  fillRR(c, -52, 88, 26, 9, 4, '#ff9a8a');
  fillRR(c, 26, 88, 26, 9, 4, '#ff9a8a');
  // gloss line
  line(c, -52, -80, -52, -44, 'rgba(255,255,255,0.4)', 5);
  line(c, 52, 46, 52, 74, 'rgba(255,255,255,0.18)', 4);
  c.restore();
};

const paintTree: Painter = (c) => {
  // trunk
  c.beginPath();
  c.moveTo(106, 222);
  c.quadraticCurveTo(116, 190, 112, 148);
  c.lineTo(144, 148);
  c.quadraticCurveTo(140, 190, 152, 224);
  c.quadraticCurveTo(132, 236, 106, 222);
  c.closePath();
  c.fillStyle = lin(c, 100, 148, 154, 232, [[0, '#a9764c'], [0.5, '#895a3a'], [1, '#5f3c26']]);
  c.fill();
  line(c, 122, 160, 118, 212, 'rgba(255,220,180,0.24)', 5);
  line(c, 136, 166, 138, 206, 'rgba(40,20,10,0.25)', 4);
  // canopy base (back layer)
  const blobs: Array<[number, number, number, string]> = [
    [128, 108, 80, '#2b7048'],
    [70, 124, 50, '#2e7a4d'],
    [186, 122, 52, '#2a6e49'],
    [98, 66, 54, '#348455'],
    [160, 62, 52, '#307c50'],
    [58, 170, 36, '#2f7b4e'],
    [196, 168, 38, '#2a7049'],
    [128, 158, 56, '#2e7a4c'],
  ];
  for (const [bx, by, br, col] of blobs) circ(c, bx, by, br, col);
  // mid greens
  circ(c, 106, 92, 58, '#3f9960');
  circ(c, 158, 96, 54, '#3a915b');
  circ(c, 78, 138, 42, '#3d975e');
  circ(c, 178, 140, 44, '#39905b');
  circ(c, 128, 128, 56, '#409b62');
  // highlight clumps
  const lights: Array<[number, number, number, string]> = [
    [94, 74, 30, '#64ba7d'],
    [126, 62, 22, '#7acb8c'],
    [152, 88, 26, '#5cb376'],
    [82, 118, 20, '#66bd80'],
    [112, 134, 24, '#58b073'],
    [166, 134, 18, '#56ad72'],
    [92, 168, 16, '#4fa76d'],
  ];
  for (const [bx, by, br, col] of lights) circ(c, bx, by, br, col);
  // leaf sparkles
  c.fillStyle = 'rgba(180,240,170,0.45)';
  for (const [lx, ly] of [
    [76, 78],
    [110, 58],
    [144, 72],
    [170, 98],
    [64, 148],
    [184, 154],
    [104, 180],
  ]) {
    c.beginPath();
    c.ellipse(lx, ly, 10, 6, -0.5, 0, Math.PI * 2);
    c.fill();
  }
  // tiny apples
  for (const [ax, ay] of [
    [92, 108],
    [152, 124],
    [122, 88],
    [172, 166],
    [76, 160],
    [136, 160],
  ]) {
    circ(c, ax, ay, 7, '#ef5350');
    circ(c, ax - 2, ay - 2, 2.5, 'rgba(255,255,255,0.55)');
  }
};

const paintGarage: Painter = (c) => {
  // walls
  fillRR(c, 42, 106, 172, 122, 8, lin(c, 42, 106, 214, 228, [[0, '#f0e6d8'], [0.6, '#d9cbb8'], [1, '#beae9b']]));
  // roof
  poly(c, [[24, 112], [128, 30], [232, 112]], lin(c, 60, 30, 190, 112, [[0, '#ee7f66'], [0.55, '#d25c4c'], [1, '#b04440']]), 'rgba(90,30,25,0.4)', 4);
  // roof shingle rows
  c.strokeStyle = 'rgba(110,35,30,0.25)';
  c.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    const y = 62 + i * 16;
    const inset = 16 + i * 26;
    c.beginPath();
    c.moveTo(24 + inset + 20, y);
    c.lineTo(232 - inset - 20, y);
    c.stroke();
  }
  line(c, 36, 108, 128, 36, 'rgba(255,255,255,0.28)', 4);
  // gable trim
  c.beginPath();
  c.moveTo(54, 108);
  c.lineTo(128, 52);
  c.lineTo(202, 108);
  c.strokeStyle = '#f3e7d7';
  c.lineWidth = 8;
  c.lineJoin = 'round';
  c.stroke();
  // gable vent
  circ(c, 128, 88, 11, '#8fa0b0');
  circ(c, 128, 88, 6.5, '#5a6a7b');
  // side lamps
  for (const lx of [64, 192]) {
    circ(c, lx, 136, 13, 'rgba(255,220,120,0.35)');
    fillRR(c, lx - 6, 128, 12, 17, 4, '#ffe49a');
    fillRR(c, lx - 8, 143, 16, 5, 2.5, '#5c6778');
  }
  // garage door frame
  fillRR(c, 72, 126, 112, 102, 7, '#f3e7d7');
  fillRR(c, 78, 132, 100, 96, 4, lin(c, 78, 132, 178, 228, [[0, '#a6bdd1'], [0.5, '#7d98b1'], [1, '#5e7893']]));
  // door panels
  for (let i = 0; i < 5; i += 1) {
    const py = 136 + i * 18;
    line(c, 82, py, 174, py, 'rgba(35,55,80,0.32)', 3, 'butt');
    line(c, 82, py + 3, 174, py + 3, 'rgba(255,255,255,0.18)', 2.5, 'butt');
  }
  // door windows row
  for (let i = 0; i < 4; i += 1) {
    const wx = 86 + i * 22;
    fillRR(c, wx, 140, 16, 11, 3, lin(c, wx, 140, wx + 16, 151, [[0, '#d8f2ff'], [1, '#7db8df']]));
  }
  line(c, 88, 170, 88, 220, 'rgba(255,255,255,0.25)', 4);
  // number plate
  fillRR(c, 116, 108, 24, 14, 4, '#3b4860');
  c.fillStyle = '#ffe4a0';
  c.fillRect(122, 113, 12, 4);
  // bushes / base
  circ(c, 46, 224, 16, '#4f9b68');
  circ(c, 62, 228, 11, '#62b17a');
  circ(c, 210, 224, 16, '#4f9b68');
  circ(c, 194, 228, 11, '#62b17a');
};

const paintHouse: Painter = (c) => {
  // chimney
  fillRR(c, 172, 40, 25, 54, 4, lin(c, 172, 40, 197, 94, [[0, '#b9715f'], [1, '#8e4d42']]));
  fillRR(c, 166, 34, 37, 12, 4, '#e3c9ab');
  // walls
  fillRR(c, 52, 92, 152, 138, 8, lin(c, 52, 92, 204, 230, [[0, '#fff2da'], [0.6, '#f3dcb8'], [1, '#e1c298']]));
  // side shading
  c.fillStyle = 'rgba(140,95,55,0.14)';
  c.fillRect(180, 98, 22, 128);
  // roof
  poly(c, [[26, 102], [128, 24], [230, 102]], lin(c, 70, 24, 186, 102, [[0, '#ff8670'], [0.5, '#e55f52'], [1, '#c44744']]), 'rgba(95,30,28,0.4)', 4);
  // shingles
  c.strokeStyle = 'rgba(120,35,32,0.24)';
  c.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    const y = 58 + i * 14;
    const inset = 10 + i * 24;
    c.beginPath();
    c.moveTo(26 + inset + 22, y);
    c.lineTo(230 - inset - 22, y);
    c.stroke();
  }
  line(c, 38, 100, 128, 31, 'rgba(255,255,255,0.3)', 4.5);
  // attic window
  circ(c, 128, 80, 17, '#fdf4e5');
  circ(c, 128, 80, 12, lin(c, 118, 70, 138, 90, [[0, '#bfeaff'], [1, '#5faede']]));
  line(c, 128, 69, 128, 91, '#fdf4e5', 4, 'butt');
  line(c, 117, 80, 139, 80, '#fdf4e5', 4, 'butt');
  // upper windows with shutters and flower boxes
  const windowUnit = (x: number, y: number, w: number, h: number) => {
    fillRR(c, x - 11, y, 9, h, 3, '#2f7f8c');
    fillRR(c, x + w + 2, y, 9, h, 3, '#2f7f8c');
    fillRR(c, x, y, w, h, 4, '#fdf4e5');
    fillRR(c, x + 4, y + 4, w - 8, h - 8, 2, lin(c, x, y, x + w, y + h, [[0, '#c8efff'], [0.5, '#8ac9ec'], [1, '#5b9fd0']]));
    line(c, x + w / 2, y + 4, x + w / 2, y + h - 4, '#fdf4e5', 4, 'butt');
    line(c, x + 4, y + h / 2, x + w - 4, y + h / 2, '#fdf4e5', 4, 'butt');
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    c.moveTo(x + 6, y + 6);
    c.lineTo(x + 14, y + 6);
    c.lineTo(x + 8, y + 20);
    c.lineTo(x + 6, y + 20);
    c.closePath();
    c.fill();
    // flower box
    fillRR(c, x - 5, y + h - 2, w + 10, 12, 4, '#b86a4a');
    const flowers = ['#ff8fa3', '#ffd166', '#f78fb3', '#ffe08a'];
    for (let i = 0; i < 4; i += 1) {
      circ(c, x + 5 + i * ((w - 10) / 3), y + h - 4, 5.5, '#4c9c67');
      circ(c, x + 5 + i * ((w - 10) / 3) + 2, y + h - 7, 3.5, flowers[i % 4]);
    }
  };
  windowUnit(68, 118, 36, 40);
  windowUnit(152, 118, 36, 40);
  // front door
  fillRR(c, 108, 170, 40, 60, 16, '#fdf4e5');
  c.save();
  rr(c, 108, 170, 40, 60, 16);
  c.clip();
  c.fillStyle = lin(c, 108, 170, 148, 230, [[0, '#3e9eab'], [1, '#246d80']]);
  c.fillRect(108, 170, 40, 60);
  c.restore();
  fillRR(c, 116, 178, 24, 16, 5, 'rgba(200,240,255,0.7)');
  fillRR(c, 116, 200, 24, 20, 4, 'rgba(20,65,85,0.3)');
  circ(c, 140, 203, 4, '#ffd66b');
  // ground floor side windows
  windowUnit(58, 178, 30, 36);
  windowUnit(168, 178, 30, 36);
  // foundation
  fillRR(c, 46, 224, 164, 15, 6, lin(c, 46, 224, 210, 239, [[0, '#a78e79'], [1, '#7d6658']]));
  line(c, 56, 228, 200, 228, 'rgba(255,255,255,0.25)', 3);
  // bushes
  circ(c, 42, 224, 19, '#4f9b68');
  circ(c, 58, 230, 12, '#66b57e');
  circ(c, 214, 224, 19, '#4a9463');
  circ(c, 198, 230, 12, '#60ae78');
  // path
  poly(c, [[114, 236], [142, 236], [152, 248], [104, 248]], '#dccab0');
};

const PAINTERS: Record<string, Painter> = {
  coin: paintCoin,
  pencil: paintPencil,
  eraser: paintEraser,
  button: paintButton,
  paperclip: paintPaperclip,
  book: paintBook,
  mug: paintMug,
  phone: paintPhone,
  toy: paintToy,
  bottle: paintBottle,
  plant: paintPlant,
  box: paintBox,
  chair: paintChair,
  bin: paintBin,
  nightstand: paintNightstand,
  smallTable: paintSmallTable,
  floorLamp: paintFloorLamp,
  sofa: paintSofa,
  wardrobe: paintWardrobe,
  fridge: paintFridge,
  tv: paintTv,
  bigTable: paintBigTable,
  car: paintCar,
  tree: paintTree,
  garage: paintGarage,
  house: paintHouse,
};

export function objectTextureKey(defId: string): string {
  return `obj-${defId}`;
}

/**
 * Pre-renders every catalogue icon at 256×256 with a soft baked silhouette
 * shadow, so runtime rendering is just a single textured quad per object.
 */
export function createObjectTextures(scene: Phaser.Scene): void {
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = SIZE;
  shadowCanvas.height = SIZE;
  const shadowCtx = shadowCanvas.getContext('2d');
  const artCanvas = document.createElement('canvas');
  artCanvas.width = SIZE;
  artCanvas.height = SIZE;
  const artCtx = artCanvas.getContext('2d');
  if (!shadowCtx || !artCtx) return;

  for (const def of OBJECT_DEFS) {
    const key = objectTextureKey(def.id);
    if (scene.textures.exists(key)) continue;
    const painter = PAINTERS[def.visualType];
    if (!painter) continue;

    artCtx.clearRect(0, 0, SIZE, SIZE);
    artCtx.save();
    painter(artCtx);
    artCtx.restore();

    shadowCtx.clearRect(0, 0, SIZE, SIZE);
    shadowCtx.save();
    shadowCtx.shadowColor = 'rgba(20, 16, 42, 0.36)';
    shadowCtx.shadowBlur = 11;
    shadowCtx.shadowOffsetX = 2;
    shadowCtx.shadowOffsetY = 8;
    shadowCtx.drawImage(artCanvas, 0, 0);
    shadowCtx.restore();
    // Draw the crisp artwork on top of its shadow.
    shadowCtx.drawImage(artCanvas, 0, 0);

    const tex = scene.textures.createCanvas(key, SIZE, SIZE);
    if (!tex) continue;
    const ctx = tex.getContext() as Ctx;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(shadowCanvas, 0, 0);
    tex.refresh();
  }
}
