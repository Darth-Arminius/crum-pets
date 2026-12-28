import type { Slot } from '../game/wardrobe';

/**
 * Per-breed clothing fits: where each slot sits on each breed's body.
 *
 * Units are pack-frame pixels on the 56x56 sprite frame, measured from the
 * feet centre (the pack's origin, feet on row 50). +x points towards the
 * tail (the art faces left), -y is up. Because fits are keyed by breed and
 * slot, any new piece in an existing slot inherits the breed's placement
 * automatically.
 *
 * The table is seeded from the shared pack anchors scaled by each breed's
 * body height (the old rigK maths), so it starts exactly where the one-size
 * fits left off; entries are then tuned per breed. Breeds (or slots) missing
 * from the table fall back to the shared anchors, so nothing ever regresses
 * while the table fills in.
 *
 * A fit may carry a sleep [dx, dy] offset applied on top of pos while the
 * dog dozes; it replaces the global sleep shift for that breed and slot,
 * and idle positions are never disturbed by sleep tuning.
 *
 * The #fit dev page (scenes/FitScene.ts) renders every breed with every slot
 * at once, has per-slot nudge buttons for both poses, and is where these
 * numbers get eyeballed and adjusted.
 */

export interface BreedFit {
  /** [x, y] offset from the feet centre, in pack-frame pixels. */
  pos: [number, number];
  /** Multiplier on the piece's own packSize, for breeds that need it (1). */
  size?: number;
  /**
   * Extra [dx, dy] applied on top of pos while the dog sleeps, in
   * pack-frame pixels. Replaces the global sleep shift for this breed and
   * slot; absent means the global shift still applies, so idle fits are
   * never disturbed by sleep tuning.
   */
  sleep?: [number, number];
}

export const BREED_FITS: Record<string, Partial<Record<Slot, BreedFit>>> = {
  dachshund: {
    hat: { pos: [-11.8, -28.8], sleep: [2, 13.3] },
    // the fitted silhouette is drawn 1:1 with the pack frame, so size 4/3
    // cancels the 0.75 pack size and the pixels land exactly on the dog's
    jumper: { pos: [1.5, -3], size: 4 / 3 },
    collar: { pos: [-11, -11.3] },
  },
  corgi: {
    hat: { pos: [-11, -31], sleep: [1, 13.9] },
    jumper: { pos: [4.5, -4], size: 4 / 3 },
    collar: { pos: [-11.2, -12.4] },
  },
  shiba: {
    hat: { pos: [-10.8, -33.8], sleep: [1, 17.4] },
    jumper: { pos: [4.5, -6], size: 4 / 3 },
    collar: { pos: [-10.9, -15.1] },
  },
  beagle: {
    hat: { pos: [-10.9, -31.4], sleep: [1, 15.6] },
    jumper: { pos: [4.5, -7], size: 4 / 3 },
    collar: { pos: [-11.1, -14.3] },
  },
  retriever: {
    hat: { pos: [-10.7, -33.2], sleep: [1, 17.2] },
    jumper: { pos: [4.5, -7], size: 4 / 3 },
    collar: { pos: [-10.9, -16] },
  },
  collie: {
    hat: { pos: [-11.7, -34.2], sleep: [2, 17.2] },
    jumper: { pos: [4.5, -9], size: 4 / 3 },
    collar: { pos: [-11.9, -17] },
  },
  shepherd: {
    hat: { pos: [-11, -34.5], sleep: [1, 18] },
    jumper: { pos: [4.5, -5], size: 4 / 3 },
    collar: { pos: [-11.2, -16.8] },
  },
  husky: {
    hat: { pos: [-10.7, -34.7], sleep: [1, 18.2] },
    jumper: { pos: [4.5, -7], size: 4 / 3 },
    collar: { pos: [-10.8, -16.4] },
  },
  samoyed: {
    hat: { pos: [-11.7, -34.7], sleep: [2, 18.2] },
    jumper: { pos: [4.5, -7], size: 4 / 3 },
    collar: { pos: [-10.8, -16.4] },
  },
  poodle: {
    hat: { pos: [-10.4, -35.9], sleep: [1, 18.7] },
    jumper: { pos: [4.5, -8], size: 4 / 3 },
    collar: { pos: [-11.6, -16.7] },
  },
  pug: {
    hat: { pos: [-10.9, -32.4], sleep: [1, 15.6] },
    jumper: { pos: [4.5, -3], size: 4 / 3 },
    collar: { pos: [-11.1, -14.3] },
  },
  terrier: {
    hat: { pos: [-10.9, -32.4], sleep: [1, 15.6] },
    jumper: { pos: [4.5, -3], size: 4 / 3 },
    collar: { pos: [-11.1, -14.3] },
  },
  spaniel: {
    hat: { pos: [-10.9, -31.4], sleep: [1, 15.6] },
    jumper: { pos: [4.5, -4], size: 4 / 3 },
    collar: { pos: [-11.1, -14.3] },
  },
  chihuahua: {
    hat: { pos: [-11.4, -31.9], sleep: [2, 15.7] },
    jumper: { pos: [4.5, -3], size: 4 / 3 },
    collar: { pos: [-11.6, -13.7] },
  },
  dalmatian: {
    hat: { pos: [-11, -35], sleep: [1, 18.9] },
    jumper: { pos: [4.5, -10], size: 4 / 3 },
    collar: { pos: [-11.2, -17.4] },
  },
  doberman: {
    hat: { pos: [-10.8, -36.3], sleep: [1, 19.5] },
    jumper: { pos: [4.5, -10], size: 4 / 3 },
    collar: { pos: [-11.9, -18.5] },
  },
};