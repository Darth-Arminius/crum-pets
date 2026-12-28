/**
 * Unit tests for the pet state module: the bond curve, need decay (online,
 * offline and puppy), the care/treat loop, save migration and normalisation,
 * and the CRUM1 save-code round trip.
 *
 * state.ts is Phaser-free, so everything runs in plain Node with a tiny
 * localStorage stub and faked clocks.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  GROWTH_DAYS,
  MAX_LEVEL,
  NEED_FULL,
  NEED_ORDER,
  TREAT_AFTER,
  TREAT_XP,
  ageDays,
  bondProgress,
  care,
  clamp,
  decayOnline,
  decodeSave,
  deleteSave,
  encodeSave,
  eatTreat,
  growthScale,
  isPuppy,
  loadSave,
  lowestNeed,
  newSave,
  treatReady,
  writeSave,
  xpForNext,
  type Needs,
  type SaveData,
} from './state';

/* ------------------------------ test harness ------------------------------ */

const STORE = new Map<string, string>();

/** Minimal localStorage stand-in, installed on globalThis for every test. */
function installLocalStorage(): void {
  const stub = {
    getItem: (k: string) => STORE.get(k) ?? null,
    setItem: (k: string, v: string) => void STORE.set(k, String(v)),
    removeItem: (k: string) => void STORE.delete(k),
    clear: () => STORE.clear(),
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: stub,
    configurable: true,
    writable: true,
  });
}

/** A full-need adult save, born ten days ago, seen "now". */
function adultSave(overrides: Partial<SaveData> = {}): SaveData {
  const now = Date.now();
  return {
    version: 2,
    name: 'Biscuit',
    coat: 'golden',
    dog: 'dachshund-1',
    born: now - 10 * 86_400_000,
    lastSeen: now,
    needs: { hunger: 80, thirst: 80, sleep: 80, play: 80, social: 80, love: 80 },
    dirt: 0,
    bondXp: 0,
    outfit: { hat: null, jumper: null, collar: null },
    house: { wall: 'peach', floor: 'oak', rug: 'blush' },
    treatsSince: 0,
    tutorialDone: true,
    tutStep: 5,
    ...overrides,
  };
}

const HOUR = 3_600_000;

beforeEach(() => {
  STORE.clear();
  installLocalStorage();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-28T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

/* -------------------------------- helpers -------------------------------- */

describe('clamp', () => {
  it('keeps values inside the bounds', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(42, 0, 10)).toBe(10);
  });
});

/* -------------------------------- growth -------------------------------- */

describe('growth', () => {
  it('ages in whole days, never negative', () => {
    const save = adultSave({ born: Date.now() - 3.5 * 86_400_000 });
    expect(ageDays(save)).toBeCloseTo(3.5);
    expect(ageDays(adultSave({ born: Date.now() + HOUR }))).toBe(0);
  });

  it('a save is a puppy for the first GROWTH_DAYS', () => {
    expect(isPuppy(adultSave())).toBe(false);
    expect(isPuppy(adultSave({ born: Date.now() - (GROWTH_DAYS - 1) * 86_400_000 }))).toBe(true);
  });

  it('grows linearly from puppy to adult scale', () => {
    expect(growthScale(adultSave({ born: Date.now() }))).toBeCloseTo(0.55);
    expect(growthScale(adultSave({ born: Date.now() - GROWTH_DAYS * 86_400_000 }))).toBeCloseTo(0.75);
    const mid = growthScale(adultSave({ born: Date.now() - (GROWTH_DAYS / 2) * 86_400_000 }));
    expect(mid).toBeCloseTo(0.65);
  });
});

/* ----------------------------- the bond curve ----------------------------- */

