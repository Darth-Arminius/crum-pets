import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { addSprite, gridToCanvas } from '../pixelart/renderer';
import { PALETTE, SPRITES } from '../pixelart/sprites';
import { care, growthScale, loadSave, writeSave, type SaveData } from '../game/state';
import {
  ensureAllTextures,
  ensurePetTexture,
  fitCamera,
  PetController,
  uiTextRich,
} from '../game/ui';
import { nameParts } from '../game/tutorial';
import {
  dogForSave,
  dogIdleKey,
  dogPackEnabled,
  dogScale,
  ensureDogAnims,
  preloadDogPack,
} from '../v3/dogpack';
import { ensurePackFxAnims, preloadPackFx } from '../v3/packfx';

const FLOOR_Y = 208;
// the shower cubicle stands centre-stage, and Crumpet waits inside it
const SHOWER_X = 240;
const SHOWER_Y = 206; // feet level, nestled into the cubicle
// the door home sits on the right wall: the washroom lives to the left of
// the house, so stepping back out lands Crumpet at home's far-left edge
const EXIT_X = 448;
const EXIT_Y = 232;
/**
 * World-pixels of scrubbing motion needed for a proper shower wash. More
 * than the old living-room scrub (260), and longer still: a trip to the
 * washroom is a proper event, and the stall asks for a proper scrub.
 */
const SCRUB_PX = 650;

/**
 * The washroom: a cosy tiled room with a blue-tiled shower cubicle, reached
 * through the little sign on the home's left wall. The mouse becomes the
 * sponge for the duration of the wash, and a clean Crumpet trots back out
 * through the door on the right.
 */
export class BathroomScene extends Phaser.Scene {
  private save!: SaveData;
  private pet!: PetController;
  private busy = false;
  // press-and-hold scrub washing, the same rhythm as the old home scrub
  private scrubbing = false;
  private scrubMove = 0;
  private scrubDirt0 = 0;
  private lastBubbleAt = 0;
  private lastPX: number | null = null;
  private lastPY: number | null = null;
  private sponge: Phaser.GameObjects.Image | null = null;
  private doorImg!: Phaser.GameObjects.Image;
  private card: Phaser.GameObjects.GameObject[] = [];
  private onVis = (): void => {
    if (document.visibilityState === 'hidden') writeSave(this.save);
  };

  constructor() {
    super('Bathroom');
  }

  preload(): void {
    if (!dogPackEnabled()) return;
    // scope the load to just this save's dog, the way Home and Park do
    const loaded = loadSave();
    const dogs = loaded ? [dogForSave(loaded.save.coat, loaded.save.dog)] : [];
    preloadDogPack(this, dogs);
    preloadPackFx(this);
  }

