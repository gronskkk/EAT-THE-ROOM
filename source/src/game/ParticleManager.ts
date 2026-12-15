import Phaser from 'phaser';
import { FX_FLARE, FX_PARTICLE, FX_RING, FX_SPARK } from './EffectTextures';

interface Particle {
  img: Phaser.GameObjects.Image;
  kind: 'dot' | 'spark';
  mode: 'free' | 'suck';
  life: number;
  total: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  alpha: number;
  startSize: number;
  endSize: number;
  rot: number;
  rotSpeed: number;
  // Suck mode (orbiting into a point).
  cx: number;
  cy: number;
  angle: number;
  orbitR: number;
  omega: number;
  radialSpeed: number;
}

interface RingFx {
  img: Phaser.GameObjects.Image;
  active: boolean;
  x: number;
  y: number;
  life: number;
  total: number;
  startR: number;
  endR: number;
  alpha: number;
}

interface FlareFx {
  img: Phaser.GameObjects.Image;
  active: boolean;
  x: number;
  y: number;
  life: number;
  total: number;
  radius: number;
  alpha: number;
}

export interface BurstOptions {
  speedMin?: number;
  speedMax?: number;
  lifeMin?: number;
  lifeMax?: number;
  sizeMin?: number;
  sizeMax?: number;
  sparkChance?: number;
  angle?: number;
  spread?: number;
}

const DOT_POOL = 190;
const SPARK_POOL = 45;
const RING_POOL = 14;
const FLARE_POOL = 8;

/**
 * Object-pooled visual effects. Nothing is allocated during gameplay:
 * dots, sparkles, shockwave rings and flares are created once and recycled.
 */
export class ParticleManager {
  private freeDots: Particle[] = [];
  private freeSparks: Particle[] = [];
  private activeParticles: Particle[] = [];
  private rings: RingFx[] = [];
  private activeRings: RingFx[] = [];
  private flares: FlareFx[] = [];
  private activeFlares: FlareFx[] = [];
  private maxDots = DOT_POOL;
  private maxSparks = SPARK_POOL;

  constructor(scene: Phaser.Scene) {
    const compact = Math.min(scene.scale.width, scene.scale.height) < 520;
    this.maxDots = compact ? 140 : DOT_POOL;
    this.maxSparks = compact ? 30 : SPARK_POOL;

    for (let i = 0; i < this.maxDots; i += 1) {
      const img = scene.add
        .image(0, 0, FX_PARTICLE)
        .setDepth(1120)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.freeDots.push(this.makeParticle(img, 'dot'));
    }
    for (let i = 0; i < this.maxSparks; i += 1) {
      const img = scene.add
        .image(0, 0, FX_SPARK)
        .setDepth(1121)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.freeSparks.push(this.makeParticle(img, 'spark'));
    }
    for (let i = 0; i < RING_POOL; i += 1) {
      const img = scene.add
        .image(0, 0, FX_RING)
        .setDepth(1110)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.rings.push({ img, active: false, x: 0, y: 0, life: 0, total: 1, startR: 10, endR: 40, alpha: 0.6 });
      this.activeRings.push(this.rings[i]);
    }
    for (let i = 0; i < FLARE_POOL; i += 1) {
      const img = scene.add
        .image(0, 0, FX_FLARE)
        .setDepth(1115)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.flares.push({ img, active: false, x: 0, y: 0, life: 0, total: 1, radius: 80, alpha: 0.5 });
      this.activeFlares.push(this.flares[i]);
    }
  }

  private makeParticle(img: Phaser.GameObjects.Image, kind: 'dot' | 'spark'): Particle {
    return {
      img,
      kind,
      mode: 'free',
      life: 0,
      total: 1,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      drag: 2,
      alpha: 1,
      startSize: 10,
      endSize: 2,
      rot: 0,
      rotSpeed: 0,
      cx: 0,
      cy: 0,
      angle: 0,
      orbitR: 0,
      omega: 0,
      radialSpeed: 0,
    };
  }

  private acquireParticle(preferSpark: boolean): Particle | null {
    if (preferSpark) {
      const spark = this.freeSparks.pop();
      if (spark) return spark;
    }
    const dot = this.freeDots.pop();
    if (dot) return dot;
    return this.freeSparks.pop() ?? this.freeDots.pop() ?? null;
  }

  private releaseParticle(p: Particle): void {
    p.img.setVisible(false);
    if (p.kind === 'spark') this.freeSparks.push(p);
    else this.freeDots.push(p);
  }

