import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { growthScale, loadSave, type SaveData } from '../game/state';
import {
  ensureAllTextures,
  ensurePetTexture,
  fitCamera,
  PetController,
  uiText,
} from '../game/ui';
import { ensureTownTextures, TOWN_SHOPS, townAwningTexture, townShopTexture } from '../game/town';
import {
  dogForSave,
  dogIdleKey,
  dogPackEnabled,
  dogScale,
  ensureDogAnims,
} from '../v3/dogpack';

/** The bus stop stands at the far left, a little in from the edge. */
const STOP_X = 26;
const STOP_Y = 280;
/** The dog's default spot, the middle of the high street. */
const DOG_X = 240;
const DOG_Y = 272;

/**
 * The downtown high street (v4): a row of shop fronts where the player buys
 * clothes and accessories for the dog instead of using the wardrobe, plus
 * Pupcakes, the bakery cafe at the end of the row. This is the shell: the
 * street renders, the dog strolls, the shops are clickable, and the v4
 * mechanics (shop interiors, the Pupcakes tycoon minigame) land on top of
 * it. The bus stop at the far left opens the world map: the dog appears by
 * it on loading, trots to the middle of the street, and heads back to the
 * sign when leaving. The scene is reached in dev via the #street hash.
 */
export class HighStreetScene extends Phaser.Scene {
  /** The baseline the shop fronts stand on; the pavement runs below it. */
  private static readonly GROUND_Y = 212;
  /** Where the dog may stroll: the pavement strip, clear of the buttons. */
  private static readonly WALK_MIN_Y = 232;
  private static readonly WALK_MAX_Y = 304;

  private pet!: PetController;
  private save: SaveData | null = null;
  private toastObj: Phaser.GameObjects.Text | null = null;
  /** Guards the trot-to-the-bus-stop before the map opens. */
  private busy = false;
  /**
   * Tap-to-walk is switched off for now: the dog only moves to actionable
   * spots (the shops, the bus stop). The handler below stays wired but
   * guarded, ready to switch back on in a later pass.
   */
  private tapWalk = false;

  constructor() {
    super('Street');
  }

