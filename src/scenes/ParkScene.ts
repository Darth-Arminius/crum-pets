import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import {
  care,
  decayOnline,
  loadSave,
  lowestNeed,
  NEED_META,
  writeSave,
  type SaveData,
} from '../game/state';
import { ensureAllTextures, ensurePetTexture, makeButton, NeedBars, PetController } from '../game/ui';

const PET_X = 150;
const PET_Y = 262;

/**
 * The park: fetch the ball, sniff-flowers with the neighbourhood scents,
 * cuddle in the grass. This is where the social need gets its walk.
 */
export class ParkScene extends Phaser.Scene {
  private save!: SaveData;
  private bars!: NeedBars;
  private pet!: PetController;
  private nameText!: Phaser.GameObjects.Text;
  private bubble!: Phaser.GameObjects.Text;
  private muteBtn!: Phaser.GameObjects.Text;
  private busy = false;
  private uiAccum = 0;
  private onVis = (): void => {
    if (document.visibilityState === 'hidden') writeSave(this.save);
  };

  constructor() {
    super('Park');
  }

  create(): void {
    const loaded = loadSave();
    if (!loaded) {
      this.scene.start('Adoption');
      return;
    }
    this.save = loaded.save;

    ensureAllTextures(this);
    const petTex = ensurePetTexture(this, this.save.coat);

    // --- park: sky, sun, clouds, field, path, horizon trees ---
    this.add.rectangle(0, 0, 480, 96, 0xaee1f9).setOrigin(0, 0);
    this.add.circle(430, 34, 16, 0xffd76e);
    this.add.ellipse(120, 42, 64, 18, 0xffffff, 0.9);
    this.add.ellipse(172, 52, 44, 14, 0xffffff, 0.85);
    this.add.ellipse(320, 36, 52, 16, 0xffffff, 0.9);
    this.add.tileSprite(0, 96, 480, 224, 'grass').setOrigin(0, 0);
    this.add.tileSprite(0, 206, 480, 16, 'path').setOrigin(0, 0);
    // trees stand along the horizon so their canopies read against the sky
    this.add.image(64, 150, 'tree').setOrigin(0.5, 1).setScale(5).setDepth(2);
    this.add.image(416, 142, 'tree').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(238, 232, 'flower').setOrigin(0.5, 1).setScale(3).setDepth(2);
    this.add.image(330, 268, 'flower').setOrigin(0.5, 1).setScale(3).setDepth(3);
    this.add.image(96, 284, 'flower').setOrigin(0.5, 1).setScale(3).setDepth(3);

    // --- Crumpet! ---
    this.pet = new PetController(this, PET_X, PET_Y, petTex, 4);
    this.pet.img.setInteractive({ useHandCursor: true });
    this.pet.img.on('pointerdown', () => this.cuddle());

    // --- top UI ---
    this.bars = new NeedBars(this, 10, 8);
    this.nameText = this.add
      .text(240, 32, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#3f5a33',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0)
      .setDepth(40);
    this.muteBtn = this.add
      .text(466, 10, sfx.muted ? '🔇' : '🔊', { fontSize: '14px' })
      .setOrigin(1, 0)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => {
      sfx.setMuted(!sfx.muted);
      this.muteBtn.setText(sfx.muted ? '🔇' : '🔊');
      if (!sfx.muted) sfx.click();
    });
    this.bubble = this.add.text(0, 0, '', { fontSize: '14px' }).setOrigin(0.5).setDepth(30).setVisible(false);

    // --- actions ---
    const actions: [string, string, () => void][] = [
      ['🎾', 'Fetch', () => this.fetch()],
      ['🌼', 'Sniff', () => this.sniff()],
      ['💗', 'Cuddle', () => this.cuddle()],
      ['🏠', 'Home', () => this.goHome()],
    ];
    actions.forEach(([icon, label, fn], i) => {
      makeButton(this, 123 + i * 78, 300, 70, 32, icon, label, fn);
    });

    // --- persistence ---
    this.time.addEvent({ delay: 10_000, loop: true, callback: () => writeSave(this.save) });
    document.addEventListener('visibilitychange', this.onVis);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', this.onVis);
      writeSave(this.save);
    });

    this.refreshUI();
  }

  update(time: number, delta: number): void {
    this.pet.update(time);
    decayOnline(this.save, delta);

    this.bubble.setPosition(this.pet.img.x, this.pet.y - 104);

    this.uiAccum += delta;
    if (this.uiAccum > 500) {
      this.uiAccum = 0;
      this.refreshUI();
    }
  }

  private refreshUI(): void {
    this.bars.update(this.save.needs);
    this.nameText.setText(`${this.save.name}   ❤ bond ${this.save.bond}`);
    const low = lowestNeed(this.save.needs);
    if (low) {
      this.bubble.setText(NEED_META[low.key].icon).setVisible(true);
    } else {
      this.bubble.setVisible(false);
    }
  }

  // --- park actions ---

  private fetch(): void {
    if (this.busy) return;
    this.busy = true;
    this.save.dirt = Math.min(100, this.save.dirt + 8);
    care(this.save, { play: 25, love: 5 });
    sfx.play();

    const ball = this.add.image(this.pet.x + 20, this.pet.y - 12, 'ball').setScale(3).setDepth(6);
    this.tweens.add({
      targets: ball,
      x: this.pet.x + 190,
      duration: 1000,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: ball,
      y: this.pet.y - 90,
      duration: 250,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
    });
    this.time.delayedCall(500, () => this.pet.hop());
    this.time.delayedCall(1050, () => {
      this.tweens.add({ targets: ball, alpha: 0, duration: 250, onComplete: () => ball.destroy() });
      this.pet.happy();
      this.busy = false;
      this.refreshUI();
    });
  }

  private sniff(): void {
    if (this.busy) return;
    this.busy = true;
    this.save.dirt = Math.min(100, this.save.dirt + 5);
    care(this.save, { social: 25 }, 1);
    sfx.sniff();
    this.pet.sparkles(5, '🌼');
    this.pet.hop();
    this.time.delayedCall(450, () => {
      this.pet.sparkles(3, '🦋');
      this.pet.happy();
      this.busy = false;
      this.refreshUI();
    });
  }

  private cuddle(): void {
    care(this.save, { love: 25 });
    sfx.love();
    this.pet.hearts(3);
    this.pet.happy();
    this.refreshUI();
  }

  private goHome(): void {
    writeSave(this.save);
    sfx.click();
    this.scene.start('Home');
  }
}