  /** Friendly firework of confetti-like motes. */
  burst(x: number, y: number, colors: number[], count: number, opts: BurstOptions = {}): void {
    const rng = Math.random;
    const speedMin = opts.speedMin ?? 50;
    const speedMax = opts.speedMax ?? 230;
    const lifeMin = opts.lifeMin ?? 0.35;
    const lifeMax = opts.lifeMax ?? 0.8;
    const sizeMin = opts.sizeMin ?? 6;
    const sizeMax = opts.sizeMax ?? 16;
    const sparkChance = opts.sparkChance ?? 0.25;
    const baseAngle = opts.angle ?? 0;
    const spread = opts.spread ?? Math.PI * 2;
    for (let i = 0; i < count; i += 1) {
      const p = this.acquireParticle(rng() < sparkChance);
      if (!p) break;
      const a = spread >= Math.PI * 2 - 0.001 ? rng() * Math.PI * 2 : baseAngle + (rng() - 0.5) * spread;
      const speed = speedMin + rng() * (speedMax - speedMin);
      const total = lifeMin + rng() * (lifeMax - lifeMin);
      p.mode = 'free';
      p.life = total;
      p.total = total;
      p.x = x + (rng() - 0.5) * 8;
      p.y = y + (rng() - 0.5) * 8;
      p.vx = Math.cos(a) * speed;
      p.vy = Math.sin(a) * speed - 20;
      p.drag = 2.6;
      p.alpha = 0.95;
      const size = sizeMin + rng() * (sizeMax - sizeMin);
      p.startSize = size * (p.kind === 'spark' ? 2.1 : 1);
      p.endSize = size * 0.15;
      p.rot = rng() * Math.PI * 2;
      p.rotSpeed = (rng() - 0.5) * 5;
      p.img.setTexture(p.kind === 'spark' ? FX_SPARK : FX_PARTICLE);
      p.img.setTint(colors[Math.floor(rng() * colors.length)]);
      p.img.setVisible(true);
      p.img.setAlpha(1);
      p.img.setPosition(p.x, p.y);
      p.img.setDisplaySize(p.startSize, p.startSize);
      p.img.setRotation(p.rot);
      this.activeParticles.push(p);
    }
  }

  /** Motes starting on a wide orbit and spiralling down into the hole. */
  implode(cx: number, cy: number, colors: number[], count: number, startRadius: number, life = 0.55): void {
    const rng = Math.random;
    for (let i = 0; i < count; i += 1) {
      const dir = rng() > 0.5 ? 1 : -1;
      const total = life * (0.65 + rng() * 0.6);
      this.spawnSuck(
        cx,
        cy,
        rng() * Math.PI * 2,
        startRadius * (0.88 + rng() * 0.35),
        total,
        dir * (1.9 + rng() * 2.2),
        startRadius * (0.5 + rng() * 0.22),
        7 + rng() * 11,
        colors[Math.floor(rng() * colors.length)],
        0.9,
        rng() < 0.14,
      );
    }
  }

  /** One ambient particle, used sparingly to keep the event horizon alive. */
  ambient(cx: number, cy: number, radius: number, colors: number[]): void {
    const rng = Math.random;
    const dir = rng() > 0.5 ? 1 : -1;
    const life = 0.75 + rng() * 0.75;
    const size = Math.max(5, Math.min(22, radius * 0.14 + 3));
    this.spawnSuck(
      cx,
      cy,
      rng() * Math.PI * 2,
      radius * (1.32 + rng() * 0.42),
      life,
      dir * (1.1 + rng() * 1.3),
      radius * (0.46 + rng() * 0.25),
      size + rng() * size * 0.6,
      colors[Math.floor(rng() * colors.length)],
      0.55,
      rng() < 0.08,
    );
  }

  private spawnSuck(
    cx: number,
    cy: number,
    angle: number,
    orbitR: number,
    life: number,
    omega: number,
    travel: number,
    size: number,
    color: number,
    alpha: number,
    spark: boolean,
  ): void {
    const p = this.acquireParticle(spark);
    if (!p) return;
    p.mode = 'suck';
    p.life = life;
    p.total = life;
    p.cx = cx;
    p.cy = cy;
    p.angle = angle;
    p.orbitR = orbitR;
    p.radialSpeed = -travel / life;
    p.omega = omega;
    p.alpha = alpha;
    p.startSize = p.kind === 'spark' ? size * 1.9 : size;
    p.endSize = size * 0.25;
    p.rot = Math.random() * Math.PI * 2;
    p.rotSpeed = (Math.random() - 0.5) * 4;
    p.x = cx + Math.cos(angle) * orbitR;
    p.y = cy + Math.sin(angle) * orbitR;
    p.img.setTexture(p.kind === 'spark' ? FX_SPARK : FX_PARTICLE);
    p.img.setTint(color);
    p.img.setVisible(true);
    p.img.setAlpha(0);
    p.img.setPosition(p.x, p.y);
    p.img.setDisplaySize(p.startSize, p.startSize);
    p.img.setRotation(p.rot);
    this.activeParticles.push(p);
  }

