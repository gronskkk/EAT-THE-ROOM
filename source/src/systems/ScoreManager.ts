import {
  COMBO_MAX_BONUS,
  COMBO_STEP,
  COMBO_WINDOW,
  MAX_LEVEL,
  START_RADIUS,
} from '../data/objects';
import type { ObjectDef } from '../types';

export interface EatOutcome {
  points: number;
  combo: number;
  multiplier: number;
}

export function coinsForScore(score: number): number {
  // 100 points = 1 coin, with a small participation bonus so every run counts.
  return Math.max(5, Math.floor(score / 100));
}

/** Session-only scoring, combo and run statistics. */
export class ScoreManager {
  score = 0;
  objectsEaten = 0;
  maxRadius = START_RADIUS;
  maxLevel = 1;
  combo = 0;
  comboTimer = 0;
  bestCombo = 0;

  reset(): void {
    this.score = 0;
    this.objectsEaten = 0;
    this.maxRadius = START_RADIUS;
    this.maxLevel = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
  }

  registerEat(def: ObjectDef): EatOutcome {
    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = COMBO_WINDOW;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const bonus = Math.min(this.combo - 1, Math.round(COMBO_MAX_BONUS / COMBO_STEP)) * COMBO_STEP;
    const multiplier = 1 + bonus;
    const points = Math.round(def.score * multiplier);
    this.score += points;
    this.objectsEaten += 1;
    return { points, combo: this.combo, multiplier };
  }

  update(dt: number, holeRadius: number, level: number): void {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }
    if (holeRadius > this.maxRadius) this.maxRadius = holeRadius;
    if (level > this.maxLevel) this.maxLevel = Math.min(MAX_LEVEL, level);
  }
}
