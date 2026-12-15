import type { Locale } from './i18n';

export type Category = 'tiny' | 'small' | 'medium' | 'large' | 'massive';

export interface ObjectDef {
  id: string;
  name: string;
  category: Category;
  /** Collision / visual radius in world units. The hole can eat the object when its radius is at least this big. */
  radius: number;
  /** Growth mass added to the black hole. */
  mass: number;
  /** Base score before the combo multiplier. */
  score: number;
  spawnWeight: number;
  visualType: string;
  /** Seconds from capture to being fully swallowed. */
  consumeTime: number;
}

export interface LevelDef {
  level: number;
  minRadius: number;
  title: string;
  blurb: string;
}

export interface SkinCssColors {
  glow: string;
  accent: string;
  accent2: string;
  swirlA: string;
  swirlB: string;
  core: string;
  card: string;
}

export interface SkinDef {
  id: string;
  name: string;
  description: string;
  price: number;
  core: [string, string, string];
  glow: [string, string];
  swirl: [string, string, string, string];
  particleColors: number[];
  ringColor: number;
  css: SkinCssColors;
  stars?: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Settings {
  sound: boolean;
  music: boolean;
  vibration: boolean;
  language: Locale;
  /** Control response multiplier: 0.5 (slow & precise) … 1.5 (fast). */
  sensitivity: number;
}

export interface SaveData {
  version: number;
  bestScore: number;
  coins: number;
  ownedSkins: string[];
  selectedSkin: string;
  settings: Settings;
  totalObjects: number;
  gamesPlayed: number;
  bestLevel: number;
}

export interface HudState {
  score: number;
  mass: number;
  radius: number;
  level: number;
  progress: number;
  progressCurrent: number;
  progressSpan: number;
  timeLeft: number;
  combo: number;
  comboTimer: number;
  nextTitle: string;
}

export interface RunSummary {
  score: number;
  objectsEaten: number;
  maxRadius: number;
  maxLevel: number;
  bestCombo: number;
  coinsEarned: number;
  duration: number;
}

export interface RunResult extends RunSummary {
  isNewBest: boolean;
  bestScore: number;
  totalCoins: number;
}

export interface TouchStickState {
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
  maxRadius: number;
}

export interface GameBridge {
  onSceneReady(scene: unknown): void;
  onHud(state: HudState): void;
  onLevelUp(level: LevelDef): void;
  onObjectEaten(payload: {
    x: number;
    y: number;
    points: number;
    combo: number;
    category: Category;
    radius: number;
  }): void;
  onGameOver(result: RunSummary): void;
  onTimerTick(secondsLeft: number): void;
  /** Non-null while a finger is steering; null hides the virtual joystick. */
  onTouchStick(stick: TouchStickState | null): void;
}
