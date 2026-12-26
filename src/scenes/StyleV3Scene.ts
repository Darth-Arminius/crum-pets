import * as Phaser from 'phaser';
import { fitCamera, uiText } from '../game/ui';

/**
 * Style v3 mockup: what the game looks like with real animated dog packs
 * instead of hand-built pixel grids. Three sources, all licence-checked:
 *
 *  - "Ultimate Dog Pack" (JoyFullFantasy): 56x56 frames, 8 per motion,
 *    side-facing, origin (28, 50). Free, game use allowed.
 *  - "Pet Dogs Pack" (LuizMelo): 100x100 cells, CC0.
 *  - "48 Dogs" (PixelFight): 16x16 front-facing static tiles, CC0.
 *
 * Everything lives under public/v3 so the scene loads plain PNG strips.
 */

const ASSET_BASE = `${import.meta.env.BASE_URL}v3`;

/** Ultimate pack motions: [ms per frame, loops] from the pack manifest. */
const ULTIMATE_MOTIONS: Record<string, [number, boolean]> = {
  idle: [170, true],
  walk: [110, true],
  run: [72, true],
  sit: [125, false],
  sleep: [245, true],
  'play-bow': [125, false],
  wag: [92, true],
  bark: [105, false],
};

const ULTIMATE_BREEDS = [
  { dir: 'dachshund-1', label: 'dachshund' },
  { dir: 'dachshund-2', label: 'dachshund 2' },
  { dir: 'dachshund-3', label: 'dachshund 3' },
  { dir: 'corgi-1', label: 'corgi' },
  { dir: 'shiba-1', label: 'shiba' },
  { dir: 'beagle-1', label: 'beagle' },
];

/** Pet Dogs Pack: breeds with their idle frame counts (100x100 cells). */
const PET_DOGS = [
  { dir: 'Dog-1-Golden-Retriever', file: 'Golden-Retriever', label: 'golden' },
  { dir: 'Dog-2-Akita', file: 'Akita', label: 'akita' },
  { dir: 'Dog-3-Great-Dane', file: 'Great-Dane', label: 'dane' },
  { dir: 'Dog-4-Schnauzer', file: 'Schnauzer', label: 'schnauzer' },
  { dir: 'Dog-5-Saint-Bernard', file: 'Saint-Bernard', label: 'bernard' },
  { dir: 'Dog-6-Siberian-Husky', file: 'Siberian-Husky', label: 'husky' },
];

/** Pet Dogs idle timing: [ms per frame, loops]. */
const PET_IDLE_MS = 170;

