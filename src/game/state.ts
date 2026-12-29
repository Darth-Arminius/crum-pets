import { COATS } from '../pixelart/sprites';
import { itemById } from './wardrobe';
import { DOG_BODIES } from '../v3/dogpack';

/**
 * Pet state: the six needs, dirt, bond XP and growth, persisted to
 * localStorage. The pet is never punished — needs decay slowly, and while
 * the game is closed they decay at half rate and never fall below a happy
 * floor. Puppies need more care than adults, and grow into full-size dogs
 * over GROWTH_DAYS of real time.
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

export const NEED_META: Record<NeedKey, { label: string; color: number }> = {
  hunger: { label: 'Hunger', color: 0xe8a35c },
  thirst: { label: 'Thirst', color: 0x5b8fd6 },
  sleep: { label: 'Sleep', color: 0x9b7ede },
  play: { label: 'Play', color: 0x7fc95f },
  social: { label: 'Social', color: 0xf2c94c },
  love: { label: 'Love', color: 0xf29ab2 },
};

/**
 * A need at or above this reads as "already looked after". Feeding,
 * watering and napping rest here, and the unlimited actions (play, fetch,
 * greet, cuddle, chase) earn no bond once their need tops this line.
 */
export const NEED_FULL = 90;

/* ------------------------------ dirt ------------------------------ */
/* Dirt runs the needs maths in reverse: higher is muddier, and the wash
 * button rests when the bar is "full" of clean. One set of named
 * constants, same per-hour shape as the needs decay. */

/** The fly reminder appears from here on. */
export const DIRT_VISIBLE = 55;
/** Below this the wash button rests: no mud worth scrubbing. */
export const DIRT_CLEAN = 5;
/** The gentle home trickle: alive and adventuring, but not messy. */
export const DIRT_HOME_PER_HOUR = 1;
/** The park is mud country: the trickle runs ten times faster. */
export const DIRT_PARK_PER_HOUR = 10;
/** A park visit always leaves him at least this muddy, so a wash is owed. */
export const DIRT_AFTER_PARK = 70;

/** Accessories the pet is wearing (wardrobe scene). */
export interface Outfit {
  hat: string | null;
  jumper: string | null;
  collar: string | null;
}

/** Room finishes (decorate scene): preset ids from game/house.ts. */
export interface HousePrefs {
  wall: string;
  floor: string;
  rug: string;
}

export interface SaveData {
  version: 2;
  name: string;
  coat: string;
  /**
   * Ultimate-pack dog id (e.g. 'corgi-2'), when adopted with the pack
   * catalogue. Older saves have no dog and fall back to the coat mapping.
   */
  dog?: string;
  born: number;
  lastSeen: number;
  needs: Needs;
  /** 0 = squeaky clean, 100 = a little muddy. Wash to reset. */
  dirt: number;
  /** Total bond XP earned. It only ever grows; levels are derived from it. */
  bondXp: number;
  /**
   * Crumpcoins in the purse. Optional so older saves stay valid:
   * normaliseSave opens a wallet for anyone without one.
   */
  coins?: number;
  /**
   * Wardrobe ids bought at the high street shops. Optional so older saves
   * stay valid: normaliseSave opens an empty wardrobe for anyone without
   * one, and folds in anything already worn so old outfits stay theirs.
   */
  bought?: string[];
  outfit: Outfit;
  house: HousePrefs;
  /**
   * Care actions completed since the last treat. Treats unlock at
   * TREAT_AFTER and reset the counter, so they can never be spammed.
   */
  treatsSince?: number;
  /** The two-minute intro, done once per new game. */
  tutorialDone: boolean;
  /** Which intro step a fresh game is on (resumable across scene switches). */
  tutStep: number;
}

const KEY = 'crum-pets-save-v1';

/* ------------------------------- wallet ------------------------------- */

/**
 * The purse every new Crum Pet starts with. A placeholder while the
 * economy is being sketched out: the real starting amount comes with the
 * Pupcakes pass, and until then 123 is the test money.
 */
export const STARTING_COINS = 123;

