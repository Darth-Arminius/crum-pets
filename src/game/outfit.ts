import * as Phaser from 'phaser';
import { DOG_BODIES, breedOf } from '../v3/dogpack';
import { BREED_FITS } from '../v3/clothing-fits';
import { placementFor, type Slot, type WardrobeItem } from './wardrobe';
import { SPRITES } from '../pixelart/sprites';

/**
 * Where a wardrobe piece sits on the dog: the shared maths for every place
 * clothes get drawn (the home/park/transition rigs, the wardrobe preview and
 * the #fit tuning page), so a piece can never land in one spot here and
 * another there.
 *
 * Placement resolves in two layers:
 *  1. A per-breed fit from v3/clothing-fits.ts, in pack-frame pixels, when
 *     the breed has a hand-fitted entry for the slot. Tuned per breed, so a
 *     Doberman's hat sits high on a long head and a Dachshund's lower.
 *  2. Otherwise the item's shared anchors, in old-dog pixels (the 34x23
 *     hand-built dog), stretched by the breed's body-height ratio.
 */

/**
 * Per-motion anchor nudges in old-dog pixels. The pack poses move the body
 * (the sleep loaf tucks the head down and flattens the back), so the clothes
 * slide with the pose instead of floating above it.
 */
export const MOTION_SHIFT: Record<string, Partial<Record<Slot, number>>> = {
  // the sleep loaf tucks the head further down than the old 8.6 covered,
  // which left hats hovering; tuned on the #fit page against the doberman
  // (the tallest rig) and checked down to the dachshund
  sleep: { hat: 17.5, jumper: 5, collar: 3.6 },
};

/**
 * Per-frame vertical bob, in pack-frame pixels, positive = body raised. The
 * pack bakes a 1px rise into every other frame of the idle/walk cycle (and a
 * bigger bounce into run), while the clothes are anchored to the feet, so the
 * overlays have to rise and fall with the body or they lag a pixel behind.
 * Index is the sprite's current animation frame (0-7).
 */
const BOB: Record<string, number[]> = {
  idle: [0, 0, 1, 1, 0, 0, 1, 1],
  walk: [0, 0, 1, 1, 0, 0, 1, 1],
  run: [3, 2, 0, -1, 0, 0, 1, 3],
};

export interface OutfitPlacement {
  /** Screen position of the piece's origin (bottom-centre). */
  x: number;
  y: number;
  /** Non-uniform on purpose: the sleep squash compresses Y only. */
  scaleX: number;
  scaleY: number;
  /** The collar vanishes while the dog dozes; everything else stays. */
  visible: boolean;
}

export interface OutfitPose {
  /** Dog id or base breed ('corgi-2' or 'corgi'); '' for the hand-built rig. */
  breed: string;
  item: WardrobeItem;
  animated: boolean;
  /** Current pack motion ('idle', 'sleep', ...); ignored when not animated. */
  motion: string;
  /** Current animation frame index (0-7), for the baked-in bob. */
  frameIndex: number;
  /** The dog's current rendered position (feet centre) and pose. */
  dogX: number;
  dogY: number;
  sx: number;
  sy: number;
  angleDeg: number;
  /** True when the sprite is flipped (pack art faces left by default). */
  flip: boolean;
  /**
   * Multiplier on the baked bob correction. Defaults to 1, the honest
   * follow-the-body value; a scene that draws the dog small against big
   * scenery halves the on-screen bob until it reads as frozen, so it can
   * pass a larger multiplier to keep the clothes reading as a bob.
   */
  bobK?: number;
}

/**
 * Glue one piece to the dog's *current* rendered pose (bobbing, walking
 * hops, eating lean, wiggle), not the static base position. Offsets are
 * rotated by the dog's tilt so pieces stay stuck to him when he leans.
 */
