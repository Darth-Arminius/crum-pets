# Crum Pets: working agreement

Notes for AI agents (and future humans) working in this repo.

## Writing style

Applies to all user-facing text (dialogue, labels, toasts, README, comments
wherever convenient), and to anything an agent writes into the repo:

- No em dashes. Use commas, colons or semicolons instead.
- Oxford commas in lists: "walls, floors, and rugs".
- British English in all user-facing text: colour, favourite, centre,
  neighbour, cosy, jewellery.
- The tone is cosy and light. The game is a gift for one specific person.

## Domain rules

- The pet is a "Crum Pet": gender-neutral wording, never a specific breed.
- Text that talks about the pet should use the name the player chose, with
  the name highlighted in the game's rose accent colour (#b05a6a).
- The pet is never punished and never dies. Needs decay slowly, and offline
  decay is half rate with a happy floor.
- Dog customisation (hats, jumpers, collars) is gated by Bond level.
  House customisation (walls, floors, rugs) is always free.
- Music is a quiet bed under the SFX. Keep it that way when touching audio:
  blips sit around 0.05 peak, dog recordings around 0.3 to 0.5, and the
  music bed stays well under both.
- Every icon in the game is pixel art. No emoji anywhere in game UI or text.

## Art style

The whole game, inside and out, draws in one pixel-art language. Anything
new should follow it:

- Everything is drawn on a character grid in `src/pixelart/sprites.ts`:
  props, icons, sky furniture and scenery are all `SpriteGrid`s, never flat
  primitives. No `add.circle` or `add.ellipse` for scenery; a shaded sprite
  instead.
- Every shaded form has three tones: a sun-lit highlight where the light
  lands (upper left), a mid tone for the body, and a deep shade hugging the
  lower right. The home scene's walls, floor and furniture set the standard.
- Scenery tiles (grass, path) carry small scattered detail: blades, grit,
  pebbles, dew specks. Nothing is a flat fill.
- Trees and bushes get a flared, shaded trunk with a lit rim on the canopy;
  flowers get two-tone petals and a shaded gold centre.
- Furniture the dog and clothes share space with wears the same near-black
  sticker outline (see `OUTLINED_FURNITURE` in `src/game/ui.ts`); the
  window and framed heart keep their own hand-drawn borders.
- Tiles are drawn at whole-number scales chosen so the pixels read big and
  cosy, the way the playroom floor does.
- New palette keys are single letters in `PALETTE` (sprites.ts), following
  the existing highlight/mid/shade convention where a form needs one.
