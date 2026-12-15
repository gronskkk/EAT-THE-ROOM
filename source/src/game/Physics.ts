import { getLevelDef, LEVELS, MAX_RADIUS, MAX_LEVEL, START_RADIUS } from '../data/objects';
import type { LevelDef } from '../types';

export { getLevelDef };

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Frame-rate independent exponential smoothing. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Hand-tuned growth curve: mass → hole radius.
 * Sized so a typical 120-second run moves through all seven milestones,
 * while the geometric eating rule stays dead simple: radius >= object radius.
 */
const MASS_RADIUS_KNOTS: Array<[number, number]> = [
  [0, 20],
  [55, 25],
  [120, 32],
  [350, 42],
  [760, 54],
  [1250, 70],
  [2100, 88],
  [3600, 108],
  [5600, 130],
  [8600, 152],
  [13000, 175],
  [19500, 205],
  [30000, 240],
  [46000, 278],
];

export function radiusFromMass(mass: number): number {
  if (mass <= 0) return START_RADIUS;
  for (let i = 1; i < MASS_RADIUS_KNOTS.length; i += 1) {
    const [m1, r1] = MASS_RADIUS_KNOTS[i];
    if (mass <= m1) {
      const [m0, r0] = MASS_RADIUS_KNOTS[i - 1];
      const t = (mass - m0) / (m1 - m0);
      return clamp(lerp(r0, r1, t), START_RADIUS, MAX_RADIUS);
    }
  }
  const [mLast, rLast] = MASS_RADIUS_KNOTS[MASS_RADIUS_KNOTS.length - 1];
  const [mPrev, rPrev] = MASS_RADIUS_KNOTS[MASS_RADIUS_KNOTS.length - 2];
  const slope = (rLast - rPrev) / (mLast - mPrev);
  return clamp(rLast + (mass - mLast) * slope * 0.45, START_RADIUS, MAX_RADIUS);
}

export function levelFromRadius(radius: number): number {
  let level = 1;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (radius >= LEVELS[i].minRadius) level = LEVELS[i].level;
    else break;
  }
  return Math.min(MAX_LEVEL, level);
}

export function getNextLevel(level: number): LevelDef | null {
  return level < MAX_LEVEL ? getLevelDef(level + 1) : null;
}

export interface GrowthProgress {
  level: number;
  /** 0..1 towards the next level. */
  progress: number;
  current: number;
  span: number;
  nextTitle: string;
  isMax: boolean;
}

export function getGrowthProgress(radius: number): GrowthProgress {
  const level = levelFromRadius(radius);
  const def = getLevelDef(level);
  const next = getNextLevel(level);
  const floor = level === 1 ? START_RADIUS : def.minRadius;
  if (!next) {
    return { level, progress: 1, current: 1, span: 1, nextTitle: 'MAX', isMax: true };
  }
  const span = Math.max(0.001, next.minRadius - floor);
  const current = clamp(radius - floor, 0, span);
  return {
    level,
    progress: current / span,
    current,
    span,
    nextTitle: next.title,
    isMax: false,
  };
}

/** Minimum mass required to reach a given level (useful for tooling/balance). */
export function massForLevel(level: number): number {
  const target = getLevelDef(level).minRadius;
  for (let i = 1; i < MASS_RADIUS_KNOTS.length; i += 1) {
    const [m1, r1] = MASS_RADIUS_KNOTS[i];
    if (target <= r1) {
      const [m0, r0] = MASS_RADIUS_KNOTS[i - 1];
      return m0 + ((target - r0) / (r1 - r0)) * (m1 - m0);
    }
  }
  return MASS_RADIUS_KNOTS[MASS_RADIUS_KNOTS.length - 1][0];
}

// ── Absorption field ──────────────────────────────────────────────────────
/**
 * The one and only edibility rule: an object can be absorbed when the hole's
 * radius is at least the object's radius — i.e. when it fits inside the hole.
 */
export function canEat(holeRadius: number, objectRadius: number): boolean {
  return holeRadius + 0.001 >= objectRadius;
}

/** Distance at which a fitting object starts feeling the pull. */
export function pullRange(holeRadius: number, objectRadius: number): number {
  return holeRadius * 1.05 + objectRadius + 84 + Math.min(160, holeRadius * 0.34);
}

/** Distance at which a fitting object is captured and starts its swallow animation. */
export function captureDistance(holeRadius: number, objectRadius: number): number {
  return holeRadius * 0.9 + Math.min(objectRadius * 0.2, holeRadius * 0.14);
}

/** Heavier objects accelerate a little lazier, giving them a sense of weight. */
export function objectInertia(mass: number): number {
  return clamp(Math.pow(Math.max(mass, 1) / 3, 0.25), 0.85, 4.2);
}

export function holeMaxSpeed(radius: number): number {
  return 440 + radius * 2.35;
}
