/**
 * Sprite sanity checker: every row in a sprite must be the same width, and
 * every character must exist in the palette (or be transparent).
 *
 * Run with:  npm run validate   (Node >= 23 runs TypeScript directly)
 */
import { PALETTE, SPRITES } from '../src/pixelart/sprites.ts';

let errors = 0;

for (const [name, grid] of Object.entries(SPRITES)) {
  const widths = new Set(grid.map((row) => row.length));
  if (widths.size > 1) {
    errors++;
    console.error(`[${name}] inconsistent row widths:`, grid.map((r) => r.length));
    grid.forEach((row, i) => {
      if (row.length !== Math.max(...grid.map((r) => r.length))) {
        console.error(`  row ${i} (${row.length}): ${row}`);
      }
    });
  }

  const unknown = new Set<string>();
  for (const row of grid) {
    for (const ch of row) {
      if (ch !== '.' && ch !== ' ' && !(ch in PALETTE)) unknown.add(ch);
    }
  }
  if (unknown.size > 0) {
    errors++;
    console.error(`[${name}] characters not in palette:`, [...unknown]);
  }

  if (errors === 0) {
    console.log(`[${name}] ok (${grid[0].length}x${grid.length})`);
  }
}

if (errors > 0) {
  console.error(`\n${errors} sprite problem(s) found.`);
  process.exit(1);
} else {
  console.log('\nAll sprites valid.');
}
