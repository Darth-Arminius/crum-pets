/**
 * Generates the site favicon at runtime from the v3 dog pack's portrait
 * head: the dachshund's head on the game's plum background, drawn chunky
 * with smoothing off. No binary asset to keep in sync beyond the portrait
 * itself, which already ships with the pack.
 */

const PORTRAIT_URL = `${import.meta.env.BASE_URL}v3/pack/Portraits/dachshund-1/happy.png`;
/** The game's plum: page background and theme colour, so the head pops. */
const BG = '#2a1e2f';
/** Fraction of the icon the head fills, edge to edge. */
const FILL = 0.9;

/** Alpha bounding box of the drawn head, so empty margins crop away. */
function headBox(img: HTMLImageElement): { x: number; y: number; w: number; h: number } {
  const full = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return full;
  ctx.drawImage(img, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 0) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return full;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function drawIcon(size: number, img: HTMLImageElement): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = false;

  // Crop the head out of its empty margins, then integer-scale (keeps the
  // pixels square) so it fills most of the icon: in a small tab the head
  // used to float in a sea of background and read tiny.
  const box = headBox(img);
  const scale = Math.max(1, Math.floor((size * FILL) / Math.max(box.w, box.h)));
  const w = box.w * scale;
  const h = box.h * scale;
  const o = Math.floor((size - w) / 2);
  const oy = Math.floor((size - h) / 2);
  ctx.drawImage(img, box.x, box.y, box.w, box.h, o, oy, w, h);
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
export function setFavicon(): void {
  const img = new Image();
  img.onload = () => {
    try {
      // 208 lets the 44px-wide head scale x4 and fill ~85% of the icon;
      // browsers downscale that cleanly for 16/32px tabs.
      setLink('icon', drawIcon(208, img));
      setLink('apple-touch-icon', drawIcon(180, img));
    } catch {
      // canvas blocked — the game just keeps the default favicon
    }
  };
  img.src = PORTRAIT_URL;
}