export class StyleV3Scene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Image;
  private heroDir = 1;

  constructor() {
    super('StyleV3');
  }

  preload(): void {
    // Ultimate pack: one spritesheet per breed per motion.
    for (const breed of ULTIMATE_BREEDS) {
      for (const motion of Object.keys(ULTIMATE_MOTIONS)) {
        this.load.spritesheet(`u_${breed.dir}_${motion}`, `${ASSET_BASE}/ultimate/${breed.dir}/${motion}.png`, {
          frameWidth: 56,
          frameHeight: 56,
        });
      }
    }
    // Pet Dogs Pack: idle strips only for the gallery.
    for (const dog of PET_DOGS) {
      this.load.spritesheet(`p_${dog.dir}`, `${ASSET_BASE}/petdogs/${dog.dir}/${dog.file}-idle.png`, {
        frameWidth: 100,
        frameHeight: 100,
      });
      this.load.spritesheet(`pw_${dog.dir}`, `${ASSET_BASE}/petdogs/${dog.dir}/${dog.file}-walk.png`, {
        frameWidth: 100,
        frameHeight: 100,
      });
    }
    this.load.spritesheet('fortyeight', `${ASSET_BASE}/48dogs.png`, {
      frameWidth: 16,
      frameHeight: 16,
    });
  }

  create(): void {
    this.add.rectangle(0, 0, 480, 320, 0xf6ead8).setOrigin(0, 0);
    this.add.rectangle(0, 236, 480, 84, 0xd9a066).setOrigin(0, 0);
    this.add.rectangle(0, 236, 480, 4, 0xc08b52).setOrigin(0, 0);

    this.buildAnimations();

    uiText(this, 8, 8, 'v3 style test: animated dog packs', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#8a5a4a',
    });

    // --- hero: a dachshund trotting back and forth, flipping to face ---
    this.hero = this.add.sprite(60, 56, 'u_dachshund-1_walk').setOrigin(0.5, 50 / 56).setScale(1.4);
    this.playIfReady(this.hero, 'u_dachshund-1_walk');
    uiText(this, 472, 8, 'walking', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#8a5a4a',
    }).setOrigin(1, 0);

    // --- Ultimate pack gallery ---
    uiText(this, 8, 74, 'Ultimate Dog Pack (56px, side view)', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#8a5a4a',
    });
    ULTIMATE_BREEDS.forEach((breed, i) => {
      const x = 52 + i * 76;
      this.playIfReady(
        this.add.sprite(x, 148, `u_${breed.dir}_idle`).setOrigin(0.5, 50 / 56).setScale(1.1),
        `u_${breed.dir}_idle`,
      );
      uiText(this, x, 152, breed.label, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#8a5a4a',
      }).setOrigin(0.5, 0);
    });

    // --- Pet Dogs Pack gallery: alternating idle and walking ---
    uiText(this, 8, 164, 'Pet Dogs Pack (CC0, 100px cells)', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#8a5a4a',
    });
    PET_DOGS.forEach((dog, i) => {
      const x = 52 + i * 76;
      const walking = i % 2 === 1;
      const key = walking ? `pw_${dog.dir}` : `p_${dog.dir}`;
      this.playIfReady(this.add.sprite(x, 240, key).setOrigin(0.5, 1).setScale(0.65), key);
      uiText(this, x, 244, dog.label, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#7a4a2a',
      }).setOrigin(0.5, 0);
    });

    // --- 48 Dogs static sheet: two rows of the front-facing tiles ---
    uiText(this, 8, 256, '48 Dogs (CC0, 16px, front view)', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#5a3a2a',
    });
    for (let i = 0; i < 32; i++) {
      const col = i % 16;
      const row = Math.floor(i / 16);
      this.add.image(24 + col * 28, 278 + row * 22, 'fortyeight').setFrame(i).setScale(1.25);
    }

    fitCamera(this);
  }

  private buildAnimations(): void {
    for (const breed of ULTIMATE_BREEDS) {
      for (const [motion, [ms, loops]] of Object.entries(ULTIMATE_MOTIONS)) {
        this.anims.create({
          key: `u_${breed.dir}_${motion}`,
          frames: this.anims.generateFrameNumbers(`u_${breed.dir}_${motion}`, { start: 0, end: 7 }),
          frameRate: 1000 / ms,
          // one-shots still repeat after a pause so the gallery keeps moving
          repeat: loops ? -1 : -1,
          repeatDelay: loops ? 0 : 600,
        });
      }
    }
    for (const dog of PET_DOGS) {
      // Strip widths vary per breed and motion, so count frames from the
      // loaded image instead of hardcoding.
      this.anims.create({
        key: `p_${dog.dir}`,
        frames: this.anims.generateFrameNumbers(`p_${dog.dir}`, { start: 0, end: this.stripFrames(`p_${dog.dir}`, 100) - 1 }),
        frameRate: 1000 / PET_IDLE_MS,
        repeat: -1,
      });
      this.anims.create({
        key: `pw_${dog.dir}`,
        frames: this.anims.generateFrameNumbers(`pw_${dog.dir}`, { start: 0, end: this.stripFrames(`pw_${dog.dir}`, 100) - 1 }),
        frameRate: 1000 / 130,
        repeat: -1,
      });
    }
  }

  /** Frame count of a 100px-cell spritesheet, from its loaded width. */
  private stripFrames(key: string, cell: number): number {
    const source = this.textures.get(key).getSourceImage() as HTMLImageElement;
    return Math.max(1, Math.floor(source.width / cell));
  }

  /**
   * Play an animation only once its strip is known good: a spritesheet
   * that fails to load yields an empty animation, and playing that crashes
   * the whole scene. The gallery should degrade, not die.
   */
  private playIfReady(sprite: Phaser.GameObjects.Image, key: string): void {
    const anim = this.anims.get(key);
    if (this.textures.exists(sprite.texture.key) && anim && anim.frames.length > 0) {
      (sprite as Phaser.GameObjects.Sprite).play(key);
    }
  }

  update(_time: number, delta: number): void {
    // the hero trots across the wall strip, turning around at the edges
    this.hero.x += this.heroDir * delta * 0.045;
    if (this.hero.x > 430) this.heroDir = -1;
    if (this.hero.x < 50) this.heroDir = 1;
    // the pack art faces left; flip it when walking right so the dog
    // always walks the way it faces
    this.hero.setFlipX(this.heroDir > 0);
  }
}