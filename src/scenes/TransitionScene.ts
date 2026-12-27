import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { growthScale, loadSave, writeSave } from '../game/state';
import { ensurePetTexture, fitCamera, PetController, uiText } from '../game/ui';
import {
  dogForSave,
  dogIdleKey,
  dogPackEnabled,
  dogScale,
  ensureDogAnims,
  preloadDogPack,
} from '../v3/dogpack';

/**
 * The cozy walk between scenes: Crumpet trots left→right off to the park,
 * or right→left home again, along a little path with trees and flowers.
 */
export class TransitionScene extends Phaser.Scene {
  private pet!: PetController;
  private dest: 'Park' | 'Home' = 'Park';

  constructor() {
    super('Transition');
  }

  init(data: { to?: string }): void {
    this.dest = data.to === 'Home' ? 'Home' : 'Park';
  }

  preload(): void {
    if (!dogPackEnabled()) return;
    // scope the load to just this save's dog: a full pack is 48 x 8 sheets
    const loaded = loadSave();
    preloadDogPack(this, loaded ? [dogForSave(loaded.save.coat, loaded.save.dog)] : []);
  }

  create(): void {
    const loaded = loadSave();
    if (!loaded) {
      this.scene.start('Adoption');
      return;
    }
    const save = loaded.save;

    // the walk between places is quiet — music resumes in the next scene
    sfx.stopMusic();

    // --- the little path between home and park ---
    this.add.rectangle(0, 0, 480, 150, 0xaee1f9).setOrigin(0, 0);
    // same shaded pixel sky furniture as the park itself
    this.add.image(52, 40, 'sun').setScale(2);
    this.add.image(150, 46, 'cloud').setScale(2.5);
    this.add.image(330, 36, 'cloud').setScale(2.5);
    this.add.tileSprite(0, 150, 480, 170, 'grass').setOrigin(0, 0);
    this.add.tileSprite(0, 236, 480, 26, 'path').setOrigin(0, 0);
    this.add.image(58, 200, 'tree').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(424, 196, 'tree').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(180, 268, 'flower').setOrigin(0.5, 1).setScale(3).setDepth(3);
    this.add.image(310, 272, 'flower').setOrigin(0.5, 1).setScale(3).setDepth(3);
    // a couple of bushes on the grass strip, clear of the walking path
    this.add.image(150, 226, 'bush_bloom').setOrigin(0.5, 1).setScale(3).setDepth(1);
    this.add.image(352, 222, 'bush').setOrigin(0.5, 1).setScale(3).setDepth(1);

    uiText(this, 240, 36, this.dest === 'Park' ? 'To the park!' : 'Home sweet home', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#5a4032',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(40);

    // --- Crumpet, mid-trot ---
    const goingRight = this.dest === 'Park';
    const y = 260;
    const usePack = dogPackEnabled();
    const breed = dogForSave(save.coat, save.dog);
    if (usePack) ensureDogAnims(this, [breed]);
    const tex = usePack ? dogIdleKey(breed) : ensurePetTexture(this, save.coat);
    this.pet = new PetController(
      this,
      goingRight ? -30 : 510,
      y,
      tex,
      usePack ? dogScale(breed, growthScale(save)) : 4 * growthScale(save),
      { animated: usePack, breed },
    );
    this.pet.setOutfit(save.outfit);
    sfx.bark();
    // homecoming: the walk finishes, and Crumpet steps in through the
    // door rather than popping into his corner
    void this.pet.walkTo(goingRight ? 510 : -30, y, 1700).then(() => {
      writeSave(save);
      this.scene.start(this.dest, this.dest === 'Home' ? { fromDoor: true } : undefined);
    });

    fitCamera(this);
  }

  update(time: number): void {
    this.pet.update(time);
  }
}