describe('bond curve', () => {
  it('xp to the next level grows quadratically from 15', () => {
    expect(xpForNext(0)).toBe(15);
    expect(xpForNext(1)).toBe(25);
    expect(xpForNext(2)).toBe(55);
    expect(xpForNext(9)).toBeGreaterThan(xpForNext(8));
  });

  it('total XP to max level is 3000', () => {
    let total = 0;
    for (let l = 0; l < MAX_LEVEL; l++) total += xpForNext(l);
    expect(total).toBe(3000);
  });

  it('bondProgress reports level and heart fill', () => {
    expect(bondProgress(0)).toEqual({ level: 0, frac: 0 });
    expect(bondProgress(15)).toEqual({ level: 1, frac: 0 });
    expect(bondProgress(15 + 12.5).frac).toBeCloseTo(0.5);
    expect(bondProgress(3000)).toEqual({ level: MAX_LEVEL, frac: 1 });
    // past max stays maxed, never overflows into level 11
    expect(bondProgress(99_999)).toEqual({ level: MAX_LEVEL, frac: 1 });
  });
});

/* ------------------------------ need decay ------------------------------ */

describe('need decay', () => {
  it('thirst burns fastest online, then hunger, sleep, then the soft needs', () => {
    const save = adultSave({
      needs: { hunger: 100, thirst: 100, sleep: 100, play: 100, social: 100, love: 100 },
    });
    decayOnline(save, HOUR);
    expect(save.needs.thirst).toBeCloseTo(92); // 8/hour
    expect(save.needs.hunger).toBeCloseTo(93); // 7/hour
    expect(save.needs.sleep).toBeCloseTo(94); // 6/hour
    expect(save.needs.play).toBeCloseTo(95); // 5/hour
    expect(save.needs.social).toBeCloseTo(96); // 4/hour
    expect(save.needs.love).toBeCloseTo(97); // 3/hour
    // the real-dog order: thirst falls the most, love the least
    expect(save.needs.thirst).toBeLessThan(save.needs.hunger);
    expect(save.needs.hunger).toBeLessThan(save.needs.sleep);
    expect(save.needs.sleep).toBeLessThan(save.needs.play);
  });

  it('mud builds while adventuring, clamped at 100', () => {
    const save = adultSave();
    decayOnline(save, HOUR, 10); // the park rate
    expect(save.dirt).toBeCloseTo(10);
    decayOnline(save, 24 * HOUR, 10);
    expect(save.dirt).toBe(100);
  });

  it('a zero or negative step is a no-op', () => {
    const save = adultSave();
    const before = { ...save.needs };
    decayOnline(save, 0);
    decayOnline(save, -HOUR);
    expect(save.needs).toEqual(before);
  });

  it('care raises needs and clamps at 100', () => {
    const save = adultSave({ needs: { hunger: 95, thirst: 50, sleep: 50, play: 50, social: 50, love: 50 } });
    care(save, { hunger: 20, thirst: 20 });
    expect(save.needs.hunger).toBe(100);
    expect(save.needs.thirst).toBe(70);
  });

  it('care never drops XP below zero', () => {
    const save = adultSave({ bondXp: 2 });
    care(save, { play: 10 }, -10);
    expect(save.bondXp).toBe(0);
  });
});

