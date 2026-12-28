# Crum Pets

A tiny, cosy, free 2D pixel-art pet-care game, built with love as a gift.

Adopt a Crum Pet, pick their breed and coat, give them a name, and look after
them: they get hungry, thirsty, sleepy, playful, sociable, and in need of
cuddles. Hang out at home or take them to the park for fetches, chase, and
dog-park friends.

**There is no fail state.** Your Crum Pet never dies and is never punished for
neglect: needs decay slowly while you play, and at half rate while the game
is closed, never below a happy floor. Come back after hours and your pet
greets you with an "I missed you!" toast and a few hearts.

## Things to do

- **Care for them for real**: fill their bowl and watch them trot over and
  eat, scrub the mud off with a soapy sponge in the bathroom, nap with them,
  give them a big hug.
- **Watch them grow**: they start life a small puppy and grow to full size
  over a week of real days (puppies get hungry faster, obviously).
- **Build your bond**: every kindness earns XP along a gently steepening
  curve, 3000 XP from level 1 to level 10. Unlimited actions (play, fetch,
  greet, cuddle, chase) only earn bond while the matching need is still
  hungry for attention, so a well-loved pet earns the slow, earned way.
- **Earn treats**: after three care actions a treat unlocks, a small bonus
  on top of the bond you already earned.
- **Dress them up**: the chest of drawers opens a wardrobe of hats, jumpers
  and collars, festive ones included, one piece per slot unlocked at bond
  levels 2, 4, 6, 8 and 10. At level 10, the entire wardrobe is yours to
  play with.
- **Decorate the house**: change the walls, floor, and rug to your taste.
  House customisation is always free; the wardrobe is the part that grows
  with your bond.
- **Explore the park**: big-field fetch, play with the other dogs (visitors
  are drawn from the same 48-dog catalogue), or let them chase your pet
  around the park. Coming home muddy is part of the charm.
- **Adopt from a real catalogue**: 16 breeds x 3 coats, each previewed with
  its own side-on walking rig, from dachshunds to shepherds.
- **Take them on the move**: the save panel exports your whole save as a
  `CRUM1.…` code; paste it into another browser or device to continue.

## Play it

- Live: **<https://darth-arminius.github.io/crum-pets/>**
- Works in any desktop or mobile browser, with mouse or touch.
- Progress lives in your browser's `localStorage` (key `crum-pets-save-v1`).
  No accounts, no servers, no tracking, just you and your pet.
- Installable as a PWA, with an icon generated at runtime from the dog's own
  portrait. Sharing the link shows a banner cropped from the real home
  scene: your pet, their rug, and the floor they pad about on.

## Tech & why

| Piece | Choice | Why |
| --- | --- | --- |
| Engine | **Phaser 3** | Canvas scaling, input, tweens and scenes out of the box; static output |
| Build | **Vite + TypeScript** | Instant dev server, typed game state, tiny static bundle |
| Tests | **Vitest** | The rules (decay, bond curve, saves, wardrobe, house) live in Phaser-free modules, so they unit test in plain Node: 43 tests in about a tenth of a second. Phaser scenes are exercised by hand |
| Hosting | **GitHub Pages via Actions** | Free, no backend needed, the whole game is static files |
| Art | **Pixel grids in code** (`src/pixelart/sprites.ts`) plus the **v3 dog pack** (`src/v3/`) | Sprites are readable character grids; a validator checks every row's width and palette characters. One palette recolors a sprite into five coat colours; `outlineGrid()` adds the sticker outline. House presets are just palette recolors of the same tiles |
| Audio | **Real recordings, quiet bed** (`src/game/audio.ts`) | CC0 music (jazz at home, bossa at the park) and genuine dog recordings decode into WebAudio buffers under a quiet synth blip layer. One master gain means muting truly mutes; the music bed always sits well under the SFX |
| Rendering | **RESIZE scale mode + fitted camera** | The 480x320 world renders at the window's native pixel size and stays centered on any aspect ratio, so UI text is crisp on everything from phones to 32:9 monitors |

## Development

```sh
npm install
npm run dev        # dev server, usually http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
npm run validate   # pixel-art sprite grid checker
npm test           # unit tests (Vitest, plain Node, no browser)
npm run coverage   # unit tests with a coverage report
```

Tests live beside the code they cover (`src/game/*.test.ts`). The logic
modules never import Phaser at runtime, so the test config aliases it to an
empty stub and everything runs in Node.

Art-direction mockups from the design phase still live behind hash routes:
`#test`, `#gallery`, `#v2` and `#v3`. `#fit` and `#style` are dev-only
clothing and style previews. `#legacy` drops the pack art back to the
original hand-drawn sprites. Earlier sprite versions are kept in `archive/`.

### Layout

```text
src/pixelart/   sprite grids + grid→canvas renderer (outlines, palettes)
src/game/       save state & decay/XP/growth, audio engine, wardrobe & house
                presets, save-code panel, shared UI (+ the unit tests)
src/scenes/     Adoption, Home, Bathroom, Park, Wardrobe, Decorate,
                Transition (+ the mockup and dev-preview scenes)
src/v3/         the dog pack: 16 breeds x 3 coats, side-on rigs, portraits
scripts/        sprite validator (npm run validate)
test/           test-only stubs (the Phaser stand-in)
archive/        preserved earlier sprite versions
```

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`: it installs
dependencies, runs the sprite validator, the unit tests, then type-checks
and builds, and finally publishes `dist/` to GitHub Pages (Pages source:
*GitHub Actions*). The whole suite stays under a few seconds, so shipping a
fix is never waiting on tests. The build uses a relative Vite `base`, so it
works from any subpath.

## Design principles

- **The pet is never punished.** No death, no sad states from neglect,
  only gentle reminders (a little bubble over their head showing what they
  crave) and a warm welcome-back.
- **Cosy over complex.** Short sessions, slow decay, small rewards.
- **Free forever.** No ads, no purchases, no data collected.
- **One pixel-art language.** Everything, inside and out, is drawn on the
  character grid: three tones per form, sticker outlines where the pet and
  the clothes share space, and no flat fills anywhere.

## Save codes

The game is fully static, so progress is per-browser. To move a pet between
devices, open the save panel at home and copy the `CRUM1.…` code. It holds
everything (name, breed, coat, needs, bond, outfit, house). Paste it on the
other device and your Crum Pet wakes up right where you left them.

## Roadmap (future chapters)

- Bond-level perks beyond cosmetics
- A currency to earn, for the wardrobe and house shops
- Sticks, balls and treasures found in the park bushes