import * as Phaser from 'phaser';
import { StyleTestScene } from './scenes/StyleTestScene';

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
  scene: [StyleTestScene],
};

// Exposed for debugging / dev tools (harmless in production).
declare global {
  interface Window {
    game?: Phaser.Game;
  }
}
window.game = new Phaser.Game(config);
