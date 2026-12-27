import * as Phaser from 'phaser';
import { PALETTE, SPRITES } from '../pixelart/sprites';
import { addSprite } from '../pixelart/renderer';
import { fitCamera, uiText } from '../game/ui';

const ROOM_W = 480;
const ROOM_H = 320;
const FLOOR_Y = 208; // where the wall meets the floor

/**
 * Style test: one room, Crumpet the dog, petting interaction.
 * Goal: approve the art direction before building the full game.
 */
export class StyleTestScene extends Phaser.Scene {
  private dog!: Phaser.GameObjects.Image;
  private dogBaseY = 0;

  constructor() {
    super('StyleTest');
  }

  create(): void {
    // Register all textures from our pixel grids.
    for (const [key, grid] of Object.entries(SPRITES)) {
      addSprite(this, key, grid, PALETTE);
    }

    // --- Room ---
    this.add.tileSprite(0, 0, ROOM_W, FLOOR_Y, 'wall').setOrigin(0, 0);
    this.add
      .tileSprite(0, FLOOR_Y, ROOM_W / 2, (ROOM_H - FLOOR_Y) / 2, 'floor')
      .setOrigin(0, 0)
      .setScale(2);
    // baseboard
    this.add.rectangle(0, FLOOR_Y - 4, ROOM_W, 4, 0xc98a5a).setOrigin(0, 0);

    // --- Furniture ---
    this.add.image(40, 32, 'window').setOrigin(0, 0).setScale(4);
    this.add.image(288, 48, 'frame').setOrigin(0, 0).setScale(3);
    this.add.image(296, 268, 'plant').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(396, 272, 'bed').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(200, 276, 'rug').setOrigin(0.5, 0.5).setScale(4).setDepth(1);
    this.add.image(64, 262, 'bowl_food').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(116, 268, 'bowl_water').setOrigin(0.5, 1).setScale(4).setDepth(2);

    // --- Crumpet! ---
    this.dog = this.add.image(196, 272, 'dog_idle').setOrigin(0.5, 1).setScale(4).setDepth(5);
    this.dogBaseY = 272;
    this.dog.setInteractive({ useHandCursor: true });
    this.dog.on('pointerdown', () => this.petTheDog());

    // soft shadow under the dog
    this.add.ellipse(196, 274, 84, 16, 0x000000, 0.12).setDepth(4);

    // --- UI hint ---
    uiText(this, 10, 8, 'Crum Pets - style test', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#7a5c49',
    }).setDepth(10);
    uiText(this, ROOM_W / 2, ROOM_H - 14, 'tap Crumpet to pet him!', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#7a5c49',
    })
      .setOrigin(0.5, 1)
      .setDepth(10);

    fitCamera(this);
  }

  private petTheDog(): void {
    // happy squash & stretch
    this.tweens.add({
      targets: this.dog,
      scaleX: 4.4,
      scaleY: 3.6,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => this.dog.setScale(4),
    });

    // hearts float up
    for (let i = 0; i < 3; i++) {
      const heart = this.add
        .image(this.dog.x + Phaser.Math.Between(-24, 24), this.dog.y - 50 - i * 8, 'heart')
        .setScale(3)
        .setDepth(20)
        .setAlpha(0);
      this.tweens.add({
        targets: heart,
        alpha: 1,
        y: heart.y - 40,
        duration: 500,
        delay: i * 120,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: heart,
            alpha: 0,
            y: heart.y - 20,
            duration: 400,
            delay: 200,
            onComplete: () => heart.destroy(),
          });
        },
      });
    }
  }

  update(time: number): void {
    // gentle idle bobbing
    this.dog.y = this.dogBaseY + Math.sin(time / 320) * 2;
  }
}
