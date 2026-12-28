/**
 * Generates the site favicon at runtime from the v3 dog pack's portrait
 * head: the dachshund's 48x48 portrait on the game's plum background,
 * drawn chunky with smoothing off. No binary asset to keep in sync beyond
 * the portrait itself, which already ships with the pack.
 */

const PORTRAIT_URL = `${import.meta.env.BASE_URL}v3/pack/Portraits/dachshund-1/happy.png`;
/** The game's plum: page background and theme colour, so the head pops. */
const BG = '#2a1e2f';

function drawIcon(size: number, img: HTMLImageElement): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = false;

  // integer scale keeps the pixels square; centre with a little margin
  const scale = Math.max(1, Math.floor((size * 0.8) / img.width));
  const s = img.width * scale;
  const o = Math.floor((size - s) / 2);
  ctx.drawImage(img, o, o, s, s);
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
      setLink('icon', drawIcon(64, img));
      setLink('apple-touch-icon', drawIcon(180, img));
    } catch {
      // canvas blocked — the game just keeps the default favicon
    }
  };
  img.src = PORTRAIT_URL;
}