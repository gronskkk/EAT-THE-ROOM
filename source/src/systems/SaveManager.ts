import type { SaveData, Settings } from '../types';
import { DEFAULT_SKIN_ID, SKIN_BY_ID } from '../data/skins';
import { isLocale, type Locale } from '../i18n';

const STORAGE_KEY = 'eat-the-room-save-v1';
const SAVE_VERSION = 2;

export function defaultSettings(): Settings {
  return { sound: true, music: true, vibration: true, language: 'ru', sensitivity: 1 };
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    bestScore: 0,
    coins: 0,
    ownedSkins: [DEFAULT_SKIN_ID],
    selectedSkin: DEFAULT_SKIN_ID,
    settings: defaultSettings(),
    totalObjects: 0,
    gamesPlayed: 0,
    bestLevel: 1,
  };
}

function finiteNumber(value: unknown, fallback: number, min = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(min, value);
  return fallback;
}

function sanitize(raw: unknown): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as Partial<SaveData>;
  const owned = new Set<string>([DEFAULT_SKIN_ID]);
  if (Array.isArray(data.ownedSkins)) {
    for (const id of data.ownedSkins) {
      if (typeof id === 'string' && SKIN_BY_ID[id]) owned.add(id);
    }
  }
  const selected =
    typeof data.selectedSkin === 'string' && owned.has(data.selectedSkin) && SKIN_BY_ID[data.selectedSkin]
      ? data.selectedSkin
      : DEFAULT_SKIN_ID;
  const settingsRaw = (data.settings ?? {}) as Partial<Settings>;
  // Russian is always the fallback; English is used only when explicitly saved.
  const language: Locale = isLocale(settingsRaw.language) ? settingsRaw.language : 'ru';
  // Older saves have no sensitivity value — default to the comfortable 100%.
  const sensitivity = Math.min(
    1.5,
    Math.max(0.5, Math.round(finiteNumber(settingsRaw.sensitivity, 1, 0.5) * 100) / 100),
  );
  return {
    version: SAVE_VERSION,
    bestScore: Math.floor(finiteNumber(data.bestScore, 0)),
    coins: Math.floor(finiteNumber(data.coins, 0)),
    ownedSkins: [...owned],
    selectedSkin: selected,
    settings: {
      sound: typeof settingsRaw.sound === 'boolean' ? settingsRaw.sound : true,
      music: typeof settingsRaw.music === 'boolean' ? settingsRaw.music : true,
      vibration: typeof settingsRaw.vibration === 'boolean' ? settingsRaw.vibration : true,
      language,
      sensitivity,
    },
    totalObjects: Math.floor(finiteNumber(data.totalObjects, 0)),
    gamesPlayed: Math.floor(finiteNumber(data.gamesPlayed, 0)),
    bestLevel: Math.min(7, Math.max(1, Math.floor(finiteNumber(data.bestLevel, 1, 1)))),
  };
}

/**
 * Owns persistent meta progress and settings in LocalStorage.
 * Everything stays on the device — no network requests at all.
 */
export class SaveManager {
  data: SaveData = defaultSave();

  constructor() {
    this.loadLocal();
  }

  loadLocal(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      this.data = raw ? sanitize(JSON.parse(raw)) : defaultSave();
    } catch {
      this.data = defaultSave();
    }
    return this.data;
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Private mode / storage full — the session still works in memory.
    }
  }

  resetProgress(): void {
    const settings = { ...this.data.settings };
    this.data = { ...defaultSave(), settings };
    this.save();
  }
}
