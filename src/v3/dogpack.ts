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
 *
 * The pack holds 16 breeds x 3 colour variants = 48 dogs. Adoption offers
 * the whole catalogue; the save records the chosen dog id, and the hand-built
 * renderer falls back to the mapped coat (see coatForVariant).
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

/** Body box per dog in idle frame 0, in frame pixels (measured from the art). */
export const DOG_BODIES: Record<string, { w: number; h: number }> = {
  'dachshund-1': { w: 47, h: 32 },
  'dachshund-2': { w: 47, h: 32 },
  'dachshund-3': { w: 47, h: 32 },
  'corgi-1': { w: 41, h: 38 },
  'corgi-2': { w: 41, h: 38 },
  'corgi-3': { w: 41, h: 38 },
  'shiba-1': { w: 43, h: 40 },
  'shiba-2': { w: 43, h: 40 },
  'shiba-3': { w: 43, h: 40 },
  'beagle-1': { w: 45, h: 35 },
  'beagle-2': { w: 45, h: 35 },
  'beagle-3': { w: 45, h: 35 },
  'retriever-1': { w: 46, h: 37 },
  'retriever-2': { w: 46, h: 37 },
  'retriever-3': { w: 46, h: 37 },
  'collie-1': { w: 45, h: 37 },
  'collie-2': { w: 45, h: 37 },
  'collie-3': { w: 45, h: 37 },
  'shepherd-1': { w: 47, h: 42 },
  'shepherd-2': { w: 47, h: 42 },
  'shepherd-3': { w: 47, h: 42 },
  'husky-1': { w: 44, h: 41 },
  'husky-2': { w: 44, h: 41 },
  'husky-3': { w: 44, h: 41 },
  'samoyed-1': { w: 46, h: 41 },
  'samoyed-2': { w: 46, h: 41 },
  'samoyed-3': { w: 46, h: 41 },
  'poodle-1': { w: 46, h: 39 },
  'poodle-2': { w: 46, h: 39 },
  'poodle-3': { w: 46, h: 39 },
  'pug-1': { w: 42, h: 35 },
  'pug-2': { w: 42, h: 35 },
  'pug-3': { w: 42, h: 35 },
  'terrier-1': { w: 44, h: 35 },
  'terrier-2': { w: 44, h: 35 },
  'terrier-3': { w: 44, h: 35 },
  'spaniel-1': { w: 44, h: 35 },
  'spaniel-2': { w: 44, h: 35 },
  'spaniel-3': { w: 44, h: 35 },
  'chihuahua-1': { w: 41, h: 39 },
  'chihuahua-2': { w: 41, h: 39 },
  'chihuahua-3': { w: 41, h: 39 },
  'dalmatian-1': { w: 46, h: 38 },
  'dalmatian-2': { w: 46, h: 38 },
  'dalmatian-3': { w: 46, h: 38 },
  'doberman-1': { w: 38, h: 44 },
  'doberman-2': { w: 38, h: 44 },
  'doberman-3': { w: 38, h: 44 },
};

/**
 * Per-breed on-screen size multiplier, keyed by base breed so every variant
 * inherits it. Height-normalising every breed to the same body height made a
 * dachshund as tall as a doberman, which read wrong; these factors track real
 * world stature (chihuahuas tiny, shepherds and dobermans tall) so each breed
 * shows at a believable relative size. The range is deliberately compressed
 * rather than to true scale, so the biggest dog never outgrows the scene.
 */
export const DOG_SIZE: Record<string, number> = {
  chihuahua: 0.62,
  dachshund: 0.7,
  pug: 0.78,
  corgi: 0.8,
  terrier: 0.82,
  beagle: 0.88,
  shiba: 0.9,
  spaniel: 0.98,
  poodle: 1.0,
  samoyed: 1.02,
  dalmatian: 1.08,
  husky: 1.08,
  collie: 1.12,
  retriever: 1.14,
  shepherd: 1.2,
  doberman: 1.24,
};

/** On-screen size multiplier for a breed (1 when it has no override). */
export function breedSize(breed: string): number {
  return DOG_SIZE[breedOf(breed)] ?? 1;
}

