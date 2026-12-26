import * as Phaser from 'phaser';

/**
 * v3 dog art: the Ultimate Dog Pack (JoyFullFantasy). 56x56 frames, eight
 * per motion, the art faces left and the feet sit on row 50 (the pack
 * manifest's origin is [28, 50]).
 *
 * The measured body boxes below (idle frame 0, alpha bounding box) drive
 * the rig maths: PetController matches on-screen size and wardrobe anchor
 * offsets against the old 34x23 hand-built dog, so shadows and clothes
 * land exactly where they used to.
 */

export const DOG_FRAME = 56;
export const DOG_ORIGIN_Y = 50 / 56;

/** Motions we load, with [ms per frame, loops] from the pack manifest. */
export const DOG_MOTIONS: Record<string, [number, boolean]> = {
  idle: [170, true],
  walk: [110, true],
  run: [72, true],
  sit: [125, false],
  sleep: [245, true],
  'play-bow': [125, false],
  wag: [92, true],
  bark: [105, false],
};

/** Body box per breed in idle frame 0, in frame pixels. */
export const DOG_BODIES: Record<string, { w: number; h: number }> = {
  'dachshund-1': { w: 47, h: 32 },
  'dachshund-2': { w: 47, h: 32 },
  'dachshund-3': { w: 47, h: 32 },
  'corgi-1': { w: 41, h: 38 },
  'shiba-1': { w: 43, h: 40 },
  'beagle-1': { w: 45, h: 35 },
};

/** The five adoption coats mapped onto the three dachshund variants. */
export const COAT_BREED: Record<string, string> = {
  golden: 'dachshund-1',
  cream: 'dachshund-3',
  choco: 'dachshund-2',
  shadow: 'dachshund-2',
  berry: 'dachshund-3',
};

/** Park friends: one breed each, in spot order. */
export const FRIEND_BREEDS = ['corgi-1', 'shiba-1', 'beagle-1'];

const ALL_BREEDS = [...new Set([...Object.values(COAT_BREED), ...FRIEND_BREEDS])];

const BASE = `${import.meta.env.BASE_URL}v3/ultimate`;

/**
 * True when the #pack hash opts the real scenes into the Ultimate-pack
 * rigs. Plain launches keep the hand-built dog, so the two can be
 * compared side by side and rolled back by simply dropping the hash.
 */
export function dogPackEnabled(): boolean {
  return window.location.hash === '#pack';
}

/** Queue the spritesheet loads. Call from a scene's preload(). */
export function preloadDogPack(scene: Phaser.Scene): void {
  for (const dir of ALL_BREEDS) {
    for (const motion of Object.keys(DOG_MOTIONS)) {
      const key = `dog_${dir}_${motion}`;
      // several scenes preload; a texture key is loaded exactly once
      if (scene.textures.exists(key)) continue;
      scene.load.spritesheet(key, `${BASE}/${dir}/${motion}.png`, {
        frameWidth: DOG_FRAME,
        frameHeight: DOG_FRAME,
      });
    }
  }
}

/** Create the animations once per browser session (idempotent). */
export function ensureDogAnims(scene: Phaser.Scene): void {
  for (const dir of ALL_BREEDS) {
    for (const [motion, [ms, loops]] of Object.entries(DOG_MOTIONS)) {
      const key = `dog_${dir}_${motion}`;
      if (scene.anims.exists(key)) continue;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`dog_${dir}_${motion}`, { start: 0, end: 7 }),
        frameRate: 1000 / ms,
        // one-shots still repeat after a pause so scenes keep breathing
        repeat: loops ? -1 : -1,
        repeatDelay: loops ? 0 : 500,
      });
    }
  }
}

/**
 * Sprite scale that makes a breed match the old dog's on-screen size at a
 * growth factor g (the old rig was 4 * g over a 23px-tall body).
 */
export function dogScale(breed: string, growth: number): number {
  return (23 * 4 * growth) / DOG_BODIES[breed].h;
}

/**
 * Pack scale that matches an arbitrary old-rig scale (the old dog's body
 * is 23px tall, so an old scale s meant 23*s pixels of dog on screen).
 * Used for choreography that hardcodes old scales, like the chase's
 * "shrink to pack size" moment.
 */
export function packScaleFor(breed: string, oldScale: number): number {
  return (23 * oldScale) / DOG_BODIES[breed].h;
}

/** Texture (and animation) key for a breed's idle strip. */
export function dogIdleKey(breed: string): string {
  return `dog_${breed}_idle`;
}

/** Animation key for any motion of a breed. */
export function dogAnimKey(breed: string, motion: string): string {
  return `dog_${breed}_${motion}`;
}