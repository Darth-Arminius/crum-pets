import * as Phaser from 'phaser';
import { PALETTE, SPRITES } from '../pixelart/sprites';
import type { Palette } from '../pixelart/sprites';
import { addSprite, dmgPalette, mixPalette, outlineGrid } from '../pixelart/renderer';
import { fitCamera, uiText } from '../game/ui';

interface Variant {
  key: string;
  label: string;
  labelColor: string;
  palette: Palette;
  wall: string;
  floor: string;
  outlined: boolean;
}

const PANEL_W = 240;
const PANEL_H = 160;

/**
 * Style gallery: the same little scene rendered in four art directions,
 * so the designer can pick one side by side instead of in the abstract.
 */
export class StyleGalleryScene extends Phaser.Scene {
  constructor() {
    super('StyleGallery');
  }

  create(): void {
    const base = PALETTE;
    const dusk = mixPalette(base, '#40283a', 0.45);
    const dmg = dmgPalette(base);

    const variants: Variant[] = [
      {
        key: 'A',
        label: 'A - pastel soft (current)',
        labelColor: '#7a5c49',
        palette: base,
        wall: base.w,
        floor: base.L,
        outlined: false,
      },
      {
        key: 'B',
        label: 'B - bold sticker outline',
        labelColor: '#7a5c49',
        palette: { ...base, O: '#4a2f22' },
        wall: base.w,
        floor: base.L,
        outlined: true,
      },
      {
        key: 'C',
        label: 'C - retro handheld',
        labelColor: '#0f380f',
        palette: dmg,
        wall: dmg.w,
        floor: dmg.L,
        outlined: false,
      },
      {
        key: 'D',
        label: 'D - cozy dusk',
        labelColor: '#f5e6d8',
        palette: dusk,
        wall: dusk.w,
        floor: dusk.L,
        outlined: false,
      },
    ];

    for (const [i, v] of variants.entries()) {
      const px = (i % 2) * PANEL_W;
      const py = Math.floor(i / 2) * PANEL_H;

      // Register this variant's textures.
      for (const name of ['dog_idle', 'rug', 'bowl_food']) {
        const grid = v.outlined ? outlineGrid(SPRITES[name]) : SPRITES[name];
        addSprite(this, `${name}_${v.key}`, grid, v.palette);
      }

      // Panel background: wall + floor strip.
      this.add
        .rectangle(px, py, PANEL_W, PANEL_H, Phaser.Display.Color.HexStringToColor(v.wall).color)
        .setOrigin(0, 0);
      this.add
        .rectangle(px, py + 120, PANEL_W, 40, Phaser.Display.Color.HexStringToColor(v.floor).color)
        .setOrigin(0, 0);

      // Little scene: rug, Crumpet, his dinner.
      this.add.image(px + 120, py + 132, `rug_${v.key}`).setOrigin(0.5, 0.5).setScale(2);
      this.add.image(px + 120, py + 134, `dog_idle_${v.key}`).setOrigin(0.5, 1).setScale(3);
      this.add.image(px + 190, py + 136, `bowl_food_${v.key}`).setOrigin(0.5, 1).setScale(2);

      uiText(this, px + 6, py + 6, v.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: v.labelColor,
      });
    }

    // Panel separators.
    this.add.rectangle(PANEL_W, 0, 1, PANEL_H * 2, 0x000000, 0.2).setOrigin(0, 0);
    this.add.rectangle(0, PANEL_H, PANEL_W * 2, 1, 0x000000, 0.2).setOrigin(0, 0);

    fitCamera(this);
  }
}
