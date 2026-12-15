import type { Category, LevelDef, ObjectDef } from '../types';
import { levelBlurb, levelTitle } from '../i18n';

export const CATEGORY_ORDER: Category[] = ['tiny', 'small', 'medium', 'large', 'massive'];

export const CATEGORY_LABEL: Record<Category, string> = {
  tiny: 'TINY',
  small: 'SMALL',
  medium: 'MEDIUM',
  large: 'LARGE',
  massive: 'MASSIVE',
};

/**
 * Object catalogue.
 *
 * The absorption rule is purely geometric: the hole eats an object as soon as
 * `hole.radius >= object.radius`. There are no hidden thresholds, so whatever
 * visually fits inside the event horizon is edible.
 *
 * Add new snacks here (and a matching texture painter in
 * game/ObjectTextures.ts) — spawner, HUD and progression pick them up
 * automatically.
 */
export const OBJECT_DEFS: ObjectDef[] = [
  // ── TINY (radius 9–11) ──────────────────────────────────────────────────
  { id: 'coin', name: 'Coin', category: 'tiny', radius: 10, mass: 3, score: 8, spawnWeight: 1.2, visualType: 'coin', consumeTime: 0.17 },
  { id: 'pencil', name: 'Pencil', category: 'tiny', radius: 11, mass: 2, score: 6, spawnWeight: 1.15, visualType: 'pencil', consumeTime: 0.17 },
  { id: 'eraser', name: 'Eraser', category: 'tiny', radius: 10, mass: 2, score: 6, spawnWeight: 1.0, visualType: 'eraser', consumeTime: 0.17 },
  { id: 'button', name: 'Button', category: 'tiny', radius: 9, mass: 2, score: 7, spawnWeight: 0.9, visualType: 'button', consumeTime: 0.16 },
  { id: 'paperclip', name: 'Paperclip', category: 'tiny', radius: 10, mass: 2, score: 7, spawnWeight: 0.95, visualType: 'paperclip', consumeTime: 0.17 },

  // ── SMALL (radius 17–25) ────────────────────────────────────────────────
  { id: 'book', name: 'Book', category: 'small', radius: 23, mass: 14, score: 22, spawnWeight: 1.15, visualType: 'book', consumeTime: 0.28 },
  { id: 'mug', name: 'Mug', category: 'small', radius: 18, mass: 9, score: 16, spawnWeight: 1.15, visualType: 'mug', consumeTime: 0.24 },
  { id: 'phone', name: 'Phone', category: 'small', radius: 17, mass: 8, score: 24, spawnWeight: 0.9, visualType: 'phone', consumeTime: 0.24 },
  { id: 'toy', name: 'Rubber Duck', category: 'small', radius: 21, mass: 12, score: 20, spawnWeight: 1.05, visualType: 'toy', consumeTime: 0.28 },
  { id: 'bottle', name: 'Bottle', category: 'small', radius: 18, mass: 9, score: 18, spawnWeight: 1.0, visualType: 'bottle', consumeTime: 0.25 },
  { id: 'plant', name: 'Potted Plant', category: 'small', radius: 24, mass: 14, score: 20, spawnWeight: 0.85, visualType: 'plant', consumeTime: 0.3 },
  { id: 'box', name: 'Cardboard Box', category: 'small', radius: 25, mass: 16, score: 18, spawnWeight: 0.8, visualType: 'box', consumeTime: 0.32 },

  // ── MEDIUM (radius 31–48) ───────────────────────────────────────────────
  { id: 'chair', name: 'Chair', category: 'medium', radius: 36, mass: 36, score: 55, spawnWeight: 1.25, visualType: 'chair', consumeTime: 0.42 },
  { id: 'bin', name: 'Trash Bin', category: 'medium', radius: 31, mass: 28, score: 45, spawnWeight: 1.05, visualType: 'bin', consumeTime: 0.4 },
  { id: 'nightstand', name: 'Nightstand', category: 'medium', radius: 40, mass: 44, score: 60, spawnWeight: 0.9, visualType: 'nightstand', consumeTime: 0.45 },
  { id: 'small_table', name: 'Side Table', category: 'medium', radius: 48, mass: 54, score: 75, spawnWeight: 0.85, visualType: 'smallTable', consumeTime: 0.48 },
  { id: 'floor_lamp', name: 'Floor Lamp', category: 'medium', radius: 34, mass: 32, score: 50, spawnWeight: 1.0, visualType: 'floorLamp', consumeTime: 0.42 },

  // ── LARGE (radius 62–90) ────────────────────────────────────────────────
  { id: 'sofa', name: 'Sofa', category: 'large', radius: 82, mass: 135, score: 150, spawnWeight: 1.05, visualType: 'sofa', consumeTime: 0.55 },
  { id: 'wardrobe', name: 'Wardrobe', category: 'large', radius: 72, mass: 110, score: 130, spawnWeight: 0.95, visualType: 'wardrobe', consumeTime: 0.55 },
  { id: 'fridge', name: 'Fridge', category: 'large', radius: 62, mass: 95, score: 120, spawnWeight: 0.9, visualType: 'fridge', consumeTime: 0.5 },
  { id: 'tv', name: 'Television', category: 'large', radius: 68, mass: 100, score: 160, spawnWeight: 0.95, visualType: 'tv', consumeTime: 0.52 },
  { id: 'big_table', name: 'Dining Table', category: 'large', radius: 90, mass: 150, score: 170, spawnWeight: 0.8, visualType: 'bigTable', consumeTime: 0.6 },

  // ── MASSIVE (radius 118–205) ────────────────────────────────────────────
  { id: 'car', name: 'Car', category: 'massive', radius: 118, mass: 300, score: 320, spawnWeight: 1.25, visualType: 'car', consumeTime: 0.68 },
  { id: 'tree', name: 'Big Tree', category: 'massive', radius: 148, mass: 360, score: 420, spawnWeight: 1.0, visualType: 'tree', consumeTime: 0.75 },
  { id: 'garage', name: 'Garage', category: 'massive', radius: 175, mass: 480, score: 520, spawnWeight: 0.85, visualType: 'garage', consumeTime: 0.82 },
  { id: 'house', name: 'Small House', category: 'massive', radius: 205, mass: 650, score: 750, spawnWeight: 0.75, visualType: 'house', consumeTime: 0.9 },
];