describe('offline decay (loadSave)', () => {
  it('decays at half rate while away, never below the happy floor', () => {
    const awayHours = 4;
    const save = adultSave({
      lastSeen: Date.now() - awayHours * HOUR,
      needs: { hunger: 100, thirst: 100, sleep: 100, play: 100, social: 100, love: 100 },
    });
    localStorage.setItem('crum-pets-save-v1', JSON.stringify(save));

    const loaded = loadSave();
    expect(loaded).not.toBeNull();
    const s = loaded!.save;
    // thirst: 8/hour * 4h * 0.5 = 16 lost; love: 3/hour * 4h * 0.5 = 6 lost
    expect(s.needs.thirst).toBeCloseTo(84);
    expect(s.needs.hunger).toBeCloseTo(86);
    expect(s.needs.sleep).toBeCloseTo(88);
    expect(s.needs.play).toBeCloseTo(90);
    expect(s.needs.social).toBeCloseTo(92);
    expect(s.needs.love).toBeCloseTo(94);
    // lastSeen refreshes so the next away stretch measures from now
    expect(s.lastSeen).toBe(Date.now());
  });

  it('puppies decay 1.75x faster than adults', () => {
    const puppy = adultSave({ born: Date.now() - 86_400_000, lastSeen: Date.now() - HOUR });
    const adult = adultSave({ lastSeen: Date.now() - HOUR });
    localStorage.setItem('crum-pets-save-v1', JSON.stringify(puppy));
    const p = loadSave()!.save;
    localStorage.setItem('crum-pets-save-v1', JSON.stringify(adult));
    const a = loadSave()!.save;
    // both start at 80 thirst; one hour away: adult loses 4, puppy loses 7
    expect(80 - p.needs.thirst).toBeCloseTo((80 - a.needs.thirst) * 1.75);
  });

  it('a long absence never empties a need below the floor', () => {
    const save = adultSave({ lastSeen: Date.now() - 30 * 24 * HOUR });
    localStorage.setItem('crum-pets-save-v1', JSON.stringify(save));
    const s = loadSave()!.save;
    for (const k of NEED_ORDER) {
      // the happy floor: Crumpet waits, never wastes away
      expect(s.needs[k]).toBeGreaterThanOrEqual(5);
    }
  });

  it('returns null with no save, and migrates a v1 save', () => {
    expect(loadSave()).toBeNull();
    const v1 = {
      version: 1,
      name: 'Old Timer',
      coat: 'choco',
      born: Date.now() - 40 * 86_400_000,
      lastSeen: Date.now(),
      needs: { hunger: 50, thirst: 50, sleep: 50, play: 50, social: 50, love: 50 },
      bond: 12,
    };
    localStorage.setItem('crum-pets-save-v1', JSON.stringify(v1));
    const loaded = loadSave();
    expect(loaded).not.toBeNull();
    expect(loaded!.save.version).toBe(2);
    // 12 bond points x 10 XP each
    expect(loaded!.save.bondXp).toBe(120);
    // veterans are never ambushed by the intro
    expect(loaded!.save.tutorialDone).toBe(true);
  });
});

/* ------------------------------ the treat loop ------------------------------ */

describe('treats', () => {
  it('unlocks after TREAT_AFTER care actions and resets when eaten', () => {
    const save = adultSave();
    expect(save.treatsSince ?? 0).toBe(0);
    care(save, { play: 10 });
    care(save, { love: 10 });
    expect(save.treatsSince).toBe(2);
    care(save, { hunger: 10 });
    expect(save.treatsSince).toBe(TREAT_AFTER);
    expect(save.bondXp).toBe(15); // 3 actions x 5 XP
    eatTreat(save);
    expect(save.treatsSince).toBe(0);
    expect(save.bondXp).toBe(15 + TREAT_XP);
  });

  it('the counter never runs past its cap', () => {
    const save = adultSave({ treatsSince: TREAT_AFTER + 50 });
    expect(save.treatsSince).toBe(TREAT_AFTER + 50);
    // normalisation (via decodeSave) clamps it
    const decoded = decodeSave(encodeSave(save))!;
    expect(decoded.treatsSince).toBe(TREAT_AFTER);
  });

  it('treatReady flips at exactly TREAT_AFTER', () => {
    const save = adultSave({ treatsSince: TREAT_AFTER - 1 });
    expect(treatReady(save)).toBe(false);
    save.treatsSince = TREAT_AFTER;
    expect(treatReady(save)).toBe(true);
  });
});

/* ----------------------- grandfathering and renaming ----------------------- */

describe('save normalisation', () => {
  it('grandfathers a veteran above the steeper curve', () => {
    // Under the old curve (20 + 15*level), 250 XP stood at level 5:
    //   20+35+50+65+80 = 250. The new curve asks 375 for the same level
    //   (15+25+55+105+175), so the save must be bumped, never downgraded.
    const save = adultSave({ bondXp: 250 });
    expect(bondProgress(250).level).toBe(4);
    const decoded = decodeSave(encodeSave(save))!;
    expect(bondProgress(decoded.bondXp).level).toBe(5);
  });

  it('remaps renamed wardrobe pieces', () => {
    const save = adultSave({ outfit: { hat: null, jumper: 'acc_jumper_rose', collar: null } });
    const decoded = decodeSave(encodeSave(save))!;
    expect(decoded.outfit.jumper).toBe('acc_jumper_lilac');
  });

  it('fills in fields older saves never had', () => {
    const bare = {
      version: 2,
      name: 'Bare',
      coat: 'cream',
      born: Date.now(),
      lastSeen: Date.now(),
      needs: { hunger: 50, thirst: 50, sleep: 50, play: 50, social: 50, love: 50 },
      dirt: 0,
      bondXp: 0,
    } as unknown as SaveData;
    const decoded = decodeSave(encodeSave(bare))!;
    expect(decoded.outfit).toEqual({ hat: null, jumper: null, collar: null });
    expect(decoded.house).toEqual({ wall: 'peach', floor: 'oak', rug: 'blush' });
    expect(decoded.tutorialDone).toBe(true);
    expect(decoded.treatsSince).toBe(0);
  });
});

