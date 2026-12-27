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

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex(
    ca.r + (cb.r - ca.r) * t,
    ca.g + (cb.g - ca.g) * t,
    ca.b + (cb.b - ca.b) * t,
  );
}

/** Blend every palette colour toward `target` (mood tinting, e.g. dusk). */
export function mixPalette(palette: Palette, target: string, t: number): Palette {
  const out: Palette = {};
  for (const [k, v] of Object.entries(palette)) out[k] = mixHex(v, target, t);
  return out;
}

/** Classic 4-shade handheld (DMG) mapping by luminance. */
export function dmgPalette(palette: Palette): Palette {
  const shades = ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'];
  const out: Palette = {};
  for (const [k, v] of Object.entries(palette)) {
    const { r, g, b } = hexToRgb(v);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const idx = lum < 0.3 ? 0 : lum < 0.55 ? 1 : lum < 0.8 ? 2 : 3;
    out[k] = shades[idx];
  }
  return out;
}
