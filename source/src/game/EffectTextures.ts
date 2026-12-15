import Phaser from 'phaser';

export const FX_PARTICLE = 'fx-particle';
export const FX_SPARK = 'fx-spark';
export const FX_RING = 'fx-ring';
export const FX_STREAK = 'fx-streak';
export const FX_FLARE = 'fx-flare';

type Ctx = CanvasRenderingContext2D;

function makeTexture(scene: Phaser.Scene, key: string, size: number, paint: (ctx: Ctx, s: number) => void): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, size, size);
  if (!tex) return;
  const ctx = tex.getContext() as Ctx;
  ctx.clearRect(0, 0, size, size);
  paint(ctx, size);
  tex.refresh();
}

/** Shared white textures used by particles, rings, sparks and flashes (tinted at runtime). */
export function createEffectTextures(scene: Phaser.Scene): void {
  // Soft dot particle.
  makeTexture(scene, FX_PARTICLE, 64, (c, s) => {
    const r = s / 2;
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.36)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });

  // Four-point sparkle.
  makeTexture(scene, FX_SPARK, 64, (c, s) => {
    const r = s / 2;
    c.translate(r, r);
    c.shadowColor = 'rgba(255,255,255,0.9)';
    c.shadowBlur = 8;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const rad = i % 2 === 0 ? r * 0.93 : r * 0.2;
      const a = (i * Math.PI) / 4;
      if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    c.closePath();
    c.fill();
  });

  // Expanding shockwave ring.
  makeTexture(scene, FX_RING, 256, (c, s) => {
    const r = s / 2;
    c.save();
    c.shadowColor = 'rgba(255,255,255,0.8)';
    c.shadowBlur = 16;
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 11;
    c.beginPath();
    c.arc(r, r, r - 34, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(r, r, r - 20, 0, Math.PI * 2);
    c.stroke();
  });

  // Horizontal speed streak.
  makeTexture(scene, FX_STREAK, 128, (c, s) => {
    const g = c.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(s / 2, s / 2, s / 2 - 2, 5, 0, 0, Math.PI * 2);
    c.fill();
  });

  // Soft burst flash with faint cross-rays.
  makeTexture(scene, FX_FLARE, 256, (c, s) => {
    const r = s / 2;
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    c.save();
    c.translate(r, r);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i += 1) {
      c.rotate(Math.PI / 2);
      const ray = c.createLinearGradient(-r, 0, r, 0);
      ray.addColorStop(0, 'rgba(255,255,255,0)');
      ray.addColorStop(0.5, 'rgba(255,255,255,0.32)');
      ray.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = ray;
      c.beginPath();
      c.moveTo(-r, -4);
      c.lineTo(0, -1);
      c.lineTo(r, -4);
      c.lineTo(r, 4);
      c.lineTo(0, 1);
      c.lineTo(-r, 4);
      c.closePath();
      c.fill();
    }
    c.restore();
  });
}
