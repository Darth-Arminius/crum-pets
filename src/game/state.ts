import { COATS } from '../pixelart/sprites';

/**
 * Pet state: the six needs, dirt and bond, persisted to localStorage.
 * The pet is never punished — needs decay slowly, and while the game is
 * closed they decay at half rate and never fall below a happy floor.
 */

export interface Needs {
  hunger: number;
  thirst: number;
  sleep: number;
  play: number;
  social: number;
  love: number;
}

export type NeedKey = keyof Needs;

export const NEED_ORDER: NeedKey[] = ['hunger', 'thirst', 'sleep', 'play', 'social', 'love'];

export const NEED_META: Record<NeedKey, { icon: string; label: string; color: number }> = {
  hunger: { icon: '🍖', label: 'Hunger', color: 0xe8a35c },
  thirst: { icon: '💧', label: 'Thirst', color: 0x5b8fd6 },
  sleep: { icon: '💤', label: 'Sleep', color: 0x9b7ede },
  play: { icon: '🎾', label: 'Play', color: 0x7fc95f },
  social: { icon: '🌼', label: 'Social', color: 0xf2c94c },
  love: { icon: '💗', label: 'Love', color: 0xf29ab2 },
};

export interface SaveData {
  version: 1;
  name: string;
  coat: string;
  born: number;
  lastSeen: number;
  needs: Needs;
  /** 0 = squeaky clean, 100 = a little muddy. Wash to reset. */
  dirt: number;
  bond: number;
}

const KEY = 'crum-pets-save-v1';

/** Needs decay per hour while the game is open (slow and cozy). */
const ONLINE_PER_HOUR: Needs = { hunger: 6, thirst: 7, sleep: 5, play: 6, social: 5, love: 4 };

/** While closed: half speed, and never below this — Crumpet waits happily. */
const OFFLINE_FLOOR = 5;

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function newSave(name: string, coat: string): SaveData {
  const now = Date.now();
  return {
    version: 1,
    name,
    coat,
    born: now,
    lastSeen: now,
    needs: { hunger: 85, thirst: 85, sleep: 85, play: 85, social: 70, love: 80 },
    dirt: 0,
    bond: 0,
  };
}

/**
 * Load the save (if any) and apply offline decay.
 * Returns null when there is no valid save — time to adopt!
 */
export function loadSave(): { save: SaveData; awayHours: number } | null {
  let save: SaveData | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) save = JSON.parse(raw) as SaveData;
  } catch {
    save = null;
  }
  if (!save || save.version !== 1 || !COATS[save.coat] || typeof save.name !== 'string') {
    return null;
  }
  const awayHours = Math.max(0, (Date.now() - save.lastSeen) / 3_600_000);
  for (const k of NEED_ORDER) {
    save.needs[k] = clamp(save.needs[k] - ONLINE_PER_HOUR[k] * awayHours * 0.5, OFFLINE_FLOOR, 100);
  }
  save.lastSeen = Date.now();
  return { save, awayHours };
}

export function writeSave(save: SaveData): void {
  save.lastSeen = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // storage full/blocked — the game keeps playing in memory
  }
}

/** Gentle decay while the game is open. Can reach 0; nothing bad happens. */
export function decayOnline(save: SaveData, dtMs: number): void {
  const hours = dtMs / 3_600_000;
  if (hours <= 0) return;
  for (const k of NEED_ORDER) {
    save.needs[k] = clamp(save.needs[k] - ONLINE_PER_HOUR[k] * hours, 0, 100);
  }
  // slowly gets a bit muddy while alive and adventuring
  save.dirt = clamp(save.dirt + hours * 3, 0, 100);
}

/** One care interaction: raises a need, adds a little bond, saves. */
export function care(save: SaveData, changes: Partial<Needs>, bondGain = 1): void {
  for (const [k, v] of Object.entries(changes) as [NeedKey, number][]) {
    save.needs[k] = clamp(save.needs[k] + v, 0, 100);
  }
  save.bond = clamp(save.bond + bondGain, 0, 9999);
  writeSave(save);
}

/** The need Crumpet is reminding you about right now, if any. */
export function lowestNeed(needs: Needs): { key: NeedKey; value: number } | null {
  let best: { key: NeedKey; value: number } | null = null;
  for (const k of NEED_ORDER) {
    if (!best || needs[k] < best.value) best = { key: k, value: needs[k] };
  }
  return best && best.value < 25 ? best : null;
}