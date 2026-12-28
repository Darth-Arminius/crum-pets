/**
 * Unit tests for the wardrobe catalogue: the unlock ladder, item lookups,
 * and the rig-aware placement the wardrobe and park scenes share.
 */
import { describe, expect, it } from 'vitest';

import { SPRITES } from '../pixelart/sprites';
import {
  WARDROBE_ITEMS,
  hasPackArt,
  itemById,
  itemsForSlot,
  placementFor,
  textureFor,
  type Slot,
} from './wardrobe';

const SLOTS: Slot[] = ['hat', 'jumper', 'collar'];
/** The unlock ladder every slot follows: five pieces, bond 2 to 10. */
const LADDER = [2, 4, 6, 8, 10];

describe('wardrobe catalogue', () => {
  it('has exactly five pieces per slot, unlocked at bond 2, 4, 6, 8, 10', () => {
    for (const slot of SLOTS) {
      const items = itemsForSlot(slot);
      expect(items.map((i) => i.level)).toEqual(LADDER);
    }
  });

  it('every id is unique', () => {
    const ids = WARDROBE_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every item carries a label and a two-number anchor', () => {
    for (const item of WARDROBE_ITEMS) {
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.anchor).toHaveLength(2);
      expect(item.anchor.every((n) => Number.isFinite(n))).toBe(true);
    }
  });

  it('every piece has real art: a base grid, a recolour source, or pack art', () => {
    for (const item of WARDROBE_ITEMS) {
      // the jumpers' front grids went with v2 and those pieces live on their
      // side-on pack art alone; everything else still carries a front grid
      const front = SPRITES[item.base ?? item.id];
      expect(!!front || hasPackArt(item), `art for ${item.id}`).toBe(true);
      if (item.packBase || hasPackArt(item)) {
        expect(SPRITES[item.packBase ?? `${item.id}_pk`], `pack grid for ${item.id}`).toBeDefined();
      }
    }
  });
});

describe('item lookups', () => {
  it('finds items by id, and nothing for null or strangers', () => {
    const first = WARDROBE_ITEMS[0];
    expect(itemById(first.id)).toBe(first);
    expect(itemById(null)).toBeUndefined();
    expect(itemById('no_such_item')).toBeUndefined();
  });
});

describe('placement and textures', () => {
  it('the home rig uses the sprite anchor, the park rig its own', () => {
    const item = WARDROBE_ITEMS.find((i) => i.packAnchor)!;
    expect(placementFor(item, false)).toEqual({ anchor: item.anchor, size: item.size ?? 1 });
    expect(placementFor(item, true)).toEqual({ anchor: item.packAnchor, size: item.packSize ?? 1 });
  });

  it('animated items only switch to pack art when they have some', () => {
    const withArt = WARDROBE_ITEMS.find((i) => hasPackArt(i))!;
    const withoutArt = WARDROBE_ITEMS.find((i) => !hasPackArt(i))!;
    expect(textureFor(withArt, true)).toBe(`${withArt.id}_pk`);
    expect(textureFor(withArt, false)).toBe(withArt.id);
    expect(textureFor(withoutArt, true)).toBe(withoutArt.id);
  });

  it('a dozing jumper falls back to the barrel, never the fitted silhouette', () => {
    const jumper = WARDROBE_ITEMS.find((i) => i.slot === 'jumper' && hasPackArt(i))!;
    expect(textureFor(jumper, true, 'corgi')).toBe(`${jumper.id}_pk_corgi`);
    // rigs speak in dog ids, so the fitted lookup narrows 'corgi-2' first
    expect(textureFor(jumper, true, 'corgi-2')).toBe(`${jumper.id}_pk_corgi`);
    expect(textureFor(jumper, true, 'corgi', 'sleep')).toBe(`${jumper.id}_pk`);
  });
});