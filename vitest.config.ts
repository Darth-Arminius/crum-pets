import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

/**
 * Unit tests for the Phaser-free logic: save state, decay, XP, wardrobe and
 * house presets. Phaser itself is only ever needed as a type in those
 * modules, so we alias it to an empty stub and run everything in plain Node
 * — no browser, no canvas, no slow CI step.
 */
export default defineConfig({
  resolve: {
    alias: {
      phaser: fileURLToPath(new URL('./test/phaser-stub.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      // Only the modules under test count; scenes, audio and UI are hand-exercised.
      include: ['src/game/state.ts', 'src/game/wardrobe.ts', 'src/game/house.ts'],
      reporter: ['text', 'html'],
    },
  },
});