export const OBJECT_BY_ID: Record<string, ObjectDef> = Object.fromEntries(
  OBJECT_DEFS.map((def) => [def.id, def]),
);

export const OBJECTS_BY_CATEGORY: Record<Category, ObjectDef[]> = {
  tiny: OBJECT_DEFS.filter((o) => o.category === 'tiny'),
  small: OBJECT_DEFS.filter((o) => o.category === 'small'),
  medium: OBJECT_DEFS.filter((o) => o.category === 'medium'),
  large: OBJECT_DEFS.filter((o) => o.category === 'large'),
  massive: OBJECT_DEFS.filter((o) => o.category === 'massive'),
};

/** Spawn mix (percent) per black-hole level. */
export const SPAWN_MIX: Record<Category, number>[] = [
  { tiny: 86, small: 14, medium: 0, large: 0, massive: 0 }, // 1
  { tiny: 30, small: 60, medium: 10, large: 0, massive: 0 }, // 2
  { tiny: 6, small: 28, medium: 48, large: 18, massive: 0 }, // 3
  { tiny: 0, small: 10, medium: 36, large: 42, massive: 12 }, // 4
  { tiny: 0, small: 5, medium: 24, large: 43, massive: 28 }, // 5
  { tiny: 0, small: 3, medium: 12, large: 38, massive: 47 }, // 6
  { tiny: 0, small: 0, medium: 6, large: 26, massive: 68 }, // 7
];

/**
 * Growth milestones, aligned with the radius of the next "signature" snack:
 * 22 (toy/book), 34 (floor lamp), 62 (fridge), 82 (sofa), 118 (car), 175 (garage).
 * The actual "can I eat it?" rule is always simply radius comparison.
 */
export const LEVELS: Array<{ level: number; minRadius: number }> = [
  { level: 1, minRadius: 0 },
  { level: 2, minRadius: 22 },
  { level: 3, minRadius: 34 },
  { level: 4, minRadius: 62 },
  { level: 5, minRadius: 82 },
  { level: 6, minRadius: 118 },
  { level: 7, minRadius: 175 },
];

/** Returns a level definition with title and blurb in the current interface language. */
export function getLevelDef(level: number): LevelDef {
  const safe = Math.min(LEVELS.length, Math.max(1, Math.floor(level)));
  const base = LEVELS[safe - 1];
  return {
    level: base.level,
    minRadius: base.minRadius,
    title: levelTitle(base.level),
    blurb: levelBlurb(base.level),
  };
}

export const START_RADIUS = 20;
export const MAX_RADIUS = 280;
export const MAX_LEVEL = LEVELS.length;
export const SESSION_SECONDS = 120;
export const COMBO_WINDOW = 1.55;
export const COMBO_STEP = 0.1;
export const COMBO_MAX_BONUS = 0.9; // ×1.9 at max combo
