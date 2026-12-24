import * as Phaser from 'phaser';
import { AdoptionScene } from './scenes/AdoptionScene';
import { HomeScene } from './scenes/HomeScene';
import { ParkScene } from './scenes/ParkScene';
import { TransitionScene } from './scenes/TransitionScene';
import { StyleGalleryScene } from './scenes/StyleGalleryScene';
import { StyleTestScene } from './scenes/StyleTestScene';
import { StyleV2Scene } from './scenes/StyleV2Scene';
import { WardrobeScene } from './scenes/WardrobeScene';
import { DecorateScene } from './scenes/DecorateScene';
import { setFavicon } from './game/favicon';
import { sfx } from './game/audio';
import { fitCamera } from './game/ui';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: 320,
  pixelArt: true,
  backgroundColor: '#2a1e2f',
  scale: {
    // RESIZE mode: the canvas backing store is always the window's native
    // pixel size, and fitCamera() (src/game/ui.ts) maps the fixed 480x320
    // world into it — crisp UI text on any screen, chunky pixel sprites,
    // perfectly centered on any aspect ratio.
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  // The game boots into Adoption (or straight Home if a save exists).
  // #test / #gallery / #v2 open the earlier art mockups for reference.
  scene:
    window.location.hash === '#gallery'
      ? [StyleGalleryScene]
      : window.location.hash === '#test'
        ? [StyleTestScene]
        : window.location.hash === '#v2'
          ? [StyleV2Scene]
          : [AdoptionScene, HomeScene, ParkScene, TransitionScene, WardrobeScene, DecorateScene],
};

// Exposed for debugging / dev tools (harmless in production).
declare global {
  interface Window {
    game?: Phaser.Game;
  }
}
const game = new Phaser.Game(config);
window.game = game;

// Pixel-art favicon generated from the real dachshund sprite.
setFavicon();

// Browsers need a gesture before audio can start — then the lo-fi loop begins.
window.addEventListener('pointerdown', () => sfx.userGestured(), { once: true });

// Keep every scene's camera fitted to the 480x320 world on window resizes.
const refitAll = (): void => {
  for (const scene of game.scene.getScenes(true)) fitCamera(scene);
};
game.scale.on(Phaser.Scale.Events.RESIZE, refitAll);

// Phone rotation: mobile browsers fire resize mid-animation and often settle
// on different numbers afterwards, so refit again at each checkpoint — a
// canvas left at the old size is the "rotation borked the whole display" bug.
window.addEventListener('orientationchange', () => {
  for (const delay of [80, 250, 600]) setTimeout(refitAll, delay);
});

// --- portrait prompt -------------------------------------------------------
// A 480x320 world on a portrait phone renders at ~0.8x — everything tiny.
// Cozily suggest landscape instead, but never trap anyone who prefers portrait.
const hint = document.getElementById('rotate-hint');
if (hint) {
  let portraitChosen = false;
  const update = (): void => {
    const portrait = window.innerHeight > window.innerWidth;
    (hint as HTMLElement).hidden = !(portrait && !portraitChosen);
  };
  document.getElementById('rotate-dismiss')?.addEventListener('click', () => {
    portraitChosen = true;
    update();
  });
  window.addEventListener('resize', update);
  window.addEventListener('orientationchange', update);
  update();
}