/* ------------------------------- growth ------------------------------- */

/** Real days from puppy to full-size adult. */
export const GROWTH_DAYS = 7;
/** Puppy size as a fraction of the original full size. */
export const PUPPY_SCALE = 0.55;
/**
 * Adult size as a fraction of the original full size. Grown dogs are meant
 * to be a little bigger than puppies, not giants: the whole journey is a
 * modest stretch from pup to a comfortably medium dog.
 */
export const ADULT_SCALE = 0.75;
/** Puppies' needs burn through faster than adults'. */
export const PUPPY_DECAY = 1.75;

export function ageDays(save: SaveData, now: number = Date.now()): number {
  return Math.max(0, (now - save.born) / 86_400_000);
}

export function isPuppy(save: SaveData): boolean {
  return ageDays(save) < GROWTH_DAYS;
}

/** 0.55 as a pup, growing linearly to ADULT_SCALE by GROWTH_DAYS. */
export function growthScale(save: SaveData): number {
  const t = Math.min(1, ageDays(save) / GROWTH_DAYS);
  return PUPPY_SCALE + (ADULT_SCALE - PUPPY_SCALE) * t;
}

/* -------------------------------- bond -------------------------------- */

export const MAX_LEVEL = 10;

/**
 * XP needed to go from `level` to `level + 1`. The first step is the
 * cheapest in the game, and the cost grows quadratically, so early levels
 * zip by and level 10 is a proper journey. Total to MAX_LEVEL: 3000 XP.
 */
export function xpForNext(level: number): number {
  return 15 + 10 * level * level;
}

export interface BondProgress {
  level: number;
  /** 0..1 fill of the current heart */
  frac: number;
}

export function bondProgress(xp: number): BondProgress {
  let rem = xp;
  let level = 0;
  while (level < MAX_LEVEL && rem >= xpForNext(level)) {
    rem -= xpForNext(level);
    level++;
  }
  return { level, frac: level >= MAX_LEVEL ? 1 : rem / xpForNext(level) };
}

/**
 * The pre-balancing curve (flat and quick), kept only so saves earned
 * under it can be grandfathered: nobody should drop a bond level — or
 * lose a wardrobe unlock — because the curve got steeper.
 */
function xpForNextOld(level: number): number {
  return 20 + 15 * level;
}

/** The level a bondXp total reached under the old curve. */
function levelUnderOldCurve(xp: number): number {
  let rem = xp;
  let level = 0;
  while (level < MAX_LEVEL && rem >= xpForNextOld(level)) {
    rem -= xpForNextOld(level);
    level++;
  }
  return level;
}

/** Total XP the new curve asks for to stand at `level`. */
function xpForStandingAt(level: number): number {
  let total = 0;
  for (let l = 0; l < level; l++) total += xpForNext(l);
  return total;
}

/* -------------------------------- saves -------------------------------- */

/**
 * Needs decay per hour while the game is open (slow and cozy), in the
 * order a real dog feels them: thirst first, then hunger, then sleep,
 * with play, social and love drifting down behind them.
 */
const ONLINE_PER_HOUR: Needs = { hunger: 7, thirst: 8, sleep: 6, play: 5, social: 4, love: 3 };

/** While closed: half speed, and never below this — Crumpet waits happily. */
const OFFLINE_FLOOR = 5;

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function decayMult(save: SaveData): number {
  return isPuppy(save) ? PUPPY_DECAY : 1;
}

export function newSave(name: string, coat: string, dog?: string): SaveData {
  const now = Date.now();
  return {
    version: 2,
    name,
    coat,
    ...(dog && DOG_BODIES[dog] ? { dog } : {}),
    born: now,
    lastSeen: now,
    needs: { hunger: 85, thirst: 85, sleep: 85, play: 85, social: 70, love: 80 },
    dirt: 0,
    bondXp: 0,
    coins: STARTING_COINS,
    outfit: { hat: null, jumper: null, collar: null },
    house: { wall: 'peach', floor: 'oak', rug: 'blush' },
    treatsSince: 0,
    tutorialDone: false,
    tutStep: 0,
  };
}

