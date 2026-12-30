import * as Phaser from 'phaser';
import { sfx } from '../game/audio';
import { COATS } from '../pixelart/sprites';
import { care, growthScale, loadSave, NEED_FULL, type SaveData } from '../game/state';
import {
  CoinsHud,
  ensureAllTextures,
  ensurePetTexture,
  fitCamera,
  NeedBars,
  PetController,
  uiText,
} from '../game/ui';
import {
  ensureTownTextures,
  TOWN_SHOPS,
  townAwningTexture,
  townDoorOpenTexture,
  townShopTexture,
  type TownShop,
} from '../game/town';
import {
  DOG_ORIGIN_Y,
  dogForSave,
  dogIdleKey,
  dogPackEnabled,
  dogScale,
  ensureDogAnims,
  pickLocalNames,
  pickStreetDogs,
  preloadDogPack,
} from '../v3/dogpack';
import { ensurePackFxAnims, preloadPackFx } from '../v3/packfx';

/** One of the street's idling locals: a sprite, its tag, and its spot. */
interface StreetLocal {
  img: Phaser.GameObjects.Image;
  tag: Phaser.GameObjects.Text;
  x: number;
  y: number;
}

/** The bus stop stands at the far left, a little in from the edge. */
const STOP_X = 26;
const STOP_Y = 280;
/** The dog's default spot, the middle of the high street. */
const DOG_X = 240;
const DOG_Y = 272;
/**
 * The dog reads a little too big against the shop fronts at full scale, so
 * the street draws him smaller than the other scenes do.
 */
const DOG_SCALE_FACTOR = 0.5;
/**
 * The depth the pavement locals draw at. Their row is the nearest to the
 * camera on the street, so they sit in front of the player dog's whole
 * stack (shadow 4, body 5, jumper 6, collar 7, hat 8): Crumpet trots behind
 * them when a walk carries him past one.
 */
const LOCAL_DEPTH = 9;

/**
 * The downtown high street (v4): a row of shop fronts where the player buys
 * clothes and accessories for the dog instead of using the wardrobe, plus
 * Pupcakes, the bakery cafe at the end of the row. Every shop is enterable:
 * a click creaks its door open, the dog trots to the threshold, and the
 * shop interior (scenes/ShopInteriorScene.ts) takes over. The Pupcakes
 * tycoon minigame lands on top of this shell in a later v4 pass. The bus
 * stop at the far left opens the world map: the dog appears by it on
 * loading, trots to the middle of the street, and heads back to the sign
 * when leaving. Arriving from a shop, he steps out of that shop's door,
 * which still stands open behind him, and clicks it shut once settled. The
 * scene is reached in dev via the #street hash.
 */
export class HighStreetScene extends Phaser.Scene {
  /** The baseline the shop fronts stand on; the pavement runs below it. */
  private static readonly GROUND_Y = 212;
  /** Where the dog may stroll: the pavement strip, clear of the buttons. */
  private static readonly WALK_MIN_Y = 232;
  private static readonly WALK_MAX_Y = 304;

  private pet!: PetController;
  private bars!: NeedBars;
  private coinsHud!: CoinsHud;
  /** Our dog's own name tag, overhead like the shopkeepers'. */
  private petTag!: Phaser.GameObjects.Text;
  /** This visit's three locals idling on the pavement. */
  private locals: StreetLocal[] = [];
  /** The heart that pops over a local on hover: a hello is on offer. */
  private hintGreet!: Phaser.GameObjects.Image;
  /** This visit's three locals, rolled in preload from the 48-dog pack. */
  private streetDogs: string[] = [];
  private save: SaveData | null = null;
  /** Guards the trot-to-the-bus-stop before the map opens. */
  private busy = false;
  /**
   * Tap-to-walk is switched off for now: the dog only moves to actionable
   * spots (the shops, the bus stop). The handler below stays wired but
   * guarded, ready to switch back on in a later pass.
   */
  private tapWalk = false;
  /** The shop the dog steps out of on arrival (set by scene start data). */
  private fromShop: string | null = null;
  /** The open-door overlay over each facade door, hidden until used. */
  private doorOverlays = new Map<string, Phaser.GameObjects.Image>();

