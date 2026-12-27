import { addSprite, outlineGrid } from '../pixelart/renderer';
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
  /**
   * Pack-rig (side-on dog) placement: offset in old-dog pixels from the feet
   * centre, measured against the pack body box. The pack dog is drawn in
   * profile, so the head sits left of centre and the torso right of it.
   */
  packAnchor?: [number, number];
  /** Size multiplier for the pack rig (its head is smaller than the chibi one). */
  packSize?: number;
  /** Grid to draw from for the pack variant (default: this item's `_pk` grid). */
  packBase?: string;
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
    packAnchor: [-8.5, -20],
    packSize: 0.8,
    palette: { x: '#b04444' },
  },
  {
    id: 'acc_party',
    slot: 'hat',
    label: 'Party hat',
    level: 4,
    anchor: [0, -20],
    size: 1.25,
    packAnchor: [-8.5, -20],
    packSize: 0.8,
    palette: { x: '#e0a83a' },
  },
  {
    id: 'acc_beanie',
    slot: 'hat',
    label: 'Beanie',
    level: 6,
    anchor: [0, -20],
    size: 1.25,
    packAnchor: [-8.5, -20],
    packSize: 0.8,
    palette: { x: '#7a5fb8' },
  },
  {
    id: 'acc_crown',
    slot: 'hat',
    label: 'Flower crown',
    level: 8,
    anchor: [0, -22],
    size: 1.2,
    packAnchor: [-8.5, -20],
    packSize: 0.8,
    palette: { x: '#5aa843' },
  },
  {
    id: 'acc_sunhat',
    slot: 'hat',
    label: 'Sun hat',
    level: 10,
    anchor: [0, -20],
    size: 1.25,
    packAnchor: [-8.5, -20],
    packSize: 0.8,
    palette: { x: '#e0a83a' },
  },
  // --- jumpers: bond 2, 4, 6, 8, 10 ---
  {
    id: 'acc_jumper_xmas',
    slot: 'jumper',
    label: 'Xmas jumper',
    level: 2,
    anchor: [0, -4],
    packAnchor: [5, -3],
    packSize: 0.75,
    palette: { x: '#5aa843' },
  },
  {
    id: 'acc_jumper_red',
    slot: 'jumper',
    label: 'Red jumper',
    level: 4,
    anchor: [0, -4],
    packAnchor: [5, -3],
    packSize: 0.75,
    palette: { x: '#a83e3e' },
  },
  {
    id: 'acc_jumper_blue',
    slot: 'jumper',
    label: 'Blue jumper',
    level: 6,
    anchor: [0, -4],
    base: 'acc_jumper_red',
    palette: { F: '#5b8fd6', W: '#fff7ef', x: '#3f6ba8' },
    packAnchor: [5, -3],
    packSize: 0.75,
    packBase: 'acc_jumper_red_pk',
  },
  {
    id: 'acc_jumper_lilac',
    slot: 'jumper',
    label: 'Lilac jumper',
    level: 8,
    anchor: [0, -4],
    base: 'acc_jumper_red',
    palette: { F: '#e073e8', W: '#fff7ef', x: '#b455ba' },
    packAnchor: [5, -3],
    packSize: 0.75,
    packBase: 'acc_jumper_red_pk',
  },
  {
    id: 'acc_jumper_cream',
    slot: 'jumper',
    label: 'Cream jumper',
    level: 10,
    anchor: [0, -4],
    base: 'acc_jumper_red',
    palette: { F: '#ffd76e', W: '#fff7ef', x: '#d9a94a' },
    packAnchor: [5, -3],
    packSize: 0.75,
    packBase: 'acc_jumper_red_pk',
  },
  // --- collars: bond 2, 4, 6, 8, 10 ---
  {
    id: 'acc_collar_red',
    slot: 'collar',
    label: 'Red collar',
    level: 2,
    anchor: [0, -7.5],
    packAnchor: [-8.3, -8.1],
    packSize: 0.75,
    palette: { x: '#a83e3e' },
  },
  {
    id: 'acc_collar_blue',
    slot: 'collar',
    label: 'Blue collar',
    level: 4,
    anchor: [0, -7.5],
    packAnchor: [-8.3, -8.1],
    packSize: 0.75,
    palette: { x: '#3f6ba8' },
  },
  {
    id: 'acc_collar_green',
    slot: 'collar',
    label: 'Green collar',
    level: 6,
    anchor: [0, -7.5],
    base: 'acc_collar_red',
    palette: { F: '#5aa843', y: '#ffd76e', x: '#4a8a3a' },
    packAnchor: [-8.3, -8.1],
    packSize: 0.75,
    packBase: 'acc_collar_red_pk',
  },
  {
    id: 'acc_bowtie',
    slot: 'collar',
    label: 'Bow tie',
    level: 8,
    anchor: [0, -6],
    // worn in the collar's spot on the throat, same anchor and scale
    packAnchor: [-8.3, -8.1],
    packSize: 0.75,
  },
  {
    id: 'acc_bowtie_gold',
    slot: 'collar',
    label: 'Gold bow tie',
    level: 10,
    anchor: [0, -6],
    base: 'acc_bowtie',
    palette: { P: '#f0b429', m: '#fff7ef' },
    packAnchor: [-8.3, -8.1],
    packSize: 0.75,
  },
];

export function itemById(id: string | null): WardrobeItem | undefined {
  return id ? WARDROBE_ITEMS.find((i) => i.id === id) : undefined;
}

export function itemsForSlot(slot: Slot): WardrobeItem[] {
  return WARDROBE_ITEMS.filter((i) => i.slot === slot);
}

/** True when this item has its own side-on (pack rig) artwork. */
export function hasPackArt(item: WardrobeItem): boolean {
  return !!SPRITES[item.packBase ?? `${item.id}_pk`];
}

/** Texture key to draw an item with: the `_pk` variant on the pack rig. */
export function textureFor(item: WardrobeItem, animated: boolean): string {
  return animated && hasPackArt(item) ? `${item.id}_pk` : item.id;
}

/** Anchor and size for the rig currently on screen. */
export function placementFor(
  item: WardrobeItem,
  animated: boolean
): { anchor: [number, number]; size: number } {
  return animated && item.packAnchor
    ? { anchor: item.packAnchor, size: item.packSize ?? 1 }
    : { anchor: item.anchor, size: item.size ?? 1 };
}

let texturesReady = false;

/** Register every accessory + chest texture (idempotent, global). */
export function ensureWardrobeTextures(scene: Phaser.Scene): void {
  if (texturesReady && scene.textures.exists('acc_santa')) return;
  for (const item of WARDROBE_ITEMS) {
    const palette = { ...PALETTE, ...item.palette } as Palette;
    addSprite(scene, item.id, SPRITES[item.base ?? item.id], palette);
    // pack pieces get the dog's own near-black outline (see outlineGrid) so
    // the clothes sit in the same art family as the side-on sprites
    const pkGrid = SPRITES[item.packBase ?? `${item.id}_pk`];
    if (pkGrid) addSprite(scene, `${item.id}_pk`, outlineGrid(pkGrid), palette);
  }
  texturesReady = true;
}
