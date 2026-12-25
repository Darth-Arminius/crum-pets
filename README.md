# Crum Pets 🐶

A tiny, cozy, free 2D pixel-art pet-care game, built with love as a gift.

Adopt a pet dog, pick their coat, give them a name, and look after them:
they gets hungry, thirsty, sleepy, playful, sociable, and in need of cuddles.
Hang out at home or take them to the park for fetches, chase, and dog-park friends.

**There is no fail state.** Your Crum Pet never dies and is never punished for
neglect: needs decay slowly while you play, and at half rate while the game
is closed, never below a happy floor. Come back after hours and your pet greets
you with a "I missed you!" toast and a few hearts.

## Things to do

- **Care for them for real**: fill their bowl and watch them trot over and eat,
  scrub the mud off with a soapy sponge, nap with them, give them a big hug.
- **Watch them grow.**: They start life a small puppy and grow to full size
  over a week of real days (puppies get hungry faster, obviously).
- **Build your bond.**: Every kindness earns XP. Ten hearts fill up as you
  climb from level 1 to 10.
- **Dress them up.**: The chest of drawers opens a wardrobe of hats, jumpers
  and collars, festive ones included, unlocked as your bond grows.
- **Decorate the house.**: Change the walls, floor, and rug to your taste.
- **Explore the park.**: Big-field fetch, play with the other dogs, or
  let them chase your pet around the park. Walking home is a little stroll too.
- **Take them on the move.**: The 💾 button exports your whole save as a
  `CRUM1.…` code, paste it into another browser or device to continue.

## Play it

- Live: **<https://darth-arminius.github.io/crum-pets/>**
- Works in any desktop or mobile browser, with mouse or touch.
- Progress lives in your browser's `localStorage` (key `crum-pets-save-v1`).
  No accounts, no servers, no tracking, just you and your dog.

## Tech & why

| Piece | Choice | Why |
| --- | --- | --- |
| Engine | **Phaser 3** | Canvas scaling, input, tweens and scenes out of the box; static output |
| Build | **Vite + TypeScript** | Instant dev server, typed game state, tiny static bundle |
| Hosting | **GitHub Pages via Actions** | Free, no backend needed, the whole game is static files |
| Art | **Pixel grids in code** (`src/pixelart/sprites.ts`) | Sprites are readable character grids; a validator checks every row's width and palette characters. One palette recolors a sprite into five coat colors; `outlineGrid()` adds the sticker outline. House presets are just palette recolors of the same tiles |
| Audio | **WebAudio synth** (`src/game/audio.ts`) | Generated SFX (barks, pants, licks) plus a quiet procedural lo-fi loop, zero audio assets, with a persistent mute toggle |
| Rendering | **RESIZE scale mode + fitted camera** | The 480×320 world renders at the window's native pixel size and stays centered on any aspect ratio, so UI text is crisp on everything from phones to 32:9 monitors |

## Development

```sh
npm install
npm run dev        # dev server, usually http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
npm run validate   # pixel-art sprite grid checker
```

Art-direction mockups from the design phase still live behind hash routes:
`#test`, `#gallery` and `#v2`. Earlier sprite versions are kept in `archive/`.

### Layout

```text
src/pixelart/   sprite grids + grid→canvas renderer (outlines, palettes)
src/game/       save state & decay/XP/growth, SFX + music synth, wardrobe &
                house presets, save-code panel, shared UI (hearts, pet controller)
src/scenes/     Adoption, Home, Park, Transition, Wardrobe, Decorate
                (+ the three mockup scenes)
scripts/        sprite validator (npm run validate)
archive/        preserved earlier sprite versions
```

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`: it installs
dependencies, runs the sprite validator, type-checks and builds, then
publishes `dist/` to GitHub Pages (Pages source: *GitHub Actions*).
The build uses a relative Vite `base`, so it works from any subpath.

## Design principles

- **The pet is never punished.** No death, no sad states from neglect,
  only gentle reminders (a little bubble over their head showing what they
  crave) and a warm welcome-back.
- **Cozy over complex.** Short sessions, slow decay, small rewards.
- **Free forever.** No ads, no purchases, no data collected.

## Save codes

The game is fully static, so progress is per-browser. To move a dog between
devices, open the 💾 panel at home and copy the `CRUM1.…` code. It holds
everything (name, coat, needs, bond, outfit, house). Paste it on the other
device and your Crum Pet wakes up right where you left them.

## Roadmap (future chapters)

- Bond-level perks beyond cosmetics
- A currency to earn, for the wardrobe and house shops
- More breeds to adopt
- Sticks, balls and treasures found in the park bushes
