import Phaser from 'phaser';
import {
  CATEGORY_ORDER,
  OBJECTS_BY_CATEGORY,
  SPAWN_MIX,
} from '../data/objects';
import { WORLD } from '../data/world';
import type { Category, ObjectDef } from '../types';
import type { BlackHole } from './BlackHole';
import { RoomObject } from './RoomObject';
import {
  canEat,
  captureDistance,
  clamp,
  levelFromRadius,
  objectInertia,
  pullRange,
} from './Physics';

type ZoneName = 'rightGarden' | 'bottomGarden' | 'rightRoad' | 'bottomRoad';
const GARDEN_ZONES: ZoneName[] = ['rightGarden', 'bottomGarden'];
const MASSIVE_ZONES: ZoneName[] = ['rightGarden', 'bottomGarden', 'rightRoad', 'bottomRoad'];

export interface ObjectCallbacks {
  onCaptured?: (obj: RoomObject) => void;
  onSwallowed?: (obj: RoomObject) => void;
  onDenied?: (obj: RoomObject) => void;
}

function circleRectOverlap(cx: number, cy: number, r: number, rect: { x: number; y: number; w: number; h: number }): boolean {
  const nx = clamp(cx, rect.x, rect.x + rect.w);
  const ny = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function shuffle<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Spawns, feeds and recycles all room / neighbourhood objects.
 * Keeps a healthy population alive so the room can never be cleared completely.
 */
export class ObjectManager {
  private scene: Phaser.Scene;
  private hole: BlackHole;
  private callbacks: ObjectCallbacks;
  private objects: RoomObject[] = [];
  private compact = false;
  private cap = 46;
  private spawnTimer = 0.7;

  constructor(scene: Phaser.Scene, hole: BlackHole, callbacks: ObjectCallbacks = {}) {
    this.scene = scene;
    this.hole = hole;
    this.callbacks = callbacks;
    this.refreshLayoutMode();
  }

  refreshLayoutMode(): void {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    this.compact = Math.min(w, h) < 540 || w < 760;
    this.cap = this.compact ? WORLD.mobile.cap : WORLD.desktop.cap;
    if (this.objects.length > this.cap + 4) {
      // Trim gently if the device shrinks/rotates.
      while (this.objects.length > this.cap) this.removeAt(0);
    }
  }

  get count(): number {
    return this.objects.length;
  }

  get allObjects(): readonly RoomObject[] {
    return this.objects;
  }

  clear(): void {
    for (const obj of this.objects) {
      if (obj.spawnTween) obj.spawnTween.stop();
      obj.destroy();
    }
    this.objects = [];
  }

  /** Builds the opening layout: every type appears at least once when space allows. */
  setupInitial(holeX: number, holeY: number, holeRadius: number): void {
    this.clear();
    const counts = this.compact ? WORLD.mobile.initial : WORLD.desktop.initial;
    const plan = this.buildInitialPlan(counts);
    let spawned = 0;
    for (const def of plan) {
      const pos = this.findPlacement(def, holeX, holeY, holeRadius, true);
      if (!pos) continue;
      const delay = 120 + spawned * 14 + Math.random() * 120;
      this.spawnObject(def, pos.x, pos.y, delay);
      spawned += 1;
    }
    this.spawnTimer = 0.85;
  }

  private buildInitialPlan(counts: Record<Category, number>): ObjectDef[] {
    const plan: ObjectDef[] = [];
    for (const category of CATEGORY_ORDER) {
      const count = counts[category];
      if (count <= 0) continue;
      const pool = OBJECTS_BY_CATEGORY[category];
      const defs = shuffle(pool).slice(0, Math.min(count, pool.length));
      while (defs.length < count) {
        defs.push(this.weightedPick(pool, (d) => d.spawnWeight));
      }
      plan.push(...defs);
    }
    // Big items claim their space first, then medium, small, tiny.
    plan.sort((a, b) => b.radius - a.radius);
    return plan;
  }

  private weightedPick(pool: ObjectDef[], weight: (def: ObjectDef) => number): ObjectDef {
    let total = 0;
    for (const def of pool) total += Math.max(0, weight(def));
    let roll = Math.random() * total;
    for (const def of pool) {
      roll -= Math.max(0, weight(def));
      if (roll <= 0) return def;
    }
    return pool[pool.length - 1];
  }

  private pickCategory(holeRadius: number): Category {
    const level = levelFromRadius(holeRadius);
    const mix = SPAWN_MIX[clamp(level, 1, SPAWN_MIX.length) - 1];
    let total = 0;
    for (const cat of CATEGORY_ORDER) total += mix[cat];
    let roll = Math.random() * total;
    for (const cat of CATEGORY_ORDER) {
      roll -= mix[cat];
      if (roll <= 0) return cat;
    }
    return 'tiny';
  }

  private defWeight(def: ObjectDef, holeRadius: number): number {
    if (def.radius > holeRadius) {
      // Objects that only just don't fit yet are still worth showing often.
      const soon = def.radius <= holeRadius * 1.38;
      return def.spawnWeight * (soon ? 0.62 : 0.22);
    }
    return def.spawnWeight;
  }

  private pickSpawnDef(): ObjectDef {
    const category = this.pickCategory(this.hole.radius);
    const pool = OBJECTS_BY_CATEGORY[category];
    return this.weightedPick(pool, (def) => this.defWeight(def, this.hole.radius));
  }

  private spawnObject(def: ObjectDef, x: number, y: number, delay = 0): RoomObject {
    const rotation = (Math.random() - 0.5) * 0.32;
    const obj = new RoomObject(this.scene, def, x, y, rotation);
    obj.setScale(0);
    obj.setAlpha(0);
    this.objects.push(obj);
    obj.spawnTween = this.scene.tweens.add({
      targets: obj,
      scaleX: { from: 0, to: obj.baseScale, ease: 'Back.easeOut', duration: 380 },
      scaleY: { from: 0, to: obj.baseScale, ease: 'Back.easeOut', duration: 380 },
      alpha: { from: 0, to: 1, ease: 'Sine.easeOut', duration: 240 },
      delay,
      onComplete: () => {
        obj.spawnTween = null;
        if (obj.active && obj.state === 'spawning') {
          obj.state = 'idle';
          obj.setScale(obj.baseScale);
          obj.setAlpha(1);
        }
      },
    });
    return obj;
  }

  private isFree(
    x: number,
    y: number,
    radius: number,
    gap: number,
    holeX: number,
    holeY: number,
    holeRadius: number,
    initial: boolean,
  ): boolean {
    // Keep clear of the black hole so nothing materialises inside it.
    const holeClearance = holeRadius + radius + (initial ? 58 : 34);
    const hdx = x - holeX;
    const hdy = y - holeY;
    if (hdx * hdx + hdy * hdy < holeClearance * holeClearance) return false;

    // Static L-shaped kitchen counter only matters inside the room.
    if (radius < 100) {
      const fixturePad = radius + 16;
      if (
        circleRectOverlap(x, y, fixturePad, WORLD.kitchenCounter) ||
        circleRectOverlap(x, y, fixturePad, WORLD.kitchenCounterSide)
      ) {
        return false;
      }
    }

    for (const other of this.objects) {
      if (other.state === 'consuming') continue;
      const dx = x - other.x;
      const dy = y - other.y;
      const minDist = radius + other.radius + gap;
      if (dx * dx + dy * dy < minDist * minDist) return false;
    }
    return true;
  }

  private findPlacement(
    def: ObjectDef,
    holeX: number,
    holeY: number,
    holeRadius: number,
    initial: boolean,
  ): { x: number; y: number } | null {
    if (def.category === 'massive') {
      const zones = def.id === 'car' ? MASSIVE_ZONES : GARDEN_ZONES;
      const zoneOffset = Math.floor(Math.random() * zones.length);
      for (let attempt = 0; attempt < 90; attempt += 1) {
        const zoneName = zones[(attempt + zoneOffset) % zones.length];
        const rect = WORLD.zones[zoneName];
        const pad = def.radius + 12;
        if (rect.w < pad * 2 || rect.h < pad * 2) continue;
        const x = rect.x + pad + Math.random() * (rect.w - pad * 2);
        const y = rect.y + pad + Math.random() * (rect.h - pad * 2);
        const gap = attempt < 50 ? 16 : 4;
        if (this.isFree(x, y, def.radius, gap, holeX, holeY, holeRadius, initial)) return { x, y };
      }
      return null;
    }

    const area = WORLD.spawnRoom;
    const pad = def.radius + 8;
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const x = area.x + pad + Math.random() * Math.max(1, area.w - pad * 2);
      const y = area.y + pad + Math.random() * Math.max(1, area.h - pad * 2);
      const gap = attempt < 50 ? 14 : 3;
      if (this.isFree(x, y, def.radius, gap, holeX, holeY, holeRadius, initial)) return { x, y };
    }
    return null;
  }

  private spawnRandom(): boolean {
    for (let tries = 0; tries < 4; tries += 1) {
      const def = this.pickSpawnDef();
      const pos = this.findPlacement(def, this.hole.x, this.hole.y, this.hole.radius, false);
      if (pos) {
        this.spawnObject(def, pos.x, pos.y, 0);
        return true;
      }
    }
    // Last resort: there is always room for a tiny snack.
    const tinyPool = OBJECTS_BY_CATEGORY.tiny;
    for (let tries = 0; tries < 6; tries += 1) {
      const def = this.weightedPick(tinyPool, (d) => d.spawnWeight);
      const pos = this.findPlacement(def, this.hole.x, this.hole.y, this.hole.radius, false);
      if (pos) {
        this.spawnObject(def, pos.x, pos.y, 0);
        return true;
      }
    }
    return false;
  }

  private startConsume(obj: RoomObject): void {
    obj.state = 'consuming';
    obj.consumeT = 0;
    obj.consumeTotal = obj.def.consumeTime;
    const dx = obj.x - this.hole.x;
    const dy = obj.y - this.hole.y;
    obj.captureDist = Math.hypot(dx, dy);
    obj.captureAngle = Math.atan2(dy, dx);
    obj.spinDir = obj.seed % 2 === 0 ? 1 : -1;
    obj.vx = 0;
    obj.vy = 0;
    obj.wobble = 0;
    if (obj.spawnTween) {
      obj.spawnTween.stop();
      obj.spawnTween = null;
    }
    obj.setAlpha(1);
    obj.setScale(obj.baseScale);
    this.callbacks.onCaptured?.(obj);
  }

  private removeAt(index: number): void {
    const [obj] = this.objects.splice(index, 1);
    if (!obj) return;
    if (obj.spawnTween) obj.spawnTween.stop();
    obj.destroy();
  }

  private updateConsuming(obj: RoomObject, index: number, dt: number, time: number): void {
    obj.consumeT += dt / Math.max(0.05, obj.consumeTotal);
    const t = obj.consumeT;
    if (t >= 1) {
      this.objects.splice(index, 1);
      this.callbacks.onSwallowed?.(obj);
      obj.destroy();
      return;
    }

    const ease = 1 - Math.pow(1 - t, 2.15);
    const dist = obj.captureDist * (1 - ease);
    const angle = obj.captureAngle + obj.spinDir * (0.55 * ease + 0.75 * ease * ease) * 1.35;
    const shakeAmp = Math.pow(1 - t, 1.6) * Math.min(7.5, 2.2 + obj.radius * 0.05);
    const sx = Math.sin(time * 64 + obj.seed * 1.7) * shakeAmp;
    const sy = Math.cos(time * 53 + obj.seed * 1.3) * shakeAmp;

    obj.x = this.hole.x + Math.cos(angle) * dist + sx;
    obj.y = this.hole.y + Math.sin(angle) * dist + sy;

    // Jitter at capture, shrink hard, then fade at the very end.
    const shrink = Math.pow(1 - t, 1.35);
    obj.setScale(obj.baseScale * (0.18 + 0.82 * shrink));
    obj.setAlpha(t > 0.78 ? Math.max(0, 1 - (t - 0.78) / 0.22) : 1);
    obj.setRotation(
      obj.baseRotation +
        obj.spinDir * ease * 5.4 +
        Math.sin(time * 58 + obj.seed * 0.9) * 0.1 * (1 - t),
    );
  }

  update(dt: number, time: number): void {
    // Population control: refill faster when the room is getting empty.
    if (this.objects.length < this.cap) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const missing = this.cap - this.objects.length;
        const baseInterval = this.compact ? 0.5 : 0.38;
        const bursts = missing > 12 ? 2 : 1;
        for (let i = 0; i < bursts && this.objects.length < this.cap; i += 1) {
          if (!this.spawnRandom()) break;
        }
        this.spawnTimer = missing < 8 ? baseInterval * 0.72 : baseInterval;
      }
    }

    const hole = this.hole;
    for (let i = this.objects.length - 1; i >= 0; i -= 1) {
      const obj = this.objects[i];
      if (!obj || !obj.active) {
        this.objects.splice(i, 1);
        continue;
      }
      if (obj.deniedCooldown > 0) obj.deniedCooldown -= dt;

      if (obj.state === 'spawning') continue;
      if (obj.state === 'consuming') {
        this.updateConsuming(obj, i, dt, time);
        continue;
      }

      const dx = obj.x - hole.x;
      const dy = obj.y - hole.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      // Simple, readable rule: if the object fits in the hole, it is edible.
      const edible = canEat(hole.radius, obj.radius);

      if (edible) {
        const range = pullRange(hole.radius, obj.radius);
        if (obj.state === 'idle' && dist < range) obj.state = 'pulled';
        if (obj.state === 'pulled') {
          if (dist > range * 1.28) {
            obj.state = 'idle';
          } else {
            const nx = -dx / dist;
            const ny = -dy / dist;
            const falloff = clamp(1 - dist / range, 0, 1);
            const strength = 0.2 + 0.8 * Math.pow(falloff, 0.78);
            const accel = ((1500 + hole.radius * 8) * strength) / objectInertia(obj.def.mass);
            // Radial pull + a tangential twist so objects spiral in.
            obj.vx += (nx - ny * 0.55 * strength) * accel * dt;
            obj.vy += (ny + nx * 0.55 * strength) * accel * dt;
            const drag = Math.exp(-0.7 * dt);
            obj.vx *= drag;
            obj.vy *= drag;
            const maxSpeed = 320 + hole.radius * 3.4;
            const speed = Math.hypot(obj.vx, obj.vy);
            if (speed > maxSpeed) {
              const s = maxSpeed / speed;
              obj.vx *= s;
              obj.vy *= s;
            }
            if (dist < captureDistance(hole.radius, obj.radius)) {
              this.startConsume(obj);
              continue;
            }
          }
        }
      } else {
        // Too big to swallow: keep it out of the hole with a soft nudge.
        if (obj.state === 'pulled') obj.state = 'idle';
        const minDist = hole.radius + obj.radius * 0.74;
        if (dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;
          const push = Math.min(overlap, 16) * Math.min(1, dt * 11);
          obj.x += nx * push;
          obj.y += ny * push;
          obj.vx += nx * overlap * 1.8 * dt * 30;
          obj.vy += ny * overlap * 1.8 * dt * 30;
          if (obj.deniedCooldown <= 0) {
            obj.deniedCooldown = 0.85;
            obj.wobble = 0.36;
            this.callbacks.onDenied?.(obj);
          }
        }
      }

      // Idle objects slow down; pulled ones already received drag above.
      if (obj.state !== 'pulled') {
        const drag = Math.exp(-3.1 * dt);
        obj.vx *= drag;
        obj.vy *= drag;
      }
      obj.x += obj.vx * dt;
      obj.y += obj.vy * dt;

      const margin = obj.radius * 0.25 + 8;
      if (obj.x < margin) {
        obj.x = margin;
        if (obj.vx < 0) obj.vx *= -0.25;
      } else if (obj.x > WORLD.width - margin) {
        obj.x = WORLD.width - margin;
        if (obj.vx > 0) obj.vx *= -0.25;
      }
      if (obj.y < margin) {
        obj.y = margin;
        if (obj.vy < 0) obj.vy *= -0.25;
      } else if (obj.y > WORLD.height - margin) {
        obj.y = WORLD.height - margin;
        if (obj.vy > 0) obj.vy *= -0.25;
      }

      // Rotation is the visible "vibration" while a snack is being tugged in.
      if (obj.wobble > 0 && obj.state !== 'pulled') {
        obj.wobble = Math.max(0, obj.wobble - dt);
        const k = obj.wobble / 0.36;
        obj.setRotation(obj.baseRotation + Math.sin((0.36 - obj.wobble) * 46) * 0.085 * k);
      } else if (obj.state === 'pulled') {
        const shake = 0.028 + Math.min(0.03, 0.012 + obj.def.radius * 0.0002);
        obj.setRotation(obj.baseRotation + Math.sin(time * 43 + obj.seed) * shake);
        const pulse = 1 + Math.sin(time * 31 + obj.seed * 0.7) * 0.022;
        obj.setScale(obj.baseScale * pulse);
        obj.setAlpha(1);
        // Slight Y-sort refresh so swirling snacks layer nicely.
        obj.setDepth(20 + obj.y * 0.01);
      } else {
        if (obj.rotation !== obj.baseRotation) obj.setRotation(obj.baseRotation);
        if (obj.scaleX !== obj.baseScale) obj.setScale(obj.baseScale);
      }
    }
  }

  /** Immediately removes every object (used when ending a run). */
  clearAll(): void {
    this.clear();
  }
}
