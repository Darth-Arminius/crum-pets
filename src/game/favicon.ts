import { COATS, PALETTE, SPRITES, type SpriteGrid } from '../pixelart/sprites';

/**
 * Generates the site favicon at runtime from the real pet sprite: a crop of
 * the dachshund's head on the game's purple background. No binary asset to
 * keep in sync — it always matches the art, and it picks up the player's
 * coat if one is known.
 */

/** Top rows of dog_idle that make up the head (ears included). */
const HEAD_ROWS = 11;

function drawIcon(size: number, coat: string | null): string {
  const grid: SpriteGrid = SPRITES.dog_idle.slice(0, HEAD_ROWS) as SpriteGrid;
  const pal = (coat && COATS[coat]) || PALETTE;

  const gw = grid[0].length;
  const gh = grid.length;
  // scale the head up to fill most of the icon, centred
  const px = Math.max(1, Math.floor(size / (gw + 2)));
  const ox = Math.floor((size - gw * px) / 2);
  const oy = Math.floor((size - gh * px) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#2a1e2f';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const color = pal[grid[y][x] as keyof typeof pal];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x * px, oy + y * px, px, px);
    }
  }
  return canvas.toDataURL('image/png');
}

function setLink(rel: string, href: string): void {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.href = href;
}

/** Install the favicon (and apple-touch-icon). Safe to call more than once. */
export function setFavicon(coat: string | null = null): void {
  try {
    setLink('icon', drawIcon(64, coat));
    setLink('apple-touch-icon', drawIcon(180, coat));
  } catch {
    // canvas blocked — the game just keeps the default blank favicon
  }
}