  ring(x: number, y: number, color: number, startRadius: number, endRadius: number, life = 0.45, alpha = 0.6): void {
    let slot: RingFx | null = null;
    for (const ring of this.activeRings) {
      if (!ring.active) {
        slot = ring;
        break;
      }
    }
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.life = life;
    slot.total = life;
    slot.startR = startRadius;
    slot.endR = endRadius;
    slot.alpha = alpha;
    slot.img.setPosition(x, y);
    slot.img.setTint(color);
    slot.img.setVisible(true);
    slot.img.setAlpha(alpha);
    slot.img.setDisplaySize(startRadius * 2.3, startRadius * 2.3);
  }

  flare(x: number, y: number, color: number, radius: number, life = 0.28, alpha = 0.55): void {
    let slot: FlareFx | null = null;
    for (const flare of this.activeFlares) {
      if (!flare.active) {
        slot = flare;
        break;
      }
    }
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.life = life;
    slot.total = life;
    slot.radius = radius;
    slot.alpha = alpha;
    slot.img.setPosition(x, y);
    slot.img.setTint(color);
    slot.img.setVisible(true);
    slot.img.setAlpha(alpha);
    slot.img.setDisplaySize(radius * 2, radius * 2);
  }

  update(dt: number): void {
    // Particles: swap-remove keeps this O(active) with no garbage.
    for (let i = this.activeParticles.length - 1; i >= 0; i -= 1) {
      const p = this.activeParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.releaseParticle(p);
        const last = this.activeParticles.pop();
        if (last && i < this.activeParticles.length) this.activeParticles[i] = last;
        continue;
      }
      const t = 1 - p.life / p.total;
      if (p.mode === 'free') {
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy = p.vy * damp + 60 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.img.setAlpha(p.alpha * (1 - t) * (1 - t * 0.4));
      } else {
        p.orbitR = Math.max(0, p.orbitR + p.radialSpeed * dt);
        p.angle += p.omega * dt;
        p.x = p.cx + Math.cos(p.angle) * p.orbitR;
        p.y = p.cy + Math.sin(p.angle) * p.orbitR;
        p.img.setAlpha(p.alpha * Math.min(1, t * 7) * Math.pow(1 - t, 1.15));
      }
      const size = p.startSize + (p.endSize - p.startSize) * t;
      p.img.setPosition(p.x, p.y);
      p.img.setDisplaySize(size, size);
      p.img.setRotation(p.rot + p.rotSpeed * t * p.total);
    }

    for (const ring of this.activeRings) {
      if (!ring.active) continue;
      ring.life -= dt;
      if (ring.life <= 0) {
        ring.active = false;
        ring.img.setVisible(false);
        continue;
      }
      const t = 1 - ring.life / ring.total;
      const ease = 1 - Math.pow(1 - t, 3);
      const r = ring.startR + (ring.endR - ring.startR) * ease;
      ring.img.setDisplaySize(r * 2.3, r * 2.3);
      ring.img.setAlpha(ring.alpha * Math.pow(1 - t, 1.5));
    }

    for (const flare of this.activeFlares) {
      if (!flare.active) continue;
      flare.life -= dt;
      if (flare.life <= 0) {
        flare.active = false;
        flare.img.setVisible(false);
        continue;
      }
      const t = 1 - flare.life / flare.total;
      const r = flare.radius * (0.55 + 0.45 * t);
      flare.img.setDisplaySize(r * 2, r * 2);
      flare.img.setAlpha(flare.alpha * Math.pow(1 - t, 2));
    }
  }

  clear(): void {
    for (const p of this.activeParticles) this.releaseParticle(p);
    this.activeParticles.length = 0;
    for (const ring of this.activeRings) {
      ring.active = false;
      ring.img.setVisible(false);
    }
    for (const flare of this.activeFlares) {
      flare.active = false;
      flare.img.setVisible(false);
    }
  }

  get activeCount(): number {
    return this.activeParticles.length;
  }

  destroy(): void {
    this.clear();
    for (const p of [...this.freeDots, ...this.freeSparks]) p.img.destroy();
    for (const ring of this.rings) ring.img.destroy();
    for (const flare of this.flares) flare.img.destroy();
  }
}
