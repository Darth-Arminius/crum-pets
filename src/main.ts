import * as Phaser from 'phaser';
import { AdoptionScene } from './scenes/AdoptionScene';
import { HomeScene } from './scenes/HomeScene';
import { ParkScene } from './scenes/ParkScene';
import { StyleGalleryScene } from './scenes/StyleGalleryScene';
import { StyleTestScene } from './scenes/StyleTestScene';
import { StyleV2Scene } from './scenes/StyleV2Scene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: 320,
  pixelArt: true,
  backgroundColor: '#2a1e2f',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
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
          : [AdoptionScene, HomeScene, ParkScene],
};

// Exposed for debugging / dev tools (harmless in production).
declare global {
  interface Window {
    game?: Phaser.Game;
  }
}
window.game = new Phaser.Game(config);