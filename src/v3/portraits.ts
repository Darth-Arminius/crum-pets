import * as Phaser from 'phaser';

/**
 * The Ultimate Dog Pack's 48x48 portrait heads: one set per dog, six
 * expressions each. The licence covers in-game use; the curated copy lives
 * in public/v3/pack/Portraits (never redistributed on its own).
 */

const BASE = `${import.meta.env.BASE_URL}v3/pack/Portraits`;

export const PORTRAIT_MOODS = [
  'calm',
  'happy',
  'excited',
  'curious',
  'sleepy',
  'sad',
] as const;
export type PortraitMood = (typeof PORTRAIT_MOODS)[number];

/** Texture key for one portrait: dog id plus mood, dashes slugged. */
export function portraitKey(dogId: string, mood: PortraitMood = 'happy'): string {
  return `pkp_${dogId.replace(/-/g, '_')}_${mood}`;
}

/** Queue the chosen moods for the given dogs; call from preload(). */
export function preloadPortraits(
  scene: Phaser.Scene,
  dogs: readonly string[],
  moods: readonly PortraitMood[] = ['happy'],
): void {
  for (const dog of dogs) {
    for (const mood of moods) {
      const key = portraitKey(dog, mood);
      if (!scene.textures.exists(key)) {
        scene.load.image(key, `${BASE}/${dog}/${mood}.png`);
      }
    }
  }
}

/**
 * A portrait pops in over (x, y), holds for a beat, then drifts away, with
 * a little heart-and-plus badge tucked beside it: you just hearted up. Used
 * for the bond level-up moment; a no-op when the texture is not loaded.
 */
export function portraitPop(
  scene: Phaser.Scene,
  dogId: string,
  x: number,
  y: number,
  mood: PortraitMood = 'happy',
): void {
  const key = portraitKey(dogId, mood);
  if (!scene.textures.exists(key)) return;
  // a container so the badge pops and drifts in step with the portrait
  const c = scene.add.container(x, y).setDepth(35).setScale(0);
  c.add(scene.add.image(0, 0, key));
  if (scene.textures.exists('heart')) {
    // the heart sits at the portrait's shoulder; the plus is a white cross
    // on a rose pad, drawn in the same chunky style as the pixel icons
    // the 16x16 heart at 0.75 keeps the old shoulder-badge footprint
    c.add(scene.add.image(26, 12, 'heart').setScale(0.75));
    c.add(scene.add.rectangle(40, 4, 12, 12, 0xb05a6a));
    c.add(scene.add.rectangle(40, 4, 8, 3, 0xfff6ec));
    c.add(scene.add.rectangle(40, 4, 3, 8, 0xfff6ec));
  }
  scene.tweens.add({ targets: c, scale: 1.15, duration: 240, ease: 'Back.easeOut' });
  scene.tweens.add({
    targets: c,
    alpha: 0,
    y: y - 18,
    duration: 420,
    delay: 1000,
    onComplete: () => c.destroy(),
  });
}