import Phaser from 'phaser';
import { MAX_RADIUS, START_RADIUS } from '../data/objects';
import { SKIN_BY_ID } from '../data/skins';
import {
  BH_BASE_RADIUS,
  BH_CORE_FACTOR,
  BH_GLOW_FACTOR,
  BH_SWIRL_FACTOR,
  bhTextureKey,
  createBlackHoleTextures,
} from './BlackHoleTextures';
import { clamp, damp, holeMaxSpeed, radiusFromMass } from './Physics';

export interface HoleInput {
  /** Steering vector: direction * intensity (0..1), already scaled by input source. */
  steerX: number;
  steerY: number;
  keyX: number;
  keyY: number;
  /** Player sensitivity multiplier (0.5…1.5). Defaults to 1. */
  speedScale?: number;
}

export { createBlackHoleTextures };

/**
 * The star of the show: physics, growth and the layered, skin-aware visuals
 * (outer glow, counter-rotating accretion swirls, lensing arcs and the core).
 */
export class BlackHole extends Phaser.GameObjects.Container {
  radius = START_RADIUS;
  targetRadius = START_RADIUS;
  mass = 0;
  vx = 0;
  vy = 0;
  skinId: string;

  private readonly glowImg: Phaser.GameObjects.Image;
  private readonly hazeImg: Phaser.GameObjects.Image;
  private readonly swirlBackImg: Phaser.GameObjects.Image;
  private readonly lensImg: Phaser.GameObjects.Image;
  private readonly swirlFrontImg: Phaser.GameObjects.Image;
  private readonly coreImg: Phaser.GameObjects.Image;
  private pulse = 0;
  private spin = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, skinId: string) {
    super(scene, x, y);
    this.skinId = SKIN_BY_ID[skinId] ? skinId : 'classic';
    scene.add.existing(this);
    this.setDepth(1000);

    const make = (key: string, blend?: Phaser.BlendModes): Phaser.GameObjects.Image => {
      const img = new Phaser.GameObjects.Image(scene, 0, 0, key);
      if (blend !== undefined) img.setBlendMode(blend);
      return img;
    };

    this.glowImg = make(bhTextureKey('glow', this.skinId), Phaser.BlendModes.ADD);
    this.hazeImg = make(bhTextureKey('glow', this.skinId), Phaser.BlendModes.ADD);
    this.swirlBackImg = make(bhTextureKey('swirl2', this.skinId), Phaser.BlendModes.ADD);
    this.lensImg = make(bhTextureKey('lens', this.skinId), Phaser.BlendModes.ADD);
    this.swirlFrontImg = make(bhTextureKey('swirl1', this.skinId), Phaser.BlendModes.ADD);
    this.coreImg = make(bhTextureKey('core', this.skinId));

    this.add([this.glowImg, this.hazeImg, this.swirlBackImg, this.lensImg, this.swirlFrontImg, this.coreImg]);

    const swirlSize = 2 * BH_BASE_RADIUS * BH_SWIRL_FACTOR;
    this.glowImg.setDisplaySize(2 * BH_BASE_RADIUS * BH_GLOW_FACTOR, 2 * BH_BASE_RADIUS * BH_GLOW_FACTOR).setAlpha(0.62);
    this.hazeImg.setDisplaySize(2 * BH_BASE_RADIUS * 3.0, 2 * BH_BASE_RADIUS * 3.0).setAlpha(0.3);
    this.swirlBackImg.setDisplaySize(swirlSize, swirlSize).setAlpha(0.82);
    this.lensImg.setDisplaySize(swirlSize, swirlSize).setAlpha(0.8);
    this.swirlFrontImg.setDisplaySize(swirlSize, swirlSize).setAlpha(0.96);
    this.coreImg.setDisplaySize(2 * BH_BASE_RADIUS * BH_CORE_FACTOR, 2 * BH_BASE_RADIUS * BH_CORE_FACTOR);
    this.setScale(this.radius / BH_BASE_RADIUS);
  }

  get skin() {
    return SKIN_BY_ID[this.skinId] ?? SKIN_BY_ID.classic;
  }

  setSkin(skinId: string): void {
    if (!SKIN_BY_ID[skinId] || skinId === this.skinId) return;
    this.skinId = skinId;
    this.glowImg.setTexture(bhTextureKey('glow', skinId));
    this.hazeImg.setTexture(bhTextureKey('glow', skinId));
    this.swirlBackImg.setTexture(bhTextureKey('swirl2', skinId));
    this.lensImg.setTexture(bhTextureKey('lens', skinId));
    this.swirlFrontImg.setTexture(bhTextureKey('swirl1', skinId));
    this.coreImg.setTexture(bhTextureKey('core', skinId));
    this.pulse = Math.max(this.pulse, 0.09);
  }

  reset(x: number, y: number): void {
    this.radius = START_RADIUS;
    this.targetRadius = START_RADIUS;
    this.mass = 0;
    this.vx = 0;
    this.vy = 0;
    this.pulse = 0;
    this.setPosition(x, y);
    this.setScale(START_RADIUS / BH_BASE_RADIUS);
  }

  /** Adds growth mass and returns the new target radius. */
  addMass(mass: number): number {
    this.mass = Math.max(0, this.mass + mass);
    this.targetRadius = startRadiusToMax(radiusFromMass(this.mass));
    return this.targetRadius;
  }

  /** Tiny squash-free scale pop when swallowing something. */
  kick(strength: number): void {
    this.pulse = Math.min(0.18, Math.max(this.pulse, strength));
  }

  updateMotion(dt: number, input: HoleInput, worldWidth: number, worldHeight: number): void {
    const speedScale = clamp(input.speedScale ?? 1, 0.5, 1.5);
    const maxSpeed = holeMaxSpeed(this.radius) * speedScale;

    if (input.keyX !== 0 || input.keyY !== 0) {
      // Keyboard: quick, predictable acceleration towards the pressed direction.
      const len = Math.hypot(input.keyX, input.keyY) || 1;
      const targetVx = (input.keyX / len) * maxSpeed;
      const targetVy = (input.keyY / len) * maxSpeed;
      this.vx = damp(this.vx, targetVx, 11, dt);
      this.vy = damp(this.vy, targetVy, 11, dt);
    } else {
      const steerMag = Math.hypot(input.steerX, input.steerY);
      if (steerMag > 0.001) {
        // Pointer / joystick steering: responsive ease towards direction × power.
        const scale = Math.min(1, steerMag) / steerMag;
        const targetVx = input.steerX * scale * maxSpeed;
        const targetVy = input.steerY * scale * maxSpeed;
        this.vx = damp(this.vx, targetVx, 10, dt);
        this.vy = damp(this.vy, targetVy, 10, dt);
      } else {
        // No input: short, controllable glide to a stop.
        const drag = Math.exp(-6 * dt);
        this.vx *= drag;
        this.vy *= drag;
        if (Math.hypot(this.vx, this.vy) < 2) {
          this.vx = 0;
          this.vy = 0;
        }
      }
    }

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > maxSpeed) {
      const s = maxSpeed / speed;
      this.vx *= s;
      this.vy *= s;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep the whole core inside the diorama even at maximum size: this also
    // guarantees the camera can frame the hole near any world edge.
    const margin = Math.max(38, this.radius * 0.92 + 16);
    if (this.x < margin) {
      this.x = margin;
      this.vx = Math.max(0, this.vx);
    } else if (this.x > worldWidth - margin) {
      this.x = worldWidth - margin;
      this.vx = Math.min(0, this.vx);
    }
    if (this.y < margin) {
      this.y = margin;
      this.vy = Math.max(0, this.vy);
    } else if (this.y > worldHeight - margin) {
      this.y = worldHeight - margin;
      this.vy = Math.min(0, this.vy);
    }
  }

  updateVisual(dt: number): void {
    this.spin += dt;
    if (Math.abs(this.targetRadius - this.radius) > 0.004) {
      this.radius = damp(this.radius, this.targetRadius, 5.2, dt);
    } else {
      this.radius = this.targetRadius;
    }
    this.pulse *= Math.exp(-6.5 * dt);
    if (this.pulse < 0.0005) this.pulse = 0;
    const sizeFactor = (this.radius / BH_BASE_RADIUS) * (1 + this.pulse);
    this.setScale(sizeFactor);

    const sizeT = clamp((this.radius - START_RADIUS) / (MAX_RADIUS - START_RADIUS), 0, 1);
    this.swirlFrontImg.rotation = this.spin * (1.15 + sizeT * 0.25) + this.pulse * 1.5;
    this.swirlBackImg.rotation = -this.spin * (0.82 + sizeT * 0.3);
    this.lensImg.rotation = Math.sin(this.spin * 0.35) * 0.22 + this.spin * 0.08;
    this.glowImg.rotation = this.spin * 0.12;
    this.hazeImg.rotation = -this.spin * 0.18;
    const breathe = 1 + Math.sin(this.spin * 1.9) * 0.028;
    this.glowImg.setAlpha((0.5 + sizeT * 0.22 + this.pulse * 0.6) * breathe);
    this.hazeImg.setAlpha((0.22 + sizeT * 0.14 + this.pulse * 0.35) * (2 - breathe));
    this.swirlFrontImg.setAlpha(0.9 + sizeT * 0.08);
  }
}

function startRadiusToMax(radius: number): number {
  return clamp(radius, START_RADIUS, MAX_RADIUS);
}
