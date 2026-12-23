import * as Phaser from 'phaser';
import { COATS, PALETTE, SPRITES } from '../pixelart/sprites';
import { addSprite, outlineGrid } from '../pixelart/renderer';
import { NEED_META, NEED_ORDER, type NeedKey, type Needs } from './state';

/** Register every base sprite texture (idempotent, global texture manager). */
export function ensureAllTextures(scene: Phaser.Scene): void {
  for (const [key, grid] of Object.entries(SPRITES)) {
    addSprite(scene, key, grid, PALETTE);
  }
}

/** The player's dachshund in the chosen coat, with its sticker outline. */
export function ensurePetTexture(scene: Phaser.Scene, coat: string): string {
  const key = `dach_${coat}`;
  if (!scene.textures.exists(key)) {
    addSprite(scene, key, outlineGrid(SPRITES.dach_idle), { ...PALETTE, ...COATS[coat] });
  }
  return key;
}

const BAR_W = 52;
const BAR_H = 7;
const SLOT_W = 74;

/** The six need bars, top of the screen. Shared by home and park. */
export class NeedBars extends Phaser.GameObjects.Container {
  private fills: Partial<Record<NeedKey, Phaser.GameObjects.Rectangle>> = {};

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    NEED_ORDER.forEach((k, i) => {
      const meta = NEED_META[k];
      const bx = i * SLOT_W;
      const icon = scene.add.text(bx, 0, meta.icon, { fontSize: '11px' }).setOrigin(0, 0);
      const bg = scene.add
        .rectangle(bx + 15, 1, BAR_W, BAR_H, 0x000000, 0.18)
        .setOrigin(0, 0)
        .setStrokeStyle(1, 0x7a5c49, 0.5);
      const fill = scene.add
        .rectangle(bx + 16, 2, BAR_W - 2, BAR_H - 2, meta.color)
        .setOrigin(0, 0);
      this.fills[k] = fill;
      this.add([icon, bg, fill]);
    });
    scene.add.existing(this);
    this.setDepth(40);
  }

  update(needs: Needs): void {
    for (const k of NEED_ORDER) {
      const fill = this.fills[k];
      if (fill) fill.width = Math.max(0, ((BAR_W - 2) * needs[k]) / 100);
    }
  }
}

/** A chunky rounded action button: emoji icon + tiny label. */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  icon: string,
  label: string,
  onClick: () => void,
): Phaser.GameObjects.Container {
  const bg = scene.add.rectangle(0, 0, w, h, 0xfffaf2, 0.95).setStrokeStyle(2, 0x7a5c49);
  const ic = scene.add.text(0, -h / 2 + 10, icon, { fontSize: '13px' }).setOrigin(0.5);
  const lb = scene.add
    .text(0, h / 2 - 8, label, {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#7a5c49',
    })
    .setOrigin(0.5);
  const c = scene.add.container(x, y, [bg, ic, lb]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.setDepth(40);
  c.on('pointerover', () => bg.setFillStyle(0xfff0d4, 1));
  c.on('pointerout', () => bg.setFillStyle(0xfffaf2, 0.95));
  c.on('pointerdown', () => onClick());
  return c;
}

/**
 * Crumpet himself: idle bobbing, happy squashes, hearts, sparkles and
 * gentle walking between spots.
 */
export class PetController {
  readonly img: Phaser.GameObjects.Image;
  private readonly scene: Phaser.Scene;
  private baseX: number;
  private baseY: number;

  constructor(scene: Phaser.Scene, x: number, y: number, textureKey: string, scale = 4) {
    this.scene = scene;
    this.baseX = x;
    this.baseY = y;
    scene.add.ellipse(x, y + 2, 30 * scale, 11, 0x000000, 0.12).setDepth(4);
    this.img = scene.add.image(x, y, textureKey).setOrigin(0.5, 1).setScale(scale).setDepth(5);
  }

  get x(): number {
    return this.baseX;
  }

  get y(): number {
    return this.baseY;
  }

  update(time: number): void {
    this.img.y = this.baseY + Math.sin(time / 320) * 2;
  }

  walkTo(x: number, y: number, dur = 700): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this,
        baseX: x,
        baseY: y,
        duration: dur,
        ease: 'Sine.easeInOut',
        onComplete: () => resolve(),
      });
    });
  }

  happy(): void {
    const s = this.img.scaleX;
    this.scene.tweens.add({
      targets: this.img,
      scaleX: s * 1.12,
      scaleY: s * 0.88,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => this.img.setScale(s),
    });
  }

  hop(): void {
    this.scene.tweens.add({
      targets: this,
      baseY: this.baseY - 14,
      duration: 130,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  hearts(n = 3): void {
    for (let i = 0; i < n; i++) {
      const heart = this.scene.add
        .image(this.baseX + Phaser.Math.Between(-26, 26), this.baseY - 60 - i * 10, 'heart')
        .setScale(3)
        .setDepth(30)
        .setAlpha(0);
      this.scene.tweens.add({
        targets: heart,
        alpha: 1,
        y: heart.y - 36,
        duration: 480,
        delay: i * 110,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: heart,
            alpha: 0,
            y: heart.y - 18,
            duration: 380,
            delay: 150,
            onComplete: () => heart.destroy(),
          });
        },
      });
    }
  }

  sparkles(n = 5, chars = '✨'): void {
    for (let i = 0; i < n; i++) {
      const s = this.scene.add
        .text(this.baseX + Phaser.Math.Between(-34, 34), this.baseY - Phaser.Math.Between(10, 70), chars, {
          fontSize: '12px',
        })
        .setDepth(30)
        .setAlpha(0);
      this.scene.tweens.add({
        targets: s,
        alpha: 1,
        y: s.y - 14,
        duration: 350,
        delay: i * 80,
        onComplete: () => {
          this.scene.tweens.add({
            targets: s,
            alpha: 0,
            duration: 300,
            delay: 120,
            onComplete: () => s.destroy(),
          });
        },
      });
    }
  }
}