import { addSprite, outlineGrid } from '../pixelart/renderer';
import {
  JUMPER_SHAPES,
  PALETTE,
  SPRITES,
  type Palette,
  type SpriteGrid,
} from '../pixelart/sprites';
import { breedOf } from '../v3/dogpack';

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
  /**
   * True for pieces that spin about their own centre wherever they are worn
   * (Georgie's clown polka bow tie): the overlay hangs from its knot instead
   * of its feet and turns at a steady clownish pace.
   */
  spins?: boolean;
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
    // the hem's cross checks against a darker green than x
    palette: { x: '#5aa843', G: '#4c8f39' },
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

/**
 * Shopkeeper pieces: the new lines the high street's shopkeepers wear in
 * their own shops. They stay out of the bond ladder (the wardrobe's five per
 * slot are untouched), but they ride the same catalogue machinery: item
 * lookups, texture registration and placement all see them, so a piece can
 * move from a shopkeeper's neck to the player's one day without a second
 * system.
 */
export const SHOP_ITEMS: WardrobeItem[] = [
  {
    id: 'acc_top_hat',
    slot: 'hat',
    label: 'Top hat',
    // not on the ladder: a shopkeeper's piece, worn unconditionally
    level: 0,
    anchor: [0, -20],
    size: 1.25,
    packAnchor: [-8.5, -20],
    packSize: 0.8,
  },
  {
    id: 'acc_jumper_rainbow',
    slot: 'jumper',
    label: 'Rainbow jumper',
    level: 0,
    anchor: [0, -4],
    packAnchor: [5, -3],
    packSize: 0.75,
    // no front grid of its own: the fitted per-breed silhouettes carry the
    // pattern (rainbow-cycled at register time), with the red barrel behind
    // it for the sleep loaf and any breed without a fitted shape
    packBase: 'acc_jumper_red_pk',
    // the hem keeps a shade of its own so the rainbow never floats: a deep
    // lavender, the ribbon's darkest note grounding the garment
    palette: { x: '#7a5cb8' },
  },
  {
    id: 'acc_bowtie_polka',
    slot: 'collar',
    label: 'Polka bow tie',
    level: 0,
    anchor: [0, -6],
    // worn in the collar's spot on the throat, same anchor and scale
    packAnchor: [-8.3, -8.1],
    packSize: 0.75,
    // a clown piece: it spins about its knot wherever it is worn
    spins: true,
  },
];

export function itemById(id: string | null): WardrobeItem | undefined {
  if (!id) return undefined;
  return (
    WARDROBE_ITEMS.find((i) => i.id === id) ?? SHOP_ITEMS.find((i) => i.id === id)
  );
}

export function itemsForSlot(slot: Slot): WardrobeItem[] {
  return WARDROBE_ITEMS.filter((i) => i.slot === slot);
}

/* -------------------------------- pricing -------------------------------- */

/**
 * The high street price ladder: each bond rung carries a Crumpcoin price,
 * doubling as the bond grows. The shops sell these pieces; the home wardrobe
 * only ever shows what has been bought, so prices live here and nowhere else.
 */
export const PRICE_BY_LEVEL: Record<number, number> = {
  2: 100,
  4: 200,
  6: 400,
  8: 800,
  10: 1600,
};

/** The Crumpcoin price of an item, from its bond rung. */
export function priceForLevel(level: number): number {
  return PRICE_BY_LEVEL[level] ?? 0;
}

/** True when this item has its own side-on (pack rig) artwork. */
export function hasPackArt(item: WardrobeItem): boolean {
  return !!SPRITES[item.packBase ?? `${item.id}_pk`];
}

/**
 * The fitted silhouettes are drawn in the recolour language (F body, W
 * stripe, x shade). Pieces whose own grid speaks a different character set
 * remap onto it at register time, so the Christmas jumper's forest letters
 * land on the shared shape without a second set of drawings. The remap is
 * one pass over the source characters, so the stripes' W can safely become
 * F: that paints them the red jumper's red for a green-and-red Christmas
 * look without the new F turning into body green.
 */
const FITTED_SHAPE_CHAR_REMAP: Record<string, Record<string, string>> = {
  acc_jumper_xmas: { F: 'g', W: 'F' },
};

/**
 * Pieces that wear a cross-stitch pattern instead of a solid body: coloured
 * pixels flip in 2x2 blocks, so the knit reads as little squares rather than
 * noise at dog scale. Two families, like the garment: the body and stripe
 * letters (g and F after the remap) check light green against red, and the
 * hem shade (x) checks against the item's darker G so the hem stays the
 * darker bit. The parity runs over both, so the blocks stay aligned.
 */
const FITTED_SHAPE_CROSS: readonly string[] = ['acc_jumper_xmas'];

function crossGrid(grid: SpriteGrid): SpriteGrid {
  return grid.map((row, y) =>
    row
      .split('')
      .map((ch, x) => {
        const flip = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 1;
        if (ch === 'g' || ch === 'F') return flip ? 'F' : 'g';
        if (ch === 'x') return flip ? 'G' : 'x';
        return ch;
      })
      .join(''),
  );
}