/** The 16 breeds, in adoption picker order (small and long first). */
export const DOG_BREED_IDS: readonly string[] = [
  'dachshund',
  'corgi',
  'shiba',
  'beagle',
  'retriever',
  'collie',
  'shepherd',
  'husky',
  'samoyed',
  'poodle',
  'pug',
  'terrier',
  'spaniel',
  'chihuahua',
  'dalmatian',
  'doberman',
];

/** Every dog in the pack: 16 breeds x 3 variants, in picker order. */
export const ALL_DOG_IDS: readonly string[] = DOG_BREED_IDS.flatMap((b) => [
  `${b}-1`,
  `${b}-2`,
  `${b}-3`,
]);

/** Pack manifest metadata per dog: breed name and coat variant name. */
export const DOG_META: Record<string, { name: string; variant: string }> = {
  'dachshund-1': { name: 'Dachshund', variant: 'Chestnut' },
  'dachshund-2': { name: 'Dachshund', variant: 'Black and Tan' },
  'dachshund-3': { name: 'Dachshund', variant: 'Cream' },
  'corgi-1': { name: 'Welsh Corgi', variant: 'Pembroke Red' },
  'corgi-2': { name: 'Welsh Corgi', variant: 'Sable' },
  'corgi-3': { name: 'Welsh Corgi', variant: 'Tricolor' },
  'shiba-1': { name: 'Shiba Inu', variant: 'Red' },
  'shiba-2': { name: 'Shiba Inu', variant: 'Sesame' },
  'shiba-3': { name: 'Shiba Inu', variant: 'Black and Tan' },
  'beagle-1': { name: 'Beagle', variant: 'Tricolor' },
  'beagle-2': { name: 'Beagle', variant: 'Lemon' },
  'beagle-3': { name: 'Beagle', variant: 'Chocolate' },
  'retriever-1': { name: 'Golden Retriever', variant: 'Honey' },
  'retriever-2': { name: 'Golden Retriever', variant: 'Cream' },
  'retriever-3': { name: 'Golden Retriever', variant: 'Copper' },
  'collie-1': { name: 'Border Collie', variant: 'Classic' },
  'collie-2': { name: 'Border Collie', variant: 'Red' },
  'collie-3': { name: 'Border Collie', variant: 'Blue Merle' },
  'shepherd-1': { name: 'German Shepherd', variant: 'Sable' },
  'shepherd-2': { name: 'German Shepherd', variant: 'Black and Tan' },
  'shepherd-3': { name: 'German Shepherd', variant: 'Snow' },
  'husky-1': { name: 'Siberian Husky', variant: 'Glacier' },
  'husky-2': { name: 'Siberian Husky', variant: 'Silver' },
  'husky-3': { name: 'Siberian Husky', variant: 'Copper' },
  'samoyed-1': { name: 'Samoyed', variant: 'Snow' },
  'samoyed-2': { name: 'Samoyed', variant: 'Biscuit' },
  'samoyed-3': { name: 'Samoyed', variant: 'Frost' },
  'poodle-1': { name: 'Poodle', variant: 'Apricot' },
  'poodle-2': { name: 'Poodle', variant: 'Cloud' },
  'poodle-3': { name: 'Poodle', variant: 'Charcoal' },
  'pug-1': { name: 'Pug', variant: 'Fawn' },
  'pug-2': { name: 'Pug', variant: 'Apricot' },
  'pug-3': { name: 'Pug', variant: 'Black' },
  'terrier-1': { name: 'Jack Russell Terrier', variant: 'Chestnut' },
  'terrier-2': { name: 'Jack Russell Terrier', variant: 'Black Patch' },
  'terrier-3': { name: 'Jack Russell Terrier', variant: 'Tan Patch' },
  'spaniel-1': { name: 'Cocker Spaniel', variant: 'Golden' },
  'spaniel-2': { name: 'Cocker Spaniel', variant: 'Chocolate Parti' },
  'spaniel-3': { name: 'Cocker Spaniel', variant: 'Black Parti' },
  'chihuahua-1': { name: 'Chihuahua', variant: 'Fawn' },
  'chihuahua-2': { name: 'Chihuahua', variant: 'Lilac' },
  'chihuahua-3': { name: 'Chihuahua', variant: 'Choco' },
  'dalmatian-1': { name: 'Dalmatian', variant: 'Ink' },
  'dalmatian-2': { name: 'Dalmatian', variant: 'Liver' },
  'dalmatian-3': { name: 'Dalmatian', variant: 'Slate' },
  'doberman-1': { name: 'Doberman', variant: 'Black and Rust' },
  'doberman-2': { name: 'Doberman', variant: 'Red' },
  'doberman-3': { name: 'Doberman', variant: 'Blue' },
};