  create(): void {
    const loaded = loadSave();
    if (!loaded) {
      this.scene.start('Adoption');
      return;
    }
    this.save = loaded.save;

    sfx.startMusic('home');

    ensureAllTextures(this);
    // the washroom tiles: the same wall and floor grids recoloured into
    // cool blues, the house.ts way — palette recolours, no extra art to
    // keep in sync
    addSprite(this, 'bath_wall', SPRITES.wall, { ...PALETTE, w: '#dceef7', d: '#bcd9e8' });
    addSprite(this, 'bath_floor', SPRITES.floor, {
      ...PALETTE,
      L: '#c9d6dc',
      S: '#9fb4bd',
      h: '#dce8ec',
    });
    // the indoor door: the same door grid, but its rose panels are painted
    // white so the washroom door never reads as the front door back home
    const whitePanels = { ...PALETTE, r: '#f4f1ea', H: '#fdfcf8', Q: '#cfc8ba' };
    addSprite(this, 'door_white', SPRITES.door, whitePanels);
    // the ajar copy, and through its sliver the outside is the house itself:
    // the peach wall over the tiled floor, with the grout shade at the
    // threshold, so the gap reads as "back into the house"
    addSprite(this, 'door_white_open', SPRITES.door_open, {
      ...whitePanels,
      k: '#fde8d7', // the sky slot becomes the house wall
      W: '#f3d2ba', // the cloud speck becomes a wall stripe shade
      g: '#dda46b', // the grass slot becomes the floor tile
      G: '#b98049', // the grass shade becomes the grout line
    });

    const usePack = dogPackEnabled();
    const breed = dogForSave(this.save.coat, this.save.dog);
    if (usePack) {
      ensureDogAnims(this, [breed]);
      ensurePackFxAnims(this);
    }
    const petTex = usePack ? dogIdleKey(breed) : ensurePetTexture(this, this.save.coat);

    // --- the washroom ---
    this.add.tileSprite(0, 0, 480, FLOOR_Y, 'bath_wall').setOrigin(0, 0);
    // the floor tile is drawn at double scale, the way the home floor is
    this.add
      .tileSprite(0, FLOOR_Y, 240, (320 - FLOOR_Y) / 2, 'bath_floor')
      .setOrigin(0, 0)
      .setScale(2);
    // a cool baseboard where the wall meets the floor
    this.add.rectangle(0, FLOOR_Y - 4, 480, 4, 0x9fc4d8).setOrigin(0, 0);
    // the door home, set into the right wall with a gap at the edge so the
    // wall still breathes, the mirror of the home's own door, and painted
    // white so it never reads as the outdoor door. It stands ajar for his
    // entrance, the way the park door stands ajar for his return home
    this.doorImg = this.add
      .image(EXIT_X, 208, 'door_white_open')
      .setOrigin(0.5, 1)
      .setScale(3)
      .setDepth(2);
    // the shower cubicle, centre stage: blue tiles, a brass head on a pipe,
    // a puddle and a drain at the base
    this.add.image(SHOWER_X, FLOOR_Y, 'shower').setOrigin(0.5, 1).setScale(3).setDepth(2);
    // the toilet on the left wall and the washbasin between the stall and
    // the door, so the room feels like a real washroom, not a booth
    this.add.image(100, FLOOR_Y, 'toilet').setOrigin(0.5, 1).setScale(3).setDepth(2);
    this.add.image(350, FLOOR_Y, 'washbasin').setOrigin(0.5, 1).setScale(3).setDepth(2);
    // the shower runs all visit: a soft curtain of droplets falls from the
    // brass head, in front of the dog, quietly the whole time
    this.time.addEvent({
      delay: 240,
      loop: true,
      callback: () => {
        const d = this.add
          .circle(
            SHOWER_X + Phaser.Math.Between(-18, 18),
            84,
            Phaser.Math.Between(1, 2),
            0xaee1f9,
            0.8,
          )
          .setDepth(12);
        this.tweens.add({
          targets: d,
          y: 200,
          alpha: 0,
          duration: Phaser.Math.Between(420, 620),
          onComplete: () => d.destroy(),
        });
      },
    });

    // --- Crumpet! ---
    // he steps in through the door (the washroom door is on the right wall)
    // and trots to his place in the stall, so the bath bookends with a walk
    this.pet = new PetController(
      this,
      EXIT_X,
      EXIT_Y,
      petTex,
      usePack ? dogScale(breed, growthScale(this.save)) : 4 * growthScale(this.save),
      { animated: usePack, breed },
    );
    this.pet.setOutfit(this.save.outfit);
    this.busy = true;
    // the creak announces him stepping in, and the door clicks shut behind
    // him once he is settled in the stall
    sfx.doorOpen();
    void this.pet.walkTo(SHOWER_X, SHOWER_Y, 1100).then(() => {
      this.busy = false;
      this.doorImg.setTexture('door_white');
      sfx.doorClose();
    });

    // the scrub sponge follows the pointer once the rub begins
    this.sponge = this.add.image(-100, -100, 'sponge').setScale(3).setDepth(30).setVisible(false);
    this.scrubMove = 0;
    this.scrubDirt0 = this.save.dirt;

    // the mouse becomes the sponge for the duration of the wash
    this.setSpongeCursor();

    // scrub-wash pointer tracking: hold on Crumpet and rub
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.busy) return;
      const near =
        Math.abs(p.worldX - this.pet.x) < 64 &&
        Math.abs(p.worldY - (this.pet.y - 30)) < 64;
      if (!near) return;
      this.fadeCard();
      this.scrubbing = true;
      this.lastPX = p.worldX;
      this.lastPY = p.worldY;
      this.sponge?.setVisible(true).setPosition(p.worldX, p.worldY);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.sponge && this.scrubbing)
        this.sponge.setPosition(p.worldX, p.worldY);
      if (!this.scrubbing) return;
      const dx = p.worldX - (this.lastPX ?? p.worldX);
      const dy = p.worldY - (this.lastPY ?? p.worldY);
      this.lastPX = p.worldX;
      this.lastPY = p.worldY;
      const dist = Math.abs(dx) + Math.abs(dy);
      this.scrubMove += dist;
      const now = this.time.now;
      if (now - this.lastBubbleAt > 110 && dist > 0.5) {
        this.lastBubbleAt = now;
        this.bubbleAt(p.worldX, p.worldY);
        if (Math.random() < 0.4) sfx.wash();
      }
      // the grime visibly lifts as you scrub
      const t = Math.min(1, this.scrubMove / SCRUB_PX);
      this.save.dirt = this.scrubDirt0 * (1 - t);
      if (t >= 1) this.finishScrub();
    });
    this.input.on('pointerup', () => {
      this.scrubbing = false;
      this.sponge?.setVisible(false);
    });

    // --- persistence ---
    document.addEventListener('visibilitychange', this.onVis);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', this.onVis);
      // the cursor goes back to normal the moment the washroom closes
      this.input.setDefaultCursor('default');
      writeSave(this.save);
    });

    fitCamera(this);
    this.showScrubCard();
  }

  update(time: number): void {
    this.pet.update(time);
  }

  /**
   * The popup that tells the player to scrub: a cream card like the
   * tutorial's and toasts', with {name} in the rose accent. It stays until
   * the first rub, then fades away.
   */
  private showScrubCard(): void {
    const parts = nameParts(
      'Hold on {name} and scrub-a-scrub! The shower is running.',
      this.save.name,
    );
    const tx = uiTextRich(this, 240, 0, parts, {
      fontSize: '12px',
      wrapWidth: 300,
      align: 'center',
    });
    // perched high, clear of the shower head and the stall below
    const cy = 38;
    tx.y = cy - tx.height / 2;
    const bg = this.add
      .rectangle(240, cy, 320, tx.height + 14, 0xfff7ef, 0.97)
      .setStrokeStyle(2, 0xc9a06a)
      .setDepth(70);
    tx.setDepth(71);
    this.card = [bg, tx];
  }

  /** The instruction card fades once the scrub begins. */
  private fadeCard(): void {
    if (!this.card.length) return;
    const objs = this.card;
    this.card = [];
    this.tweens.add({
      targets: objs,
      alpha: 0,
      duration: 400,
      onComplete: () => objs.forEach((o) => o.destroy()),
    });
  }

  /** A little toast, the same cream card as the home's. */
  private showToast(msg: string): void {
    const parts = nameParts(msg, this.save.name);
    const tx = uiTextRich(this, 240, 0, parts, {
      fontSize: '12px',
      wrapWidth: 300,
      align: 'center',
    });
    const cy = 80;
    tx.y = cy - tx.height / 2;
    const bg = this.add
      .rectangle(240, cy, 320, tx.height + 14, 0xfff7ef, 0.97)
      .setStrokeStyle(2, 0xc9a06a)
      .setDepth(70);
    tx.setDepth(71);
    this.tweens.add({
      targets: [bg, tx],
      alpha: 0,
      delay: 2600,
      duration: 500,
      onComplete: () => {
        bg.destroy();
        tx.destroy();
      },
    });
  }

  /**
   * The mouse cursor becomes the wash sponge: the sponge grid drawn at 3x
   * into a canvas cursor, so the whole room reads as "you are holding the
   * sponge". Reset to the default cursor on shutdown.
   */
  private setSpongeCursor(): void {
    const src = gridToCanvas(SPRITES.sponge, PALETTE);
    const s = 3;
    const c = document.createElement('canvas');
    c.width = src.width * s;
    c.height = src.height * s;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, c.width, c.height);
    this.input.setDefaultCursor(`url("${c.toDataURL()}") 3 3, auto`);
  }

  private finishScrub(): void {
    this.save.dirt = 0;
    // a proper shower scrub earns a little more bond than the old polish
    care(this.save, {}, 2);
    sfx.wash();
    this.pet.sparkles(8);
    this.pet.hearts(2);
    this.pet.happy();
    this.scrubbing = false;
    this.sponge?.setVisible(false);
    this.showToast('{name} is squeaky clean!');
    // intro step 15: a proper scrub was the task, and the tour picks the
    // bed step back up once Crumpet is home again
    if (this.save.tutStep === 14) {
      this.save.tutStep = 15;
      writeSave(this.save);
    }
    // squeaky clean, Crumpet trots out through the door home, and home
    // spawns him at the far-left edge to walk back to his corner
    void (async () => {
      this.busy = true;
      await this.wait(500);
      // the door he leaves by creaks open before he sets off, the same way
      // the park door announced his trip, and clicks shut behind him as the
      // walk home begins
      this.doorImg.setTexture('door_white_open');
      sfx.doorOpen();
      await this.pet.walkTo(EXIT_X, EXIT_Y, 1000);
      writeSave(this.save);
      sfx.doorClose();
      this.scene.start('Home', { fromBath: true });
    })();
  }

  private bubbleAt(x: number, y: number): void {
    const b = this.add
      .circle(
        x + Phaser.Math.Between(-9, 9),
        y + Phaser.Math.Between(-9, 9),
        Phaser.Math.Between(2, 5),
        0xcfe8f9,
        0.85,
      )
      .setDepth(29);
    this.tweens.add({
      targets: b,
      y: b.y - 16,
      alpha: 0,
      scale: 1.5,
      duration: 480,
      onComplete: () => b.destroy(),
    });
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, () => resolve()));
  }
}