  constructor() {
    super('Street');
  }

  init(data?: { fromShop?: string }): void {
    // Phaser keeps the last start data when a start passes none, so this
    // defaults cleanly: no fromShop means the usual bus-stop arrival
    this.fromShop = data?.fromShop ?? null;
  }

  preload(): void {
    if (!dogPackEnabled()) return;
    // scope the load to just this save's dog plus this visit's locals, and
    // never roll the player's own dog as a local: a twin standing on the
    // same pavement would read wrong
    const loaded = loadSave();
    this.streetDogs = pickStreetDogs(loaded ? dogForSave(loaded.save.coat, loaded.save.dog) : '');
    const dogs = loaded ? [dogForSave(loaded.save.coat, loaded.save.dog), ...this.streetDogs] : [];
    preloadDogPack(this, [...new Set(dogs)]);
    // the greeting hearts ride the pack's effect strips, same as the park
    preloadPackFx(this);
  }

  create(): void {
    // the #street route is a dev entrance, so it copes with no save: the
    // street renders with a default dachshund and an empty outfit
    this.save = loadSave()?.save ?? null;
    // Phaser reuses the scene instance across scene.start, so the field
    // initialisers only run once: the trot guard has to be cleared on every
    // entry, or the bus stop stays dead on a second visit
    this.busy = false;
    this.doorOverlays.clear();
    // the locals are per-visit too: a fresh trio every entry, like the park
    this.locals = [];

    sfx.startMusic('park');

    ensureAllTextures(this);
    ensureTownTextures(this);
    const usePack = dogPackEnabled();
    const breed = this.save ? dogForSave(this.save.coat, this.save.dog) : 'dachshund-1';
    if (usePack) {
      ensureDogAnims(this, [breed, ...this.streetDogs]);
      ensurePackFxAnims(this);
    }
    const petTex = usePack
      ? dogIdleKey(breed)
      : ensurePetTexture(this, this.save?.coat ?? 'golden');

    // --- the sky ---
    this.add.rectangle(0, 0, 480, HighStreetScene.GROUND_Y, 0xaee1f9).setOrigin(0, 0);
    this.add.image(430, 30, 'sun').setScale(2);
    this.add.image(96, 34, 'cloud').setScale(2.5);
    this.add.image(250, 24, 'cloud').setScale(2);

    // --- top UI: the same need bars and purse the home scene wears, so a
    // trip down the high street never loses sight of how Crumpet is doing
    this.bars = new NeedBars(this, 10, 8);
    this.coinsHud = new CoinsHud(this, 10, 22, '#5a4032');
    if (this.save) {
      this.bars.update(this.save.needs);
      this.coinsHud.update(this.save.coins ?? 0);
    }

    // --- the pavement ---
    this.add
      .tileSprite(0, HighStreetScene.GROUND_Y, 480, 320 - HighStreetScene.GROUND_Y, 'town_pavement')
      .setOrigin(0, 0)
      .setDepth(1);

    // --- the shop row: facade, awning, sign ---
    for (const shop of TOWN_SHOPS) {
      const front = this.add
        .image(shop.x, HighStreetScene.GROUND_Y, townShopTexture(shop.id))
        .setOrigin(0.5, 1)
        .setScale(2)
        .setDepth(2)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => void this.visitShop(shop));
      // the Crumpcoin pops over the door on hover: every storefront is a
      // place money moves, Pupcakes included (earnings land there for now).
      // It rides at a single pixel scale, a little token rather than a
      // second door, the same size family as the bus stop's globe
      const coin = this.add
        .image(shop.x + 39, 108, 'icon_coin')
        .setScale(1)
        .setDepth(30)
        .setVisible(false);
      front.on('pointerover', () => coin.setVisible(true));
      front.on('pointerout', () => coin.setVisible(false));
      // the open-door overlay, laid over the facade's baked door whenever
      // the dog steps into (or out of) the shop; hidden the rest of the time
      this.doorOverlays.set(
        shop.id,
        this.add.image(shop.x + 39, 144, townDoorOpenTexture(shop.id))
          .setScale(2)
          .setDepth(2.5)
          .setVisible(false),
      );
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

    // --- the locals: three neighbours idling on the pavement, dotted about
    // clear of the shops and the furniture, each at the street's dog scale
    // and at your dog's own growth stage, so the whole pavement reads at one
    // size instead of neighbours towering over a pup. The pack art faces
    // left by default, so the one left of centre flips to face the middle of
    // the street where Crumpet stands; the others face left, towards the
    // middle. A click on any of them is the same hello the park's friends get.
    const otherCoats = Object.keys(COATS).filter((c) => c !== this.save?.coat);
    const localNames = pickLocalNames();
    // the same growth the player dog carries: a pup street keeps its
    // neighbours pup-sized, and they grow with him into adulthood
    const localGrowth = this.save ? growthScale(this.save) : 1;
    // feet on the lower pavement: below the furniture line, out of every
    // walk Crumpet makes, and clear of the bus stop, the lamps, the bench,
    // the planters and the Pupcakes board above
    const localSpots: [number, number, number][] = [
      [92, 308, 1], // left of centre, faces right
      [330, 308, -1], // right of centre, faces left
      [420, 308, -1], // far right, faces left
    ];
    // the hover promise: a little heart over a local while the pointer
    // rests on it, a hello on offer
    this.hintGreet = this.add.image(0, 0, 'heart_yellow').setScale(1).setDepth(30).setVisible(false);
    localSpots.forEach(([lx, ly, face], i) => {
      let img: Phaser.GameObjects.Image;
      if (usePack) {
        // the neighbours are real pack breeds now, idling in place; the
        // animation carries the bob, so no sine offset needed
        const lb = this.streetDogs[i];
        const sprite = this.add
          .sprite(lx, ly, dogIdleKey(lb))
          .setOrigin(0.5, DOG_ORIGIN_Y)
          .setScale(dogScale(lb, localGrowth) * DOG_SCALE_FACTOR)
          .setDepth(LOCAL_DEPTH);
        sprite.play(dogIdleKey(lb), true);
        if (face > 0) sprite.setFlipX(true);
        img = sprite;
      } else {
        img = this.add
          .image(lx, ly, ensurePetTexture(this, otherCoats[i % otherCoats.length]))
          .setOrigin(0.5, 1)
          .setScale(4 * localGrowth * DOG_SCALE_FACTOR)
          .setDepth(LOCAL_DEPTH)
          .setTint(0xe4e4e4);
      }
      // the local's name tag: plain text, no box, riding just above the
      // head, the same style the park's visitors and Crumpet's own tag wear
      const tagY = ly - img.originY * img.displayHeight - 3;
      const tag = uiText(this, lx, tagY, localNames[i] ?? 'Friend', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#ffffff',
        stroke: '#4a3428',
        strokeThickness: 2,
      })
        .setOrigin(0.5, 1)
        .setDepth(28);
      const local: StreetLocal = { img, tag, x: lx, y: ly };
      img.setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => void this.greetLocal(local));
      img.on('pointerover', () => this.hintGreet.setPosition(lx, tagY - 18).setVisible(true));
      img.on('pointerout', () => this.hintGreet.setVisible(false));
      this.locals.push(local);
    });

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
    // then trots to the middle of the street where he defaults to. Arriving
    // from a shop instead, he steps out of that shop's door, which still
    // stands open behind him, and the door clicks shut once he has settled.
    const fromShop = this.fromShop
      ? TOWN_SHOPS.find((s) => s.id === this.fromShop)
      : undefined;
    this.pet = new PetController(
      this,
      fromShop ? fromShop.x + 39 : STOP_X + 34,
      fromShop ? 240 : 292,
      petTex,
      usePack
        ? dogScale(breed, this.save ? growthScale(this.save) : 1) * DOG_SCALE_FACTOR
        : 4 * (this.save ? growthScale(this.save) : 1) * DOG_SCALE_FACTOR,
      // the half-scale sprite halves the rig's baked bob too, until the
      // clothes read as frozen next to the facades; the dog keeps his own
      // bob, the overlays just get his full-size lift
      { animated: usePack, breed, outfitBobK: 1 / DOG_SCALE_FACTOR },
    );
    this.pet.setOutfit(this.save?.outfit ?? { hat: null, jumper: null, collar: null });
    // his tag rides overhead too, the same style the shops' keepers wear in
    // the interiors, so the street and the shops read as one world
    this.petTag = uiText(this, 0, 0, this.save?.name ?? 'Crumpet', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#ffffff',
      stroke: '#4a3428',
      strokeThickness: 2,
    })
      .setOrigin(0.5, 1)
      .setDepth(28);
    this.busy = true;
    if (fromShop) {
      this.doorOverlays.get(fromShop.id)?.setVisible(true);
      void this.pet
        .walkTo(DOG_X, DOG_Y, 1200)
        .then(() => {
          this.busy = false;
          // settled on the pavement: ease the shop door shut behind him
          this.doorOverlays.get(fromShop.id)?.setVisible(false);
          sfx.doorClose();
        });
    } else {
      void this.pet
        .walkTo(DOG_X, DOG_Y, 1600)
        .then(() => {
          this.busy = false;
        });
    }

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
   * A shop visit: the door creaks open over the facade, the dog trots to
   * the threshold, and the interior takes over with the door still open
   * behind him. The interiors land in scenes/ShopInteriorScene.ts; each
   * shop launches its own instance so they can be styled apart later.
   */
  private async visitShop(shop: TownShop): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    sfx.doorOpen();
    this.doorOverlays.get(shop.id)?.setVisible(true);
    // the doors sit right of centre on the facade (the window takes the left)
    await this.pet.walkTo(Phaser.Math.Clamp(shop.x + 39, 24, 456), 240, 900);
    this.scene.start('ShopInterior', { shop: shop.id });
  }

  /**
   * Greet a local: trot over from the middle of the street, nose boops and
   * yellow hearts all round, the same hello the park's friends get. Both
   * sides stand at the street's own dog scale already, so there is no
   * shrink and grow: he trots over, says hello, and trots home.
   */
  private async greetLocal(local: StreetLocal): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    if (this.save) this.save.dirt = Math.min(100, this.save.dirt + 5);
    sfx.sniff();
    // approach from the middle of the street, so the pair meet face to
    // face; the face hint keeps him looking at the local even when the
    // walk is mostly vertical. The walk is awaited before the wags start:
    // the wiggle branch of PetController.update holds the sprite still, so
    // a wiggle started mid-walk would freeze his facing wherever it stood
    const side = Math.sign(local.x - DOG_X) || 1;
    await this.pet.walkTo(local.x - side * 44, local.y, 1200, Math.sign(local.x - this.pet.x) || 1);
    sfx.bark();

    // excited wags all round
    this.pet.setWiggle(true);
    this.tweens.add({
      targets: local.img,
      angle: { from: -6, to: 6 },
      duration: 160,
      yoyo: true,
      repeat: 9,
      onComplete: () => local.img.setAngle(0),
    });
    // social fulfilment gets the yellow hearts, not the pink love hearts
    this.pet.hearts(2, 'heart_yellow');
    await this.wait(800);
    sfx.bark();
    this.pet.sparkles(4, 'heart_yellow');
    sfx.play();
    await this.wait(800);

    this.pet.setWiggle(false);
    // a full social bar still gets the welcome, just no xp from it
    if (this.save) {
      care(this.save, { social: 25, love: 5 }, this.save.needs.social < NEED_FULL ? 5 : 0);
      this.bars.update(this.save.needs);
    }
    // and home he trots, to his usual spot in the middle of the street
    await this.pet.walkTo(DOG_X, DOG_Y, 1200);
    // back at his spot: face the street again, not the way he came
    this.pet.setFacing(1);
    this.busy = false;
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, () => resolve()));
  }

  update(time: number): void {
    this.pet.update(time);
    // his tag follows him along the pavement, wherever the trot takes him
    this.petTag.setPosition(
      this.pet.img.x,
      this.pet.img.y - this.pet.img.originY * this.pet.img.displayHeight - 3,
    );
  }
}