function validSave(s: unknown): s is SaveData {
  const v = s as SaveData;
  return (
    !!v &&
    v.version === 2 &&
    !!COATS[v.coat] &&
    (v.dog === undefined || !!DOG_BODIES[v.dog]) &&
    typeof v.name === 'string' &&
    !!v.needs &&
    typeof v.bondXp === 'number'
  );
}

/** Upgrade an old v1 save (plain bond counter) to v2 (XP + growth + outfit). */
function migrateV1(old: unknown): SaveData | null {
  const o = old as Record<string, unknown>;
  if (!o || o.version !== 1 || !COATS[o.coat as string] || typeof o.name !== 'string') {
    return null;
  }
  const now = Date.now();
  return {
    version: 2,
    name: o.name as string,
    coat: o.coat as string,
    born: typeof o.born === 'number' ? o.born : now,
    lastSeen: typeof o.lastSeen === 'number' ? o.lastSeen : now,
    needs: o.needs as Needs,
    dirt: typeof o.dirt === 'number' ? o.dirt : 0,
    bondXp: (typeof o.bond === 'number' ? o.bond : 0) * 10,
    outfit: { hat: null, jumper: null, collar: null },
    house: { wall: 'peach', floor: 'oak', rug: 'blush' },
    // veterans never saw the intro — don't ambush them with it now
    tutorialDone: true,
    tutStep: 5,
  };
}

/**
 * Wardrobe pieces that were renamed after saves could already equip them.
 * Remap on load so nobody loses their dressed-up dog.
 */
const ITEM_RENAMES: Record<string, string> = {
  acc_jumper_rose: 'acc_jumper_lilac',
  acc_jumper_butter: 'acc_jumper_cream',
};

/**
 * Fill in anything an older save or code might be missing: the wardrobe
 * pieces and house that arrived after some saves were written, the intro
 * flags, and the treat counter (a v3 mechanic). Kept as its own function
 * so the save-code import path gets the same care as a plain reload.
 */
function normaliseSave(save: SaveData): void {
  if (!save.outfit) save.outfit = { hat: null, jumper: null, collar: null };
  if (save.outfit.jumper && ITEM_RENAMES[save.outfit.jumper]) {
    save.outfit.jumper = ITEM_RENAMES[save.outfit.jumper];
  }
  if (!save.house) save.house = { wall: 'peach', floor: 'oak', rug: 'blush' };
  // the Crumpcoin purse arrived after some saves were written: anyone
  // without one starts with the test money
  if (typeof save.coins !== 'number' || !Number.isFinite(save.coins)) {
    save.coins = STARTING_COINS;
  }
  save.coins = Math.max(0, Math.floor(save.coins));
  // the bought wardrobe arrived with the high street shops: anyone without
  // one starts empty, and anything already worn counts as bought so old
  // outfits stay theirs rather than vanishing from the wardrobe
  if (!Array.isArray(save.bought)) save.bought = [];
  save.bought = save.bought.filter(
    (id) => typeof id === 'string' && itemById(id) !== undefined,
  );
  for (const worn of [save.outfit.hat, save.outfit.jumper, save.outfit.collar]) {
    if (worn && !save.bought.includes(worn)) save.bought.push(worn);
  }
  // saves from before the intro existed count as done
  if (typeof save.tutorialDone !== 'boolean') save.tutorialDone = true;
  if (typeof save.tutStep !== 'number') save.tutStep = save.tutorialDone ? 5 : 0;
  // the treat counter starts at nothing and never runs past its cap
  if (typeof save.treatsSince !== 'number' || !Number.isFinite(save.treatsSince)) {
    save.treatsSince = 0;
  }
  save.treatsSince = clamp(Math.floor(save.treatsSince), 0, TREAT_AFTER);
  // grandfather old saves: the balanced curve is steeper, so a veteran's
  // bondXp could otherwise stand them below the level they already earned
  const oldLevel = levelUnderOldCurve(save.bondXp);
  if (bondProgress(save.bondXp).level < oldLevel) {
    save.bondXp = xpForStandingAt(oldLevel);
  }
}