/**
 * Pieces whose fitted silhouettes wear a full rainbow instead of a single
 * body colour: every body and stripe row cycles through the six-note ribbon
 * (red, orange, yellow, green, blue, purple), one row per note, while the
 * hem keeps its shade so the garment stays grounded. The cycle runs over the
 * rows it actually paints, so each breed's shape carries the whole ribbon
 * from shoulder to hem.
 */
const FITTED_SHAPE_RAINBOW: readonly string[] = ['acc_jumper_rainbow'];

/** The ribbon, in palette letters: red, orange, yellow, green, blue, purple. */
const RAINBOW_CYCLE = ['c', 'Y', 'y', 'g', 'u', 'A'];

function rainbowGrid(grid: SpriteGrid): SpriteGrid {
  let note = 0;
  return grid.map((row) => {
    // the hem is pure shade (x) with no body or stripe letters: it stays put
    const isHem = row.includes('x') && !row.includes('F') && !row.includes('W');
    if (isHem) return row;
    const ch = RAINBOW_CYCLE[note++ % RAINBOW_CYCLE.length];
    return row
      .split('')
      .map((c) => (c === 'F' || c === 'W' ? ch : c))
      .join('');
  });
}

function remapGridChars(grid: SpriteGrid, map: Record<string, string>): SpriteGrid {
  if (Object.keys(map).length === 0) return grid;
  return grid.map((row) =>
    row
      .split('')
      .map((ch) => map[ch] ?? ch)
      .join(''),
  );
}

/** Texture key to draw an item with: the `_pk` variant on the pack rig.
 *  The jumper slot additionally carries per-breed fitted silhouettes (see
 *  JUMPER_SHAPES); when the breed has one, that variant is worn instead of
 *  the shared barrel. The sleep loaf is the exception: the fitted
 *  silhouette, tuned for the upright poses, ends up over the dog's face,
 *  so a dozing jumper falls back to the old barrel that draped over the
 *  loaf nicely. */
export function textureFor(
  item: WardrobeItem,
  animated: boolean,
  breed = '',
  motion = '',
): string {
  // rigs speak in dog ids ('corgi-1'), the fitted silhouettes in base
  // breeds ('corgi'), so the lookup narrows first
  const base = breedOf(breed);
  if (animated && item.slot === 'jumper' && motion === 'sleep') {
    return hasPackArt(item) ? `${item.id}_pk` : item.id;
  }
  if (animated && item.slot === 'jumper' && JUMPER_SHAPES[base]) {
    return `${item.id}_pk_${base}`;
  }
  if (animated && hasPackArt(item)) return `${item.id}_pk`;
  // a piece with no front-facing grid at all (the jumpers, whose front art
  // went with v2) still wears its side-on pack art rather than nothing
  if (!SPRITES[item.base ?? item.id] && hasPackArt(item)) return `${item.id}_pk`;
  return item.id;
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
  // the shopkeeper pieces ride the same registration as the bond ladder's
  for (const item of [...WARDROBE_ITEMS, ...SHOP_ITEMS]) {
    const palette = { ...PALETTE, ...item.palette } as Palette;
    // the jumpers shed their front-facing grids with the v2 art, so a piece
    // only gets a front texture while its grid still exists
    const front = SPRITES[item.base ?? item.id];
    if (front) addSprite(scene, item.id, front, palette);
    // pack pieces get the dog's own near-black outline (see outlineGrid) so
    // the clothes sit in the same art family as the side-on sprites; the
    // rainbow jumper's barrel wears the ribbon too, so the sleep loaf and
    // any breed without a fitted shape match the fitted silhouettes
    const pkGrid = SPRITES[item.packBase ?? `${item.id}_pk`];
    if (pkGrid) {
      const grid = FITTED_SHAPE_RAINBOW.includes(item.id) ? rainbowGrid(pkGrid) : pkGrid;
      addSprite(scene, `${item.id}_pk`, outlineGrid(grid), palette);
    }
    // the fitted jumper redesign: one silhouette per breed, in the jumper's
    // own pattern language, outlined like the pack dogs. Pieces that speak a
    // different character set (the Christmas jumper) remap onto the shape.
    if (item.slot === 'jumper') {
      const remap = FITTED_SHAPE_CHAR_REMAP[item.id] ?? {};
      for (const breed of Object.keys(JUMPER_SHAPES)) {
        let shape = remapGridChars(JUMPER_SHAPES[breed], remap);
        if (FITTED_SHAPE_CROSS.includes(item.id)) shape = crossGrid(shape);
        if (FITTED_SHAPE_RAINBOW.includes(item.id)) shape = rainbowGrid(shape);
        addSprite(scene, `${item.id}_pk_${breed}`, outlineGrid(shape), palette);
      }
    }
  }
  texturesReady = true;
}
