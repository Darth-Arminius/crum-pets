import { addSprite } from '../pixelart/renderer';
import { PALETTE, SPRITES } from '../pixelart/sprites';

/**
 * The wardrobe: accessories for Crumpet, free to wear but unlocked by bond
 * level (currency comes later). Anchors are in dog-sprite pixels, measured
 * from the feet centre (the dog is 34x23, origin bottom-centre).
 */

export type Slot = 'hat' | 'jumper' | 'collar';

export interface WardrobeItem {
  id: string;
  slot: Slot;
  label: string;
  /** Bond level required to wear it. */
  level: number;
  /** [x, y] offset in sprite pixels from the dog's feet centre. */
  anchor: [number, number];
  /** Optional size multiplier on top of the dog's scale (hats sit bigger). */
  size?: number;
}

export const WARDROBE_ITEMS: WardrobeItem[] = [
  { id: 'acc_bowtie', slot: 'collar', label: 'Bow tie', level: 1, anchor: [0, -6] },
  { id: 'acc_collar_red', slot: 'collar', label: 'Red collar', level: 1, anchor: [0, -7.5] },
  { id: 'acc_party', slot: 'hat', label: 'Party hat', level: 2, anchor: [0, -20], size: 1.25 },
  { id: 'acc_crown', slot: 'hat', label: 'Flower crown', level: 3, anchor: [0, -22], size: 1.2 },
  { id: 'acc_collar_blue', slot: 'collar', label: 'Blue collar', level: 4, anchor: [0, -7.5] },
  { id: 'acc_beanie', slot: 'hat', label: 'Beanie', level: 5, anchor: [0, -20], size: 1.25 },
  { id: 'acc_jumper_red', slot: 'jumper', label: 'Red jumper', level: 6, anchor: [0, -4] },
  // festive pieces are free from the start — it's Christmas
  { id: 'acc_jumper_xmas', slot: 'jumper', label: 'Xmas jumper', level: 1, anchor: [0, -4] },
  { id: 'acc_santa', slot: 'hat', label: 'Santa hat', level: 1, anchor: [0, -20], size: 1.25 },
];

export function itemById(id: string | null): WardrobeItem | undefined {
  return id ? WARDROBE_ITEMS.find((i) => i.id === id) : undefined;
}

export function itemsForSlot(slot: Slot): WardrobeItem[] {
  return WARDROBE_ITEMS.filter((i) => i.slot === slot);
}

let texturesReady = false;

/** Register every accessory + chest texture (idempotent, global). */
export function ensureWardrobeTextures(scene: Phaser.Scene): void {
  if (texturesReady && scene.textures.exists('acc_santa')) return;
  for (const item of WARDROBE_ITEMS) {
    addSprite(scene, item.id, SPRITES[item.id as keyof typeof SPRITES], PALETTE);
  }
  texturesReady = true;
}
