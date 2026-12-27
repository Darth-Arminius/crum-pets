import * as Phaser from 'phaser';

/**
 * The Ultimate Dog Pack's animated effect strips, sliced into eight 32x32
 * frames and played as short bursts. The rose palette is the game's accent;
 * amber stands in for the old yellow hearts and mint for water splashes, so
 * every moment keeps the colour it had before.
 *
 * Strips live in public/v3/pack/Effects; the licence covers in-game use.
 */

const BASE = `${import.meta.env.BASE_URL}v3/pack`;

export const PACK_FX_NAMES = [
  'heart-hop',
  'sparkle',
  'confetti',
  'treat-pop',
  'dust',
  'splash',
  'dream',
] as const;
export type PackFxName = (typeof PACK_FX_NAMES)[number];

const slug = (s: string): string => s.replace(/-/g, '_');

/** What to load: every effect in rose, plus two one-off palette swaps. */
const LOADS: { pal: string; name: PackFxName }[] = [
  ...PACK_FX_NAMES.map((name) => ({ pal: 'rose', name })),
  { pal: 'amber', name: 'heart-hop' },
  { pal: 'mint', name: 'splash' },
];

export function packFxKey(pal: string, name: PackFxName): string {
  return `pkfx_${pal}_${slug(name)}`;
}

/** Animation key for one effect strip. */
export function packFxAnimKey(pal: string, name: PackFxName): string {
  return `pkfx_anim_${pal}_${slug(name)}`;
}

/** Queue the strip loads; call from a scene's preload(). */
export function preloadPackFx(scene: Phaser.Scene): void {
  for (const { pal, name } of LOADS) {
    const key = packFxKey(pal, name);
    if (!scene.textures.exists(key)) {
      scene.load.image(key, `${BASE}/Effects/${pal}/${name}.png`);
    }
  }
}

/** Slice the strips into frames and register one anim per strip. Idempotent. */
export function ensurePackFxAnims(scene: Phaser.Scene): void {
  for (const { pal, name } of LOADS) {
    const key = packFxKey(pal, name);
    if (!scene.textures.exists(key)) continue;
    const tex = scene.textures.get(key);
    const frames: Phaser.Types.Animations.AnimationFrame[] = [];
    for (let i = 0; i < 8; i++) {
      const fk = `${key}_${i}`;
      if (!tex.has(fk)) tex.add(fk, 0, i * 32, 0, 32, 32);
      frames.push({ key, frame: fk });
    }
    const anim = packFxAnimKey(pal, name);
    if (!scene.anims.exists(anim)) {
      scene.anims.create({ key: anim, frames, frameRate: 10, repeat: 0 });
    }
  }
}

export interface FxBurstOpts {
  /** How many copies scatter around the point. Default 3. */
  count?: number;
  /** Sprite scale; the strips are 32x32. Default 2. */
  scale?: number;
  /** Horizontal scatter in pixels. Default 26. */
  spread?: number;
  pal?: string;
  depth?: number;
}

/**
 * Scatter a few copies of an effect strip around (x, y), play them once and
 * tidy up afterwards. The stagger reads as a little burst rather than one
 * clone popping in place.
 */
export function fxBurst(
  scene: Phaser.Scene,
  name: PackFxName,
  x: number,
  y: number,
  opts: FxBurstOpts = {},
): void {
  const pal = opts.pal ?? 'rose';
  const key = packFxKey(pal, name);
  if (!scene.textures.exists(key)) return;
  const anim = packFxAnimKey(pal, name);
  // a texture without its anim means ensurePackFxAnims has not run yet
  if (!scene.anims.exists(anim)) return;
  const count = opts.count ?? 3;
  const scale = opts.scale ?? 2;
  const spread = opts.spread ?? 26;
  for (let i = 0; i < count; i++) {
    const s = scene.add
      .sprite(
        x + Phaser.Math.Between(-spread, spread),
        y + Phaser.Math.Between(-8, 8),
        key,
      )
      .setScale(scale)
      .setDepth(opts.depth ?? 30)
      .setAlpha(0);
    s.play(anim);
    scene.tweens.add({ targets: s, alpha: 1, duration: 120, delay: i * 70 });
    scene.tweens.add({
      targets: s,
      alpha: 0,
      duration: 260,
      delay: 950 + i * 70,
      onComplete: () => s.destroy(),
    });
  }
}