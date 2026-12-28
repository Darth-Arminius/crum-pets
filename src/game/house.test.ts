/**
 * Unit tests for the house presets: slot catalogues, the default room, and
 * the texture-key convention the decorate scene draws with.
 */
import { describe, expect, it } from 'vitest';

import {
  DEFAULT_HOUSE,
  houseTexture,
  presetById,
  presetsForSlot,
  type HouseSlot,
} from './house';

const SLOTS: HouseSlot[] = ['wall', 'floor', 'rug'];

describe('house presets', () => {
  it('every slot has at least one preset', () => {
    for (const slot of SLOTS) {
      expect(presetsForSlot(slot).length).toBeGreaterThan(0);
    }
  });

  it('preset ids are unique within a slot', () => {
    for (const slot of SLOTS) {
      const ids = presetsForSlot(slot).map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('the default room is a real combination', () => {
    for (const slot of SLOTS) {
      const preset = presetById(slot, DEFAULT_HOUSE[slot]);
      expect(preset, `default ${slot}`).toBeDefined();
      expect(preset!.slot).toBe(slot);
    }
  });

  it('presetById never crosses slots', () => {
    const wallId = presetsForSlot('wall')[0].id;
    expect(presetById('floor', wallId)).toBeUndefined();
  });

  it('texture keys follow the house_slot_id convention', () => {
    expect(houseTexture('wall', 'peach')).toBe('house_wall_peach');
    expect(houseTexture('rug', 'blush')).toBe('house_rug_blush');
  });
});