/* ------------------------------- save codes ------------------------------- */

describe('save codes', () => {
  it('round-trips a full save through CRUM1', () => {
    // 3000 XP stands at max level under both curves, so the round trip is
    // byte-for-byte: no grandfathering bump muddies the comparison.
    const save = adultSave({ bondXp: 3000 });
    const code = encodeSave(save);
    expect(code.startsWith('CRUM1.')).toBe(true);
    const decoded = decodeSave(code)!;
    expect(decoded.name).toBe(save.name);
    expect(decoded.bondXp).toBe(3000);
    expect(decoded.house).toEqual(save.house);
  });

  it('rejects garbage without throwing', () => {
    expect(decodeSave('')).toBeNull();
    expect(decodeSave('CRUM1.not-base64!!')).toBeNull();
    expect(decodeSave('CRUM1.' + btoa('{}'))).toBeNull();
  });
});

/* ------------------------------ persistence ------------------------------ */

describe('writeSave / deleteSave', () => {
  it('writes and reloads through localStorage', () => {
    const save = adultSave({ name: 'Persisted' });
    writeSave(save);
    expect(localStorage.getItem('crum-pets-save-v1')).toContain('Persisted');
    const loaded = loadSave();
    expect(loaded!.save.name).toBe('Persisted');
  });

  it('deleteSave wipes it for good', () => {
    writeSave(adultSave());
    deleteSave();
    expect(loadSave()).toBeNull();
  });
});

/* ------------------------------ new saves ------------------------------ */

describe('newSave', () => {
  it('starts a fresh pup with gentle needs', () => {
    const save = newSave('Pip', 'berry', 'dachshund-2');
    expect(save.version).toBe(2);
    expect(save.name).toBe('Pip');
    expect(save.dog).toBe('dachshund-2');
    expect(save.bondXp).toBe(0);
    expect(save.needs.hunger).toBeLessThanOrEqual(100);
    expect(save.tutorialDone).toBe(false);
  });

  it('drops an unknown dog id instead of saving it', () => {
    const save = newSave('Pip', 'berry', 'not-a-real-dog');
    expect(save.dog).toBeUndefined();
  });
});

/* ------------------------------- reminders ------------------------------- */

describe('lowestNeed', () => {
  it('stays quiet while everything is above the reminder line', () => {
    const needs: Needs = { hunger: 30, thirst: 30, sleep: 30, play: 30, social: 30, love: 30 };
    expect(lowestNeed(needs)).toBeNull();
  });

  it('names the need below 25', () => {
    const needs: Needs = { hunger: 60, thirst: 20, sleep: 60, play: 60, social: 60, love: 60 };
    expect(lowestNeed(needs)).toEqual({ key: 'thirst', value: 20 });
  });
});

/* --------------------- the XP gating contract (scenes) -------------------- */

describe('unlimited-action XP gating', () => {
  /**
   * Scenes call care(save, changes, needBelowFull ? 5 : 0): the action always
   * happens, but bond XP only lands while the matching need is under NEED_FULL.
   * This is the mechanism the gating relies on, pinned here so a future
   * refactor cannot silently award XP for a topped-up need.
   */
  it('care with 0 XP still performs the action, just no bond', () => {
    const save = adultSave({ needs: { hunger: 80, thirst: 80, sleep: 80, play: 95, social: 80, love: 80 } });
    expect(save.needs.play).toBeGreaterThanOrEqual(NEED_FULL);
    const xpBefore = save.bondXp;
    care(save, { play: 25 }, save.needs.play < NEED_FULL ? 5 : 0);
    expect(save.needs.play).toBe(100); // the play still happened
    expect(save.bondXp).toBe(xpBefore); // but earned no bond
  });
});