import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { setFavicon } from '../game/favicon';
import {
  care,
  decayOnline,
  growthScale,
  loadSave,
  lowestNeed,
  writeSave,
  type Needs,
  type SaveData,
} from '../game/state';
import {
  BondHearts,
  ButtonIcon,
  ensureAllTextures,
  ensurePetTexture,
  fitCamera,
  makeButton,
  NEED_ICONS,
  NeedBars,
  PetController,
  uiText,
} from '../game/ui';

const FLOOR_Y = 208;
const PET_HOME_X = 200;
const PET_HOME_Y = 270;
const BED_X = 396; // bed centre
const BED_Y = 258; // feet level — nestled into the bed, not floating over it

/**
 * The cozy home: care for Crumpet — feed, water, wash, play, cuddle, sleep —
 * and head to the park for sniffing adventures.
 */
export class HomeScene extends Phaser.Scene {
  private save!: SaveData;
  private bars!: NeedBars;
  private pet!: PetController;
  private nameText!: Phaser.GameObjects.Text;
  private hearts!: BondHearts;
  private bubble!: Phaser.GameObjects.Image;
  private foodBowl!: Phaser.GameObjects.Image;
  private waterBowl!: Phaser.GameObjects.Image;
  private fly: Phaser.GameObjects.Text | null = null;
  private muteBtn!: Phaser.GameObjects.Text;
  private busy = false;
  private uiAccum = 0;
  private onVis = (): void => {
    if (document.visibilityState === 'hidden') writeSave(this.save);
  };

  constructor() {
    super('Home');
  }

  create(): void {
    const loaded = loadSave();
    if (!loaded) {
      this.scene.start('Adoption');
      return;
    }
    this.save = loaded.save;
    setFavicon(this.save.coat);

    ensureAllTextures(this);
    const petTex = ensurePetTexture(this, this.save.coat);

    // --- room ---
    this.add.tileSprite(0, 0, 480, FLOOR_Y, 'wall').setOrigin(0, 0);
    this.add.tileSprite(0, FLOOR_Y, 480, 320 - FLOOR_Y, 'floor').setOrigin(0, 0);
    this.add.rectangle(0, FLOOR_Y - 4, 480, 4, 0xc98a5a).setOrigin(0, 0);
    this.add.image(40, 32, 'window').setOrigin(0, 0).setScale(4);
    this.add.image(288, 48, 'frame').setOrigin(0, 0).setScale(3);
    this.add.image(296, 268, 'plant').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(396, 272, 'bed').setOrigin(0.5, 1).setScale(4).setDepth(2);
    this.add.image(PET_HOME_X, 276, 'rug').setOrigin(0.5, 0.5).setScale(4).setDepth(1);
    // Bowls start empty; Feed/Water fill them and Crumpet comes over.
    this.foodBowl = this.add.image(64, 262, 'bowl_food_empty').setOrigin(0.5, 1).setScale(4).setDepth(6);
    this.waterBowl = this.add.image(116, 268, 'bowl_water_empty').setOrigin(0.5, 1).setScale(4).setDepth(6);

    // --- Crumpet! ---
    this.pet = new PetController(this, PET_HOME_X, PET_HOME_Y, petTex, 4 * growthScale(this.save));
    this.pet.img.setInteractive({ useHandCursor: true });
    this.pet.img.on('pointerdown', () => this.cuddle());

    // --- top UI ---
    this.bars = new NeedBars(this, 10, 8);
    this.nameText = uiText(this, 240, 28, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#5a4032',
      fontStyle: 'bold',
    })
      .setOrigin(0.5, 0)
      .setDepth(40);
    this.hearts = new BondHearts(this, 240, 46);