export function outfitPlacement(o: OutfitPose): OutfitPlacement {
  const { item, animated, motion, sx, sy } = o;
  const slot = item.slot;
  // the sleep loaf tucks the head so far down that no collar position
  // reads right, so the collar simply vanishes while he dozes
  const visible = !(animated && slot === 'collar' && motion === 'sleep');
  // a hand-fitted breed speaks pack-frame pixels directly, except while
  // dozing: the sleep loaf tucks the head under the fitted silhouette's
  // shoulders, so the jumper drops back to the barrel's shared anchors,
  // the fit that never covered his face (and the texture matches)
  const sleepJumper = animated && slot === 'jumper' && motion === 'sleep';
  const fit = animated && !sleepJumper ? BREED_FITS[breedOf(o.breed)]?.[slot] : undefined;
  const { anchor, size } = placementFor(item, animated);
  // shared anchors are in old-dog pixels (34x23 body); the animated rig is
  // a bigger frame at a smaller scale, so offsets and piece sizes scale by
  // the body-height ratio to land in the same on-screen spot
  const rigK = animated ? (DOG_BODIES[o.breed]?.h ?? 23) / 23 : 1;
  // poses move the body (the sleep loaf tucks the head and flattens the
  // back), so the clothes slide down with him instead of floating
  const shift = animated ? (MOTION_SHIFT[motion]?.[slot] ?? 0) : 0;
  // the baked-in bob lifts the body a pixel every other frame; the clothes
  // ride along (bob is in frame px; the old-dog path converts it back), and
  // a scene can ask for extra lift via bobK when its dog is drawn small
  const bob = (animated ? (BOB[motion]?.[o.frameIndex] ?? 0) : 0) * (o.bobK ?? 1);
  // the pack art faces left and flips to walk right, so horizontal
  // offsets (and the piece itself) mirror with him
  const flip = o.flip ? -1 : 1;
  // a hand-fitted breed may carry its own sleep offset, which replaces the
  // global shift for that pose entirely; idle fits stay untouched either way
  const fitShift = animated && motion === 'sleep' ? fit?.sleep : undefined;
  const ox = fit
    ? (fit.pos[0] + (fitShift?.[0] ?? 0)) * flip * sx
    : anchor[0] * flip * sx * rigK;
  const oy = fit
    ? (fit.pos[1] + (fitShift ? fitShift[1] : shift * rigK) - bob) * sy
    : (anchor[1] + shift - bob / rigK) * sy * rigK;
  const sizeK = size * (fit?.size ?? 1);
  // a hand-fitted breed speaks pack-frame pixels everywhere, offsets and
  // piece size alike, so the piece scales with the dog's own sprite scales
  // alone (squash included); the legacy-anchor path still needs rigK to
  // stretch old-dog sizes onto the bigger pack frame
  const scaleKX = sx * (fit ? 1 : rigK) * sizeK;
  let scaleKY = sy * (fit ? 1 : rigK) * sizeK;
  // the sleeping jumper draws as the old barrel, and the loaf is a touch
  // shorter than a full-height barrel wants to be, so it scales down by
  // 4px at the top and bottom (8px of sprite px in total). The origin is
  // bottom-centre, so the anchor rides up 4px as well and the trim lands
  // evenly on both ends instead of all coming off the top. Horizontally
  // it trims 2px off the left and 4px off the right (6px of sprite px):
  // the centred scale covers 3px each side, so the piece shifts 1 sprite
  // px toward the left to move the extra trim onto the right, mirroring
  // with the dog like every other horizontal offset.
  let oyTrim = oy;
  let oxTrim = ox;
  let scaleX = scaleKX;
  if (sleepJumper) {
    // the recolour jumpers borrow the red barrel's grid via packBase, so
    // the lookup follows the same fallback the texture registration uses
    const grid = SPRITES[item.packBase ?? `${item.id}_pk`];
    const texH = grid?.length ?? 0;
    const texW = grid ? Math.max(...grid.map((row) => row.length)) : 0;
    if (texH > 8) {
      oyTrim = oy - 4 * scaleKY;
      scaleKY *= (texH - 8) / texH;
    }
    if (texW > 6) {
      oxTrim = ox - scaleKX * flip;
      scaleX *= (texW - 6) / texW;
    }
  }
  const rad = Phaser.Math.DegToRad(o.angleDeg);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: o.dogX + oxTrim * cos - oyTrim * sin,
    y: o.dogY + oxTrim * sin + oyTrim * cos,
    scaleX,
    scaleY: scaleKY,
    visible,
  };
}