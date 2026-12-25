/**
 * Builds the PWA/app icons (public/icons/icon-192.png, icon-512.png) from the
 * real dachshund sprite grid in src/pixelart/sprites.ts.
 *
 * No dependencies: the sprite grid and palette are parsed straight out of the
 * TypeScript source, and the PNG is encoded by hand (IHDR/IDAT/IEND over
 * node:zlib). Re-run with `node scripts/make-icons.mjs` after art changes.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(resolve(root, 'src/pixelart/sprites.ts'), 'utf8');

/** key -> '#rrggbb' from the PALETTE literal (plain JS object, safe to eval). */
function parsePalette(text) {
  const start = text.indexOf('export const PALETTE');
  const eq = text.indexOf('=', start);
  const end = text.indexOf('\n};', eq);
  return new Function(`return ${text.slice(eq + 1, end + 2)}`)();
}

/**
 * The quoted grid rows of a SpriteGrid literal. Rows are built with
 * '.'.repeat(n) + 'X' expressions, so the literal itself is evaluated rather
 * than regex-scraped (it is plain JS: string literals and .repeat() calls).
 */
function parseGrid(text, name) {
  const start = text.indexOf(`const ${name}`);
  const eq = text.indexOf('=', start);
  const end = text.indexOf('\n];', eq);
  return new Function(`return ${text.slice(eq + 1, end + 2)}`)();
}

const palette = parsePalette(src);
const grid = parseGrid(src, 'DACH_IDLE');
const gridW = Math.max(...grid.map((r) => r.length));
const gridH = grid.length;

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

// --- minimal PNG encoder (8-bit RGBA, no interlace) -------------------------
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(size, pixel) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0; // filter: none
    pixel(y, raw, row + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const BG = hexToRgb('#fde8d7'); // soft peach wall, matches the game's room

function renderIcon(size) {
  // integer scale so every art pixel stays a crisp square; ~72% fill leaves
  // the maskable safe zone untouched
  const scale = Math.max(1, Math.floor((size * 0.72) / Math.max(gridW, gridH)));
  const artW = gridW * scale;
  const offX = Math.floor((size - artW) / 2);
  const offY = Math.floor((size - artH(scale)) / 2);
  function artH(s) {
    return gridH * s;
  }
  return encodePng(size, (y, raw, rowStart) => {
    const gy = Math.floor((y - offY) / scale);
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x - offX) / scale);
      const ch = gy >= 0 && gy < gridH && gx >= 0 && gx < gridW ? grid[gy][gx] : '.';
      const rgb = ch !== '.' && palette[ch] ? hexToRgb(palette[ch]) : BG;
      const o = rowStart + x * 4;
      raw[o] = rgb[0];
      raw[o + 1] = rgb[1];
      raw[o + 2] = rgb[2];
      raw[o + 3] = 255;
    }
  });
}

mkdirSync(resolve(root, 'public/icons'), { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(resolve(root, `public/icons/icon-${size}.png`), renderIcon(size));
  console.log(`wrote public/icons/icon-${size}.png (${gridW}x${gridH} grid)`);
}