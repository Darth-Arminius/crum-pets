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

function isFilled(grid: SpriteGrid, x: number, y: number): boolean {
  const row = grid[y];
  if (!row) return false;
  if (x < 0 || x >= row.length) return false;
  const ch = row[x];
  return ch !== '.' && ch !== ' ';
}

/**
 * Sticker-style treatment: pad the grid by 1px and wrap the sprite in a thin
 * 1px outline. Only orthogonal (4-way) neighbours count, so diagonal edges stay
 * a clean single-pixel staircase instead of ballooning into a chunky 2px step
 * the way an 8-way dilation would. This keeps clothing reading as a thin collar
 * or hat that sits beside the dog's own hand-drawn one-pixel outline.
 */
export function outlineGrid(grid: SpriteGrid, ch = 'O'): SpriteGrid {
  const h = grid.length;
  const w = Math.max(...grid.map((row) => row.length));
  const out: string[] = [];
  for (let y = -1; y <= h; y++) {
    let row = '';
    for (let x = -1; x <= w; x++) {
      if (isFilled(grid, x, y)) {
        row += grid[y][x];
      } else {
        const near =
          isFilled(grid, x - 1, y) ||
          isFilled(grid, x + 1, y) ||
          isFilled(grid, x, y - 1) ||
          isFilled(grid, x, y + 1);
        row += near ? ch : '.';
      }
    }
    out.push(row);
  }
  return out;
}

