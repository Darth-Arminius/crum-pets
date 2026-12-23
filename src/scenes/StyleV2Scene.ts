import * as Phaser from 'phaser';
import { COATS, PALETTE, SPRITES } from '../pixelart/sprites';
import { addSprite, outlineGrid } from '../pixelart/renderer';

/**
 * Style v2 mockup: the fluffy detailed look (multi-tone shading, tufted
 * silhouettes, soft colored outlines) on both candidate breeds, plus a
 * coat-color row so the designer can judge recoloring.
 */
export class StyleV2Scene extends Phaser.Scene {
  constructor() {
    super('StyleV2');
  }

  create(): void {
    this.add.rectangle(0, 0, 480, 320, 0xf7e8f0).setOrigin(0, 0);

    const coatKeys = Object.keys(COATS);

    for (const [name, coat] of Object.entries(COATS)) {
      const palette = { ...PALETTE, ...coat };
      addSprite(this, `dach_${name}`, outlineGrid(SPRITES.dach_idle), palette);
      addSprite(this, `coco_${name}`, outlineGrid(SPRITES.cockapoo_idle), palette);
    }

    // Two hero breeds, big enough to judge the detail work.
    this.add.image(120, 190, 'dach_golden').setOrigin(0.5, 1).setScale(6);
    this.add.image(360, 190, 'coco_golden').setOrigin(0.5, 1).setScale(6);

    this.add
      .text(120, 200, 'miniature dachshund', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#8a5a6a',
      })
      .setOrigin(0.5, 0);
    this.add
      .text(360, 200, 'fluffy cockapoo', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#8a5a6a',
      })
      .setOrigin(0.5, 0);

    // Coat row.
    coatKeys.forEach((name, i) => {
      const x = 52 + i * 94;
      this.add.image(x, 300, `dach_${name}`).setOrigin(0.5, 1).setScale(2);
      this.add
        .text(x, 304, name, { fontFamily: 'monospace', fontSize: '9px', color: '#8a5a6a' })
        .setOrigin(0.5, 0);
    });

    this.add
      .text(8, 8, 'Style v2 - fluffy & detailed', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#8a5a6a',
      })
      .setDepth(5);
  }
}