  create(): void {
    // the #street route is a dev entrance, so it copes with no save: the
    // street renders with a default dachshund and an empty outfit
    this.save = loadSave()?.save ?? null;
    this.toastObj = null;
    // Phaser reuses the scene instance across scene.start, so the field
    // initialisers only run once: the trot guard has to be cleared on every
    // entry, or the bus stop stays dead on a second visit
    this.busy = false;

    sfx.startMusic('park');

    ensureAllTextures(this);
    ensureTownTextures(this);
    const usePack = dogPackEnabled();
    const breed = this.save ? dogForSave(this.save.coat, this.save.dog) : 'dachshund-1';
    if (usePack) ensureDogAnims(this, [breed]);
    const petTex = usePack
      ? dogIdleKey(breed)
      : ensurePetTexture(this, this.save?.coat ?? 'golden');

    // --- sky ---
    this.add.rectangle(0, 0, 480, HighStreetScene.GROUND_Y, 0xaee1f9).setOrigin(0, 0);
    this.add.image(430, 30, 'sun').setScale(2);
    this.add.image(96, 34, 'cloud').setScale(2.5);
    this.add.image(250, 24, 'cloud').setScale(2);

    // --- the pavement ---
    this.add
      .tileSprite(0, HighStreetScene.GROUND_Y, 480, 320 - HighStreetScene.GROUND_Y, 'town_pavement')
      .setOrigin(0, 0)
      .setDepth(1);

    // --- the shop row: facade, awning, sign ---
    for (const shop of TOWN_SHOPS) {
      this.add.image(shop.x, HighStreetScene.GROUND_Y, townShopTexture(shop.id))
        .setOrigin(0.5, 1)
        .setScale(2)
        .setDepth(2)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => void this.visitShop(shop.x));
      // the awning hangs from the facade's sign band (rows 16-30 at scale 2)
      this.add.image(shop.x, 76, townAwningTexture(shop.id)).setOrigin(0.5, 0).setScale(2).setDepth(3);
      uiText(this, shop.x, 61, shop.label, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: shop.sign,
      })
        .setOrigin(0.5)
        .setDepth(4);
    }

    // --- street furniture ---
    // lamps stand on the pavement at the seams between shops, the bench and
    // planters fill the gaps, and Pupcakes gets its A-frame by the door
    const furniture: [string, number, number][] = [
      ['town_lamp', 120, 240],
      ['town_lamp', 360, 240],
      ['town_bench', 180, 246],
      ['town_planter', 54, 240],
      ['town_planter', 286, 240],
      ['town_board', 452, 250],
    ];
    for (const [tex, fx, fy] of furniture) {
      this.add.image(fx, fy, tex).setOrigin(0.5, 1).setScale(2).setDepth(3);
    }

    // --- the bus stop: the high street's way out to the wider world ---
    // a little paw-print sign at the far left; clicking it (after a trot
    // over) opens the world map, and the globe pops over it on hover
    const stop = this.add
      .image(STOP_X, STOP_Y, 'town_stop')
      .setOrigin(0.5, 1)
      .setScale(2)
      .setDepth(3)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => void this.goBusStop());
    const stopHint = this.add.image(STOP_X, STOP_Y - 74, 'globe').setScale(1).setDepth(30).setVisible(false);
    stop.on('pointerover', () => stopHint.setVisible(true));
    stop.on('pointerout', () => stopHint.setVisible(false));

    // --- the dog ---
    // he appears by the bus stop, the same place he waits on when leaving,
    // then trots to the middle of the street where he defaults to
    this.pet = new PetController(
      this,
      STOP_X + 34,
      292,
      petTex,
      usePack
        ? dogScale(breed, this.save ? growthScale(this.save) : 1)
        : 4 * (this.save ? growthScale(this.save) : 1),
      { animated: usePack, breed },
    );
    this.pet.setOutfit(this.save?.outfit ?? { hat: null, jumper: null, collar: null });
    this.busy = true;
    void this.pet
      .walkTo(DOG_X, DOG_Y, 1600)
      .then(() => {
        this.busy = false;
      });

    // --- tapping the pavement sends him strolling ---
    // switched off for now (see tapWalk): shop fronts and the bus stop are
    // the only ways to move him. Shop fronts are interactive too, so a tap
    // that lands on anything clickable is left to that object
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.tapWalk) return;
      if (this.input.hitTestPointer(pointer).length > 0) return;
      const { worldX, worldY } = pointer;
      if (worldY < HighStreetScene.WALK_MIN_Y - 8 || worldY > 320) return;
      sfx.click();
      void this.pet.walkTo(
        Phaser.Math.Clamp(worldX, 24, 456),
        Phaser.Math.Clamp(worldY, HighStreetScene.WALK_MIN_Y, HighStreetScene.WALK_MAX_Y),
        900,
      );
    });

    fitCamera(this);
  }

  /**
   * The bus stop is the high street's world-map door: Crumpet trots over to
   * the sign, then the map opens so the player can pick where to next. The
   * #street route is a dev entrance, so this copes with arriving from anywhere.
   */
  private async goBusStop(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    sfx.click();
    // he waits by the sign, the same spot he appeared at on loading
    await this.pet.walkTo(STOP_X + 34, 292, 900);
    this.scene.start('World', { from: 'Street' });
  }

  /**
   * A shop visit, for now: a click and a trot to the door. The interiors
   * (the jumper, collar and hat shops, and the Pupcakes cafe) land on top
   * of this in the next v4 pass. The toast waits for his arrival so the
   * trot reads as him going into the shop.
   */
  private async visitShop(shopX: number): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    sfx.click();
    // the doors sit right of centre on the facade (the window takes the left)
    await this.pet.walkTo(Phaser.Math.Clamp(shopX + 39, 24, 456), 240, 900);
    this.busy = false;
    this.showToast('Opening soon!');
  }

  /** A one-line toast over the pavement, replaced and faded on each visit. */
  private showToast(msg: string): void {
    this.toastObj?.destroy();
    const t = uiText(this, 240, 188, msg, {
      fontFamily: 'monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#5a4032',
      backgroundColor: '#fff7ef',
      padding: { x: 8, y: 4 },
    })
      .setOrigin(0.5)
      .setDepth(50)
      .setAlpha(0);
    this.toastObj = t;
    this.tweens.add({ targets: t, alpha: 1, duration: 150 });
    this.tweens.add({
      targets: t,
      alpha: 0,
      delay: 1200,
      duration: 300,
      onComplete: () => {
        t.destroy();
        if (this.toastObj === t) this.toastObj = null;
      },
    });
  }

  update(time: number): void {
    this.pet.update(time);
  }
}