/**
 * Load the save (if any) and apply offline decay.
 * Returns null when there is no valid save — time to adopt!
 */
export function loadSave(): { save: SaveData; awayHours: number } | null {
  let save: SaveData | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      save = validSave(parsed) ? parsed : migrateV1(parsed);
    }
  } catch {
    save = null;
  }
  if (!save) return null;
  normaliseSave(save);

  const awayHours = Math.max(0, (Date.now() - save.lastSeen) / 3_600_000);
  const mult = decayMult(save);
  for (const k of NEED_ORDER) {
    save.needs[k] = clamp(save.needs[k] - ONLINE_PER_HOUR[k] * awayHours * 0.5 * mult, OFFLINE_FLOOR, 100);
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

/**
 * Wipe the save for good: a fresh start for a brand new Crum Pet. Callers
 * must quiet their own autosaves first (the periodic write, the visibility
 * handler, the shutdown write), or the old dog sneaks back on the next one.
 */
export function deleteSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage blocked or already empty: nothing to wipe
  }
}

/** Gentle decay while the game is open. Can reach 0; nothing bad happens. */
export function decayOnline(
  save: SaveData,
  dtMs: number,
  dirtPerHour = DIRT_HOME_PER_HOUR
): void {
  const hours = dtMs / 3_600_000;
  if (hours <= 0) return;
  const mult = decayMult(save);
  for (const k of NEED_ORDER) {
    save.needs[k] = clamp(save.needs[k] - ONLINE_PER_HOUR[k] * hours * mult, 0, 100);
  }
  // slowly gets a bit muddy while alive and adventuring; the park passes a
  // much faster rate
  save.dirt = clamp(save.dirt + hours * dirtPerHour, 0, 100);
}

/** One care interaction: raises a need, earns bond XP, saves. */
export function care(save: SaveData, changes: Partial<Needs>, xp = 5): void {
  for (const [k, v] of Object.entries(changes) as [NeedKey, number][]) {
    save.needs[k] = clamp(save.needs[k] + v, 0, 100);
  }
  save.bondXp = Math.max(0, save.bondXp + xp);
  // every completed action earns a step towards the next treat
  save.treatsSince = Math.min(TREAT_AFTER, (save.treatsSince ?? 0) + 1);
  writeSave(save);
}

/* ------------------------------- treats -------------------------------- */

/** Care actions needed before a treat is allowed. */
export const TREAT_AFTER = 3;
/** The treat's bonus bond XP: a little extra, never the point. */
export const TREAT_XP = 3;

/** True once TREAT_AFTER actions have landed since the last treat. */
export function treatReady(save: SaveData): boolean {
  return (save.treatsSince ?? 0) >= TREAT_AFTER;
}

/** Hand over a treat: the little bonus XP, and the counter starts again. */
export function eatTreat(save: SaveData): void {
  save.treatsSince = 0;
  save.bondXp = Math.max(0, save.bondXp + TREAT_XP);
}

/** The need Crumpet is reminding you about right now, if any. */
export function lowestNeed(needs: Needs): { key: NeedKey; value: number } | null {
  let best: { key: NeedKey; value: number } | null = null;
  for (const k of NEED_ORDER) {
    if (!best || needs[k] < best.value) best = { key: k, value: needs[k] };
  }
  return best && best.value < 25 ? best : null;
}

/* ----------------------------- save codes ----------------------------- */

const CODE_PREFIX = 'CRUM1.';

function toB64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromB64(b64: string): string {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** A portable, copy-pasteable code for the whole save. No server involved. */
export function encodeSave(save: SaveData): string {
  return CODE_PREFIX + toB64(JSON.stringify(save));
}

export function decodeSave(code: string): SaveData | null {
  try {
    const parsed: unknown = JSON.parse(fromB64(code.trim().replace(/^CRUM1\./, '')));
    if (!validSave(parsed)) return null;
    normaliseSave(parsed);
    return parsed;
  } catch {
    return null;
  }
}