/**
 * Pack coat variant names mapped onto the five hand-built COATS ids. The
 * save keeps a coat for the favicon and the hand-built renderer, so a
 * pack-only choice still renders in a matching colour everywhere else.
 */
const VARIANT_COAT: Record<string, string> = {
  Chestnut: 'choco',
  'Black and Tan': 'shadow',
  Cream: 'cream',
  'Pembroke Red': 'golden',
  Sable: 'golden',
  Tricolor: 'cream',
  Red: 'golden',
  Sesame: 'shadow',
  Lemon: 'cream',
  Chocolate: 'choco',
  Honey: 'golden',
  Copper: 'choco',
  Classic: 'shadow',
  'Blue Merle': 'shadow',
  Snow: 'cream',
  Glacier: 'shadow',
  Silver: 'shadow',
  Frost: 'cream',
  Biscuit: 'cream',
  Apricot: 'golden',
  Cloud: 'cream',
  Charcoal: 'shadow',
  Fawn: 'golden',
  Black: 'shadow',
  'Black Patch': 'shadow',
  'Tan Patch': 'golden',
  Golden: 'golden',
  'Chocolate Parti': 'choco',
  'Black Parti': 'shadow',
  Lilac: 'shadow',
  Choco: 'choco',
  Ink: 'shadow',
  Liver: 'choco',
  Slate: 'shadow',
  'Black and Rust': 'shadow',
  Blue: 'shadow',
};

/** The hand-built coat that best matches a pack coat variant. */
export function coatForVariant(dogId: string): string {
  const meta = DOG_META[dogId];
  return (meta && VARIANT_COAT[meta.variant]) || 'golden';
}

/** The five adoption coats mapped onto the dachshund variants (legacy). */
export const COAT_BREED: Record<string, string> = {
  golden: 'dachshund-1',
  cream: 'dachshund-3',
  choco: 'dachshund-2',
  shadow: 'dachshund-2',
  berry: 'dachshund-3',
};

/**
 * Common dog names for the neighbourhood visitors. The park trio draws
 * from this list so the friends feel like named locals, multiplayer-style.
 */
export const DOG_NAMES: readonly string[] = [
  'Bella', 'Max', 'Luna', 'Charlie', 'Cooper', 'Daisy', 'Buddy', 'Molly',
  'Rocky', 'Sadie', 'Duke', 'Maggie', 'Jake', 'Sophie', 'Bailey', 'Tucker',
  'Ruby', 'Freddie', 'Bear', 'Rosie', 'Milo', 'Piper', 'Archie', 'Hazel',
  'Teddy', 'Poppy', 'Bruno', 'Olive', 'Winston', 'Clover', 'Bo', 'Nala',
  'Marley', 'Penny', 'Gus', 'Willow', 'Rusty', 'Maple', 'Oscar', 'Pepper',
  'Ziggy', 'Maisie', 'Barney', 'Bonnie',
];

const PARK_DOGS_KEY = 'crum-pets:last-park-dogs';
const STREET_DOGS_KEY = 'crum-pets:last-street-dogs';

/** Reads the last trio out of localStorage, defensively. */
function readLastDogs(storageKey: string): string {
  try {
    return localStorage.getItem(storageKey) ?? '';
  } catch {
    return '';
  }
}

/**
 * Picks three distinct dogs out of the full 48-dog pack (16 breeds x 3
 * coats) for a scene's locals, remembering the trio under its own storage
 * key so the same combination never turns up twice in a row. An exclude id,
 * the player's own dog, never joins the trio: on a street where our dog
 * stands, a local answering to the same breed and coat reads as a twin.
 */
