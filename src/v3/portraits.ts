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
 * A portrait pops in over (x, y), holds for a beat, then drifts away. Used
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
  const p = scene.add.image(x, y, key).setScale(0).setDepth(35);
  scene.tweens.add({ targets: p, scale: 1.5, duration: 240, ease: 'Back.easeOut' });
  scene.tweens.add({
    targets: p,
    alpha: 0,
    y: y - 18,
    duration: 420,
    delay: 1000,
    onComplete: () => p.destroy(),
  });
}