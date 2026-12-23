import type { Scene } from 'phaser';
import type { Palette, SpriteGrid } from './sprites';

/**
 * Render a character-grid sprite into an HTML canvas, one pixel per cell.
 */
export function gridToCanvas(grid: SpriteGrid, palette: Palette): HTMLCanvasElement {
  const height = grid.length;
  const width = Math.max(...grid.map((row) => row.length));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  });

  return canvas;
}

/**
 * Register a sprite from SPRITES as a Phaser texture (idempotent).
 * Phaser's pixelArt config gives us nearest-neighbor scaling.
 */
export function addSprite(scene: Scene, key: string, grid: SpriteGrid, palette: Palette): void {
  if (scene.textures.exists(key)) return;
  scene.textures.addCanvas(key, gridToCanvas(grid, palette));
}