    // mute toggle: right end of the need-bar row, vertically centred on it
    this.muteBtn = uiText(this, 477, 13, sfx.muted ? '🔇' : '🔊', { fontSize: '16px' })
      .setOrigin(1, 0.5)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => {
      sfx.setMuted(!sfx.muted);
      this.muteBtn.setText(sfx.muted ? '🔇' : '🔊');
      if (!sfx.muted) sfx.click();
    });

    // need reminder bubble + dirt fly (positioned every frame)
    this.bubble = this.add
      .image(0, 0, 'heart')
      .setScale(2)
      .setOrigin(0.5)
      .setDepth(30)
      .setVisible(false);

    // --- action buttons ---
    const actions: [ButtonIcon, string, () => void][] = [
      [{ texture: 'icon_feed', scale: 2 }, 'Feed', () => this.feed()],
      [{ texture: 'icon_water', scale: 2 }, 'Water', () => this.water()],
      [{ texture: 'icon_wash', scale: 2 }, 'Wash', () => this.wash()],
      [{ texture: 'ball', scale: 2 }, 'Play', () => this.play()],
      [{ texture: 'heart', scale: 2 }, 'Cuddle', () => this.cuddle()],
      [{ texture: 'icon_sleep', scale: 2 }, 'Sleep', () => this.sleep()],
      [{ texture: 'icon_tree', scale: 2 }, 'Park', () => this.goPark()],
    ];
    actions.forEach(([icon, label, fn], i) => {
      makeButton(this, 45 + i * 65, 300, 62, 32, icon, label, fn);
    });

    // --- persistence ---
    this.time.addEvent({ delay: 10_000, loop: true, callback: () => writeSave(this.save) });
    document.addEventListener('visibilitychange', this.onVis);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', this.onVis);
      writeSave(this.save);
    });

    fitCamera(this);
    this.refreshUI();

    // welcome-back toast
    if (loaded.awayHours > 1) {
      const hrs = loaded.awayHours < 48 ? `${Math.round(loaded.awayHours)}h` : 'a while';
      this.showToast(`${this.save.name} missed you! (gone ${hrs})`);
      this.pet.hearts(2);
    }
  }

  update(time: number, delta: number): void {
    this.pet.update(time);
    decayOnline(this.save, delta);

    // bubble + fly follow the pet
    const bx = this.pet.img.x;
    const by = this.pet.y - 104;
    this.bubble.setPosition(bx, by);
    if (this.fly) this.fly.setPosition(bx + 30, by + 14 + Math.sin(time / 90) * 3);

    this.uiAccum += delta;
    if (this.uiAccum > 500) {
      this.uiAccum = 0;
      this.refreshUI();
    }
  }

  private refreshUI(): void {
    this.bars.update(this.save.needs);
    this.nameText.setText(this.save.name);
    this.hearts.update(this.save.bondXp);

    const low = lowestNeed(this.save.needs);
    if (low) {
      this.bubble.setTexture(NEED_ICONS[low.key]).setVisible(true);
    } else {
      this.bubble.setVisible(false);
    }

    const dirty = this.save.dirt > 55;
    if (dirty && !this.fly) {
      this.fly = uiText(this, 0, 0, '🪰', { fontSize: '11px' }).setDepth(30);
    } else if (!dirty && this.fly) {
      this.fly.destroy();
      this.fly = null;
    }
  }

  private showToast(msg: string): void {
    const bg = this.add.rectangle(240, 80, 320, 34, 0x5a4032, 0.9).setDepth(70);
    const tx = uiText(this, 240, 80, msg, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#fff7ef',
    })
      .setOrigin(0.5)
      .setDepth(71);
    this.tweens.add({
      targets: [bg, tx],
      alpha: 0,
      delay: 3200,
      duration: 500,
      onComplete: () => {
        bg.destroy();
        tx.destroy();
      },
    });
  }

  // --- care actions ---

  /**
   * The feed/water shared bit: plop the food (or water) into the bowl,
   * Crumpet trots over, tucks his head in and eats until it's gone.
   */
  private async meal(
    bowl: Phaser.GameObjects.Image,
    fillTex: string,
    emptyTex: string,
    standX: number,
    standY: number,
    changes: Partial<Needs>,
    sparkle: string,
    sound: () => void,
    plopColor: number,
  ): Promise<void> {
    if (this.busy) return;
    this.busy = true;

    // plop, plop, plop — it lands in the bowl
    bowl.setTexture(fillTex);
    for (let i = 0; i < 5; i++) {
      const p = this.add
        .circle(bowl.x + Phaser.Math.Between(-12, 12), bowl.y - 46, 2.5, plopColor)
        .setDepth(7);
      this.tweens.add({
        targets: p,
        y: bowl.y - 8,
        duration: 240,
        delay: 120 + i * 110,
        ease: 'Quad.easeIn',
        onComplete: () => p.destroy(),
      });
    }
    sfx.click();

    await this.pet.walkTo(standX, standY, 900);
    this.pet.setDepth(3); // tucked in behind the bowl
    this.pet.setEating(-1);

    for (let i = 0; i < 5; i++) {
      await this.wait(340);
      sound();
    }

    this.pet.setEating(0);
    bowl.setTexture(emptyTex);
    care(this.save, changes, 1);
    this.pet.happy();
    this.pet.sparkles(3, sparkle);
    this.refreshUI();
    await this.pet.walkTo(PET_HOME_X, PET_HOME_Y, 900);
    this.pet.setDepth(5);
    this.busy = false;
  }

  private feed(): void {
    this.save.dirt = Math.min(100, this.save.dirt + 2);
    void this.meal(
      this.foodBowl,
      'bowl_food',
      'bowl_food_empty',
      86,
      262,
      { hunger: 30 },
      '🍖',
      () => sfx.eat(),
      0x8a5a30,
    );
  }

  private water(): void {
    void this.meal(
      this.waterBowl,
      'bowl_water',
      'bowl_water_empty',
      140,
      268,
      { thirst: 30 },
      '💧',
      () => sfx.drink(),
      0x9cc7ef,
    );
  }

  private wash(): void {
    if (this.busy) return;
    this.save.dirt = 0;
    care(this.save, {}, 1);
    sfx.wash();
    this.pet.sparkles(6, '✨');
    this.pet.happy();
    this.refreshUI();
  }

  private play(): void {
    if (this.busy) return;
    this.save.dirt = Math.min(100, this.save.dirt + 8);
    care(this.save, { play: 25, love: 5 });
    sfx.play();
    this.pet.happy();

    // a bouncy ball arcs across the rug
    const ball = this.add.image(this.pet.x - 70, this.pet.y - 10, 'ball').setScale(3).setDepth(6);
    this.tweens.add({
      targets: ball,
      x: this.pet.x + 70,
      duration: 900,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: ball,
      y: this.pet.y - 70,
      duration: 225,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({ targets: ball, alpha: 0, duration: 250, onComplete: () => ball.destroy() });
      },
    });
    this.refreshUI();
  }

  private cuddle(): void {
    if (this.busy) return;
    care(this.save, { love: 25 });
    sfx.love();
    this.pet.hearts(3);
    this.pet.happy();
    this.refreshUI();
  }

  private async sleep(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    sfx.sleep();
    await this.pet.walkTo(BED_X, BED_Y, 800);
    // zzz...
    for (let i = 0; i < 3; i++) {
      const z = this.add
        .image(BED_X + 26 + i * 8, BED_Y - 98 - i * 12, 'zzz')
        .setScale(2)
        .setAlpha(0)
        .setDepth(30);
      this.tweens.add({
        targets: z,
        alpha: 1,
        y: z.y - 10,
        duration: 400,
        delay: i * 350,
        onComplete: () => {
          this.tweens.add({ targets: z, alpha: 0, duration: 300, delay: 500, onComplete: () => z.destroy() });
        },
      });
    }
    await this.wait(1400);
    care(this.save, { sleep: 50 });
    this.refreshUI();
    await this.pet.walkTo(PET_HOME_X, PET_HOME_Y, 800);
    this.busy = false;
  }

  private goPark(): void {
    if (this.busy) return;
    writeSave(this.save);
    sfx.click();
    this.scene.start('Park');
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, () => resolve()));
  }
}