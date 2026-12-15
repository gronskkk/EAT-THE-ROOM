import Phaser from 'phaser';
import { SKINS } from '../data/skins';
import type { SkinDef } from '../types';

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];

const TEX = 512;
const C = TEX / 2;

export const BH_CORE_FACTOR = 1.105;
export const BH_SWIRL_FACTOR = 1.55;
export const BH_GLOW_FACTOR = 4.8;
export const BH_BASE_RADIUS = 44;

export function bhTextureKey(part: 'core' | 'glow' | 'swirl1' | 'swirl2' | 'lens', skinId: string): string {
  return `bh-${part}-${skinId}`;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${bl})`;
}

function samplePalette(colors: string[], pos: number): string {
  const clamped = ((pos % 1) + 1) % 1;
  const scaled = clamped * colors.length;
  const i = Math.floor(scaled) % colors.length;
  const t = scaled - Math.floor(scaled);
  return mixHex(colors[i], colors[(i + 1) % colors.length], t);
}

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glowDot(c: Ctx, x: number, y: number, r: number, color: string, alpha: number, glow: number): void {
  c.save();
  c.globalAlpha = alpha;
  c.shadowColor = color;
  c.shadowBlur = glow;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.32, rgba(color, 0.95));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function star4(c: Ctx, x: number, y: number, r: number, color: string, alpha: number): void {
  c.save();
  c.translate(x, y);
  c.globalAlpha = alpha;
  c.shadowColor = color;
  c.shadowBlur = 10;
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.22;
    const a = (i * Math.PI) / 4;
    if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  c.closePath();
  c.fill();
  c.restore();
}

function paintCore(c: Ctx, skin: SkinDef): void {
  const R = 232;
  const g = c.createRadialGradient(C, C, 0, C, C, R);
  g.addColorStop(0, skin.core[0]);
  g.addColorStop(0.45, skin.core[0]);
  g.addColorStop(0.7, skin.core[1]);
  g.addColorStop(0.88, skin.core[2]);
  g.addColorStop(0.96, mixHex(skin.core[2], skin.glow[0], 0.45));
  g.addColorStop(1, mixHex(skin.core[2], skin.glow[1], 0.6));
  c.fillStyle = g;
  c.beginPath();
  c.arc(C, C, R, 0, Math.PI * 2);
  c.fill();

  // Event-horizon rim.
  c.save();
  c.shadowColor = skin.glow[1];
  c.shadowBlur = 26;
  c.strokeStyle = rgba(skin.glow[1], 0.7);
  c.lineWidth = 7;
  c.beginPath();
  c.arc(C, C, R - 8, 0, Math.PI * 2);
  c.stroke();
  c.restore();
  c.strokeStyle = rgba(skin.glow[1], 0.35);
  c.lineWidth = 3;
  c.beginPath();
  c.arc(C, C, R - 22, 0, Math.PI * 2);
  c.stroke();
  // Deep inner shadow to keep the centre properly black.
  const inner = c.createRadialGradient(C - 40, C - 45, 10, C, C, R * 0.8);
  inner.addColorStop(0, 'rgba(0,0,0,0.42)');
  inner.addColorStop(0.6, 'rgba(0,0,0,0.12)');
  inner.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = inner;
  c.beginPath();
  c.arc(C, C, R - 6, 0, Math.PI * 2);
  c.fill();
}

function paintGlow(c: Ctx, skin: SkinDef): void {
  const g = c.createRadialGradient(C, C, 0, C, C, 252);
  g.addColorStop(0, rgba(skin.glow[0], 0));
  g.addColorStop(0.34, rgba(skin.glow[0], 0));
  g.addColorStop(0.44, rgba(skin.glow[0], 0.34));
  g.addColorStop(0.56, rgba(skin.glow[0], 0.26));
  g.addColorStop(0.7, rgba(skin.glow[1], 0.15));
  g.addColorStop(0.86, rgba(skin.glow[0], 0.06));
  g.addColorStop(1, rgba(skin.glow[0], 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(C, C, 252, 0, Math.PI * 2);
  c.fill();
  // A soft off-centre hot spot breaks the perfect symmetry.
  const hot = c.createRadialGradient(C + 50, C - 62, 0, C + 50, C - 62, 150);
  hot.addColorStop(0, rgba(skin.glow[1], 0.22));
  hot.addColorStop(0.5, rgba(skin.glow[0], 0.08));
  hot.addColorStop(1, rgba(skin.glow[0], 0));
  c.fillStyle = hot;
  c.beginPath();
  c.arc(C + 50, C - 62, 150, 0, Math.PI * 2);
  c.fill();
}

function paintSwirl1(c: Ctx, skin: SkinDef): void {
  const rng = seeded(skin.id.length * 7919 + 31);
  c.save();
  c.globalCompositeOperation = 'lighter';

  // Main accretion spiral: three soft glowing arms.
  const arms = 3;
  const dots = 86;
  for (let arm = 0; arm < arms; arm += 1) {
    const base = (arm / arms) * Math.PI * 2 + 0.35;
    for (let i = 0; i < dots; i += 1) {
      const t = i / (dots - 1);
      const ang = base + t * 2.25;
      const radius = 256 * (0.625 + 0.33 * Math.pow(t, 0.92));
      const x = C + Math.cos(ang) * radius;
      const y = C + Math.sin(ang) * radius;
      const size = 2.2 + 12 * Math.pow(1 - t, 1.15) * (0.62 + 0.38 * Math.sin(Math.PI * t));
      const color = samplePalette(skin.swirl, t * 0.78 + arm * 0.14 + 0.04);
      const alpha = 0.2 + 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.06 + 0.02)), 0.65);
      glowDot(c, x, y, size, color, alpha, 14);
      if (i % 3 === 0) {
        c.fillStyle = 'rgba(255,255,255,0.55)';
        c.beginPath();
        c.arc(x, y, Math.max(0.8, size * 0.16), 0, Math.PI * 2);
        c.fill();
      }
    }
  }

  // Bright filament arcs hugging the rim.
  for (let k = 0; k < 9; k += 1) {
    const radius = 256 * (0.7 + rng() * 0.22);
    const a0 = rng() * Math.PI * 2;
    const span = 0.35 + rng() * 0.85;
    c.save();
    c.shadowColor = skin.glow[1];
    c.shadowBlur = 12;
    c.strokeStyle = rgba(skin.swirl[3], 0.16 + rng() * 0.32);
    c.lineWidth = 1.4 + rng() * 3;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(C, C, radius, a0, a0 + span);
    c.stroke();
    c.restore();
  }

  // Loose sparkling motes caught in the orbit.
  for (let i = 0; i < 58; i += 1) {
    const ang = rng() * Math.PI * 2;
    const radius = 256 * (0.62 + rng() * 0.34);
    const x = C + Math.cos(ang) * radius;
    const y = C + Math.sin(ang) * radius;
    const color = skin.swirl[Math.floor(rng() * skin.swirl.length)];
    glowDot(c, x, y, 1 + rng() * 2.8, color, 0.3 + rng() * 0.5, 8);
  }

  if (skin.stars) {
    for (let i = 0; i < 14; i += 1) {
      const ang = rng() * Math.PI * 2;
      const radius = 256 * (0.68 + rng() * 0.26);
      star4(c, C + Math.cos(ang) * radius, C + Math.sin(ang) * radius, 4 + rng() * 7, '#ffffff', 0.55 + rng() * 0.35);
    }
  }
  c.restore();
}

function paintSwirl2(c: Ctx, skin: SkinDef): void {
  const rng = seeded(skin.id.length * 104729 + 7);
  c.save();
  c.globalCompositeOperation = 'lighter';

  // Fast thin streaks rotating the other way.
  for (let k = 0; k < 26; k += 1) {
    const radius = 256 * (0.64 + rng() * 0.3);
    const a0 = rng() * Math.PI * 2;
    const span = 0.14 + rng() * 0.62;
    const color = samplePalette(skin.swirl, rng());
    c.save();
    c.shadowColor = color;
    c.shadowBlur = 8;
    c.strokeStyle = rgba(color, 0.2 + rng() * 0.48);
    c.lineWidth = 1 + rng() * 2.6;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(C, C, radius, a0, a0 + span);
    c.stroke();
    c.restore();
  }

  for (let i = 0; i < 110; i += 1) {
    const ang = rng() * Math.PI * 2;
    const radius = 256 * (0.63 + rng() * 0.32);
    const x = C + Math.cos(ang) * radius;
    const y = C + Math.sin(ang) * radius;
    const color = skin.swirl[Math.floor(rng() * skin.swirl.length)];
    glowDot(c, x, y, 0.8 + rng() * 2.4, color, 0.22 + rng() * 0.5, 7);
  }

  // Extra skin character: fire embers, galaxy stars, gold sparkles.
  if (skin.id === 'fire') {
    for (let i = 0; i < 32; i += 1) {
      const ang = rng() * Math.PI * 2;
      const radius = 256 * (0.64 + rng() * 0.36);
      const x = C + Math.cos(ang) * radius;
      const y = C + Math.sin(ang) * radius;
      glowDot(c, x, y, 1.4 + rng() * 3.4, rng() > 0.5 ? '#ffd166' : '#ff7847', 0.4 + rng() * 0.45, 10);
    }
  }
  if (skin.stars) {
    for (let i = 0; i < 18; i += 1) {
      const ang = rng() * Math.PI * 2;
      const radius = 256 * (0.66 + rng() * 0.3);
      star4(c, C + Math.cos(ang) * radius, C + Math.sin(ang) * radius, 3 + rng() * 6, i % 3 === 0 ? '#fde68a' : '#ffffff', 0.5 + rng() * 0.4);
    }
  }
  if (skin.id === 'gold') {
    for (let i = 0; i < 22; i += 1) {
      const ang = rng() * Math.PI * 2;
      const radius = 256 * (0.65 + rng() * 0.3);
      star4(c, C + Math.cos(ang) * radius, C + Math.sin(ang) * radius, 3 + rng() * 6, '#fffbe6', 0.55 + rng() * 0.35);
    }
  }
  c.restore();
}

function paintLens(c: Ctx, skin: SkinDef): void {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.translate(C, C);

  const arc = (
    rx: number,
    ry: number,
    rot: number,
    start: number,
    end: number,
    color: string,
    alpha: number,
    lw: number,
  ) => {
    c.save();
    c.rotate(rot);
    c.shadowColor = color;
    c.shadowBlur = 16;
    c.strokeStyle = rgba(color, alpha);
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, start, end);
    c.stroke();
    c.restore();
  };

  // Warped light rings, split into arcs so they feel like bent starlight.
  arc(0.86 * 256, 0.7 * 256, -0.32, -2.7, -1.72, skin.glow[1], 0.5, 4.5);
  arc(0.86 * 256, 0.7 * 256, -0.32, -0.55, 0.45, skin.glow[0], 0.38, 3.5);
  arc(0.86 * 256, 0.7 * 256, -0.32, 1.45, 2.55, skin.glow[1], 0.44, 4);
  arc(0.82 * 256, 0.78 * 256, 0.82, -2.3, -1.35, skin.glow[0], 0.4, 3.6);
  arc(0.82 * 256, 0.78 * 256, 0.82, 0.2, 1.1, skin.glow[1], 0.36, 3.2);
  arc(0.78 * 256, 0.9 * 256, 1.55, 2.1, 3.25, skin.glow[0], 0.28, 3);
  arc(0.96 * 256, 0.94 * 256, 0.15, -0.85, -0.35, skin.glow[1], 0.24, 2.5);
  arc(0.96 * 256, 0.94 * 256, 0.15, 1.75, 2.15, skin.glow[0], 0.24, 2.5);

  // Lensing beads.
  for (const [ang, rr, size] of [
    [-2.25, 0.86, 4.2],
    [-0.1, 0.82, 3.2],
    [1.95, 0.88, 4.6],
    [0.62, 0.78, 2.8],
  ] as Array<[number, number, number]>) {
    const x = Math.cos(ang) * rr * 256;
    const y = Math.sin(ang) * rr * 236;
    c.save();
    c.shadowColor = skin.glow[1];
    c.shadowBlur = 14;
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath();
    c.arc(x, y, size, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.restore();
}

/**
 * Generates the five layered black-hole textures for every skin.
 * They are tinted procedurally, so no external art is needed.
 */
export function createBlackHoleTextures(scene: Phaser.Scene): void {
  const painters: Record<'core' | 'glow' | 'swirl1' | 'swirl2' | 'lens', (c: Ctx, skin: SkinDef) => void> = {
    core: paintCore,
    glow: paintGlow,
    swirl1: paintSwirl1,
    swirl2: paintSwirl2,
    lens: paintLens,
  };
  for (const skin of SKINS) {
    for (const part of Object.keys(painters) as Array<keyof typeof painters>) {
      const key = bhTextureKey(part, skin.id);
      if (scene.textures.exists(key)) continue;
      const tex = scene.textures.createCanvas(key, TEX, TEX);
      if (!tex) continue;
      const ctx = tex.getContext() as Ctx;
      ctx.clearRect(0, 0, TEX, TEX);
      painters[part](ctx, skin);
      tex.refresh();
    }
  }
}
