import { addSprite } from '../pixelart/renderer';
import { PALETTE, SPRITES, type Palette } from '../pixelart/sprites';

/**
 * The wardrobe: accessories for Crumpet, unlocked by bond level — each slot
 * has five pieces at bond 2, 4, 6, 8 and 10. Recolour variants reuse a base
 * grid with palette overrides (the house-presets trick), so no extra art.
 * Anchors are in dog-sprite pixels, measured from the feet centre (the dog is
 * 34x23, origin bottom-centre).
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
  /** Grid to draw from when this item recolours another (default: its id). */
  base?: string;
  /** Palette overrides applied on top of the base palette. */
  palette?: Partial<Palette>;
}

export const WARDROBE_ITEMS: WardrobeItem[] = [
  // --- hats: bond 2, 4, 6, 8, 10 ---
  {
    id: 'acc_santa',
    slot: 'hat',
    label: 'Santa hat',
    level: 2,
    anchor: [0, -20],
    size: 1.25,
  },
  {
    id: 'acc_party',
    slot: 'hat',
    label: 'Party hat',
    level: 4,
    anchor: [0, -20],
    size: 1.25,
  },
  {
    id: 'acc_beanie',
    slot: 'hat',
    label: 'Beanie',
    level: 6,
    anchor: [0, -20],
    size: 1.25,
  },
  {
    id: 'acc_crown',
    slot: 'hat',
    label: 'Flower crown',
    level: 8,
    anchor: [0, -22],
    size: 1.2,
  },
  {
    id: 'acc_sunhat',
    slot: 'hat',
    label: 'Sun hat',
    level: 10,
    anchor: [0, -20],
    size: 1.25,
  },
  // --- jumpers: bond 2, 4, 6, 8, 10 ---
  {
    id: 'acc_jumper_xmas',
    slot: 'jumper',
    label: 'Xmas jumper',
    level: 2,
    anchor: [0, -4],
  },
  {
    id: 'acc_jumper_red',
    slot: 'jumper',
    label: 'Red jumper',
    level: 4,
    anchor: [0, -4],
  },
  {
    id: 'acc_jumper_blue',
    slot: 'jumper',
    label: 'Blue jumper',
    level: 6,
    anchor: [0, -4],
    base: 'acc_jumper_red',
    palette: { F: '#5b8fd6', W: '#fff7ef' },
  },
  {
    id: 'acc_jumper_lilac',
    slot: 'jumper',
    label: 'Lilac jumper',
    level: 8,
    anchor: [0, -4],
    base: 'acc_jumper_red',
    palette: { F: '#e073e8', W: '#fff7ef' },
  },
  {
    id: 'acc_jumper_cream',
    slot: 'jumper',
    label: 'Cream jumper',
    level: 10,
    anchor: [0, -4],
    base: 'acc_jumper_red',
    palette: { F: '#ffd76e', W: '#fff7ef' },
  },
  // --- collars: bond 2, 4, 6, 8, 10 ---
  {
    id: 'acc_collar_red',
    slot: 'collar',
    label: 'Red collar',
    level: 2,
    anchor: [0, -7.5],
  },
  {
    id: 'acc_collar_blue',
    slot: 'collar',
    label: 'Blue collar',
    level: 4,
    anchor: [0, -7.5],
  },
  {
    id: 'acc_collar_green',
    slot: 'collar',
    label: 'Green collar',
    level: 6,
    anchor: [0, -7.5],
    base: 'acc_collar_red',
    palette: { F: '#5aa843', y: '#ffd76e' },
  },
  {
    id: 'acc_bowtie',
    slot: 'collar',
    label: 'Bow tie',
    level: 8,
    anchor: [0, -6],
  },
  {
    id: 'acc_bowtie_gold',
    slot: 'collar',
    label: 'Gold bow tie',
    level: 10,
    anchor: [0, -6],
    base: 'acc_bowtie',
    palette: { P: '#f0b429', m: '#fff7ef' },
  },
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
    addSprite(scene, item.id, SPRITES[item.base ?? item.id], {
      ...PALETTE,
      ...item.palette,
    } as Palette);
  }
  texturesReady = true;
}