function pickDistinctDogs(storageKey: string, exclude = ''): string[] {
  const last = readLastDogs(storageKey);
  let combo: string[] = [];
  for (let tries = 0; tries < 24; tries++) {
    // a partial Fisher-Yates: swap three picks out of the full pack
    const pool = ALL_DOG_IDS.filter((id) => id !== exclude);
    combo = [];
    for (let i = 0; i < 3; i++) {
      const j = i + Math.floor(Math.random() * (pool.length - i));
      [pool[i], pool[j]] = [pool[j], pool[i]];
      combo.push(pool[i]);
    }
    if (combo.join(',') !== last) break;
  }
  try {
    localStorage.setItem(storageKey, combo.join(','));
  } catch {
    // storage is a nicety here; the trio still works without it
  }
  return combo;
}

/**
 * Picks the park's three visitors from the full 48-dog pack: the trio is
 * always three distinct dogs, and the last trio is remembered so the same
 * combination never turns up twice in a row.
 */
export function pickParkDogs(): string[] {
  return pickDistinctDogs(PARK_DOGS_KEY);
}

/**
 * Picks the high street's three locals: the same distinct-dog rules as the
 * park, under their own memory key, and never the player's own dog.
 */
export function pickStreetDogs(exclude = ''): string[] {
  return pickDistinctDogs(STREET_DOGS_KEY, exclude);
}

/**
 * Names for a scene's locals: three distinct names drawn from the shared
 * list, so no two neighbours answer to the same name. The park trio and
 * the high street's locals both wear them.
 */
export function pickLocalNames(): string[] {
  const pool = [...DOG_NAMES];
  const picked: string[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const j = Math.floor(Math.random() * pool.length);
    picked.push(pool[j]);
    pool.splice(j, 1);
  }
  return picked;
}

/**
 * Which pack dog a save renders as: the adopted dog when there is one,
 * otherwise the coat's legacy mapping.
 */
export function dogForSave(coat: string, dog?: string): string {
  if (dog && DOG_BODIES[dog]) return dog;
  return COAT_BREED[coat] ?? 'dachshund-1';
}

const BASE = `${import.meta.env.BASE_URL}v3/ultimate`;

/**
 * The Ultimate-pack rigs are the default on this branch; the real scenes
 * render the adopted breed everywhere. The #legacy hash drops back to the
 * hand-built dog, keeping the old rollback hatch from the A/B phase, and
 * #pack still works for anyone with it in their bookmarks.
 */
export function dogPackEnabled(): boolean {
  return window.location.hash !== '#legacy';
}

/**
 * Queue the spritesheet loads for the given dogs. Call from a scene's
 * preload() with just the dogs that scene needs: a full pack load is
 * 48 dogs x 8 motions, which is far too much for one visit.
 */
export function preloadDogPack(
  scene: Phaser.Scene,
  dogs: readonly string[],
  motions: readonly string[] = Object.keys(DOG_MOTIONS),
): void {
  for (const dir of dogs) {
    for (const motion of motions) {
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
export function ensureDogAnims(
  scene: Phaser.Scene,
  dogs: readonly string[],
  motions: readonly string[] = Object.keys(DOG_MOTIONS),
): void {
  for (const dir of dogs) {
    for (const motion of motions) {
      const [ms, loops] = DOG_MOTIONS[motion] ?? [170, true];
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
 * Sprite scale that makes a dog match the old dog's on-screen size at a
 * growth factor g (the old rig was 4 * g over a 23px-tall body), shrunk or
 * grown by the breed's size factor so small breeds read as small.
 */
export function dogScale(breed: string, growth: number): number {
  return (23 * 4 * growth * breedSize(breed)) / DOG_BODIES[breed].h;
}

/**
 * Pack scale that matches an arbitrary old-rig scale (the old dog's body
 * is 23px tall, so an old scale s meant 23*s pixels of dog on screen), with
 * the breed's size factor applied. Used for choreography that hardcodes old
 * scales, like the chase's "shrink to pack size" moment.
 */
export function packScaleFor(breed: string, oldScale: number): number {
  return (23 * oldScale * breedSize(breed)) / DOG_BODIES[breed].h;
}

/** Base breed id from a pack dog id ('corgi-2' becomes 'corgi'). */
export function breedOf(dogId: string): string {
  return dogId.replace(/-\d+$/, '');
}

/** Texture (and animation) key for a dog's idle strip. */
export function dogIdleKey(breed: string): string {
  return `dog_${breed}_idle`;
}

/** Animation key for any motion of a dog. */
export function dogAnimKey(breed: string, motion: string): string {
  return `dog_${breed}_${motion}`;
}