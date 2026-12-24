import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { COATS } from '../pixelart/sprites';
import {
  care,
  decayOnline,
  growthScale,
  loadSave,
  lowestNeed,
  writeSave,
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
  private hearts!: BondHearts;
  private bubble!: Phaser.GameObjects.Image;
  private muteBtn!: Phaser.GameObjects.Text;
  private busy = false;
  private uiAccum = 0;
  private friends: { img: Phaser.GameObjects.Image; phase: number; baseY: number }[] = [];
  private carriedBall: Phaser.GameObjects.Image | null = null;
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

    // Reset per-visit state — scenes are singletons; without this, `friends`
    // would accumulate destroyed images from previous visits.
    this.friends = [];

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
    // Neighbourhood friends idling along the horizon, gently bobbing.
    const otherCoats = Object.keys(COATS).filter((c) => c !== this.save.coat);
    const spots: [number, number, number][] = [
      [188, 158, 1.5],
      [262, 170, 1.7],
      [352, 156, 1.5],
    ];
    spots.forEach(([fx, fy, fs], i) => {
      const key = ensurePetTexture(this, otherCoats[i % otherCoats.length]);
      const img = this.add
        .image(fx, fy, key)
        .setOrigin(0.5, 1)
        .setScale(fs)
        .setDepth(1)
        .setTint(0xe4e4e4);
      this.friends.push({ img, phase: i * 2.1, baseY: fy });
    });

    // --- Crumpet! ---
    this.pet = new PetController(this, PET_X, PET_Y, petTex, 4 * growthScale(this.save));
    this.pet.setOutfit(this.save.outfit);
    this.pet.img.setInteractive({ useHandCursor: true });
    this.pet.img.on('pointerdown', () => this.cuddle());

    // --- top UI ---
    this.bars = new NeedBars(this, 10, 8);
    this.nameText = uiText(this, 240, 28, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#3f5a33',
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
    this.bubble = this.add
      .image(0, 0, 'heart')
      .setScale(2)
      .setOrigin(0.5)
      .setDepth(30)
      .setVisible(false);

    // --- actions ---
    // No Cuddle button here — tapping Crumpet himself cuddles him, and home
    // keeps the dedicated button. Four buttons, centred on 240.
    const actions: [ButtonIcon, string, () => void][] = [
      [{ texture: 'ball', scale: 2 }, 'Fetch', () => this.fetch()],
      [{ texture: 'heart_yellow', scale: 2 }, 'Friends', () => this.playFriends()],
      [{ texture: 'dog_idle', scale: 1.4 }, 'Chase', () => this.chase()],
      [{ texture: 'icon_house', scale: 2 }, 'Home', () => this.goHome()],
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

    fitCamera(this);
    this.refreshUI();
  }

  update(time: number, delta: number): void {
    this.pet.update(time);
    decayOnline(this.save, delta);

    // the ball rides along at Crumpet's mouth during a fetch
    if (this.carriedBall) {
      const mouthY = this.pet.y - 22 * (this.pet.img.scaleX / 4);
      this.carriedBall.setPosition(this.pet.img.x + 14, mouthY);
    }

    // neighbourhood friends idle-bob, just like Crumpet does
    for (const f of this.friends) {
      f.img.y = f.baseY + Math.sin(time / 320 + f.phase) * 1.5;
    }

    this.bubble.setPosition(this.pet.img.x, this.pet.y - 104);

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
  }

  // --- park actions ---

  /** Big open-field fetch: hurrah the ball, chase it down, bring it back. */
  private async fetch(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.save.dirt = Math.min(100, this.save.dirt + 8);
    sfx.play();

    const dir = this.pet.x > 240 ? -1 : 1;
    const landX = Phaser.Math.Clamp(this.pet.x + dir * Phaser.Math.Between(140, 210), 36, 444);
    const landY = Phaser.Math.Clamp(PET_Y + Phaser.Math.Between(-26, 14), 130, 290);
    const ball = this.add.image(this.pet.x + dir * 12, this.pet.y - 34, 'ball').setScale(2.5).setDepth(6);
    const x0 = ball.x;
    const y0 = ball.y;
    const arc = 70 + Math.abs(landX - x0) * 0.25;
    const t = { v: 0 };
    this.tweens.add({
      targets: t,
      v: 1,
      duration: 900,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        ball.x = Phaser.Math.Linear(x0, landX, t.v);
        ball.y = Phaser.Math.Linear(y0, landY, t.v) - Math.sin(Math.PI * t.v) * arc;
        ball.setRotation(t.v * 8);
      },
      onComplete: () => {
        this.tweens.add({ targets: ball, y: landY - 16, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
      },
    });

    await this.wait(650);
    await this.pet.walkTo(Phaser.Math.Clamp(landX - 18, 30, 450), landY + 4, 1200);
    sfx.yip();
    this.carriedBall = ball;
    this.pet.happy();
    await this.pet.walkTo(PET_X, PET_Y, 1200);
    sfx.pant(3);

    this.carriedBall = null;
    this.tweens.add({
      targets: ball,
      x: ball.x + 16,
      y: ball.y + 6,
      angle: 120,
      duration: 240,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: ball,
          alpha: 0,
          delay: 800,
          duration: 300,
          onComplete: () => ball.destroy(),
        });
      },
    });

    care(this.save, { play: 25, love: 5 });
    this.pet.hearts(2);
    this.refreshUI();
    this.busy = false;
  }

  /**
   * Play with Friends: trot over to the nearest neighbour, nose boops all
   * round, tail wags for everyone. This is the social need's new home.
   */
  private async playFriends(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.save.dirt = Math.min(100, this.save.dirt + 5);

    // nearest friend by x distance
    const f = this.friends.reduce((best, cur) =>
      Math.abs(cur.img.x - this.pet.x) < Math.abs(best.img.x - this.pet.x) ? cur : best,
    );
    sfx.sniff();
    await this.pet.walkTo(f.img.x - 40, f.baseY + 10, 1100);
    sfx.bark();

    // excited wags all round
    this.pet.setWiggle(true);
    this.tweens.add({
      targets: f.img,
      angle: { from: -6, to: 6 },
      duration: 160,
      yoyo: true,
      repeat: 9,
      onComplete: () => f.img.setAngle(0),
    });
    this.pet.hearts(2);
    await this.wait(800);
    sfx.bark();
    this.pet.sparkles(4, '💛');
    sfx.play();
    await this.wait(800);

    this.pet.setWiggle(false);
    care(this.save, { social: 25, love: 5 });
    this.pet.happy();
    this.refreshUI();
    await this.pet.walkTo(PET_X, PET_Y, 1100);
    this.busy = false;
  }

  /** Chase! A friend bolts and Crumpet gives chase across the whole park. */
  private async chase(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.save.dirt = Math.min(100, this.save.dirt + 6);
    sfx.play();

    // a double of the nearest friend does the running; the real one stays put
    const f = this.friends.reduce((best, cur) =>
      Math.abs(cur.img.x - this.pet.x) < Math.abs(best.img.x - this.pet.x) ? cur : best,
    );
    const dir = f.img.x > 240 ? -1 : 1;
    sfx.bark(); // “hey!” — and off they go
    const runner = this.add
      .image(f.img.x, f.baseY, f.img.texture.key)
      .setOrigin(0.5, 1)
      .setScale(f.img.scaleX)
      .setTint(0xe4e4e4)
      .setDepth(2);

    // the bolt: runner sprints one way, Crumpet after them, both looping back
    const farX = dir > 0 ? 470 : 10;
    this.tweens.add({
      targets: runner,
      x: farX,
      y: f.baseY - 24,
      duration: 1500,
      ease: 'Sine.easeIn',
    });
    await this.pet.walkTo(Phaser.Math.Clamp(farX - dir * 60, 30, 450), PET_Y - 16, 1500);
    sfx.sniff();

    // back across the park, Crumpet leading the pack home
    this.tweens.add({
      targets: runner,
      x: f.img.x,
      y: f.baseY,
      duration: 1700,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.tweens.add({ targets: runner, alpha: 0, duration: 250, onComplete: () => runner.destroy() });
      },
    });
    await this.pet.walkTo(PET_X, PET_Y, 1700);
    sfx.pant(5); // very tired, very happy

    care(this.save, { social: 25, play: 15 });
    this.pet.sparkles(4, '💨');
    this.pet.hearts(2);
    this.pet.happy();
    this.refreshUI();
    this.busy = false;
  }

  private cuddle(): void {
    if (this.busy) return;
    care(this.save, { love: 25 });
    sfx.love();
    this.pet.hearts(3);
    this.pet.happy();
    this.refreshUI();
  }

  private goHome(): void {
    if (this.busy) return;
    writeSave(this.save);
    sfx.click();
    this.scene.start('Transition', { to: 'Home' });
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, () => resolve()));
  }
}