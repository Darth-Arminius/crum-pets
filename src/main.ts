import * as Phaser from 'phaser';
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
  // #gallery / #test switch to the earlier mockups for reference.
  scene: [
    ...(window.location.hash === '#gallery'
      ? [StyleGalleryScene]
      : window.location.hash === '#test'
        ? [StyleTestScene]
        : [StyleV2Scene]),
  ],
};

// Exposed for debugging / dev tools (harmless in production).
declare global {
  interface Window {
    game?: Phaser.Game;
  }
}
window.game = new Phaser.Game(config);
