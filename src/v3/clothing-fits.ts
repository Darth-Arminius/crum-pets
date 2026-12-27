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
 * The #fit dev page (scenes/FitScene.ts) renders every breed with every slot
 * at once, has per-slot nudge buttons, and is where these numbers get
 * eyeballed and adjusted.
 */

export interface BreedFit {
  /** [x, y] offset from the feet centre, in pack-frame pixels. */
  pos: [number, number];
  /** Multiplier on the piece's own packSize, for breeds that need it (1). */
  size?: number;
}

export const BREED_FITS: Record<string, Partial<Record<Slot, BreedFit>>> = {
  dachshund: {
    hat: { pos: [-9.8, -27.8] },
    jumper: { pos: [2.5, -9.7] },
    collar: { pos: [-8, -14.3] },
  },
  corgi: {
    hat: { pos: [-12, -33] },
    jumper: { pos: [3.8, -10.5] },
    collar: { pos: [-10.2, -16.4] },
  },
  shiba: {
    hat: { pos: [-12.8, -34.8] },
    jumper: { pos: [4.2, -10.7] },
    collar: { pos: [-10.9, -17.1] },
  },
  beagle: {
    hat: { pos: [-10.9, -30.4] },
    jumper: { pos: [3.1, -10.1] },
    collar: { pos: [-9.1, -15.3] },
  },
  retriever: {
    hat: { pos: [-11.7, -32.2] },
    jumper: { pos: [3.5, -10.3] },
    collar: { pos: [-9.9, -16] },
  },
  collie: {
    hat: { pos: [-11.7, -32.2] },
    jumper: { pos: [3.5, -10.3] },
    collar: { pos: [-9.9, -16] },
  },
  shepherd: {
    hat: { pos: [-13, -33.5] },
    jumper: { pos: [4.6, -11.5] },
    collar: { pos: [-11.2, -18.8] },
  },
  husky: {
    hat: { pos: [-12.7, -32.7] },
    jumper: { pos: [4.4, -11.3] },
    collar: { pos: [-10.8, -18.4] },
  },
  samoyed: {
    hat: { pos: [-12.7, -32.7] },
    jumper: { pos: [4.4, -11.3] },
    collar: { pos: [-10.8, -18.4] },
  },
  poodle: {
    hat: { pos: [-12.4, -33.9] },
    jumper: { pos: [4, -10.6] },
    collar: { pos: [-10.6, -16.7] },
  },
  pug: {
    hat: { pos: [-10.9, -30.4] },
    jumper: { pos: [3.1, -10.1] },
    collar: { pos: [-9.1, -15.3] },
  },
  terrier: {
    hat: { pos: [-10.9, -30.4] },
    jumper: { pos: [3.1, -10.1] },
    collar: { pos: [-9.1, -15.3] },
  },
  spaniel: {
    hat: { pos: [-10.9, -30.4] },
    jumper: { pos: [3.1, -10.1] },
    collar: { pos: [-9.1, -15.3] },
  },
  chihuahua: {
    hat: { pos: [-12.4, -33.9] },
    jumper: { pos: [4, -10.6] },
    collar: { pos: [-10.6, -16.7] },
  },
  dalmatian: {
    hat: { pos: [-12, -33] },
    jumper: { pos: [3.8, -10.5] },
    collar: { pos: [-10.2, -16.4] },
  },
  doberman: {
    hat: { pos: [-13.8, -35.3] },
    jumper: { pos: [5.1, -11.7] },
    collar: { pos: [-11.9, -19.5] },
  },
};
